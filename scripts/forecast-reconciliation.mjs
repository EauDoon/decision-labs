import { validReviewDay } from './outcome-review.mjs';

const followUp = {
  awaiting: 'collect-observation',
  missing: 'follow-up-missing',
  unavailable: 'resolve-unavailable',
  withdrawn: 'replace-withdrawn',
};
const byDeadline = (a,b) => a.due.localeCompare(b.due) || a.round - b.round ||
  (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function reconcileForecasts(state, revision, asOf) {
  if (!validReviewDay(asOf)) throw Error('Expected a valid reconciliation date (YYYY-MM-DD).');
  const queue = [], upcoming = [];
  const summary = { total:state.forecasts.length, selected:0, proposed:0, notSelected:0,
    measured:0, dueToday:0, overdue:0, upcoming:0 };
  const owners = new Map(state.decisions.map(d => [d.revision, d.owner]));
  for (const forecast of state.forecasts) {
    if (!forecast.decisionRevision) { summary.proposed++; continue; }
    if (forecast.status === 'not-selected') { summary.notSelected++; continue; }
    summary.selected++;
    // A correction retains its original observation date. Its filing date determines visibility.
    const visible = forecast.history.filter(entry => (entry.correctionDate ?? entry.date) <= asOf);
    const entry = visible.at(-1);
    const status = entry?.status ?? 'awaiting';
    if (status === 'within-tolerance' || status === 'outside-tolerance') {
      summary.measured++;
      continue;
    }
    const days = (Date.parse(asOf) - Date.parse(forecast.due)) / 86400000;
    const timing = days > 0 ? 'overdue' : days === 0 ? 'due-today' : 'upcoming';
    const priorPacket = visible.slice(0,-1).reverse().find(item => item.inputSha256);
    const row = { id:forecast.id, round:forecast.round, owner:owners.get(forecast.decisionRevision),
      option:forecast.option, forecastRevision:forecast.revision, decisionRevision:forecast.decisionRevision,
      due:forecast.due, timing, daysPastDue:Math.max(0,days), daysUntilDue:Math.max(0,-days),
      status, action:followUp[status], nextCommand:entry?.kind ? 'correct' : 'observe',
      targetRevision:entry?.kind ? entry.revision : null, reviewRevision:entry?.revision ?? null,
      reviewDate:entry?.correctionDate ?? entry?.date ?? null,
      source:entry?.source ?? null, reason:entry?.reason ?? null,
      packetRevision:entry?.inputSha256 ? entry.revision : null,
      previousPacketRevision:priorPacket?.revision ?? null,
      referenceId:forecast.referenceId, referenceInputSha256:forecast.reference.inputSha256,
      referenceResultSha256:forecast.reference.resultSha256, app:forecast.reference.app,
      tool:forecast.reference.tool, row:forecast.row, metric:forecast.metric,
      currency:forecast.reference.currency ?? null, unit:forecast.reference.unit,
      expected:forecast.expected, tolerance:forecast.tolerance, deltaUnit:forecast.reference.deltaUnit };
    if (days < 0) { upcoming.push(row); summary.upcoming++; }
    else { queue.push(row); if (days === 0) summary.dueToday++; else summary.overdue++; }
  }
  return { format:'decision-labs-forecast-reconciliation/v1', revision, asOf, summary,
    queue:queue.sort(byDeadline), upcoming:upcoming.sort(byDeadline) };
}
