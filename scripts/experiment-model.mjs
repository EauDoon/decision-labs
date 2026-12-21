import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { createCartReviewPacket } from '../apps/common-cart/src/model.js';
import { createPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { createWeekendReviewPacket } from '../apps/weekend-gap/src/model.js';
import { compareMetrics, discoverMetrics } from './experiment-metrics.mjs';

import { sealPlan, verifyPlan } from './plan-integrity.mjs';
import { parseStrict } from './review-input.mjs';

const FORMAT = 'decision-labs-experiment/v2';
const LEGACY = 'decision-labs-experiment/v1';
const creators = new Map([
  ['partnership-review', createPartnershipReviewPacket], ['common-cart-review', createCartReviewPacket],
  ['agreement-review', createAgreementReviewPacket], ['weekend-review', createWeekendReviewPacket],
]);
const blocked = new Set(['constructor','__proto__','prototype']);
const finite = value => typeof value === 'number' && Number.isFinite(value);
export const validExperimentText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 1000 &&
  !/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/u.test(value);
function check(ok, reason) { if (!ok) throw Error(reason); }
function exact(value, names) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
}
function escaped(key) { return key.replaceAll('~','~0').replaceAll('/','~1'); }
function inputFields(scenario) {
  const fields = [];
  function visit(value, path) {
    if (finite(value)) fields.push({path, value});
    else if (value && typeof value === 'object') {
      for (const [key,item] of Object.entries(value)) {
        if (!blocked.has(key)) visit(item, path + '/' + escaped(key));
      }
    }
  }
  visit(scenario,'');
  return fields;
}
// A JSON formatter may reorder object members but cannot reorder native snapshot
// bytes or arrays. Regenerate the full packet from the preserved inputJSON, then
// require every supplied field (including inputJSON and results) to match.
export function packetFromSnapshot(candidate) {
  const create = creators.get(candidate?.format);
  check(create && typeof candidate.inputJSON === 'string' &&
    Buffer.byteLength(candidate.inputJSON) <= 1048576, 'Invalid native baseline snapshot.');
  const scenario = parseStrict(Buffer.from(candidate.inputJSON));
  const packet = create(scenario, candidate.tool);
  check(isDeepStrictEqual(packet,candidate), 'Supplied native packet differs from its canonical input or result.');
  return packet;
}

function supportedPacket(packet) {
  const spec = discoverMetrics(packet);
  check(isDeepStrictEqual(packet.scenario, JSON.parse(packet.inputJSON)),
    'The baseline scenario must match its canonical native input.');
  return spec;
}
export function inspectPacket(candidate) {
  const packet = JSON.stringify(candidate?.scenario) === candidate?.inputJSON
    ? candidate : packetFromSnapshot(candidate);
  return {...supportedPacket(packet), inputs: inputFields(packet.scenario)};
}

function applyChanges(original, changes) {
  check(Array.isArray(changes) && changes.length >= 1 && changes.length <= 12, 'Declare 1 to 12 numeric input changes.');
  const variant = structuredClone(original);
  const paths = new Set();
  for (const change of changes) {
    check(exact(change,['path','from','to','reason']) && typeof change.path === 'string' &&
      change.path.length <= 512 && change.path.startsWith('/') && !/~(?![01])/.test(change.path) &&
      finite(change.from) && finite(change.to) && change.from !== change.to && validExperimentText(change.reason),
    'Invalid assumption change.');
    check(!paths.has(change.path), 'Repeated assumption path.');
    paths.add(change.path);
    const segments = change.path.slice(1).split('/').map(part => part.replaceAll('~1','/').replaceAll('~0','~'));
    let target = variant;
    for (const [index,key] of segments.entries()) {
      check(key.length > 0 && !blocked.has(key) && target && typeof target === 'object' &&
        Object.hasOwn(target,key) && (!Array.isArray(target) || /^(0|[1-9]\d*)$/.test(key)),
      'Expected an existing numeric scenario input.');
      if (index === segments.length - 1) {
        check(finite(target[key]) && target[key] === change.from, 'Original input differs from the declared starting value.');
        target[key] = change.to;
      } else target = target[key];
    }
  }
  return variant;
}

class IncompatibleVariant extends Error {}

export function nativeVariant(baseline, changes) {
  const input = applyChanges(baseline.scenario, changes);
  const create = creators.get(baseline.format);
  let variant;
  try { variant = create(input, baseline.tool); }
  catch { throw new IncompatibleVariant('The native model rejected the proposed scenario.'); }
  if (!isDeepStrictEqual(variant.scenario,input)) {
    throw new IncompatibleVariant('The native model normalized the edits. Supply exact canonical inputs.');
  }
  return variant;
}

function validateDesign(design) {
  check(exact(design,['id','question','changes','prediction']) && typeof design.id === 'string' &&
    /^[a-z][a-z0-9_-]{0,30}$/.test(design.id) && validExperimentText(design.question), 'Invalid experiment ID or question.');
  const p = design.prediction;
  check(exact(p,['metric','row','direction']) && typeof p.metric === 'string' && typeof p.row === 'string' &&
    ['increase','decrease','unchanged'].includes(p.direction), 'Invalid directional prediction.');
}
export function makePlan(packet, design) {
  const plan = sealPlan(FORMAT,packet,design);
  runExperiment(plan);
  return plan;
}
export function runExperiment(plan) {
  if (plan?.format === LEGACY) check(exact(plan,['format','baseline','design']), 'Unexpected legacy experiment fields.');
  else verifyPlan(plan,FORMAT);
  const {design} = plan;
  const baseline = plan.format === LEGACY ? plan.baseline : packetFromSnapshot(plan.baseline);
  validateDesign(design);
  const spec = supportedPacket(baseline);
  check(spec.metrics.some(m=>m.id === design.prediction.metric) &&
    spec.rows.some(r=>r.id === design.prediction.row), 'Prediction refers to an unknown native metric or row.');
  const variant = nativeVariant(baseline, design.changes);
  const deltas = compareMetrics(baseline,variant);
  const selected = deltas.find(d=>d.metric === design.prediction.metric && d.row === design.prediction.row);
  check(selected, 'Prediction row is missing after the intervention.');
  const observed = selected.delta === null ? null : selected.delta > 0 ? 'increase' : selected.delta < 0 ? 'decrease' : 'unchanged';
  const verdict = observed === null ? 'unavailable' : observed === design.prediction.direction ? 'matched' : 'contradicted';
  const book = {format:'decision-labs-casebook/v1', entries:[
    {id:design.id + '-base', packet:baseline}, {id:design.id + '-variant', packet:variant},
  ]};
  const result = {id:design.id, question:design.question, app:spec.app, tool:spec.tool,
    inputs:book.entries.map(({id,packet})=>({id, sha256:createHash('sha256').update(packet.inputJSON).digest('hex')})),
    changes:design.changes.map(({path,from,to,reason})=>({path,from,to,reason})),
    prediction:{metric:design.prediction.metric, row:design.prediction.row, direction:design.prediction.direction,
      label:selected.label, before:selected.before, after:selected.after,
      delta:selected.delta, unit:selected.unit, deltaUnit:selected.deltaUnit ?? selected.unit, observed, verdict}, deltas};
  return {book, result};
}

export function isolateChanges(plan) {
  // Validate the full saved experiment first, then vary one input at a time.
  const {book, result} = runExperiment(plan);
  const baseline = book.entries[0].packet, combined = result.prediction;
  const isolated = result.changes.map(change=>{
    let variant;
    try { variant = nativeVariant(baseline,[change]); }
    catch (err) {
      if (!(err instanceof IncompatibleVariant)) throw err;
      return {...change,status:'incompatible',after:null,delta:null};
    }
    const measurement = compareMetrics(baseline,variant)
      .find(d=>d.metric === combined.metric && d.row === combined.row);
    const {after,delta} = measurement;
    return {...change,status:delta === null ? 'unavailable' : 'measured',after,delta};
  });
  return {format:'decision-labs-experiment-isolation/v1',id:result.id,app:result.app,tool:result.tool,
    inputs:result.inputs,combined,isolated};
}
