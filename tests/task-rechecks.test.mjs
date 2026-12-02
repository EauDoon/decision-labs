import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';
import { clonePreset, createPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { distanceChange } from '../scripts/outcome-review.mjs';
import { run } from '../scripts/workshop.mjs';

const cli=fileURLToPath(new URL('../scripts/workshop.mjs',import.meta.url));
const exec=promisify(execFile);
function packet(slack,currency='SGD') {
  const scenario=clonePreset('balanced');
  scenario.deal.currency=currency;
  if (slack === null) delete scenario.participants[0].capacity;
  else scenario.participants[0].capacity=100000+slack;
  return createPartnershipReviewPacket(scenario,'slack');
}
async function fixture(t) {
  const parent=await mkdtemp(join(tmpdir(),'decision-recheck-'));
  t.after(()=>rm(parent,{recursive:true,force:true}));
  const dir=join(parent,'workshop');
  const ws=(cmd,...args)=>run([cmd,dir,...args.map(String)]);
  async function save(name,value) {
    const path=join(parent,name+'.json');
    await writeFile(path,JSON.stringify(value));
    return path;
  }
  await ws('init','Which simulated capacity allocation?','Lead');
  await ws('import',await save('book',{format:'decision-labs-casebook/v1',entries:[{id:'cap',packet:packet(9)}]}));
  await ws('option','a','Plan A'); await ws('option','b','Plan B');
  await ws('criterion','floor',1,'Capacity over floor');
  await ws('rate','a','floor',3,'Headroom','cap'); await ws('rate','b','floor',2,'Headroom','cap');
  await ws('forecast','slots','a','cap','platform','capacity-slack',7,2,'2028-02-28');
  await ws('decide','a','Duty lead','Higher rating.');
  const observed=(await ws('observe','slots','2028-02-28',await save('three',packet(3)),'Initial native count.')).revision;
  const assigned=(await ws('assign-miss','slots',observed,'2028-02-28','Editor','inspect','Operator','2028-03-01','Update the allocation.','Three missed the range.')).revision;
  return {parent,dir,ws,save,observed,assigned};
}

test('schedule an independent check on a completed superseded assignment and recover each timestamped reading',async t=>{
  const {parent,ws,save,observed,assigned}=await fixture(t);
  const schedule=(id,rev,day='2028-03-01',due='2028-03-03')=>ws('plan-recheck',id,rev,day,due,'Reviewer','Check the next allocation.');
  await assert.rejects(schedule('inspect',assigned),/completed/);
  const completion=(await ws('complete','inspect','Updated the modeled allocation.')).revision;
  await ws('task','ordinary','Editor','2028-03-02','Prepare meeting agenda.');
  const plain=(await ws('complete','ordinary','Sent to local printer.')).revision;
  await assert.rejects(schedule('ordinary',plain),/assigned to a forecast miss/);
  await assert.rejects(schedule('inspect',assigned),/completion receipt/);
  await assert.rejects(schedule('inspect',completion,'2028-02-27'),/predates/);
  await assert.rejects(schedule('inspect',completion,'2028-03-01','2028-03-01'),/after/);
  await ws('correct','slots',observed,'2028-03-01',await save('five',packet(5)),'Reconciled count.','Correct old count separately.');
  const originalReviews=await ws('reviews'), originalExceptions=await ws('exceptions');
  const oldReport=await ws('report'), before=(await ws('backup')).revision;
  const {tasks:[eligible]}=await ws('rechecks');
  assert.deepEqual([eligible.receipt,eligible.basis.current,eligible.basis.reading],[completion,false,3]);
  const planned=(await schedule('inspect',completion)).revision;
  const scheduled=await ws('backup');
  for (const args of [
    ['plan-recheck','inspect',completion,'2028-03-01','2028-03-03','Other','Duplicate.'],
    ['recheck','inspect',planned,'2028-03-02',await save('early',packet(9)),'Too early.'],
    ['recheck','inspect',planned,'2028-03-03',await save('foreign',packet(9,'AUD')),'Wrong currency.'],
    ['recheck-missing','inspect',completion,'2028-03-03','Stale plan.'],
  ]) await assert.rejects(ws(...args));
  assert.deepEqual(await ws('backup'),scheduled);

  const missing=(await ws('recheck-missing','inspect',planned,'2028-03-03','No shift count.')).revision;
  await assert.rejects(ws('recheck-missing','inspect',missing,'2028-03-03','No shift count.'),/already/);
  const blank=await save('unknown',packet(null));
  const unavailable=(await ws('recheck','inspect',missing,'2028-03-04',blank,'Undeclared capacity.')).revision;
  await assert.rejects(ws('recheck','inspect',unavailable,'2028-03-04',blank,'Undeclared capacity.'),/already/);
  await assert.rejects(ws('recheck-missing','inspect',unavailable,'2028-03-03','Out of order.'),/predates/);
  const zero=await save('zero',packet(0));
  const numeric=(await ws('recheck','inspect',unavailable,'2028-03-05',zero,'Native zero.')).revision;
  await rm(zero); await rm(blank);
  const {tasks:[result]}=await ws('rechecks');
  assert.deepEqual(result.plan.history.map(e=>[e.status,e.reading,e.movement]),[
    ['missing',undefined,undefined],['unavailable',null,null],['outside-tolerance',0,'farther']]);
  assert.equal(result.plan.history.at(-1).delta,-7);
  assert.equal(result.receipt,numeric);
  assert.equal(result.basis.observationRevision,observed);
  assert.deepEqual(await ws('exceptions'),{...originalExceptions,revision:numeric});
  assert.deepEqual(await ws('reviews'),originalReviews);
  assert.match(await ws('report'),/native reading 0 \| farther/);
  const final=await ws('backup');
  await assert.rejects(ws('recheck','inspect',numeric,'2028-03-06',await save('new',packet(5)),'Too late.'),/closed/);
  await assert.rejects(ws('recheck-packet','ordinary',numeric),/No native recheck packet/);
  await assert.rejects(ws('recheck-packet','inspect',missing),/No native recheck packet/);
  assert.deepEqual(await ws('backup'),final);

  const copy=join(parent,'restored');
  await run(['restore',copy,await save('backup',final)]);
  for (const rev of [before,planned,missing,unavailable,numeric]) {
    const {stdout}=await exec(process.execPath,[cli,'rechecks',copy,String(rev)]);
    assert.equal(stdout,JSON.stringify(await ws('rechecks',rev))+'\n');
  }
  assert.equal(await run(['report',copy,String(before)]),oldReport);
  assert.deepEqual(await run(['review-packet',copy,'slots',String(observed)]),packet(3));
  assert.deepEqual(await run(['recheck-packet',copy,'inspect',String(unavailable)]),packet(null));
  assert.deepEqual(await run(['recheck-packet',copy,'inspect',String(numeric)]),packet(0));
  const wrong=structuredClone(final.events);
  wrong[numeric-1].priorRevision=planned;
  const bad=join(parent,'broken');
  await assert.rejects(run(['restore',bad,await save('tampered',{format:'decision-labs-workshop/v2',events:wrong})]),/Stale/);
  await assert.rejects(access(bad),{code:'ENOENT'});
});

test('two final native readings race on one receipt',async t=>{
  const {dir,ws,save}=await fixture(t);
  const end=(await ws('complete','inspect','Adjusted.')).revision;
  const plan=(await ws('plan-recheck','inspect',end,'2028-02-28','2028-02-29','Reviewer','Measure again.')).revision;
  const args=await Promise.all([5,11].map(async n=>['recheck',dir,'inspect',String(plan),'2028-02-29',await save('native'+n,packet(n)),'Follow-up count.']));
  const results=await Promise.allSettled(args.map(a=>exec(process.execPath,[cli,...a])));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  const report=await ws('rechecks'), row=report.tasks[0];
  assert.equal(report.revision,plan+1);
  assert.equal(row.plan.history.length,1);
  const e=row.plan.history[0];
  assert.deepEqual([e.status,e.movement],e.reading===5?['within-tolerance','closer']:['outside-tolerance','same-distance']);
});

test('distance compares displayed decimals even when differences overflow or fall on opposite sides',()=>{
  for (const [before,after,target,expected] of [
    [0.1,0.3,0.2,'same-distance'],[0.1,0.29999999999999993,0.2,'closer'],
    [-1.79e308,-1.78e308,1.79e308,'closer'],[0,1e-323,5e-324,'same-distance'],
    [0,1.5e-323,5e-324,'farther'],
  ]) assert.equal(distanceChange(before,after,target),expected);
});
