import { recordTaskRecheck } from './task-rechecks.mjs';
import { startTaskHistory, finishTaskHistory, recordTaskTransfer } from './task-board.mjs';
import { checkDisposition } from './forecast-exceptions.mjs';
import { forecastRecord, selectForecasts, recordObservation, reviseObservation, validReviewDay } from './outcome-review.mjs';
import { inspectReviewResponses, journalFingerprint, makeReviewHandoff } from './review-intake.mjs';
import { runSweep } from './sweep-model.mjs';
import { runExperiment } from './experiment-model.mjs';
import { checkedBook } from './casebook.mjs';
import { compareOptions } from './workshop-report.mjs';

const fields = {
  init: ['question', 'owner'], import: ['book'], experiment: ['plan'], sweep: ['plan'], option: ['id', 'label'],
  criterion: ['id', 'weight', 'label'], reweight: ['criterion','weight'], rate: ['option', 'criterion', 'score', 'reason', 'evidence'],
  challenge: ['id', 'option', 'reason'], resolve: ['id', 'resolution'],
  decide: ['option', 'owner', 'reason', 'override'], task: ['id', 'owner', 'due', 'text'],
  'plan-recheck': ['id','priorRevision','date','due','reviewer','reason'],
  'correct-recheck': ['id','priorRevision','date','reviewer','packet','source','reason'],
  'withdraw-recheck': ['id','priorRevision','date','reviewer','reason'],
  recheck: ['id','priorRevision','date','packet','source'],
  'recheck-missing': ['id','priorRevision','date','reason'],
  'offer-task': ['id','priorRevision','date','from','to','due','reason'],
  'cancel-offer': ['id','priorRevision','date','from','reason'],
  'answer-task': ['id','priorRevision','date','to','answer','reason'],
  'accept-miss': ['id','priorRevision','date','reviewer','reason'],
  'assign-miss': ['id','priorRevision','date','reviewer','taskId','owner','due','text','reason'],
  intake: ['asOf','ids','handoffSha256','responses'],
  forecast: ['id','option','referenceId','row','metric','expected','tolerance','due'],
  correct: ['id','priorRevision','date','packet','source','reason'],
  withdraw: ['id','priorRevision','date','reason'],
  observe: ['id','date','packet','source'], missing: ['id','date','reason'],
  complete: ['id', 'note'], outcome: ['note'], reopen: ['reason'],
};
const MAX_ITEMS = 64;

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}
function sameFields(value, names) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
}
export function validateEvent(event) {
  requireValue(event && typeof event.type === 'string' && Object.hasOwn(fields, event.type), 'Unknown workshop event.');
  const names = fields[event.type];
  requireValue(sameFields(event, ['type', ...names]), 'Unexpected event fields.');
  for (const name of names) {
    const value = event[name];
    switch (name) {
      case 'book': case 'plan':
        break; // checkedBook replays and validates the entire artifact below.
      case 'ids': case 'responses':
        requireValue(Array.isArray(value) && value.length >= 1 && value.length <= 16, 'Expected 1 to 16 intake items.');
        break;
      case 'handoffSha256':
        requireValue(typeof value === 'string' && /^[0-9a-f]{64}$/.test(value),'Invalid handoff fingerprint.');
        break;
      case 'packet':
        requireValue(value && Buffer.byteLength(JSON.stringify(value)) <= 1048576, 'Expected a native packet within 1 MiB.');
        break;
      case 'priorRevision':
        requireValue(Number.isSafeInteger(value) && value > 0, 'Expected a positive receipt revision.');
        break;
      case 'expected': case 'tolerance':
        requireValue(Number.isFinite(value) && (name !== 'tolerance' || value >= 0), 'Invalid ' + name + '.');
        break;
      case 'id': case 'taskId': case 'referenceId': case 'criterion': case 'option':
        requireValue(typeof value === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(value), 'Invalid ID.');
        break;
      case 'score': case 'weight': {
        const [min,max] = name === 'score' ? [0,4] : [1,100];
        requireValue(Number.isSafeInteger(value) && value >= min && value <= max, 'Invalid ' + name + '.');
        break;
      }
      case 'asOf': case 'due': case 'date': {
        requireValue(validReviewDay(value), 'Invalid calendar date.');
        break;
      }
      case 'evidence':
        requireValue(Array.isArray(value) && value.length >= 1 && value.length <= MAX_ITEMS &&
          value.every(id => typeof id === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(id)) &&
          new Set(value).size === value.length, 'Expected distinct evidence IDs.');
        break;
      default:
        if (name === 'override' && value === null) break;
        requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= 1000 &&
          !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(value), 'Invalid ' + name + ' text.');
    }
  }
}
function lookup(items, id, label) {
  const found = items.find(item => item.id === id);
  requireValue(found, 'Unknown ' + label + ' ID.');
  return found;
}
function add(items, item) {
  requireValue(items.length < MAX_ITEMS && !items.some(other => other.id === item.id),
    'Duplicate ID or workspace limit reached.');
  items.push(item);
}

function applyEvent(state, event, revision, packets) {
  const {type, ...data} = event;
  const decision = state.decisions.find(item => item.round === state.round);
  if (['import','experiment','sweep','forecast','option','criterion','reweight','rate','challenge','resolve','decide'].includes(type)) {
    requireValue(!decision, 'This round is decided. Reopen after recording an outcome to revise it.');
  }
  switch (type) {
    case 'import': case 'experiment': case 'sweep': {
      let book = data.book;
      if (type === 'experiment') {
        const paired = runExperiment(data.plan);
        book = paired.book;
        const {deltas, ...record} = paired.result;
        add(state.experiments, {...record, round:state.round});
      } else if (type === 'sweep') {
        const sweep = runSweep(data.plan);
        book = sweep.book;
        add(state.sweeps, {...sweep.result, round:state.round});
      }
      const rows = checkedBook(book);
      for (const {packet, ...metadata} of rows) {
        add(state.evidence, metadata);
        packets.set(metadata.id,packet);
      }
      break;
    }
    case 'option': add(state.options, data); break;
    case 'criterion': add(state.criteria, data); break;
    case 'reweight':
      lookup(state.criteria, data.criterion, 'criterion').weight = data.weight;
      break;
    case 'rate': {
      lookup(state.options, data.option, 'option');
      lookup(state.criteria, data.criterion, 'criterion');
      for (const id of data.evidence) lookup(state.evidence, id, 'evidence');
      const previous = state.ratings.findIndex(r => r.option === data.option && r.criterion === data.criterion);
      if (previous < 0) state.ratings.push(data);
      else state.ratings[previous] = data;
      break;
    }
    case 'challenge':
      lookup(state.options, data.option, 'option');
      add(state.challenges, {...data, resolution: null, round: state.round});
      break;
    case 'resolve': {
      const issue = lookup(state.challenges, data.id, 'challenge');
      requireValue(!issue.resolution && issue.round === state.round, 'Challenge already resolved.');
      issue.resolution = data.resolution;
      break;
    }
    case 'forecast': {
      lookup(state.options,data.option,'option');
      const packet = packets.get(data.referenceId);
      requireValue(packet,'Unknown reference evidence ID.');
      add(state.forecasts,forecastRecord(data,packet,state.round,revision));
      break;
    }
    case 'correct': case 'withdraw':
      reviseObservation(lookup(state.forecasts,data.id,'forecast'),event,revision);
      break;
    case 'observe': case 'missing':
      recordObservation(lookup(state.forecasts,data.id,'forecast'),event,revision);
      break;
    case 'decide': {
      lookup(state.options, data.option, 'option');
      const {rows, leaders, complete} = compareOptions(state);
      requireValue(complete, 'Complete every evidence-backed rating across at least two alternatives and one criterion.');
      requireValue(!state.challenges.some(c => !c.resolution), 'Resolve open challenges first.');
      requireValue(leaders.includes(data.option) || data.override, 'Explain the override for a lower-ranked option.');
      const recorded = {...data,round:state.round,revision,ranking:rows};
      state.decisions.push(recorded);
      selectForecasts(state.forecasts,recorded);
      break;
    }
    case 'accept-miss': case 'assign-miss': {
      const forecast = lookup(state.forecasts,data.id,'forecast');
      checkDisposition(state,forecast,event);
      const assigned = type === 'assign-miss';
      if (assigned) {
        const task = {id:data.taskId, owner:data.owner, due:data.due, text:data.text, round:forecast.round, completion:null};
        add(state.tasks,task);
        startTaskHistory(state,task,revision,data.date);
      }
      state.dispositions.push({id:forecast.id, observationRevision:data.priorRevision, revision,
        kind:assigned ? 'assign' : 'accept', date:data.date, reviewer:data.reviewer, reason:data.reason,
        taskId:assigned ? data.taskId : null});
      break;
    }
    case 'task': {
      requireValue(decision, 'Record a decision before adding follow-up commitments.');
      const task = {...data, round:state.round, completion:null};
      add(state.tasks,task);
      startTaskHistory(state,task,revision,null);
      break;
    }
    case 'plan-recheck': case 'recheck': case 'recheck-missing': case 'correct-recheck': case 'withdraw-recheck':
      recordTaskRecheck(state,event,revision);
      break;
    case 'offer-task': case 'answer-task': case 'cancel-offer':
      recordTaskTransfer(state,lookup(state.tasks,data.id,'task'),event,revision);
      break;
    case 'complete': {
      const task = lookup(state.tasks, data.id, 'task');
      requireValue(!task.completion, 'Commitment already completed.');
      task.completion = data.note;
      finishTaskHistory(state,task,revision);
      break;
    }
    case 'outcome':
      requireValue(decision, 'Record a decision before its outcome.');
      state.outcomes.push({...data, round: state.round});
      break;
    case 'reopen':
      requireValue(decision && (state.outcomes.some(o => o.round === state.round) ||
        state.forecasts.some(f=>f.round === state.round && ['within-tolerance','outside-tolerance'].includes(f.status))),
        'Record a decision and outcome before reopening.');
      state.round++;
      state.reopenings.push({...data, round: state.round});
      break;
    default: throw new Error('A workshop can be initialized only once.');
  }
}

function replayWithEvidence(events, onRevision) {
  requireValue(Array.isArray(events) && events.length >= 1 && events[0]?.type === 'init', 'Missing workshop initialization.');
  validateEvent(events[0]);
  const state = {question:events[0].question, owner:events[0].owner, round:1,
    forecasts:[], dispositions:[], sweeps:[], experiments:[], evidence:[], options:[], criteria:[], ratings:[], challenges:[], decisions:[], tasks:[], taskHistory:[], rechecks:[], outcomes:[], reopenings:[]};
  const packets = new Map();
  const fingerprint = journalFingerprint(events);
  onRevision?.(state,1);
  for (let i = 1; i < events.length; i++) {
    validateEvent(events[i]);
    const event = events[i];
    if (event.type === 'intake') {
      const handoff = makeReviewHandoff(state,i,fingerprint(i),event.asOf,event.ids);
      requireValue(handoff.sha256 === event.handoffSha256,'Intake does not match its original journal and handoff.');
      const review = inspectReviewResponses(state,handoff,event.responses,validateEvent);
      requireValue(review.valid && event.responses.every((r,j) => r.id === event.ids[j]),
        'Invalid committed response set: ' + JSON.stringify(review.errors));
      for (const updated of review.updates) {
        state.forecasts[state.forecasts.findIndex(f => f.id === updated.id)] = updated;
      }
    } else applyEvent(state,event,i + 1,packets);
    onRevision?.(state,i + 1);
  }
  return {state, packets};
}

// Capture scoring changes during one replay, without reloading the journal
// and its native evidence for every intermediate comparison.
export function replayRankings(events, from) {
  let before, after;
  const leaderTransitions = [], scoringEdits = [];
  replayWithEvidence(events,(state,revision) => {
    if (revision < from) return;
    if (revision === from) {
      before = after = compareOptions(state);
      return;
    }
    const event = events[revision - 1];
    if (!['option','criterion','reweight','rate'].includes(event.type)) return;
    const edit = {revision, type:event.type};
    for (const key of ['id','option','criterion','weight','score']) {
      if (Object.hasOwn(event,key)) edit[key] = event[key];
    }
    scoringEdits.push(edit);
    const previous = after;
    after = compareOptions(state);
    if (previous.complete !== after.complete || JSON.stringify(previous.leaders) !== JSON.stringify(after.leaders)) {
      leaderTransitions.push({revision, complete:after.complete, leaders:after.leaders});
    }
  });
  return {before,after,leaderTransitions,scoringEdits};
}

export function replayWorkshop(events) {
  return replayWithEvidence(events).state;
}

export function forecastReferencePacket(events, id) {
  const {state, packets} = replayWithEvidence(events);
  const forecast = lookup(state.forecasts, id, 'forecast');
  return packets.get(forecast.referenceId);
}
