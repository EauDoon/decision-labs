import { createHash } from 'node:crypto';

// The receipt covers the numeric design as well as the complete native packet.
// Sorting object keys lets JSON tools reformat a plan without changing its seal.
export function canonicalJSON(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJSON).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonicalJSON(value[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}
function fingerprint(format, baseline, design) {
  return createHash('sha256').update(canonicalJSON({format,baseline,design})).digest('hex');
}
export function sealPlan(format, baseline, design) {
  return {format,baseline,design,sha256:fingerprint(format,baseline,design)};
}
export function verifyPlan(plan, format) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan) || Object.keys(plan).length !== 4 ||
      !['baseline','design','format','sha256'].every(key=>Object.hasOwn(plan,key)) || plan.format !== format ||
      plan.sha256 !== fingerprint(format,plan.baseline,plan.design)) {
    throw Error('Plan format or SHA-256 does not match. Rebuild from the original baseline and design.');
  }
}
