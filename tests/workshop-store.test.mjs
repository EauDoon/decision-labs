import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { appendWorkshop, createWorkshop, readWorkshop, WORKSHOP_MAX_BYTES, WORKSHOP_MAX_EVENTS } from '../scripts/workshop-store.mjs';

const moduleURL = new URL('../scripts/workshop-store.mjs', import.meta.url).href;
const run = promisify(execFile);
const validate = events => {
  if (!events.every(value => typeof value === 'string')) throw Error('Expected a string event.');
  return events.join(' ');
};

async function fresh(t) {
  const parent = await mkdtemp(join(tmpdir(), 'decision-workshop-'));
  t.after(() => rm(parent, { recursive: true, force: true }));
  return join(parent, 'workshop');
}

function child(body, dir, ...args) {
  return run(process.execPath, ['--input-type=module', '-e', body, moduleURL, dir, ...args], { timeout: 20000 });
}

test('fresh-process reopen preserves validated history, private modes, and a restored revision', async t => {
  const dir = await fresh(t);
  const events = ['created', 'assessed', 'decided'];
  assert.deepEqual(await createWorkshop(dir, events, validate), { events, state: events.join(' '), revision: 3 });
  await appendWorkshop(dir, 3, 'reviewed', validate);
  const { stdout } = await child(`
    const {readWorkshop} = await import(process.argv[1]);
    console.log(JSON.stringify(await readWorkshop(process.argv[2], events => events.join(' '))));
  `, dir);
  assert.deepEqual(JSON.parse(stdout), { events: [...events, 'reviewed'], state: 'created assessed decided reviewed', revision: 4 });
  assert.deepEqual((await readdir(dir)).sort(), ['base.json', 'revision-0004.json']);
  if (process.platform !== 'win32') {
    assert.equal((await stat(dir)).mode & 0o777, 0o700);
    assert.equal((await stat(join(dir, 'base.json'))).mode & 0o777, 0o600);
  }
});

test('concurrent processes with the same expected revision publish exactly one complete event', async t => {
  const dir = await fresh(t);
  await createWorkshop(dir, ['created'], validate);
  const body = `
    const {appendWorkshop} = await import(process.argv[1]);
    try {
      await appendWorkshop(process.argv[2], 1, process.argv[3], events => events);
      console.log('committed');
    } catch (err) {
      if (!/revision conflict/i.test(err.message)) throw err;
      console.log('conflict');
    }
  `;
  const attempts = await Promise.all(['north', 'east', 'south', 'west'].map(id => child(body, dir, id)));
  assert.deepEqual(attempts.map(value => value.stdout.trim()).sort(), ['committed', 'conflict', 'conflict', 'conflict']);
  const saved = await readWorkshop(dir, validate);
  assert.equal(saved.revision, 2);
  assert.ok(['north', 'east', 'south', 'west'].includes(saved.events[1]));
  await assert.rejects(appendWorkshop(dir, 1, 'retry', validate), /revision conflict/i);
  assert.deepEqual(await readWorkshop(dir, validate), saved);
});

test('termination on either side of the publication syscall exposes complete old or new state', async t => {
  const dir = await fresh(t);
  const interrupted = `
    import fs from 'node:fs/promises';
    import {syncBuiltinESMExports} from 'node:module';
    const [moduleURL, dir, phase] = process.argv.slice(1);
    const link = fs.link;
    fs.link = async (...args) => {
      if (phase === 'after') await link(...args);
      process.kill(process.pid, 'SIGKILL');
      await new Promise(() => {});
    };
    syncBuiltinESMExports();
    const store = await import(moduleURL);
    if (phase === 'initial') await store.createWorkshop(dir, ['a','b','c'], events => events);
    else await store.appendWorkshop(dir, 1, 'b', events => events);
  `;
  const failedInit = dir + '-interrupted';
  await assert.rejects(child(interrupted, failedInit, 'initial'));
  await assert.rejects(readWorkshop(failedInit, validate), /initialization is incomplete/i);
  await assert.rejects(createWorkshop(failedInit, ['a'], validate), { code: 'EEXIST' });
  await createWorkshop(dir, ['a'], validate);
  await assert.rejects(child(interrupted, dir, 'before'));
  assert.deepEqual((await readWorkshop(dir, validate)).events, ['a']);
  await assert.rejects(child(interrupted, dir, 'after'));
  assert.deepEqual((await readWorkshop(dir, validate)).events, ['a','b']);
  assert.ok((await readdir(dir)).some(name => name.startsWith('.pending-')));
  await assert.rejects(appendWorkshop(dir, 1, 'b', validate), /revision conflict/i);
  assert.equal((await appendWorkshop(dir, 2, 'c', validate)).revision, 3);
});

test('invalid restore, conflicting initialization and invalid append preserve existing data', async t => {
  const dir = await fresh(t);
  await assert.rejects(createWorkshop(dir, ['a', null], validate), /string event/);
  await assert.rejects(createWorkshop(dir, [{ value: undefined }], events => events), /JSON values/);
  await assert.rejects(createWorkshop(dir, [Infinity], events => events), /JSON values/);
  await assert.rejects(stat(dir), { code: 'ENOENT' });
  await assert.rejects(createWorkshop(dir, Array(WORKSHOP_MAX_EVENTS + 1).fill('a'), validate), /workshop events/);
  await mkdir(dir);
  await assert.rejects(createWorkshop(dir, ['a'], validate), { code: 'EEXIST' });
  assert.deepEqual(await readdir(dir), []);
  const nested = join(dir, 'new');
  await createWorkshop(nested, ['a'], validate);
  await assert.rejects(appendWorkshop(nested, 1, null, validate), /string event/);
  assert.deepEqual(await readdir(nested), ['base.json']);
  await assert.rejects(readWorkshop('https://example.invalid/path', validate), /ordinary local/);
});

test('gaps, duplicate JSON keys, checksum tampering and over-limit files fail closed', async t => {
  const dir = await fresh(t);
  await createWorkshop(dir, ['a'], validate);
  const base = join(dir, 'base.json');
  const original = await readFile(base, 'utf8');
  await writeFile(base, original.replace('"events":["a"]', '"events":["b"]'));
  await assert.rejects(readWorkshop(dir, validate), /checksum/);
  await writeFile(base, original.replace('{"format"', '{"format":null,"format"'));
  await assert.rejects(readWorkshop(dir, validate), /Duplicate JSON/);
  await writeFile(base, original);
  await writeFile(join(dir, 'revision-0003.json'), original);
  await assert.rejects(readWorkshop(dir, validate), /discontinuous|ENOENT/);
  await truncate(base, WORKSHOP_MAX_BYTES + 1);
  await assert.rejects(readWorkshop(dir, validate), /byte limit/);
});

test('managed paths reject linked directories, linked records and FIFOs before consuming their contents',
  { skip: process.platform === 'win32' }, async t => {
    const dir = await fresh(t);
    await createWorkshop(dir, ['a'], validate);
    await symlink(dir, dir + '-alias');
    await assert.rejects(readWorkshop(dir + '-alias', validate), /regular workshop directory/);
    const next = join(dir, 'revision-0002.json');
    await symlink(join(dir, 'base.json'), next);
    await assert.rejects(readWorkshop(dir, validate), /regular workshop record/);
    await rm(next);
    await run('mkfifo', [next]);
    await assert.rejects(readWorkshop(dir, validate), /regular workshop record/);
  });
