import { distanceChange, measuredOutcome } from './outcome-review.mjs';

function requireValue(value, message) {
  if (!value) throw new Error(message);
}

function baseline(state, forecastId, observationRevision) {
  const forecast = state.forecasts.find(f => f.id === forecastId);
  const observation = forecast.history.find(h => h.revision === observationRevision);
  return {forecast, observation};
}

export function recordTaskRecheck(state,event,revision) {
  const {id,date,priorRevision} = event;
  const plan = state.rechecks.find(p => p.id === id);
  if (event.type === 'plan-recheck') {
    const disposition = state.dispositions.find(d => d.taskId === id);
    const task = state.tasks.find(t => t.id === id);
    requireValue(disposition && task?.completion, 'Choose a completed task assigned to a forecast miss.');
    requireValue(!plan, 'This task already has a recheck plan.');
    const history = state.taskHistory.filter(h => h.id === id);
    const completion = history.at(-1);
    requireValue(completion.kind === 'completed' && completion.revision === priorRevision,
      'Name the exact completion receipt for this task.');
    const lastDated = history.findLast(h => h.date !== null);
    requireValue(date >= lastDated.date, 'Plan predates the dated task history.');
    requireValue(event.due > date, 'Choose a check date after the planning date.');
    state.rechecks.push({id, revision, date, due:event.due, reviewer:event.reviewer, purpose:event.reason,
      completionRevision:priorRevision, forecastId:disposition.id, dispositionRevision:disposition.revision,
      observationRevision:disposition.observationRevision, status:'scheduled', history:[]});
    return;
  }
  requireValue(plan, 'Schedule the recheck before filing a response.');
  const previous = plan.history.at(-1);
  requireValue(priorRevision === (previous?.revision ?? plan.revision), 'Stale recheck receipt.');
  const originalReadingRevision = previous?.originalReadingRevision ??
    (Number.isFinite(previous?.reading) ? previous.revision : null);
  const correction = event.type === 'correct-recheck', withdrawal = event.type === 'withdraw-recheck';
  const amendment = correction || withdrawal;
  if (amendment) {
    requireValue(originalReadingRevision !== null, 'A recheck needs a numeric filing before amendment.');
    requireValue(date >= (previous.filingDate ?? previous.date), 'Amendment predates the current filing.');
    requireValue(!withdrawal || previous.kind !== 'withdrawal', 'This recheck is already withdrawn.');
  } else {
    requireValue(originalReadingRevision === null, 'A numeric reading already closed the recheck. Amend its current receipt.');
    requireValue(date >= plan.due && date >= (previous?.date ?? plan.date), 'Recheck predates its due date or previous filing.');
  }
  const entry = {revision,date:amendment ? previous.date : date};
  if (amendment) {
    Object.assign(entry,{kind:correction ? 'correction' : 'withdrawal',originalReadingRevision,
      supersedesRevision:priorRevision,filingDate:date,reviewer:event.reviewer,reason:event.reason});
  }
  if (withdrawal) {
    entry.status = 'withdrawn';
  } else if (event.type === 'recheck-missing') {
    requireValue(previous?.status !== 'missing' || previous.date !== date || previous.reason !== event.reason,
      'This absence was already recorded.');
    Object.assign(entry,{status:'missing',reason:event.reason});
  } else {
    const {forecast,observation} = baseline(state,plan.forecastId,plan.observationRevision);
    const {sameInputs, ...reading} = measuredOutcome(forecast,event);
    if (correction) {
      requireValue(reading.inputSha256 !== previous.inputSha256 || reading.resultSha256 !== previous.resultSha256,
        'The replacement packet is identical to the current recheck evidence.');
    } else {
      requireValue(previous?.status !== 'unavailable' || previous.date !== date ||
        previous.inputSha256 !== reading.inputSha256 || previous.source !== reading.source,
        'This unavailable reading was already recorded.');
    }
    Object.assign(entry,reading,{sameForecastReferenceInputs:sameInputs, sameBasisInputs:reading.inputSha256 === observation.inputSha256,
      movement:reading.reading === null ? null : distanceChange(observation.reading,reading.reading,forecast.expected)});
  }
  plan.status = entry.status;
  plan.history.push(entry);
}

export function taskRecheckReport(state,revision) {
  const tasks = [];
  for (const disposition of state.dispositions) {
    if (disposition.taskId === null) continue;
    const task = state.tasks.find(t => t.id === disposition.taskId);
    if (task.completion === null) continue;
    const {forecast,observation} = baseline(state,disposition.id,disposition.observationRevision);
    const completion = state.taskHistory.findLast(h => h.id === task.id);
    const plan = state.rechecks.find(p => p.id === task.id) ?? null;
    tasks.push({id:task.id,round:task.round,owner:task.owner,completion:task.completion,completionRevision:completion.revision,
      basis:{forecastId:forecast.id, dispositionRevision:disposition.revision, observationRevision:observation.revision,
        observationDate:observation.date, filingDate:observation.correctionDate ?? observation.date,
        source:observation.source, reading:observation.reading, expected:forecast.expected, tolerance:forecast.tolerance,
        app:forecast.reference.app, tool:forecast.reference.tool, row:forecast.row, metric:forecast.metric,
        unit:forecast.reference.unit, deltaUnit:forecast.reference.deltaUnit, currency:forecast.reference.currency ?? null,
        inputSha256:observation.inputSha256, resultSha256:observation.resultSha256,
        current:forecast.currentOutcomeRevision === observation.revision},plan,
      status:plan?.status ?? 'eligible', receipt:plan?.history.at(-1)?.revision ?? plan?.revision ?? completion.revision});
  }
  return {format:'decision-labs-task-rechecks/v1',revision,tasks};
}
