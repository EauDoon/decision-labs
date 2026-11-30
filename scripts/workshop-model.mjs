import { runSweep } from './sweep-model.mjs';
import { runExperiment } from './experiment-model.mjs';
import { checkedBook } from './casebook.mjs';
import { compareOptions } from './workshop-report.mjs';

const fields = {
  init: ['question', 'owner'], import: ['book'], experiment: ['plan'], sweep: ['plan'], option: ['id', 'label'],
  criterion: ['id', 'weight', 'label'], reweight: ['criterion','weight'], rate: ['option', 'criterion', 'score', 'reason', 'evidence'],
  challenge: ['id', 'option', 'reason'], resolve: ['id', 'resolution'],
  decide: ['option', 'owner', 'reason', 'override'], task: ['id', 'owner', 'due', 'text'],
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
function validateEvent(event) {
  requireValue(event && typeof event.type === 'string' && Object.hasOwn(fields, event.type), 'Unknown workshop event.');
  const names = fields[event.type];
  requireValue(sameFields(event, ['type', ...names]), 'Unexpected event fields.');
  for (const name of names) {
    const value = event[name];
    switch (name) {
      case 'book': case 'plan':
        break; // checkedBook replays and validates the entire artifact below.
      case 'id': case 'criterion': case 'option':
        requireValue(typeof value === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(value), 'Invalid ID.');
        break;
      case 'score': case 'weight': {
        const [min,max] = name === 'score' ? [0,4] : [1,100];
        requireValue(Number.isSafeInteger(value) && value >= min && value <= max, 'Invalid ' + name + '.');
        break;
      }
      case 'due': {
        const day = typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && new Date(value + 'T00:00:00Z');
        requireValue(day && Number.isFinite(day.valueOf()) && day.toISOString().slice(0,10) === value, 'Invalid calendar date.');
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

function applyEvent(state, event, revision) {
  const {type, ...data} = event;
  const decision = state.decisions.find(item => item.round === state.round);
  if (['import','experiment','sweep','option','criterion','reweight','rate','challenge','resolve','decide'].includes(type)) {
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
      for (const {packet, ...metadata} of rows) add(state.evidence, metadata);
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
    case 'decide': {
      lookup(state.options, data.option, 'option');
      const {rows, leaders, complete} = compareOptions(state);
      requireValue(complete, 'Complete every evidence-backed rating across at least two alternatives and one criterion.');
      requireValue(!state.challenges.some(c => !c.resolution), 'Resolve open challenges first.');
      requireValue(leaders.includes(data.option) || data.override, 'Explain the override for a lower-ranked option.');
      state.decisions.push({...data, round: state.round, revision, ranking: rows});
      break;
    }
    case 'task':
      requireValue(decision, 'Record a decision before adding follow-up commitments.');
      add(state.tasks, {...data, round: state.round, completion: null});
      break;
    case 'complete': {
      const task = lookup(state.tasks, data.id, 'task');
      requireValue(!task.completion, 'Commitment already completed.');
      task.completion = data.note;
      break;
    }
    case 'outcome':
      requireValue(decision, 'Record a decision before its outcome.');
      state.outcomes.push({...data, round: state.round});
      break;
    case 'reopen':
      requireValue(decision && state.outcomes.some(o => o.round === state.round),
        'Record a decision and outcome before reopening.');
      state.round++;
      state.reopenings.push({...data, round: state.round});
      break;
    default: throw new Error('A workshop can be initialized only once.');
  }
}

export function replayWorkshop(events) {
  requireValue(Array.isArray(events) && events.length >= 1 && events[0]?.type === 'init', 'Missing workshop initialization.');
  validateEvent(events[0]);
  const state = {question:events[0].question, owner:events[0].owner, round:1,
    sweeps:[], experiments:[], evidence:[], options:[], criteria:[], ratings:[], challenges:[], decisions:[], tasks:[], outcomes:[], reopenings:[]};
  for (let i = 1; i < events.length; i++) {
    validateEvent(events[i]);
    applyEvent(state, events[i], i + 1);
  }
  return state;
}
