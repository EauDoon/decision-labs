import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { createCartReviewPacket } from '../apps/common-cart/src/model.js';
import { createPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { createWeekendReviewPacket } from '../apps/weekend-gap/src/model.js';
import { compareMetrics, discoverMetrics } from './experiment-metrics.mjs';

const FORMAT = 'decision-labs-experiment/v1';
const creators = new Map([
  ['partnership-review', createPartnershipReviewPacket], ['common-cart-review', createCartReviewPacket],
  ['agreement-review', createAgreementReviewPacket], ['weekend-review', createWeekendReviewPacket],
]);
const blocked = new Set(['constructor','__proto__','prototype']);
const finite = value => typeof value === 'number' && Number.isFinite(value);
const prose = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 1000 &&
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
function supportedPacket(packet) {
  const spec = discoverMetrics(packet);
  check(isDeepStrictEqual(packet.scenario, JSON.parse(packet.inputJSON)),
    'The baseline scenario must match its canonical native input.');
  return spec;
}
export function inspectPacket(packet) {
  return {...supportedPacket(packet), inputs: inputFields(packet.scenario)};
}

function applyChanges(original, changes) {
  check(Array.isArray(changes) && changes.length >= 1 && changes.length <= 12, 'Declare 1 to 12 numeric input changes.');
  const variant = structuredClone(original);
  const paths = new Set();
  for (const change of changes) {
    check(exact(change,['path','from','to','reason']) && typeof change.path === 'string' &&
      change.path.length <= 512 && change.path.startsWith('/') && !/~(?![01])/.test(change.path) &&
      finite(change.from) && finite(change.to) && change.from !== change.to && prose(change.reason),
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

function validateDesign(design) {
  check(exact(design,['id','question','changes','prediction']) && typeof design.id === 'string' &&
    /^[a-z][a-z0-9_-]{0,30}$/.test(design.id) && prose(design.question), 'Invalid experiment ID or question.');
  const p = design.prediction;
  check(exact(p,['metric','row','direction']) && typeof p.metric === 'string' && typeof p.row === 'string' &&
    ['increase','decrease','unchanged'].includes(p.direction), 'Invalid directional prediction.');
}
export function makePlan(packet, design) {
  const plan = {format:FORMAT, baseline:packet, design};
  runExperiment(plan);
  return plan;
}
export function runExperiment(plan) {
  check(exact(plan,['format','baseline','design']) && plan.format === FORMAT, 'Expected a paired experiment plan.');
  const {baseline, design} = plan;
  validateDesign(design);
  const spec = supportedPacket(baseline);
  check(spec.metrics.some(m=>m.id === design.prediction.metric) &&
    spec.rows.some(r=>r.id === design.prediction.row), 'Prediction refers to an unknown native metric or row.');
  const input = applyChanges(baseline.scenario, design.changes);
  const create = creators.get(baseline.format);
  let variant;
  try { variant = create(input, baseline.tool); }
  catch { throw Error('The native model rejected the proposed scenario.'); }
  check(isDeepStrictEqual(variant.scenario,input), 'The native model normalized the edits. Supply exact canonical inputs.');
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
    changes:design.changes, prediction:{...design.prediction, label:selected.label, before:selected.before, after:selected.after,
      delta:selected.delta, unit:selected.unit, deltaUnit:selected.deltaUnit ?? selected.unit, observed, verdict}, deltas};
  return {book, result};
}
