// The caller chooses a local directory under a trusted parent. Committed names
// are create-only. Hard-linking a flushed staging file makes the entire record
// visible at once and lets exactly one writer claim a given revision.
import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { link, lstat, mkdir, open, opendir, unlink } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { parseStrict } from './review-input.mjs';

export const WORKSHOP_MAX_BYTES = 32 * 1024 * 1024;
export const WORKSHOP_MAX_EVENTS = 512;
const BASE = 'base.json';
const FORMAT = 'decision-labs-workshop-record/v2';
const REVISION_FILE = /^revision-([0-9]{4})\.json$/;
const STAGING_FILE = /^\.pending-[0-9a-f-]{36}$/;
const revisionName = number => 'revision-' + String(number).padStart(4, '0') + '.json';
const conflict = () => Error('Workshop revision conflict. Reopen the workshop and review the current revision.');

function workshopPath(dir) {
  if (typeof dir !== 'string' || !dir || dir.includes('\0') || /^[\\/]{2}/.test(dir) ||
      /:/.test(dir.replace(/^[a-z]:[\\/]/i, '')) ||
      dir.split(/[\\/]/).some(part => /^(?:con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³])$/i.test(part.split('.')[0].trimEnd()))) {
    throw Error('Expected an ordinary local workshop directory.');
  }
  return resolve(dir);
}

function checkCount(events) {
  if (!Array.isArray(events) || !events.length || events.length > WORKSHOP_MAX_EVENTS) {
    throw Error('Expected between 1 and ' + WORKSHOP_MAX_EVENTS + ' workshop events.');
  }
}

function checksum(payload) {
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function encode(events, revision, previous) {
  const payload = { format: FORMAT, revision, previous, events };
  const bytes = Buffer.from(JSON.stringify({ ...payload, checksum: checksum(payload) }, (_, value) => {
    if (['undefined', 'function', 'symbol'].includes(typeof value) ||
        (typeof value === 'number' && !Number.isFinite(value))) {
      throw Error('Workshop events must contain JSON values.');
    }
    return value;
  }) + '\n');
  if (bytes.length > WORKSHOP_MAX_BYTES) throw Error('Workshop exceeds its byte limit.');
  // Apply the same nesting and type constraints before publication as on reopen.
  const record = parseStrict(bytes);
  return { bytes, events: record.events };
}

async function syncDirectory(dir) {
  // Windows does not offer directory fsync through Node. Hard-link publication
  // remains atomic there, but only the record itself is explicitly flushed.
  if (process.platform === 'win32') return;
  const handle = await open(dir, constants.O_RDONLY | (constants.O_DIRECTORY ?? 0));
  try { await handle.sync(); } finally { await handle.close(); }
}

async function publish(dir, name, bytes) {
  const pending = join(dir, '.pending-' + randomUUID());
  const file = await open(pending, 'wx', 0o600);
  try {
    try {
      await file.writeFile(bytes);
      await file.sync();
    } finally { await file.close(); }
    try { await link(pending, join(dir, name)); }
    catch (err) { if (err.code === 'EEXIST') throw conflict(); throw err; }
    await syncDirectory(dir);
  } finally {
    // A process killed here can leave a staging path. Readers ignore it.
    await unlink(pending).catch(() => {});
  }
}

async function records(dir) {
  if (!(await lstat(dir)).isDirectory()) throw Error('Expected a regular workshop directory.');
  const names = [];
  const handle = await opendir(dir);
  let visited = 0;
  for await (const entry of handle) {
    if (++visited > 2048) throw Error('Too many workshop directory entries.');
    if (STAGING_FILE.test(entry.name)) continue;
    if (entry.name !== BASE && !REVISION_FILE.test(entry.name)) throw Error('Unexpected workshop journal entry.');
    names.push(entry.name);
    if (names.length > WORKSHOP_MAX_EVENTS) throw Error('Too many workshop revisions.');
  }
  names.sort();
  if (names[0] !== BASE) throw Error('Workshop initialization is incomplete. Restore or initialize at a new path.');
  return names;
}

async function readRecord(path, available) {
  const before = await lstat(path, { bigint: true });
  if (!before.isFile()) throw Error('Expected a regular workshop record.');
  const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = await file.stat({ bigint: true });
    if (!stat.isFile() || stat.dev !== before.dev || stat.ino !== before.ino) throw Error('Workshop record changed while opening.');
    if (stat.size < 1n || stat.size > BigInt(available)) throw Error('Workshop exceeds its byte limit or contains an empty record.');
    const size = Number(stat.size);
    const bytes = Buffer.alloc(size + 1);
    let count = 0;
    while (count < bytes.length) {
      const { bytesRead } = await file.read(bytes, count, bytes.length - count, null);
      if (!bytesRead) break;
      count += bytesRead;
    }
    if (count !== size) throw Error('Workshop record changed while reading.');
    return { record: parseStrict(bytes.subarray(0, size)), size };
  } finally { await file.close(); }
}

async function history(dir) {
  const events = [];
  let previous = null;
  let bytes = 0;
  const names = await records(dir);
  const highest = names.length === 1 ? 0 : Number(REVISION_FILE.exec(names.at(-1))[1]);
  if (highest > WORKSHOP_MAX_EVENTS) throw Error('Too many workshop revisions.');
  // Directory iteration can race with new entries and omit an intermediate
  // name. Read all committed numbers through the observed high-water mark.
  let name = BASE;
  while (true) {
    const entry = await readRecord(join(dir, name), WORKSHOP_MAX_BYTES - bytes);
    const record = entry.record;
    if (!record || Array.isArray(record) || typeof record !== 'object' ||
        Object.keys(record).length !== 5 || record.format !== FORMAT ||
        !Object.hasOwn(record, 'events') || !Array.isArray(record.events) ||
        record.events.length === 0 || record.previous !== previous ||
        record.revision !== events.length + record.events.length ||
        record.revision > WORKSHOP_MAX_EVENTS ||
        (name !== BASE && (record.events.length !== 1 || name !== revisionName(record.revision)))) {
      throw Error('Invalid or discontinuous workshop journal.');
    }
    const expected = checksum({ format: FORMAT, revision: record.revision, previous, events: record.events });
    if (record.checksum !== expected) throw Error('Workshop checksum mismatch.');
    previous = expected;
    events.push(...record.events);
    bytes += entry.size;
    if (name === BASE && names.length > 1 && Number(REVISION_FILE.exec(names[1])[1]) <= events.length) {
      throw Error('Invalid or discontinuous workshop journal.');
    }
    if (events.length >= highest) break;
    name = revisionName(events.length + 1);
  }
  return { events, previous, bytes };
}

function result(events, validate) {
  checkCount(events);
  return { events, state: validate(events), revision: events.length };
}

// Check the exact base record a restore would publish, without reserving a directory.
export function prepareWorkshopBase(events, validate) {
  checkCount(events);
  const base = encode(events, events.length, null);
  return {workshop:result(base.events, validate), bytes:base.bytes};
}

// Create and restore publish one complete base record. We exclusively reserve
// the final directory before publishing, including when restoring many events.
// If killed between mkdir and link, the directory contains no committed state.
// A new path can be used immediately; creation never reuses an existing path.
export async function createWorkshop(dir, events, validate) {
  const path = workshopPath(dir);
  const {workshop, bytes} = prepareWorkshopBase(events, validate);
  await mkdir(path, { mode: 0o700 });
  await publish(path, BASE, bytes);
  await syncDirectory(dirname(path));
  return workshop;
}

export async function readWorkshop(dir, validate) {
  const journal = await history(workshopPath(dir));
  return result(journal.events, validate);
}

function prepareAppend(journal, expectedRevision, event) {
  if (expectedRevision !== journal.events.length) throw conflict();
  const revision = expectedRevision + 1;
  if (revision > WORKSHOP_MAX_EVENTS) throw Error('Too many workshop revisions.');
  const next = encode([event], revision, journal.previous);
  if (journal.bytes + next.bytes.length > WORKSHOP_MAX_BYTES) throw Error('Workshop exceeds its byte limit.');
  return {next,revision};
}

export async function checkWorkshopAppend(dir, expectedRevision, event) {
  const journal = await history(workshopPath(dir));
  prepareAppend(journal,expectedRevision,event);
}

export async function appendWorkshop(dir, expectedRevision, event, validate) {
  const path = workshopPath(dir);
  const journal = await history(path);
  const {next, revision} = prepareAppend(journal,expectedRevision,event);
  const workshop = result([...journal.events, ...next.events], validate);
  await publish(path, revisionName(revision), next.bytes);
  return workshop;
}
