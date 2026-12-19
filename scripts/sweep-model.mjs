import { createHash } from 'node:crypto';
import { inspectPacket, nativeVariant, packetFromSnapshot, validExperimentText } from './experiment-model.mjs';
import { nativeMeasurement } from './experiment-metrics.mjs';
import { sealPlan, verifyPlan } from './plan-integrity.mjs';

const FORMAT = 'decision-labs-sweep/v1';
const exact = (obj, fields) => obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).length === fields.length && fields.every(key=>Object.hasOwn(obj,key));
function requireValue(ok, message) { if (!ok) throw Error(message); }
function designFields(design) {
  requireValue(exact(design,['id','question','axis','target']) && typeof design.id === 'string' &&
    /^[a-z][a-z0-9_-]{0,30}$/.test(design.id) && validExperimentText(design.question), 'Invalid sweep ID or question.');
  const {axis,target} = design;
  requireValue(exact(axis,['path','from','values','reason']) && typeof axis.path === 'string' &&
    axis.path.length <= 512 && Number.isFinite(axis.from) && validExperimentText(axis.reason), 'Invalid sweep axis.');
  requireValue(Array.isArray(axis.values) && axis.values.length >= 2 && axis.values.length <= 12 &&
    axis.values.every((value,index)=>Number.isFinite(value) && (!index || axis.values[index-1] < value)) &&
    axis.values.includes(axis.from), 'Use 2 to 12 strictly increasing input values including the baseline.');
  requireValue(exact(target,['metric','row','operator','value']) && typeof target.metric === 'string' &&
    typeof target.row === 'string' && ['at-least','at-most'].includes(target.operator) &&
    Number.isFinite(target.value), 'Invalid threshold target.');
}
function status(reading,target) {
  if (reading === null) return 'unavailable';
  const met = target.operator === 'at-least' ? reading >= target.value : reading <= target.value;
  return met ? 'meets' : 'misses';
}

// Only immediately adjacent observations can support an observed transition.
// Never extrapolate between grid points or bridge an unavailable measurement.
export function thresholdCrossings(points) {
  const found = [];
  for (let i=1; i<points.length; i++) {
    const left = points[i-1], right = points[i];
    if (left.status === right.status || left.status === 'unavailable' || right.status === 'unavailable') continue;
    found.push({number:found.length+1, direction:right.status === 'meets' ? 'enters' : 'leaves',
      from:left.value, to:right.value, evidence:[left.id,right.id]});
  }
  return found;
}

export function makeSweep(baseline,design) {
  const plan = sealPlan(FORMAT,baseline,design);
  runSweep(plan);
  return plan;
}
export function runSweep(plan) {
  verifyPlan(plan,FORMAT);
  const {design} = plan;
  const baseline = packetFromSnapshot(plan.baseline);
  designFields(design);
  const {id,question,axis,target} = design;
  const spec = inspectPacket(baseline);
  requireValue(spec.inputs.some(input=>input.path === axis.path && input.value === axis.from),
    'Sweep axis or starting value does not match the frozen baseline.');
  requireValue(spec.rows.some(row=>row.id === target.row) && spec.metrics.some(metric=>metric.id === target.metric),
    'Unknown native row or metric for the sweep.');
  const entries = [], points = [];
  let unit;
  for (const [index,value] of axis.values.entries()) {
    const packet = value === axis.from ? baseline : nativeVariant(baseline,[{
      path:axis.path, from:axis.from, to:value, reason:axis.reason,
    }]);
    const measurement = nativeMeasurement(packet,target.row,target.metric);
    if (index && unit !== measurement.unit) throw Error('Incompatible native units in sweep.');
    unit = measurement.unit;
    const alias = id + '-p' + String(index+1).padStart(2,'0');
    entries.push({id:alias,packet});
    points.push({id:alias,value,baseline:value === axis.from,reading:measurement.value,label:measurement.label,
      status:status(measurement.value,target), inputSha256:createHash('sha256').update(packet.inputJSON).digest('hex')});
  }
  const result = {id,question,planSha256:plan.sha256,app:spec.app,tool:spec.tool,
    axis:{path:axis.path,from:axis.from,reason:axis.reason}, target:{metric:target.metric,row:target.row,operator:target.operator,value:target.value,unit},points,
    crossings:thresholdCrossings(points)};
  return {result,book:{format:'decision-labs-casebook/v1',entries}};
}
export function crossingBook(sweep,number) {
  requireValue(Number.isSafeInteger(number) && number >= 1 && number <= sweep.result.crossings.length,
    'Unknown crossing number.');
  const ids = new Set(sweep.result.crossings[number-1].evidence);
  return {...sweep.book,entries:sweep.book.entries.filter(entry=>ids.has(entry.id))};
}

// A known miss rules out the point even when another reading is unavailable.
export function intersectSweeps(plans) {
  requireValue(plans.length >= 2 && plans.length <= 12, 'Supply 2 to 12 sweep plans.');
  const results = plans.map(plan=>runSweep(plan).result);
  const first = results[0];
  requireValue(new Set(results.map(r=>r.id)).size === results.length, 'Use distinct sweep IDs.');
  requireValue(results.every(r=>r.app === first.app && r.tool === first.tool &&
    r.axis.path === first.axis.path && r.axis.from === first.axis.from &&
    r.points.length === first.points.length && r.points.every((p,i)=>
      p.value === first.points[i].value && p.inputSha256 === first.points[i].inputSha256)),
  'Sweeps must use the same baseline, input path and sample grid.');
  const points = first.points.map(({value,baseline,inputSha256},i)=>{
    const checks = results.map(({points})=>{
      const {id,reading,status,label} = points[i];
      return {id,reading,status,label};
    });
    const status = checks.some(c=>c.status === 'misses') ? 'misses'
      : checks.every(c=>c.status === 'meets') ? 'meets' : 'unavailable';
    return {value,baseline,inputSha256,status,checks};
  });
  return {format:'decision-labs-sweep-intersection/v1',app:first.app,tool:first.tool,
    path:first.axis.path,targets:results.map(({id,planSha256,target})=>({id,planSha256,...target})),
    meetingValues:points.filter(p=>p.status === 'meets').map(p=>p.value),points};
}
