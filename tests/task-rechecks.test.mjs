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

test('amended evidence retains its measured date, original packets and assignment through withdrawal, reinstatement and restore',async t=>{
  const {parent,ws,save,observed}=await fixture(t);
  const complete=(await ws('complete','inspect','Reservation reviewed.')).revision;
  const plan=(await ws('plan-recheck','inspect',complete,'2028-03-01','2028-03-03','Shift lead','Check the next allocation.')).revision;
  const five=await save('initial-five',packet(5)), zero=await save('amended-zero',packet(0));
  const absent=await save('absent',packet(null));
  const amend=(prior,day,path,reason='New source confirmed.')=>ws('correct-recheck','inspect',prior,day,'Verifier',path,'Updated count.',reason);
  const withdraw=(prior,day)=>ws('withdraw-recheck','inspect',prior,day,'Verifier','Source attribution disputed.');
  await assert.rejects(amend(plan,'2028-03-03',zero),/numeric filing/);
  const blank=(await ws('recheck','inspect',plan,'2028-03-03',absent,'No count.')).revision;
  await assert.rejects(withdraw(blank,'2028-03-03'),/numeric filing/);
  const first=(await ws('recheck','inspect',blank,'2028-03-03',five,'First numeric count.')).revision;
  const originalReport=await ws('report'), originalChecks=await ws('rechecks');
  assert.deepEqual([originalChecks.tasks[0].status,originalChecks.tasks[0].plan.history.at(-1).movement],['within-tolerance','closer']);
  const revisedForecast=(await ws('correct','slots',observed,'2028-03-04',zero,'Other count.','Correct the original forecast separately.')).revision;
  await ws('assign-miss','slots',revisedForecast,'2028-03-04','Editor','second','Ops','2028-03-05','Review new miss.','New decision basis.');
  const done2=(await ws('complete','second','Checked.')).revision;
  const plan2=(await ws('plan-recheck','second',done2,'2028-03-05','2028-03-06','Lead','Second investigation.')).revision;
  const other=(await ws('recheck','second',plan2,'2028-03-06',five,'Second investigation count.')).revision;
  const forecasts=await ws('reviews'), frozen=await ws('backup');
  for (const args of [
    ['correct-recheck','second',first,'2028-03-07','Verifier',zero,'New count.','Wrong task receipt.'],
    ['withdraw-recheck','inspect',other,'2028-03-07','Verifier','Wrong task receipt.'],
    ['correct-recheck','inspect',first,'2028-03-02','Verifier',zero,'New count.','Backdated.'],
    ['correct-recheck','inspect',first,'2028-03-04','Verifier',five,'New label.','Same input.'],
    ['correct-recheck','inspect',first,'2028-03-04','Verifier',await save('foreign',packet(4,'AUD')),'New count.','Wrong currency.'],
    ['withdraw-recheck','inspect',first,'2028-03-04','','Unnamed reviewer.'],
  ]) await assert.rejects(ws(...args));
  assert.deepEqual(await ws('backup'),frozen);

  const corrected=(await amend(first,'2028-03-07',zero)).revision;
  const nullReceipt=(await amend(corrected,'2028-03-08',absent)).revision;
  await assert.rejects(ws('recheck','inspect',nullReceipt,'2028-03-09',five,'Ordinary retry.'),/closed/);
  await assert.rejects(ws('recheck-missing','inspect',nullReceipt,'2028-03-09','Ordinary absence.'),/closed/);
  const gone=(await withdraw(nullReceipt,'2028-03-09')).revision;
  await assert.rejects(withdraw(gone,'2028-03-09'),/withdrawn/);
  await assert.rejects(amend(gone,'2028-03-08',five),/predates/);
  await assert.rejects(amend(first,'2028-03-10',five),/Stale/);
  await assert.rejects(ws('recheck-missing','inspect',gone,'2028-03-10','Ordinary absence.'),/closed/);
  await assert.rejects(ws('recheck-packet','inspect',gone),/No native recheck packet/);
  const reinstated=(await amend(gone,'2028-03-09',five,'Original source verified.')).revision;
  await Promise.all([rm(five),rm(zero),rm(absent)]);
  const summary=await ws('rechecks'), row=summary.tasks.find(r=>r.id==='inspect');
  assert.deepEqual(row.plan.history.slice(-4).map(h=>[h.kind,h.status,h.reading,h.movement]),[
    ['correction','outside-tolerance',0,'farther'],['correction','unavailable',null,null],
    ['withdrawal','withdrawn',undefined,undefined],['correction','within-tolerance',5,'closer'],
  ]);
  assert.deepEqual(row.plan.history.slice(-4).map(h=>h.supersedesRevision),[first,corrected,nullReceipt,gone]);
  assert(row.plan.history.slice(-4).every(h=>h.date==='2028-03-03' && h.originalReadingRevision===first && h.reviewer==='Verifier'));
  assert.deepEqual([row.basis.reading,row.basis.current,row.receipt],[3,false,reinstated]);
  assert.equal(summary.tasks.find(r=>r.id==='second').receipt,other);
  assert.deepEqual(await ws('reviews'),forecasts);
  assert.match(await ws('report'),/withdrawal filed 2028-03-09 by "Verifier"/);

  const backup=await ws('backup'), copy=join(parent,'recovered-amendments');
  await run(['restore',copy,await save('amended-backup',backup)]);
  for(const rev of [first,corrected,nullReceipt,gone,reinstated]) {
    const args=['rechecks',copy,String(rev)];
    assert.equal((await exec(process.execPath,[cli,...args])).stdout,JSON.stringify(await ws('rechecks',rev))+'\n');
  }
  assert.equal(await run(['report',copy,String(first)]),originalReport);
  assert.deepEqual(await run(['rechecks',copy,String(first)]),originalChecks);
  for(const [rev,value] of [[first,5],[corrected,0],[nullReceipt,null],[reinstated,5]]) {
    assert.deepEqual(await run(['recheck-packet',copy,'inspect',String(rev)]),packet(value));
  }
  assert.deepEqual(await run(['review-packet',copy,'slots',String(observed)]),packet(3));
  const tampered=structuredClone(backup.events);
  tampered[reinstated-1].priorRevision=corrected;
  const bad=join(parent,'bad-correction');
  await assert.rejects(run(['restore',bad,await save('broken-chain',{format:'decision-labs-workshop/v2',events:tampered})]),/Stale/);
  await assert.rejects(access(bad),{code:'ENOENT'});
});

test('a competing correction and withdrawal can commit only once',async t=>{
  const {dir,ws,save}=await fixture(t);
  const done=(await ws('complete','inspect','Checked.')).revision;
  const plan=(await ws('plan-recheck','inspect',done,'2028-03-01','2028-03-02','Lead','Measure.')).revision;
  const first=(await ws('recheck','inspect',plan,'2028-03-02',await save('first',packet(5)),'Shift count.')).revision;
  const args=[
    ['correct-recheck',dir,'inspect',String(first),'2028-03-03','Auditor',await save('new',packet(0)),'Source sheet.','Replace.'],
    ['withdraw-recheck',dir,'inspect',String(first),'2028-03-03','Auditor','Investigate.'],
  ];
  const results=await Promise.allSettled(args.map(a=>exec(process.execPath,[cli,...a])));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  const report=await ws('rechecks'), row=report.tasks[0];
  assert.equal(report.revision,first+1);
  assert.equal(row.plan.history.length,2);
  assert.equal(row.plan.history.at(-1).supersedesRevision,first);
  assert(['outside-tolerance','withdrawn'].includes(row.status));
});

test('reviewer inbox follows the latest unresolved recheck receipt across restore',async t=>{
  const {parent,dir,ws,save,observed}=await fixture(t);
  const done=await ws('complete','inspect','Updated.');
  const planned=await ws('plan-recheck','inspect',done.revision,'2028-02-28','2028-02-29','Reviewer','Measure headroom.');
  const day='2028-03-02';
  const inbox=(...args)=>ws('task-inbox',day,'Reviewer',...args);
  const expected={id:'inspect',forecastId:'slots',purpose:'Measure headroom.',due:'2028-02-29',
    status:'overdue',daysOverdue:2,receipt:planned.revision,readingStatus:'scheduled',nextCommand:'recheck'};
  assert.deepEqual((await inbox()).rechecks,[expected]);
  assert.deepEqual((await ws('task-inbox',day,'Operator')).rechecks,[]);
  assert.deepEqual((await inbox(done.revision)).rechecks,[]);
  assert.equal((await ws('task-inbox','2028-02-29','Reviewer')).rechecks[0].status,'due-today');
  const missing=await ws('recheck-missing','inspect',planned.revision,'2028-02-29','Count unavailable.');
  const before=await ws('backup');
  const result=JSON.parse((await exec(process.execPath,[cli,'task-inbox',dir,day,'Reviewer'])).stdout);
  assert.deepEqual(result.rechecks,[{...expected,receipt:missing.revision,readingStatus:'missing'}]);
  assert.deepEqual(await ws('backup'),before);
  const blank=await ws('recheck','inspect',missing.revision,day,await save('blank',packet(null)),'No capacity.');
  assert.deepEqual((await inbox()).rechecks,[{...expected,receipt:blank.revision,readingStatus:'unavailable'}]);
  const zero=await ws('recheck','inspect',blank.revision,day,await save('zero',packet(0)),'Zero.');
  assert.deepEqual((await inbox()).rechecks,[]);
  const amended=await ws('correct-recheck','inspect',zero.revision,'2028-03-03','Editor',
    await save('amended',packet(null)),'New source.','Capacity unknown.');
  assert.deepEqual((await inbox()).rechecks,[{...expected,receipt:amended.revision,readingStatus:'unavailable',
    nextCommand:'correct-recheck'}]);
  const gone=await ws('withdraw-recheck','inspect',amended.revision,'2028-03-03','Editor','Revisit count.');
  await ws('withdraw','slots',observed,'2028-03-04','Revisit forecast.');
  const pending=await inbox();
  assert.deepEqual(pending.rechecks,[{...expected,receipt:gone.revision,readingStatus:'withdrawn',
    nextCommand:'correct-recheck',supersededEvidence:{forecastId:'slots',observationRevision:observed,
      currentOutcomeRevision:pending.revision,status:'withdrawn'}}]);
  const copy=join(parent,'copy');
  await run(['restore',copy,await save('history',await ws('backup'))]);
  assert.deepEqual(await run(['task-inbox',copy,day,'Reviewer']),pending);
  assert.deepEqual(await inbox(missing.revision),result);
  await ws('correct-recheck','inspect',gone.revision,'2028-03-05','Editor',await save('new',packet(7)),'Fresh.','Recount.');
  assert.deepEqual((await inbox()).rechecks,[]);
});
