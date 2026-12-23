import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';
import { clonePreset, createPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { run } from '../scripts/workshop.mjs';

const cli = fileURLToPath(new URL('../scripts/workshop.mjs',import.meta.url));
const execute = promisify(execFile);
async function fixture(t) {
  const tmp = await mkdtemp(join(tmpdir(),'task-board-'));
  t.after(()=>rm(tmp,{force:true,recursive:true}));
  const dir = join(tmp,'journal');
  const ws = (command,...args) => run([command,dir,...args.map(String)]);
  async function file(name,value) {
    const path = join(tmp,name + '.json');
    await writeFile(path,JSON.stringify(value));
    return path;
  }
  const scenario = clonePreset('balanced');
  scenario.participants[0].capacity = 100000;
  const packet = createPartnershipReviewPacket(scenario,'slack');
  await ws('init','Which capacity plan?','Facilitator');
  await ws('import',await file('book',{format:'decision-labs-casebook/v1',entries:[{id:'base',packet}]}));
  await ws('option','a','Plan A'); await ws('option','b','Plan B');
  await ws('criterion','headroom',1,'Headroom');
  await ws('rate','a','headroom',4,'Coverage','base'); await ws('rate','b','headroom',2,'Coverage','base');
  await ws('forecast','capacity','a','base','platform','capacity-slack',5,0,'2028-02-28');
  await ws('decide','a','Owner','More coverage.');
  const observation = await ws('observe','capacity','2028-02-28',await file('native',packet),'Simulated reading');
  const creation = await ws('assign-miss','capacity',observation.revision,'2028-02-28','Reviewer','audit',
    'Analyst','2028-02-29','Inspect the simulated reservation.','The native reading was zero.');
  return {tmp,dir,ws,file,observation:observation.revision,creation:creation.revision,packet};
}

test('binding terms change only on acceptance and both tasks and native evidence recover at each cutoff',async t => {
  const {tmp,ws,file,observation,creation,packet} = await fixture(t);
  const day = '2028-03-01';
  const historical = await ws('report');
  async function row(at) {
    const board = at === undefined ? await ws('task-board',day) : await ws('task-board',day,at);
    return board.tasks.find(task=>task.id === 'audit');
  }
  const created = await row();
  assert.equal(Object.hasOwn(await ws('status'),'taskHistory'),false);
  assert.deepEqual(created.source,{forecastId:'capacity',observationRevision:observation,dispositionRevision:creation});
  assert.deepEqual([created.taskRevision,created.status,created.daysOverdue],[creation,'overdue',1]);
  await ws('task','ordinary','Lead','2028-03-01','Plan the next round.');
  await ws('reopen','Carry the investigation forward.');
  const offer = await ws('offer-task','audit',creation,'2028-02-28','Analyst','Billing','2028-03-01','Validate the invoice.');
  const pending = await row();
  assert.equal(pending.pendingOffer.revision,offer.revision);
  assert.equal(pending.taskRevision,offer.revision);
  assert.equal(pending.owner,'Analyst');
  const board = await ws('task-board',day);
  assert.deepEqual(board.summary,{overdue:1,dueToday:1,upcoming:0,completed:0,pendingOffers:1});
  assert.equal(board.tasks[1].history[0].date,null);
  assert.equal(board.tasks[1].source,null);
  const original = await ws('backup');
  for (const args of [
    ['answer-task','ordinary',offer.revision,day,'Billing','accept','Wrong task.'],
    ['answer-task','audit',creation,day,'Billing','accept','Stale.'],
    ['answer-task','audit',offer.revision,'2028-02-27','Billing','accept','Backdated.'],
    ['answer-task','audit',offer.revision,day,'Stranger','accept','Wrong person.'],
    ['answer-task','audit',offer.revision,day,'Billing','later','Unknown answer.'],
    ['cancel-offer','audit',offer.revision,day,'Billing','Wrong owner.'],
    ['offer-task','audit',offer.revision,day,'Analyst','Other',day,'Already pending.'],
    ['task-board','2027-02-29'],['task-board',day,0],
  ]) await assert.rejects(ws(...args));
  assert.deepEqual(await ws('backup'),original);
  const declined = await ws('answer-task','audit',offer.revision,day,'Billing','decline','Off shift.');
  assert.equal((await row()).owner,'Analyst');
  const beforeReoffer = await ws('backup');
  for (const args of [
    [creation,day,'Analyst','Bob',day,'Stale.'],
    [declined.revision,'2028-02-29','Analyst','Bob',day,'Before decline.'],
    [declined.revision,day,'Billing','Bob',day,'Wrong incumbent.'],
    [declined.revision,day,'Analyst','Analyst',day,'Same owner.'],
    [declined.revision,day,'Analyst',' Bob',day,'Ambiguous whitespace.'],
    [declined.revision,day,'Analyst','Bob','2028-02-29','Deadline before offer.'],
  ]) await assert.rejects(ws('offer-task','audit',...args));
  assert.deepEqual(await ws('backup'),beforeReoffer);
  const offered = await ws('offer-task','audit',declined.revision,day,'Analyst','Controller','2028-03-02','Invoice coverage.');
  const changed = await ws('answer-task','audit',offered.revision,'2028-03-04','Controller','accept','Taking the overdue invoice.');
  const active = (await ws('task-board','2028-03-04')).tasks.find(t=>t.id==='audit');
  assert.deepEqual([active.owner,active.due,active.daysOverdue,active.round],['Controller','2028-03-02',2,1]);
  assert.deepEqual(active.original,{owner:'Analyst',due:'2028-02-29'});
  assert.equal((await ws('exceptions')).dispositions[0].task.owner,'Controller');
  const finalOffer = await ws('offer-task','audit',changed.revision,'2028-03-04','Controller','Legal','2028-03-07','Overlapping shift.');
  const closed = await ws('complete','audit','Invoice matched.');
  const final = await row();
  assert.deepEqual([final.owner,final.status,final.daysOverdue,final.pendingOffer],['Controller','completed',null,null]);
  assert.equal(final.history.at(-1).closedOfferRevision,finalOffer.revision);
  assert.deepEqual(final.history.map(h=>h.kind),['created','offered','declined','offered','accepted','offered','completed']);
  await assert.rejects(ws('answer-task','audit',finalOffer.revision,'2028-03-07','Legal','accept','Too late.'),/completed/);
  const report = await ws('report');
  assert.match(report,/Task transfers/);
  assert.match(report,/accepted offer [0-9]+ \| "Controller"/);
  assert.match(report,/completion closed pending offer/);
  const backup = await ws('backup');
  assert.equal(backup.revision,closed.revision);
  const copy=join(tmp,'restored');
  await run(['restore',copy,await file('backup',backup)]);
  for (let rev=1; rev<=backup.revision; rev++) {
    assert.deepEqual(await ws('task-board',day,rev),await run(['task-board',copy,day,String(rev)]));
  }
  assert.equal(await run(['report',copy,String(creation)]),historical);
  assert.deepEqual(await run(['review-packet',copy,'capacity',String(observation)]),packet);
  const invalid=structuredClone(backup.events);
  invalid[changed.revision-1].to='Wrong recipient';
  const bad=join(tmp,'invalid');
  await assert.rejects(run(['restore',bad,await file('tamper',{format:'decision-labs-workshop/v2',events:invalid})]),/recipient/);
  await assert.rejects(access(bad),{code:'ENOENT'});
});

test('owner cancellation unlocks the task and opposing replies cannot both claim one pending offer',async t=>{
  const {dir,ws,creation}=await fixture(t);
  const offer=(rev,to)=>ws('offer-task','audit',rev,'2028-03-01','Analyst',to,'2028-03-05','Schedule coverage.');
  const typo=await offer(creation,'Billiing');
  const cancelled=await ws('cancel-offer','audit',typo.revision,'2028-03-01','Analyst','Misspelled the recipient.');
  const task=(await ws('task-board','2028-03-01')).tasks[0];
  assert.equal(task.pendingOffer,null);
  assert.deepEqual([task.owner,task.due,task.history.at(-1).kind,task.history.at(-1).offerRevision],
    ['Analyst','2028-02-29','cancelled',typo.revision]);
  await assert.rejects(ws('answer-task','audit',typo.revision,'2028-03-01','Billiing','accept','Obsolete offer.'));
  const current=await offer(cancelled.revision,'Billing');
  const results=await Promise.allSettled(['accept','decline'].map(answer=>
    execute(process.execPath,[cli,'answer-task',dir,'audit',String(current.revision),'2028-03-02','Billing',answer,'Shift reply.'])));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  const board=await ws('task-board','2028-03-02'), row=board.tasks[0];
  assert.equal(board.revision,current.revision+1);
  assert.equal(row.pendingOffer,null);
  const accepted=row.history.at(-1).kind==='accepted';
  assert.deepEqual([row.owner,row.due],accepted?['Billing','2028-03-05']:['Analyst','2028-02-29']);
});

test('recipient inbox orders by proposed deadlines and keeps accepted work separate', async t => {
  const {ws,creation,dir} = await fixture(t);
  const day = '2028-03-02';
  const recipient = 'Night shift';
  const late = await ws('task','late','Lead','2028-03-31','Proposed earlier.');
  await ws('task','owned',recipient,'2028-03-01','Current responsibility.');
  await ws('task','other','Lead','2028-03-01','Separate.');
  await ws('offer-task','audit',creation,'2028-02-28','Analyst',recipient,'2028-03-04','Extend.');
  const offer = await ws('offer-task','late',late.revision,'2028-02-28','Lead',recipient,'2028-02-29','Expedite.');
  const before = await ws('backup');
  const result = JSON.parse((await execute(process.execPath,[cli,'task-inbox',dir,day,recipient])).stdout);
  assert.deepEqual(result.owned.map(task=>task.id),['owned']);
  assert.deepEqual(result.incoming.map(task=>[task.id,task.status,task.daysOverdue]),
    [['late','overdue',2],['audit','upcoming',0]]);
  assert.deepEqual(result.incoming.map(t=>[t.currentStatus,t.currentDaysOverdue,t.deadlineChange,t.deadlineShiftDays]),
    [['upcoming',0,'acceleration',-31],['overdue',2,'extension',4]]);
  assert.equal(result.incoming[0].currentDue,'2028-03-31');
  assert.equal(result.incoming[0].offerRevision,offer.revision);
  assert.equal((await ws('task-inbox',day,'Lead')).owned[1].offeredTo,recipient);
  assert.deepEqual(await ws('backup'),before);
  await assert.rejects(ws('task-inbox',day,' '), /owner or recipient/);
  await assert.rejects(ws('task-inbox','2027-02-29',recipient), /calendar/);
  await ws('answer-task','late',offer.revision,day,recipient,'accept','Confirmed.');
  assert.deepEqual((await ws('task-inbox',day,recipient)).incoming.map(row=>row.id),['audit']);
  assert.deepEqual((await ws('task-inbox',day,recipient)).owned.map(row=>row.id),['late','owned']);
  await ws('complete','late','Done.');
  assert.deepEqual((await ws('task-inbox',day,recipient)).owned.map(row=>row.id),['owned']);
  assert.deepEqual(await ws('task-inbox',day,recipient,offer.revision),result);
});

test('the offering owner can track earlier proposed deadlines without moving the commitment', async t => {
  const {ws,creation,dir} = await fixture(t);
  const day = '2028-03-02';
  const later = await ws('task','later','Analyst','2028-03-31','Inspect a second sample.');
  await ws('offer-task','audit',creation,'2028-02-28','Analyst','Day shift','2028-03-04','Extend.');
  const offer = await ws('offer-task','later',later.revision,'2028-02-28','Analyst','Night shift','2028-02-29','Expedite.');
  const before = await ws('backup');
  const result = JSON.parse((await execute(process.execPath,[cli,'task-inbox',dir,day,'Analyst'])).stdout);
  assert.deepEqual(result.owned.map(row=>[row.id,row.status]),[['audit','overdue'],['later','upcoming']]);
  assert.deepEqual(result.outgoing.map(row=>[row.id,row.to,row.proposedDue,row.status,row.daysOverdue]),
    [['later','Night shift','2028-02-29','overdue',2],['audit','Day shift','2028-03-04','upcoming',0]]);
  assert.equal(result.outgoing[0].offerRevision,offer.revision);
  assert.deepEqual(result.outgoing.map(t=>[t.currentStatus,t.deadlineShiftDays]),[['upcoming',-31],['overdue',4]]);
  assert.equal(result.outgoing[0].currentDue,'2028-03-31');
  assert.equal(result.outgoing[0].reason,'Expedite.');
  assert.deepEqual((await ws('task-inbox',day,'Night shift')).outgoing,[]);
  assert.deepEqual(await ws('backup'),before);
  await ws('cancel-offer','later',offer.revision,day,'Analyst','Keep this assignment.');
  const current = await ws('task-inbox',day,'Analyst');
  assert.deepEqual(current.outgoing.map(row=>row.id),['audit']);
  assert.equal(current.owned[1].offeredTo,null);
  assert.deepEqual(await ws('task-inbox',day,'Analyst',offer.revision),result);
});

test('matching due dates preserve the binding deadline on a pending offer', async t => {
  const {ws,creation} = await fixture(t);
  await ws('offer-task','audit',creation,'2028-02-28','Analyst','Billing','2028-02-29','Handoff.');
  const [offer] = (await ws('task-inbox','2028-02-29','Billing')).incoming;
  assert.deepEqual([offer.deadlineShiftDays,offer.deadlineChange,offer.currentStatus],[0,'unchanged','due-today']);
});

test('a withdrawn basis stays visible to both sides of a pending handoff', async t => {
  const {ws,observation,creation} = await fixture(t);
  const day = '2028-03-02';
  const offer = await ws('offer-task','audit',creation,'2028-02-28','Analyst','Billing','2028-03-04','Review.');
  await ws('task','ordinary','Billing',day,'Separate work.');
  const withdrawal = await ws('withdraw','capacity',observation,'2028-03-01','Reading withdrawn.');
  const before = await ws('backup');
  const warning = {forecastId:'capacity',observationRevision:observation,
    currentOutcomeRevision:withdrawal.revision,status:'withdrawn'};
  const recipient = await ws('task-inbox',day,'Billing');
  assert.deepEqual(recipient.incoming[0].supersededEvidence,warning);
  assert.deepEqual((await ws('task-inbox',day,'Analyst')).outgoing[0].supersededEvidence,warning);
  assert.deepEqual((await ws('task-inbox',day,'Analyst')).owned[0].supersededEvidence,warning);
  assert.equal(recipient.owned[0].supersededEvidence,undefined);
  assert.equal((await ws('task-inbox',day,'Billing',offer.revision)).incoming[0].supersededEvidence,undefined);
  assert.deepEqual(await ws('backup'),before);
  await ws('answer-task','audit',offer.revision,day,'Billing','accept','Review the withdrawal.');
  assert.deepEqual((await ws('task-inbox',day,'Billing')).owned.find(t=>t.id==='audit').supersededEvidence,warning);
});

test('deadline load projects pending transfers without moving binding work or losing rechecks',async t=>{
  const {ws,dir,packet,file} = await fixture(t);
  const day = '2028-03-02', due = '2028-03-01';
  const closed = await ws('complete','audit','Recorded.');
  const plan = await ws('plan-recheck','audit',closed.revision,'2028-02-28',due,'Reviewer','Check correction.');
  await ws('task','update','Reviewer',due,'Prepare update.');
  const task = await ws('task','review','Analyst',day,'Review open decisions.');
  const offer = await ws('offer-task','review',task.revision,'2028-02-29','Analyst','Reviewer',due,'Coordinate.');
  const before = await ws('backup');
  const result = JSON.parse((await execute(process.execPath,[cli,'task-load',dir,day])).stdout);
  assert.deepEqual(result.deadlines,[
    {owner:'Reviewer',due,status:'overdue',daysOverdue:1,tasks:['update'],rechecks:['audit'],
      incoming:['review'],outgoing:[],current:2,ifAllAccepted:3},
    {owner:'Analyst',due:day,status:'due-today',daysOverdue:0,tasks:['review'],rechecks:[],
      incoming:[],outgoing:['review'],current:1,ifAllAccepted:0},
  ]);
  assert.deepEqual(await ws('backup'),before);
  await ws('answer-task','review',offer.revision,day,'Reviewer','decline','Already booked.');
  const actual = await ws('task-load',day);
  assert.deepEqual(actual.deadlines.map(d=>[d.current,d.ifAllAccepted]),[[2,2],[1,1]]);
  await ws('recheck','audit',plan.revision,day,await file('second',packet),'Second reading.');
  assert.deepEqual((await ws('task-load',day)).deadlines.map(d=>d.current),[1,1]);
  assert.deepEqual(await ws('task-load',day,offer.revision),result);
  await assert.rejects(ws('task-load','2027-02-29'),/calendar date/);
  assert.deepEqual((await ws('task-load',day,1)).deadlines,[]);
});

test('preview just the selected offer revisions and compare with an actual acceptance',async t=>{
  const {ws,dir,creation} = await fixture(t);
  const day='2028-03-02', next='2028-03-05';
  const extra=await ws('task','late','Analyst',day,'Check another sample.');
  const a=await ws('offer-task','audit',creation,day,'Analyst','Reviewer',next,'Move review.');
  const b=await ws('offer-task','late',extra.revision,day,'Analyst','Reviewer',next,'Move second review.');
  const before=await ws('backup');
  const preview=async (...ids)=>ws('task-preview',day,...ids);
  const first=JSON.parse((await execute(process.execPath,[cli,'task-preview',dir,day,String(a.revision)])).stdout);
  assert.deepEqual(first.deadlines.map(row=>[row.owner,row.due,row.current,row.projected]),
    [['Analyst','2028-02-29',1,0],['Analyst',day,1,1],['Reviewer',next,0,1]]);
  assert.deepEqual(first.offers,[{id:'audit',revision:a.revision}]);
  assert.deepEqual((await preview(b.revision,a.revision)).deadlines.map(row=>row.projected),[0,0,2]);
  await assert.rejects(preview(a.revision,a.revision),/distinct/);
  await assert.rejects(preview(b.revision,creation),/pending/);
  await assert.rejects(preview(),/offer/);
  await assert.rejects(preview('1.1'),/whole number/);
  assert.deepEqual(await ws('backup'),before);
  await ws('answer-task','audit',a.revision,day,'Reviewer','accept','Confirmed.');
  const actual=await ws('task-load',day);
  assert.deepEqual(first.deadlines.filter(row=>row.projected).map(row=>[row.owner,row.due,row.projected]),
    actual.deadlines.map(row=>[row.owner,row.due,row.current]));
  await assert.rejects(preview(a.revision,b.revision),/pending/);
  await ws('cancel-offer','late',b.revision,day,'Analyst','No longer required.');
  await assert.rejects(preview(b.revision),/pending/);
});

test('capacity separates new, existing and relieved conflicts without accepting an offer',async t => {
  const {ws,creation}=await fixture(t);
  const day='2028-03-01';
  await ws('task','other','Billing',day,'Prepare statement.');
  const offer=await ws('offer-task','audit',creation,day,'Analyst','Billing',day,'Review together.');
  const backup=await ws('backup');
  const capacity=(limit,...ids)=>ws('task-capacity',day,limit,...ids);
  const {conflicts}=await capacity(1,offer.revision);
  assert.deepEqual(conflicts.map(c=>[c.owner,c.before,c.after,c.change]),[['Billing',0,1,1]]);
  assert.deepEqual(conflicts[0].receiving,['audit']);
  assert.deepEqual((await capacity(2,offer.revision)).conflicts,[]);
  assert.deepEqual((await capacity(0,offer.revision)).conflicts.map(c=>[c.owner,c.before,c.after]),
    [['Analyst',1,0],['Billing',1,2]]);
  for (const args of [[1,creation],[1,offer.revision,offer.revision],[-1,offer.revision],[1]]) {
    await assert.rejects(capacity(...args));
  }
  assert.deepEqual(await ws('backup'),backup);
});

test('task diff replays a cutoff including transfers, completion and a task created inside it',async t => {
  const {ws,creation}=await fixture(t);
  const day='2028-03-01';
  const offer=await ws('offer-task','audit',creation,day,'Analyst','Billing',day,'Review together.');
  const accepted=await ws('answer-task','audit',offer.revision,day,'Billing','accept','Taking it.');
  await ws('complete','audit','Checked.');
  await ws('task','other','Billing',day,'Prepare statement.');
  const diff=(...args)=>ws('task-diff',day,...args);
  const before=await ws('backup');
  const [pending]=(await diff(creation,offer.revision)).changes;
  assert.equal(pending.after.owner,'Analyst');
  assert.equal(pending.after.offerRevision,offer.revision);
  const [active]=(await diff(offer.revision,accepted.revision)).changes;
  assert.deepEqual([active.after.owner,active.after.due,active.after.offerRevision],['Billing',day,null]);
  const all=(await diff(creation)).changes;
  assert.equal(all.find(c=>c.id==='other').before,null);
  assert.deepEqual(all.find(c=>c.id==='audit').events.map(e=>e.kind),['offered','accepted','completed']);
  assert.deepEqual((await diff(creation,creation)).changes,[]);
  for (const args of [[offer.revision,creation],[0],[creation,999]]) await assert.rejects(diff(...args));
  assert.deepEqual(await ws('backup'),before);
});
