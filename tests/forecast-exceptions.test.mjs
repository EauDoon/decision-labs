import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { clonePreset, createPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { run } from '../scripts/workshop.mjs';

const cli = fileURLToPath(new URL('../scripts/workshop.mjs', import.meta.url));
const execute = promisify(execFile);
function packet(cost) {
  const scenario = clonePreset('balanced');
  scenario.participants[0].fixedMonthlyCost = cost;
  scenario.participants[0].capacity = 100000;
  return createPartnershipReviewPacket(scenario,'slack');
}
async function fixture(t) {
  const tmp = await mkdtemp(join(tmpdir(),'decision-exceptions-'));
  t.after(()=>rm(tmp,{recursive:true,force:true}));
  const dir = join(tmp,'journal');
  const ws = (cmd,...args)=>run([cmd,dir,...args.map(String)]);
  async function save(name, value) {
    const path = join(tmp,name+'.json');
    await writeFile(path,JSON.stringify(value));
    return path;
  }
  await ws('init','Which quote should we use?','Facilitator');
  await ws('import',await save('source',{format:'decision-labs-casebook/v1',entries:[{id:'quote',packet:packet(2000)}]}));
  await ws('option','low','Lower quote'); await ws('option','high','Higher quote');
  await ws('criterion','buffer',1,'Income over floor');
  await ws('rate','low','buffer',4,'Higher headroom','quote'); await ws('rate','high','buffer',1,'Less headroom','quote');
  for (const [id,metric,expected,tolerance] of [['cost','profit-slack',500,50],['cap','capacity-slack',4,1],['zero','capacity-slack',0,0]]) {
    await ws('forecast',id,'low','quote','platform',metric,expected,tolerance,'2027-03-01');
  }
  await ws('decide','low','Decision owner','Pick the lower quote.');
  const h = await ws('handoff','2027-03-01','cost','cap','zero');
  const source = packet(2300);
  const responses = {format:'decision-labs-review-responses/v1',handoffSha256:h.sha256,
    responses:h.items.map(item=>({id:item.id,kind:'observe',date:'2027-03-02',source:'Synthetic cost sheet',packet:source}))};
  const receipt = await ws('intake-apply',await save('handoff',h),await save('responses',responses));
  return {dir,tmp,ws,save,source,obs:receipt.revision};
}

test('miss dispositions bind forecast plus native revision, create actual tasks and survive amendments, completion and restore', async t=>{
  const {tmp,ws,save,source,obs} = await fixture(t);
  const before = await ws('exceptions');
  assert.deepEqual(before.cases.map(x=>[x.id,x.observationRevision,x.reading,x.delta]),[['cost',obs,200,-300],['cap',obs,0,-4]]);
  assert.deepEqual((await ws('exceptions',obs-1)).cases,[]);
  await ws('task','used','Procurement','2027-03-06','An unrelated commitment.');
  const original = await ws('backup');
  for (const args of [
    ['accept-miss','zero',obs,'2027-03-02','Reviewer','Zero was on target.'],
    ['accept-miss','cost',obs-1,'2027-03-02','Reviewer','Stale.'],
    ['accept-miss','cost',obs,'2027-03-01','Reviewer','Before the evidence filing.'],
    ['assign-miss','cost',obs,'2027-03-02','Reviewer','used','Owner','2027-03-05','Trace cost.','Investigate.'],
    ['assign-miss','cost',obs,'2027-03-02','Reviewer','early','Owner','2027-03-01','Trace cost.','Investigate.'],
  ]) await assert.rejects(ws(...args));
  assert.deepEqual(await ws('backup'),original);

  await ws('accept-miss','cap',obs,'2027-03-02','Lead','Accept the reported capacity exception.');
  const assigned = await ws('assign-miss','cost',obs,'2027-03-03','Lead','invoice','Analyst','2027-03-06','Check the cost sheet.','The miss exceeds the agreed tolerance.');
  const asFiled = await ws('exceptions');
  const historicalReport = await ws('report');
  assert.deepEqual(asFiled.summary,{currentMisses:2,unreviewed:0,accepted:1,assigned:1,openTasks:1,completedTasks:0,superseded:0});
  assert.deepEqual(asFiled.dispositions[1].task,{id:'invoice',owner:'Analyst',due:'2027-03-06',text:'Check the cost sheet.',round:1,completion:null});
  assert.equal(asFiled.dispositions[1].basis.inputSha256,asFiled.cases[0].inputSha256);
  assert.deepEqual(await ws('review-packet','cost',obs),source);
  await assert.rejects(ws('accept-miss','cost',obs,'2027-03-03','Other','Duplicate.'),/already has/);
  await ws('reopen','The next decision uses a new budget.');
  const corrected = await ws('correct','cost',obs,'2027-03-04',await save('revision',packet(2065)),'Updated sheet','A fixed cost was overstated.');
  const next = await ws('exceptions');
  assert.equal(next.cases[0].reading,435);
  assert.equal(next.cases[0].dispositionRevision,null);
  assert.equal(next.dispositions[1].basis.reading,200);
  assert.equal(next.dispositions[1].basisCurrent,false);
  assert.equal(next.summary.openTasks,1);
  await assert.rejects(ws('accept-miss','cost',corrected.revision,'2027-03-03','Reviewer','Before the correction.'),/predates/);
  const gone = await ws('withdraw','cost',corrected.revision,'2027-03-05','Attribution disputed.');
  assert.equal((await ws('exceptions')).cases.some(x=>x.id==='cost'),false);
  await ws('complete','invoice','Matched the invoice to the original evidence.');
  const reinstated = await ws('correct','cost',gone.revision,'2027-03-06',await save('original',source),'Checked invoice','Original quote was correctly attributed.');
  assert.equal((await ws('exceptions')).cases[0].dispositionRevision,null);
  await ws('assign-miss','cost',reinstated.revision,'2027-03-06','Lead','new-invoice','QA','2027-03-06','Verify allocation.','A new filing needs separate review.');
  const latest = await ws('exceptions');
  assert.equal(latest.dispositions.at(-1).task.round,1);
  assert.equal(latest.summary.openTasks,1);
  assert.equal(latest.summary.completedTasks,1);
  assert.deepEqual(await ws('exceptions',assigned.revision),asFiled);
  assert.equal(await ws('report',assigned.revision),historicalReport);
  assert.match(historicalReport,/Forecast miss dispositions/);
  assert.deepEqual(await ws('exceptions',obs),before);

  const copy = join(tmp,'restored');
  await run(['restore',copy,await save('backup',await ws('backup'))]);
  const {stdout} = await execute(process.execPath,[cli,'exceptions',copy,String(assigned.revision)]);
  assert.deepEqual(JSON.parse(stdout),asFiled);
  assert.deepEqual(await run(['exceptions',copy]),latest);
  assert.deepEqual(await run(['review-packet',copy,'cost',String(obs)]),source);
  const events = (await ws('backup')).events;
  events[assigned.revision-1].id = 'zero';
  await assert.rejects(run(['restore',join(tmp,'bad'),await save('invalid',{format:'decision-labs-workshop/v2',events})]),/outside-tolerance/);
});

test('concurrent reviewers create one disposition and at most its linked task', async t=>{
  const {dir,ws,obs} = await fixture(t);
  const commands = [
    ['accept-miss',dir,'cap',String(obs),'2027-03-02','A','Accept the miss.'],
    ['assign-miss',dir,'cap',String(obs),'2027-03-02','B','audit','Analyst','2027-03-04','Audit the quantity.','Investigate the miss.'],
  ];
  const results=await Promise.allSettled(commands.map(args=>execute(process.execPath,[cli,...args])));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  const state=await ws('status'), projection=await ws('exceptions');
  assert.equal(state.revision,obs+1);
  assert.equal(projection.dispositions.length,1);
  const winner=projection.dispositions[0];
  assert.equal(state.tasks.length,winner.kind==='assign'?1:0);
  assert.equal(projection.cases.find(c=>c.id==='cost').dispositionRevision,null);
  assert.equal(projection.cases.find(c=>c.id==='cap').dispositionRevision,obs+1);
});

test('handoff plan isolates later filings and splits requests by owner and batch limit',async t=>{
  const {dir,ws,save,tmp}=await fixture(t);
  const day='2027-03-01';
  // All three first-round results were filed on March 2.
  await ws('reopen','Review another forecast set.');
  const ids=Array.from({length:17},(_,i)=>'check-'+String(i+1).padStart(2,'0'));
  for (const id of [...ids].reverse()) {
    await ws('forecast',id,'low','quote','platform','capacity-slack',4,1,day);
  }
  await ws('forecast','upcoming','low','quote','platform','capacity-slack',4,1,'2027-03-05');
  await ws('decide','low','Second owner','Review capacity.');
  await ws('outcome','The next review has been recorded.');
  await ws('reopen','Review the final shift.');
  await ws('forecast','last','low','quote','platform','capacity-slack',4,1,day);
  await ws('decide','low','Third owner','Review the last shift separately.');
  const before=await ws('backup');
  const plan=JSON.parse((await execute(process.execPath,[cli,'handoff-plan',dir,day])).stdout);
  assert.equal(plan.revision,before.revision);
  assert.deepEqual(plan.batches,[
    {owner:'Second owner',ids:ids.slice(0,16)},
    {owner:'Second owner',ids:ids.slice(16)},
    {owner:'Third owner',ids:['last']},
  ]);
  assert.deepEqual(plan.laterFilings.map(row=>row.id),['cap','cost','zero']);
  assert.deepEqual((await ws('handoff-plan','2027-03-02')).laterFilings,[]);
  await assert.rejects(ws('handoff',day,...ids),/1 to 16/);
  await assert.rejects(ws('handoff',day,'cost'),/Later filings/);
  await assert.rejects(ws('handoff-plan','2027-02-29'),/date/);
  for (const batch of plan.batches) {
    const h=await ws('handoff',day,...batch.ids);
    assert.deepEqual(h.items.map(row=>row.id),batch.ids);
    assert.ok(h.items.every(row=>row.owner===batch.owner));
  }
  assert.deepEqual(await ws('backup'),before);
  const copy=join(tmp,'planned');
  await run(['restore',copy,await save('before',before)]);
  assert.deepEqual(await run(['handoff-plan',copy,day]),plan);
  const h=await ws('handoff',day,'last');
  const sheet={format:'decision-labs-review-responses/v1',handoffSha256:h.sha256,
    responses:[{id:'last',kind:'observe',date:day,source:'Shift record',packet:packet(2000)}]};
  await ws('intake-apply',await save('last',h),await save('sheet',sheet));
  assert.deepEqual((await ws('handoff-plan',day)).batches,plan.batches.slice(0,2));
  await assert.rejects(run(['--expect',String(before.revision),'handoff-plan',dir,day]),/conflict/);
});

test('amended misses compare the last disposition and separate concurrent investigations', async t=>{
  const {ws,obs,save}=await fixture(t);
  await ws('assign-miss','cost',obs,'2027-03-04','Lead','invoice','Analyst','2027-03-08','Trace cost.','Review the invoice.');
  await ws('assign-miss','cap',obs,'2027-03-04','Lead','capacity','QA','2027-03-08','Trace quantity.','Review capacity.');
  const next=await ws('correct','cost',obs,'2027-03-05',await save('cost',packet(1600)),'New quote','Adjustment applied.');
  const amended=await ws('exceptions');
  assert.deepEqual(amended.reopenedMisses.map(r=>[r.id,r.priorReading,r.movement,r.changedSide]),
    [['cost',200,'farther',true]]);
  assert.deepEqual(amended.overlappingInvestigations,[]);
  await ws('assign-miss','cost',next.revision,'2027-03-05','Lead','credit','Buyer','2027-03-09','Verify credit.','New cost.');
  const assigned=await ws('exceptions');
  assert.deepEqual(assigned.reopenedMisses,[]);
  assert.deepEqual(assigned.overlappingInvestigations.map(g=>[g.id,g.tasks.map(t=>t.id)]),
    [['cost',['invoice','credit']]]);
  await ws('complete','invoice','Review complete.');
  assert.deepEqual((await ws('exceptions')).overlappingInvestigations,[]);
  assert.deepEqual(await ws('exceptions',next.revision),amended);
});
