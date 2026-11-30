import { createHash } from 'node:crypto';
import { nativeMeasurement } from './experiment-metrics.mjs';
import { packetFromSnapshot } from './experiment-model.mjs';

function requireValue(ok, reason) { if (!ok) throw Error(reason); }
const fingerprint = value => createHash('sha256').update(value).digest('hex');

export function forecastRecord(data, packet, round, revision) {
  const measurement = nativeMeasurement(packet,data.row,data.metric);
  return {...data,round,revision,decisionRevision:null,status:'proposed',history:[],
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
export function assessReading(reading, expected, tolerance) {
  const parts = [reading,expected,tolerance].map(decimalParts);
  const power = Math.min(...parts.map(p=>p.power));
  const [actual,target,margin] = parts.map(p=>BigInt(p.coefficient) * (10n ** BigInt(p.power-power)));
  const difference = actual-target;
  const absolute = difference < 0n ? -difference : difference;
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

export function recordObservation(forecast, event, revision) {
  requireValue(forecast.decisionRevision && forecast.status !== 'not-selected',
    'Only the selected option can be reviewed after its decision.');
  requireValue(!['within-tolerance','outside-tolerance'].includes(forecast.status),
    'A numeric observation already closed this forecast.');
  const previous = forecast.history.at(-1);
  requireValue(event.date >= forecast.due && (!previous || event.date >= previous.date),
    'Review date must reach the due date and follow recorded observations.');
  let entry = {revision,date:event.date};
  if (event.type === 'missing') {
    requireValue(!(previous?.status === 'missing' && previous.date === event.date && previous.reason === event.reason),
      'This missing observation was already recorded.');
    entry = {...entry,status:'missing',reason:event.reason};
  } else {
    const packet = packetFromSnapshot(event.packet);
    const ref = forecast.reference;
    requireValue(packet.tool === ref.tool && packet.review.currency === ref.currency,
      'Observation must use the original native review and currency.');
    const reading = nativeMeasurement(packet,forecast.row,forecast.metric);
    requireValue(reading.app === ref.app && reading.unit === ref.unit,
      'Observation must use the original workbench and unit.');
    const inputSha256 = fingerprint(packet.inputJSON);
    requireValue(!(previous?.status === 'unavailable' && previous.date === event.date &&
      previous.inputSha256 === inputSha256 && previous.source === event.source), 'This unavailable packet was already recorded.');
    entry = {...entry,source:event.source,rowLabel:reading.label,reading:reading.value,inputSha256,
      resultSha256:fingerprint(JSON.stringify(packet.review)),sameInputs:inputSha256 === ref.inputSha256,
      ...(reading.value === null ? {status:'unavailable'} : assessReading(reading.value,forecast.expected,forecast.tolerance))};
  }
  forecast.history.push(entry);
  forecast.status = entry.status;
}
