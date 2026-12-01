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

export function taskBoard(state, revision, day) {
  insist(validReviewDay(day), 'Invalid task board calendar date.');
  const tasks = state.tasks.map(task => {
    const history = state.taskHistory.filter(entry => entry.id === task.id).map(({id,...entry}) => entry);
    const created = history[0], last = history.at(-1);
    const linked = state.dispositions.find(d => d.taskId === task.id);
    const source = linked ? {forecastId:linked.id, observationRevision:linked.observationRevision,
      dispositionRevision:linked.revision} : null;
    const days = (Date.parse(day + 'T00:00:00Z') - Date.parse(task.due + 'T00:00:00Z')) / 86400000;
    const status = task.completion !== null ? 'completed' : days > 0 ? 'overdue' : days === 0 ? 'due-today' : 'upcoming';
    return {...task, taskRevision:last.revision, original:{owner:created.owner,due:created.due}, source,
      status, daysOverdue:status === 'completed' ? null : Math.max(0,days),
      pendingOffer:last.kind === 'offered' ? last : null, history};
  }).sort((a,b) => order.indexOf(a.status) - order.indexOf(b.status) || cmp(a.due,b.due) || cmp(a.id,b.id));
  const summary = {overdue:0,dueToday:0,upcoming:0,completed:0,pendingOffers:0};
  for (const task of tasks) {
    summary[task.status === 'due-today' ? 'dueToday' : task.status]++;
    if (task.pendingOffer) summary.pendingOffers++;
  }
  return {format:'decision-labs-task-board/v1', revision, day, summary, tasks};
}
