import { distanceChange } from './outcome-review.mjs';

// The observation revision identifies the native evidence within one forecast.
// A single intake can give multiple forecasts the same observation revision.
function measurement(forecast, entry) {
  return {
    id:forecast.id, round:forecast.round, option:forecast.option,
    forecastRevision:forecast.revision, decisionRevision:forecast.decisionRevision,
    observationRevision:entry.revision, observationDate:entry.date,
    filingDate:entry.correctionDate ?? entry.date, source:entry.source,
    referenceId:forecast.referenceId, app:forecast.reference.app, tool:forecast.reference.tool,
    row:forecast.row, metric:forecast.metric, currency:forecast.reference.currency ?? null,
    unit:forecast.reference.unit, deltaUnit:forecast.reference.deltaUnit,
    expected:forecast.expected, tolerance:forecast.tolerance, reading:entry.reading,
    delta:entry.delta, deltaExact:entry.deltaExact ?? null,
    inputSha256:entry.inputSha256, resultSha256:entry.resultSha256,
  };
}

export function checkDisposition(state, forecast, event) {
  const entry = forecast.history.at(-1);
  if (forecast.status !== 'outside-tolerance' || forecast.currentOutcomeRevision !== event.priorRevision) {
    throw Error('Name the current outside-tolerance observation for this forecast.');
  }
  if (event.date < (entry.correctionDate ?? entry.date)) throw Error('Disposition predates the evidence filing.');
  if (state.dispositions.some(d => d.id === forecast.id && d.observationRevision === event.priorRevision)) {
    throw Error('This exact observation already has a disposition.');
  }
  if (event.type === 'assign-miss' && event.due < event.date) throw Error('Task due date precedes the disposition.');
}

export function exceptionReport(state, revision) {
  const cases = state.forecasts.filter(f => f.status === 'outside-tolerance').map(forecast => {
    const disposition = state.dispositions.find(d =>
      d.id === forecast.id && d.observationRevision === forecast.currentOutcomeRevision);
    return {...measurement(forecast,forecast.history.at(-1)), dispositionRevision:disposition?.revision ?? null,
      dispositionKind:disposition?.kind ?? null};
  });
  const dispositions = state.dispositions.map(disposition => {
    const forecast = state.forecasts.find(f => f.id === disposition.id);
    const basis = forecast.history.find(h => h.revision === disposition.observationRevision);
    const task = disposition.taskId === null ? null : state.tasks.find(t => t.id === disposition.taskId);
    return {...disposition, basis:measurement(forecast,basis),
      basisCurrent:forecast.currentOutcomeRevision === basis.revision,
      currentStatus:forecast.status, currentOutcomeRevision:forecast.currentOutcomeRevision, task};
  });
  const assigned = dispositions.filter(d => d.task !== null);
  const reopenedMisses = [];
  for (const current of cases) {
    if (current.dispositionRevision !== null) continue;
    const previous = dispositions.findLast(d => d.id === current.id);
    if (!previous) continue;
    const priorReading = previous.basis.reading;
    reopenedMisses.push({id:current.id, observationRevision:current.observationRevision,
      priorDispositionRevision:previous.revision, priorObservationRevision:previous.observationRevision,
      reviewer:previous.reviewer, priorReading, reading:current.reading, unit:current.unit,
      movement:distanceChange(priorReading,current.reading,current.expected),
      changedSide:(priorReading < current.expected) !== (current.reading < current.expected)});
  }
  // A correction can leave two investigations open even after the new miss is reviewed.
  const open = new Map();
  for (const {id,task,observationRevision} of assigned) {
    if (task.completion !== null) continue;
    if (!open.has(id)) open.set(id,[]);
    open.get(id).push({id:task.id, owner:task.owner, due:task.due, observationRevision});
  }
  const overlappingInvestigations = [...open].filter(([,tasks])=>tasks.length > 1).map(([id,tasks])=>({id,tasks}));
  return {format:'decision-labs-forecast-exceptions/v1',revision,reopenedMisses,overlappingInvestigations,
    summary:{currentMisses:cases.length,unreviewed:cases.filter(c=>c.dispositionRevision === null).length,
      accepted:cases.filter(c=>c.dispositionKind === 'accept').length,
      assigned:cases.filter(c=>c.dispositionKind === 'assign').length,
      openTasks:assigned.filter(d=>d.task.completion === null).length,
      completedTasks:assigned.filter(d=>d.task.completion !== null).length,
      superseded:dispositions.filter(d=>!d.basisCurrent).length},cases,dispositions};
}
