// Count one current outcome for each precommitted forecast at a journal cutoff.
const statusCount = {
  proposed: 'proposed', 'not-selected': 'notSelected', awaiting: 'awaiting', missing: 'missing',
  unavailable: 'unavailable', withdrawn: 'withdrawn', 'within-tolerance': 'within', 'outside-tolerance': 'outside',
};

function fraction(numerator, denominator) {
  return { numerator, denominator, ratio: denominator ? numerator / denominator : null };
}

function summarize(rows) {
  const counts = Object.fromEntries(Object.values(statusCount).map(key => [key, 0]));
  let belowTolerance = 0;
  let aboveTolerance = 0;
  let amended = 0;
  let reversed = 0;
  for (const row of rows) {
    counts[statusCount[row.status]]++;
    // The verdict already accounts for decimal precision and inclusive boundaries.
    if (row.status === 'outside-tolerance') {
      if (row.reading < row.expected) belowTolerance++;
      else aboveTolerance++;
    }
    if (row.currentOutcomeRevision !== row.originalOutcomeRevision) amended++;
    if (row.originalVerdict && row.reading !== null && row.status !== row.originalVerdict) reversed++;
  }
  const measured = counts.within + counts.outside;
  const selected = measured + counts.awaiting + counts.missing + counts.unavailable + counts.withdrawn;
  return { total: rows.length, selected, measured, ...counts, belowTolerance, aboveTolerance, amended, reversed,
    coverage: fraction(measured, selected),
    withinAmongMeasured: fraction(counts.within, measured),
    withinAmongSelected: fraction(counts.within, selected) };
}

function nativeIdentity({ app, tool, row, metric, currency, unit }) {
  return { app, tool, row, metric, currency: currency ?? null, unit };
}

function forecastRow(forecast) {
  const latest = forecast.history.at(-1);
  const original = forecast.history.find(entry => entry.revision === forecast.originalOutcomeRevision);
  return {
    id: forecast.id, option: forecast.option, round: forecast.round, status: forecast.status,
    forecastRevision: forecast.revision, decisionRevision: forecast.decisionRevision, due: forecast.due,
    referenceId: forecast.referenceId, ...nativeIdentity({ ...forecast.reference, row: forecast.row, metric: forecast.metric }), expected: forecast.expected,
    tolerance: forecast.tolerance, deltaUnit: forecast.reference.deltaUnit, reading: latest?.reading ?? null,
    delta: latest?.delta ?? null, deltaExact: latest?.deltaExact ?? null,
    originalOutcomeRevision: forecast.originalOutcomeRevision, originalVerdict: original?.status ?? null,
    currentOutcomeRevision: forecast.currentOutcomeRevision, reviewRevision: latest?.revision ?? null,
    packetRevision: latest?.inputSha256 ? latest.revision : null,
    reviewDate: latest?.correctionDate ?? latest?.date ?? null,
    observationDate: latest && latest.status !== 'missing' ? latest.date : null,
    correctionDate: latest?.correctionDate ?? null,
    source: latest?.source ?? null, reason: latest?.reason ?? null,
  };
}

export function forecastScorecard(state, revision) {
  const forecasts = state.forecasts.map(forecastRow);
  const rounds = Array.from({ length: state.round }, (_, index) => {
    const round = index + 1;
    const decision = state.decisions.find(item => item.round === round);
    return { round, decisionRevision: decision?.revision ?? null, option: decision?.option ?? null,
      owner: decision?.owner ?? null, summary: summarize(forecasts.filter(row => row.round === round)) };
  });
  const groups = new Map();
  for (const row of forecasts) {
    const identity = nativeIdentity(row);
    const key = JSON.stringify(identity);
    if (!groups.has(key)) groups.set(key, { identity, rows: [] });
    groups.get(key).rows.push(row);
  }
  const metrics = Array.from(groups.values(), ({ identity, rows }) => ({ ...identity, summary: summarize(rows) }));
  const inputs = new Map(), verdictChanges = [];
  for (const {id, reference, history} of state.forecasts) {
    const latest = history.at(-1);
    if (latest?.reading != null) {
      const key = JSON.stringify([reference.app, reference.tool, latest.inputSha256]);
      if (!inputs.has(key)) inputs.set(key, []);
      inputs.get(key).push({id, packetRevision: latest.revision});
    }
    // An amendment can be reversed later, leaving the original and current verdict equal.
    for (const [index, entry] of history.entries()) {
      if (!entry.kind || entry.status === history[index-1].status) continue;
      verdictChanges.push({id, before: history[index-1].status, after: entry.status,
        priorRevision: entry.supersedesRevision, revision: entry.revision});
    }
  }
  verdictChanges.sort((a,b) => a.revision - b.revision);
  const sharedInputs = [...inputs.values()].filter(group => group.length > 1);
  return { format: 'decision-labs-forecast-scorecard/v1', revision, summary: summarize(forecasts),
    rounds, metrics, forecasts, sharedInputs, verdictChanges };
}
