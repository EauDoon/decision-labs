import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { canonicalJSON } from './plan-integrity.mjs';
import { reconcileForecasts } from './forecast-reconciliation.mjs';
import { recordObservation, reviseObservation } from './outcome-review.mjs';

const MAX_ITEMS = 16;
const HANDOFF = 'decision-labs-review-handoff/v1';
const RESPONSES = 'decision-labs-review-responses/v1';
const validId = id => typeof id === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(id);
const sha256 = data => createHash('sha256').update(canonicalJSON(data)).digest('hex');
function check(ok, message) { if (!ok) throw Error(message); }
function exact(value, fields) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value,key));
}

// Call in ascending revision order to bind several intake events in a single replay pass.
export function journalFingerprint(events) {
  const hash = createHash('sha256');
  let cursor = 0;
  return (end = events.length) => {
    while (cursor < end) hash.update(sha256(events[cursor++]));
    return hash.copy().digest('hex');
  };
}

// A historical queue may show a request that already has a later filing.
// Keep the day cut-off and batch size consistent with handoff creation.
function latestFiling(state,id) {
  return state.forecasts.find(forecast => forecast.id === id).history.at(-1)?.revision ?? null;
}

export function planReviewHandoffs(state,revision,asOf) {
  const {queue} = reconcileForecasts(state,revision,asOf);
  const batches = [], laterFilings = [], active = new Map();
  for (const {id,owner,reviewRevision} of queue) {
    const latestRevision = latestFiling(state,id);
    if (latestRevision !== reviewRevision) {
      laterFilings.push({id,reviewRevision,latestRevision});
      continue;
    }
    let batch = active.get(owner);
    if (!batch || batch.ids.length === MAX_ITEMS) {
      batch = {owner,ids:[]};
      active.set(owner,batch);
      batches.push(batch);
    }
    batch.ids.push(id);
  }
  return {format:'decision-labs-handoff-plan/v1',revision,asOf,batches,laterFilings};
}

export function makeReviewHandoff(state, baseRevision, journalSha256, asOf, ids) {
  check(Array.isArray(ids) && ids.length >= 1 && ids.length <= MAX_ITEMS &&
    ids.every(validId) && new Set(ids).size === ids.length, 'Select 1 to 16 distinct forecast IDs.');
  const {queue} = reconcileForecasts(state,baseRevision,asOf);
  const items = ids.map(id => {
    const row = queue.find(item => item.id === id);
    check(row, 'Forecast is not due for evidence on this day: ' + id);
    check(latestFiling(state,id) === row.reviewRevision,
      'Later filings already exist for ' + id + '. Choose a current handoff day.');
    return row;
  });
  const data = {format:HANDOFF,baseRevision,journalSha256,asOf,items};
  return {...data,sha256:sha256(data)};
}

export function bindReviewFiles(state, events, handoff, document) {
  check(exact(handoff,['format','baseRevision','journalSha256','asOf','items','sha256']) &&
    handoff.format === HANDOFF && Array.isArray(handoff.items) && handoff.items.length <= MAX_ITEMS,
    'Invalid review handoff.');
  check(handoff.baseRevision === events.length, 'Stale handoff revision. Prepare a fresh handoff.');
  const ids = handoff.items.map(item => item?.id);
  const expected = makeReviewHandoff(state,events.length,journalFingerprint(events)(),handoff.asOf,ids);
  check(isDeepStrictEqual(expected,handoff), 'Handoff differs from the current journal or its sealed requests.');
  check(exact(document,['format','handoffSha256','responses']) && document.format === RESPONSES &&
    document.handoffSha256 === handoff.sha256, 'Response document must identify this exact handoff.');
  return ids;
}

function receiptItem(forecast, kind) {
  const entry = forecast.history.at(-1);
  return {id:forecast.id,kind,status:entry.status,reading:entry.reading ?? null,
    delta:entry.delta ?? null,deltaExact:entry.deltaExact ?? null,revision:entry.revision,
    date:entry.date,correctionDate:entry.correctionDate ?? null,targetRevision:entry.supersedesRevision ?? null,
    packetRevision:entry.inputSha256 ? entry.revision : null,inputSha256:entry.inputSha256 ?? null,
    resultSha256:entry.resultSha256 ?? null,source:entry.source ?? null,reason:entry.reason ?? null};
}

function responseEvent(response, row, asOf, validateEvent) {
  const {kind,...payload} = response;
  check(kind === row.nextCommand || (kind === 'missing' && row.nextCommand === 'observe'),
    'Expected ' + row.nextCommand + (row.nextCommand === 'observe' ? ' or missing.' : '.'));
  check(!Object.hasOwn(payload,'type') && !Object.hasOwn(payload,'priorRevision'),
    'The handoff supplies the event type and correction target.');
  const event = {...payload,type:kind};
  if (kind === 'correct') event.priorRevision = row.targetRevision;
  validateEvent(event);
  check(event.date >= asOf,'Response date precedes the handoff day.');
  return event;
}

export function inspectReviewResponses(state, handoff, responses, validateEvent) {
  check(Array.isArray(responses) && responses.length <= MAX_ITEMS, 'Expected at most 16 response objects.');
  const errors = [], items = [], updates = [], ordered = [];
  const allowed = new Set(handoff.items.map(row => row.id));
  const byId = new Map();
  for (const response of responses) {
    const id = response?.id;
    if (!validId(id) || !allowed.has(id)) {
      errors.push({id:validId(id) ? id : null,message:'Unexpected forecast ID.'});
    } else if (byId.has(id)) {
      errors.push({id,message:'Duplicate response for this forecast.'});
    } else byId.set(id,response);
  }
  const revision = handoff.baseRevision + 1;
  for (const row of handoff.items) {
    const response = byId.get(row.id);
    if (!response) { errors.push({id:row.id,message:'Missing response for this forecast.'}); continue; }
    try {
      const event = responseEvent(response,row,handoff.asOf,validateEvent);
      const forecast = structuredClone(state.forecasts.find(f => f.id === row.id));
      if (event.type === 'correct') reviseObservation(forecast,event,revision);
      else recordObservation(forecast,event,revision);
      items.push(receiptItem(forecast,response.kind));
      updates.push(forecast);
      ordered.push(response);
    } catch (error) { errors.push({id:row.id,message:error.message}); }
  }
  return {valid:errors.length === 0,errors,items,updates,ordered};
}

export function responseFingerprint(orderedResponses) {
  return sha256(orderedResponses);
}

export function intakeReceipt(event, state, revision) {
  check(event?.type === 'intake','No review intake at that revision.');
  const items = event.responses.map(response => receiptItem(state.forecasts.find(f => f.id === response.id),response.kind));
  return {format:'decision-labs-review-receipt/v1',revision,baseRevision:revision-1,asOf:event.asOf,
    handoffSha256:event.handoffSha256,responseSha256:responseFingerprint(event.responses),items};
}
