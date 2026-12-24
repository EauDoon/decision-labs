import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { run } from '../scripts/casebook.mjs';
import { parseStrict } from '../scripts/review-input.mjs';
import { createCartReviewPacket, clonePreset as cart } from '../apps/common-cart/src/model.js';
import { createPartnershipReviewPacket, clonePreset as deal } from '../apps/partnership-breakpoint/src/model.js';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { fixture } from '../apps/smallest-agreement/tests/review-fixture.mjs';
import { createWeekendReviewPacket, DEFAULT_SCENARIO } from '../apps/weekend-gap/src/model.js';

test('pack, replay, inspect, group, gate, extract, subset, compare and merge native workbench evidence', async () => {
  const dir = await mkdtemp(join(tmpdir(),'casebook '));
  const save = async (name,obj)=>{const path=join(dir,name); await writeFile(path,JSON.stringify(obj)); return path;};
  try {
    const p = createPartnershipReviewPacket(deal('balanced'),'slack');
    const pp=await save('p.json',p);
    const c = await save('c.json',createCartReviewPacket(cart(),'coverage'));
    const a = await save('a.json',createAgreementReviewPacket(fixture(),'margin'));
    const w = await save('w.json',createWeekendReviewPacket(DEFAULT_SCENARIO,'days'));
    const full = await run(['pack','p='+pp,'replica='+pp,'c='+c,'a='+a,'w='+w]);
    const path = await save('book.json',full);
    assert.equal((await run(['tools'])).length,4);
    assert.equal((await run(['verify',path])).verified,5);
    assert.deepEqual((await run(['index',path])).map(r=>r.id),['a','c','p','replica','w']);
    assert.deepEqual((await run(['coverage',path])).find(k=>k.app==='common-cart').reviewed,['coverage']);
    assert.equal((await run(['require',path,'common-cart:coverage'])).met,true);
    assert.deepEqual(await run(['require',path,'common-cart:shipping']),{met:false,missing:['common-cart:shipping']});
    assert.deepEqual((await run(['duplicates',path]))[0].cases,['p','replica']);
    const cleaned = await run(['unique',path]);
    assert.deepEqual(cleaned.entries,full.entries.filter(e=>e.id!=='replica'));
    const cleanPath = await save('clean.json',cleaned);
    assert.deepEqual(await run(['unique',cleanPath]),cleaned);
    assert.deepEqual((await run(['changed',cleanPath,path])).entries,full.entries.filter(e=>e.id==='replica'));
    await assert.rejects(run(['changed',path,cleanPath]),/No added/);
    assert.equal((await run(['cohorts',path])).length,4);
    assert.doesNotMatch(JSON.stringify(await run(['summary',path])),/scenario|replica|sha256|Balanced/i);
    assert.deepEqual(await run(['extract',path,'p']),p);
    const one=await run(['subset',path,'common-cart']); const left=await save('one.json',one);
    assert.deepEqual(await run(['merge',left,path]),full);
    assert.deepEqual((await run(['diff',left,path])).filter(x=>x.change==='unchanged'),[{id:'c',change:'unchanged'}]);
    one.entries[0].packet=p; const clash=await save('clash.json',one);
    await assert.rejects(run(['merge',path,clash]),/Conflicting/);
    assert.equal((await run(['diff',path,clash])).find(x=>x.id==='c').change,'retargeted');
    assert.deepEqual(await run(['changed',path,clash]),one);
    full.entries[0].packet.review.rows=[];
    await assert.rejects(run(['summary',await save('tampered.json',full)]),/replay failed/);
    const cli=fileURLToPath(new URL('../scripts/casebook.mjs',import.meta.url));
    const proc=spawnSync(process.execPath,[cli,'require',path,'common-cart:minimum'],{encoding:'utf8'});
    assert.equal(proc.status,2); assert.equal(JSON.parse(proc.stdout).met,false);
  } finally {await rm(dir,{recursive:true,force:true});}
});
test('ambiguous object members, excessive nesting, invalid UTF-8 rejected',()=>{
  const bytes = s=>Buffer.from(s);
  assert.throws(()=>parseStrict(bytes('{"apps":0,"a\\u0070ps":1}')),/Duplicate/);
  assert.throws(()=>parseStrict(bytes('['.repeat(65)+'0'+']'.repeat(65))),/deep/);
  assert.throws(()=>parseStrict(Buffer.from([0xff])));
  assert.deepEqual(parseStrict(bytes('{"val":"[{}]:","list":[{"val":0},{"val":1}]}')), {val:'[{}]:',list:[{val:0},{val:1}]});
});

test('require-each checks every distinct input, including aliases and absent apps', async t => {
  const dir = await mkdtemp(join(tmpdir(),'casebook cohorts '));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path = join(dir,'cohorts.json');
  const cli = fileURLToPath(new URL('../scripts/casebook.mjs',import.meta.url));
  const first = deal('balanced'), second = structuredClone(first);
  second.deal.monthlyVolume += 5000;
  const entry = (id,data,tool)=>({id,packet:createPartnershipReviewPacket(data,tool)});
  const entries = [entry('base',first,'slack'),entry('extra',first,'slack'),entry('alternate',second,'interval')];
  const save = ()=>writeFile(path,JSON.stringify({format:'decision-labs-casebook/v1',entries}));
  await save();
  const requirements = ['partnership-breakpoint:slack','partnership-breakpoint:interval'];
  const call = (...args)=>spawnSync(process.execPath,[cli,'require-each',path,...args],{encoding:'utf8'});
  assert.equal((await run(['require',path,...requirements])).met,true);
  const gaps = call(...requirements,requirements[0]);
  assert.equal(gaps.status,2);
  assert.deepEqual(JSON.parse(gaps.stdout),{met:false,gaps:[
    {app:'partnership-breakpoint',cases:['alternate'],missing:['slack']},
    {app:'partnership-breakpoint',cases:['base','extra'],missing:['interval']},
  ]});
  entries.push(entry('complete',first,'interval'),entry('also',second,'slack'));
  await save();
  assert.equal(call(...requirements).status,0);
  assert.deepEqual(await run(['require-each',path,...requirements,'common-cart:coverage']),
    {met:false,gaps:[{app:'common-cart',cases:[],missing:['coverage']}]});
  assert.equal(call('common-cart:unknown').status,1);
  entries[0].packet.review.rows=[];
  await save();
  assert.equal(call('common-cart:coverage').status,1);
});

test('a casebook saved by Windows PowerShell 5.1 is refused with its cause', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'casebook-utf16-'));
  try {
    const path = join(dir, 'cases.json');
    await writeFile(path, Buffer.from('\ufeff{}\r\n', 'utf16le'));
    await assert.rejects(run(['verify', path]), /UTF-16.*PowerShell 5\.1/);
    assert.throws(() => parseStrict(Buffer.from('fe ff 00 7b 00 7d'.replaceAll(' ', ''), 'hex')), /UTF-16/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
