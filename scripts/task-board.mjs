import { validReviewDay } from './outcome-review.mjs';

function insist(value, message) {
  if (!value) throw new Error(message);
}

export function startTaskHistory(state, task, revision, date) {
  state.taskHistory.push({id:task.id, kind:'created', revision, date, owner:task.owner, due:task.due});
}

function latest(state, id) {
  return state.taskHistory.findLast(entry => entry.id === id);
}

export function recordTaskTransfer(state, task, event, revision) {
  const last = latest(state,task.id);
  insist(task.completion === null, 'Commitment already completed.');
  insist(last.revision === event.priorRevision, 'Task revision conflict. Review the current task.');
  insist(last.date === null || event.date >= last.date, 'Transfer predates the latest dated task entry.');
  const entry = {id:task.id, revision, date:event.date, reason:event.reason};
  if (event.type === 'offer-task') {
    insist(last.kind !== 'offered', 'This task already has a pending offer.');
    insist(event.from === task.owner, 'Offer must name the current task owner.');
    insist(event.to === event.to.trim() && event.to !== task.owner.trim(), 'Name a distinct recipient without outer whitespace.');
    insist(event.due >= event.date, 'Offered due date precedes the offer.');
    state.taskHistory.push({...entry, kind:'offered', from:event.from, to:event.to, due:event.due, priorRevision:last.revision});
  } else {
    insist(last.kind === 'offered', 'No pending offer at that task revision.');
    if (event.type === 'cancel-offer') {
      insist(event.from === last.from, 'Cancellation must name the offering owner.');
      state.taskHistory.push({...entry, kind:'cancelled', from:event.from, offerRevision:last.revision});
      return;
    }
    insist(event.to === last.to, 'Reply must name the offered recipient.');
    insist(['accept','decline'].includes(event.answer), 'Reply must be accept or decline.');
    if (event.answer === 'accept') {
      task.owner = last.to;
      task.due = last.due;
    }
    state.taskHistory.push({...entry, kind:event.answer === 'accept' ? 'accepted' : 'declined',
      to:event.to, offerRevision:last.revision});
  }
}

export function finishTaskHistory(state, task, revision) {
  const last = latest(state,task.id);
  state.taskHistory.push({id:task.id, kind:'completed', revision, date:null, note:task.completion,
    closedOfferRevision:last.kind === 'offered' ? last.revision : null});
}

const order = ['overdue','due-today','upcoming','completed'];
const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;

function daysBetween(from, to) {
  return (Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000;
}

function deadline(day, due) {
  const days = daysBetween(due, day);
  return {status:days > 0 ? 'overdue' : days === 0 ? 'due-today' : 'upcoming', daysOverdue:Math.max(0,days)};
}

export function taskBoard(state, revision, day) {
  insist(validReviewDay(day), 'Invalid task board calendar date.');
  const tasks = state.tasks.map(task => {
    const history = state.taskHistory.filter(entry => entry.id === task.id).map(({id,...entry}) => entry);
    const created = history[0], last = history.at(-1);
    const linked = state.dispositions.find(d => d.taskId === task.id);
    const source = linked ? {forecastId:linked.id, observationRevision:linked.observationRevision,
      dispositionRevision:linked.revision} : null;
    const timing = task.completion === null ? deadline(day, task.due) : {status:'completed',daysOverdue:null};
    return {...task, taskRevision:last.revision, original:{owner:created.owner,due:created.due}, source,
      ...timing,
      pendingOffer:last.kind === 'offered' ? last : null, history};
  }).sort((a,b) => order.indexOf(a.status) - order.indexOf(b.status) || cmp(a.due,b.due) || cmp(a.id,b.id));
  const summary = {overdue:0,dueToday:0,upcoming:0,completed:0,pendingOffers:0};
  for (const task of tasks) {
    summary[task.status === 'due-today' ? 'dueToday' : task.status]++;
    if (task.pendingOffer) summary.pendingOffers++;
  }
  return {format:'decision-labs-task-board/v1', revision, day, summary, tasks};
}

function pendingRecheck(plan) {
  return ['scheduled','missing','unavailable','withdrawn'].includes(plan.status);
}

// An offer has its own proposed due date, but only acceptance changes ownership.
export function taskInbox(state, revision, day, owner) {
  insist(owner.trim(), 'Name an owner or recipient.');
  const {tasks} = taskBoard(state, revision, day);
  const owned = [], incoming = [], outgoing = [];
  const forecasts = new Map(state.forecasts.map(f => [f.id,f]));
  function warningFor({forecastId,observationRevision} = {}) {
    const forecast = forecasts.get(forecastId);
    return forecast && forecast.currentOutcomeRevision !== observationRevision
      ? {supersededEvidence:{forecastId,observationRevision,
          currentOutcomeRevision:forecast.currentOutcomeRevision,status:forecast.status}} : {};
  }
  for (const task of tasks) {
    if (task.status === 'completed') continue;
    const {id, text, due, status, daysOverdue, taskRevision, pendingOffer} = task;
    const warning = warningFor(task.source ?? undefined);
    if (task.owner === owner) {
      owned.push({id, text, due, status, daysOverdue, taskRevision, offeredTo:pendingOffer?.to ?? null, ...warning});
    }
    if (pendingOffer && (task.owner === owner || pendingOffer.to === owner)) {
      const deadlineShiftDays = daysBetween(due,pendingOffer.due);
      const offer = {id, text, currentDue:due, offeredOn:pendingOffer.date,
        currentStatus:status, currentDaysOverdue:daysOverdue, deadlineShiftDays,
        deadlineChange:deadlineShiftDays > 0 ? 'extension' : deadlineShiftDays < 0 ? 'acceleration' : 'unchanged',
        proposedDue:pendingOffer.due, ...deadline(day, pendingOffer.due),
        offerRevision:pendingOffer.revision, reason:pendingOffer.reason, ...warning};
      if (task.owner === owner) outgoing.push({...offer,to:pendingOffer.to});
      else incoming.push({...offer,from:task.owner});
    }
  }
  const byProposal = (a,b) => cmp(a.proposedDue,b.proposedDue) || cmp(a.id,b.id);
  incoming.sort(byProposal);
  outgoing.sort(byProposal);
  // A numeric reading closes the follow-up. An amended reading needs a correction
  // against its own receipt, even when another reviewer filed it.
  const rechecks = state.rechecks.filter(plan => plan.reviewer === owner && pendingRecheck(plan)).map(plan => ({
      id:plan.id, forecastId:plan.forecastId, purpose:plan.purpose, due:plan.due, ...deadline(day,plan.due),
      receipt:plan.history.at(-1)?.revision ?? plan.revision, readingStatus:plan.status,
      nextCommand:plan.history.at(-1)?.kind ? 'correct-recheck' : 'recheck', ...warningFor(plan),
    })).sort((a,b) => cmp(a.due,b.due) || cmp(a.id,b.id));
  return {format:'decision-labs-task-inbox/v1', revision, day, owner, owned, incoming, outgoing, rechecks};
}

// Pending offers move a task only in the projection. A recheck follows its
// assigned reviewer even if someone else completed the underlying task.
export function taskLoad(state, revision, day) {
  const {tasks} = taskBoard(state,revision,day);
  const groups = new Map();
  function group(owner,due) {
    const key = JSON.stringify([owner,due]);
    if (!groups.has(key)) groups.set(key,{owner,due,...deadline(day,due),
      tasks:[],rechecks:[],incoming:[],outgoing:[]});
    return groups.get(key);
  }
  for (const {owner,due,id,status,pendingOffer} of tasks) {
    if (status === 'completed') continue;
    const binding = group(owner,due);
    binding.tasks.push(id);
    if (pendingOffer) {
      binding.outgoing.push(id);
      group(pendingOffer.to,pendingOffer.due).incoming.push(id);
    }
  }
  for (const plan of state.rechecks) {
    if (pendingRecheck(plan)) group(plan.reviewer,plan.due).rechecks.push(plan.id);
  }
  const deadlines = [...groups.values()].sort((a,b)=>cmp(a.due,b.due) || cmp(a.owner,b.owner)).map(row=>{
    row.rechecks.sort();
    row.incoming.sort();
    const current = row.tasks.length + row.rechecks.length;
    return {...row,current,ifAllAccepted:current + row.incoming.length - row.outgoing.length};
  });
  return {format:'decision-labs-task-load/v1',revision,day,deadlines};
}

// Match exact pending offer receipts so a replacement offer cannot silently change the projection.
export function taskPreview(state, revision, day, revisions) {
  insist(revisions.length>0 && new Set(revisions).size===revisions.length,'Supply distinct pending offer revisions.');
  const pending=new Map();
  for (const entry of state.taskHistory) {
    if (entry.kind==='offered') pending.set(entry.id,entry.revision);
    else pending.delete(entry.id);
  }
  const byRevision=new Map([...pending].map(([id,rev])=>[rev,id]));
  const offers=revisions.map(rev=>{
    insist(byRevision.has(rev),'No pending offer at revision '+rev+'.');
    return {id:byRevision.get(rev),revision:rev};
  });
  const selected=new Set(offers.map(offer=>offer.id));
  const {deadlines}=taskLoad(state,revision,day);
  return {format:'decision-labs-task-preview/v1',revision,day,offers,deadlines:deadlines.map(row=>{
    const receiving=row.incoming.filter(id=>selected.has(id));
    const releasing=row.outgoing.filter(id=>selected.has(id));
    return {...row,receiving,releasing,projected:row.current+receiving.length-releasing.length};
  })};
}

// Count open commitments per person and due date, including unresolved rechecks.
export function taskCapacity(state, revision, day, limit, revisions) {
  const {offers,deadlines} = taskPreview(state,revision,day,revisions);
  const conflicts = [];
  for (const row of deadlines) {
    const before = Math.max(0,row.current - limit);
    const after = Math.max(0,row.projected - limit);
    if (before || after) conflicts.push({...row, before, after, change:after - before});
  }
  return {format:'decision-labs-task-capacity/v1',revision,day,limit,offers,conflicts};
}

export function taskDiff(before, after) {
  const prior = new Map(before.tasks.map(task => [task.id,task]));
  const changes = [];
  function terms(task) {
    return {owner:task.owner,due:task.due,status:task.status,taskRevision:task.taskRevision,
      offerRevision:task.pendingOffer?.revision ?? null};
  }
  for (const task of after.tasks) {
    const old = prior.get(task.id);
    if (old?.taskRevision === task.taskRevision) continue;
    const events = task.history.filter(entry => entry.revision > before.revision);
    changes.push({id:task.id,before:old ? terms(old) : null,after:terms(task),events});
  }
  return {format:'decision-labs-task-diff/v1',day:after.day,from:before.revision,to:after.revision,changes};
}
