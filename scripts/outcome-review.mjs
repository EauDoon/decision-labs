import { createHash } from 'node:crypto';
import { nativeMeasurement } from './experiment-metrics.mjs';
import { packetFromSnapshot } from './experiment-model.mjs';

function requireValue(ok, reason) { if (!ok) throw Error(reason); }
const fingerprint = value => createHash('sha256').update(value).digest('hex');

export function validReviewDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const day = new Date(value + 'T00:00:00Z');
  return Number.isFinite(day.valueOf()) && day.toISOString().slice(0,10) === value;
}

export function forecastRecord(data, packet, round, revision) {
  const measurement = nativeMeasurement(packet,data.row,data.metric);
  return {...data,round,revision,decisionRevision:null,originalOutcomeRevision:null,currentOutcomeRevision:null,status:'proposed',history:[],
    reference:{app:measurement.app,tool:measurement.tool,currency:packet.review.currency,
      rowLabel:measurement.label,reading:measurement.value,unit:measurement.unit,
      deltaUnit:measurement.unit === '%' ? 'percentage points' : measurement.unit,
      inputSha256:fingerprint(packet.inputJSON),resultSha256:fingerprint(JSON.stringify(packet.review))}};
}

// Compare the decimal representations actually printed by the model. This
// keeps decimal boundary judgments inclusive without a global epsilon.
function decimalParts(value) {
  const [mantissa,exponent = '0'] = String(value).toLowerCase().split('e');
  const [whole,fraction = ''] = mantissa.replace('-','').split('.');
  const digits = (whole + fraction).replace(/^0+/,'');
  if (!digits) return {coefficient:'0',power:0};
  const significant = digits.replace(/0+$/,'');
  return {coefficient:(mantissa.startsWith('-') ? '-' : '') + significant,
    power:Number(exponent) - fraction.length + digits.length - significant.length};
}

// Forecasts and packets store JSON numbers. Accept equivalent decimal notation
// only if the resulting number describes exactly the reviewer's stated value.
export function forecastNumber(text) {
  requireValue(typeof text === 'string' && /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(text),
    'Expected a decimal number.');
  const value = Number(text);
  requireValue(Number.isFinite(value),'Decimal number is outside the representable range.');
  const authored = decimalParts(text), stored = decimalParts(value);
  requireValue(authored.coefficient === stored.coefficient && authored.power === stored.power,
    'Expected a decimal that can be stored without rounding. Choose an explicit precision.');
  return value;
}
function scaledDecimals(values) {
  const parts = values.map(decimalParts);
  const power = Math.min(...parts.map(p=>p.power));
  return {power, integers:parts.map(p=>BigInt(p.coefficient) * (10n ** BigInt(p.power-power)))};
}

const magnitude = value => value < 0n ? -value : value;

export function distanceChange(before, after, expected) {
  const {integers:[a,b,target]} = scaledDecimals([before,after,expected]);
  const first = magnitude(a-target), second = magnitude(b-target);
  return second < first ? 'closer' : second > first ? 'farther' : 'same-distance';
}

export function assessReading(reading, expected, tolerance) {
  const {power,integers:[actual,target,margin]} = scaledDecimals([reading,expected,tolerance]);
  const difference = actual-target;
  const absolute = magnitude(difference);
  const exact = String(difference)+'e'+power;
  const delta = Number(exact);
  return {status:absolute <= margin ? 'within-tolerance' : 'outside-tolerance',
    delta:Number.isFinite(delta) ? delta : null,
    ...(Number.isFinite(delta) ? {} : {deltaExact:exact})};
}

export function selectForecasts(forecasts, decision) {
  for (const forecast of forecasts.filter(f=>f.round === decision.round)) {
    forecast.decisionRevision = decision.revision;
    forecast.status = forecast.option === decision.option ? 'awaiting' : 'not-selected';
  }
}

export function measuredOutcome(forecast,event) {
  const packet = packetFromSnapshot(event.packet);
  const ref = forecast.reference;
  requireValue(packet.tool === ref.tool && packet.review.currency === ref.currency,
    'Observation must use the original native review and currency.');
  const reading = nativeMeasurement(packet,forecast.row,forecast.metric);
  requireValue(reading.app === ref.app && reading.unit === ref.unit,
    'Observation must use the original workbench and unit.');
  const inputSha256 = fingerprint(packet.inputJSON);
  return {source:event.source,rowLabel:reading.label,reading:reading.value,inputSha256,
    resultSha256:fingerprint(JSON.stringify(packet.review)),sameInputs:inputSha256 === ref.inputSha256,
    ...(reading.value === null ? {status:'unavailable'} : assessReading(reading.value,forecast.expected,forecast.tolerance))};
}

export function recordObservation(forecast, event, revision) {
  requireValue(forecast.decisionRevision && forecast.status !== 'not-selected',
    'Only the selected option can be reviewed after its decision.');
  requireValue(!forecast.currentOutcomeRevision,
    'A numeric observation already closed this forecast. Use correct or withdraw with its current outcome revision.');
  const previous = forecast.history.at(-1);
  requireValue(event.date >= forecast.due && (!previous || event.date >= previous.date),
    'Review date must reach the due date and follow recorded observations.');
  let entry = {revision,date:event.date};
  if (event.type === 'missing') {
    requireValue(!(previous?.status === 'missing' && previous.date === event.date && previous.reason === event.reason),
      'This missing observation was already recorded.');
    entry = {...entry,status:'missing',reason:event.reason};
  } else {
    const result = measuredOutcome(forecast,event);
    requireValue(!(previous?.status === 'unavailable' && previous.date === event.date &&
      previous.inputSha256 === result.inputSha256 && previous.source === event.source), 'This unavailable packet was already recorded.');
    entry = {...entry,...result};
    if (result.reading !== null) {
      forecast.originalOutcomeRevision = revision;
      forecast.currentOutcomeRevision = revision;
    }
  }
  forecast.history.push(entry);
  forecast.status = entry.status;
}

export function reviseObservation(forecast,event,revision) {
  requireValue(forecast.currentOutcomeRevision && event.priorRevision === forecast.currentOutcomeRevision,
    'The target must be this forecast’s current outcome revision.');
  const previous = forecast.history.at(-1);
  requireValue(event.date >= (previous.correctionDate ?? previous.date),
    'The correction date precedes the current outcome filing.');
  const entry = {revision,date:previous.date,correctionDate:event.date,supersedesRevision:previous.revision,reason:event.reason};
  if (event.type === 'withdraw') {
    requireValue(previous.status !== 'withdrawn','This outcome has already been withdrawn.');
    Object.assign(entry,{kind:'withdrawal',status:'withdrawn'});
  } else {
    const result = measuredOutcome(forecast,event);
    requireValue(result.inputSha256 !== previous.inputSha256 || result.resultSha256 !== previous.resultSha256,
      'The replacement native packet is identical to the current evidence.');
    Object.assign(entry,{kind:'correction'},result);
  }
  forecast.history.push(entry);
  forecast.currentOutcomeRevision = revision;
  forecast.status = entry.status;
}
