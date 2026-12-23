import { exceptionReport } from './forecast-exceptions.mjs';
// Ratings are judgments on a common 0..4 scale. Native review metrics retain
// their original units; they are referenced as evidence and never totaled.
const byId = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const sortedById = (items) => [...items].sort((a, b) => byId(a.id, b.id));

export function compareOptions(state, omitCriterion = null) {
  const criteria = sortedById(state.criteria.filter(item => item.id !== omitCriterion));
  const possible = criteria.reduce((total, criterion) => total + 4 * criterion.weight, 0);
  const ratings = new Map();
  for (const rating of state.ratings) {
    if (!ratings.has(rating.option)) ratings.set(rating.option, new Map());
    ratings.get(rating.option).set(rating.criterion, rating.score);
  }
  const rows = sortedById(state.options).map(({id}) => {
    const scores = ratings.get(id);
    let points = 0;
    const missing = [];
    for (const criterion of criteria) {
      if (scores?.has(criterion.id)) points += criterion.weight * scores.get(criterion.id);
      else missing.push(criterion.id);
    }
    return {option: id, points, possible, missing, rank: null};
  });
  const complete = rows.length >= 2 && criteria.length > 0 && rows.every(row => row.missing.length === 0);
  if (complete) {
    rows.sort((a, b) => b.points - a.points || byId(a.option, b.option));
    rows.forEach((row, index) => {
      row.rank = index && row.points === rows[index - 1].points ? rows[index - 1].rank : index + 1;
    });
  }
  return {rows, leaders: rows.filter(row => row.rank === 1).map(row => row.option), complete};
}

// Every missing rating can independently take any integer from 0 to 4.
// The extreme scores for an option and its rivals are jointly attainable.
export function scoreBounds(state, revision) {
  const {rows, complete} = compareOptions(state);
  const weights = new Map(state.criteria.map(c => [c.id,c.weight]));
  if (rows.length < 2 || !weights.size) return {revision,complete,rows:[]};
  const ranges = rows.map(({option,points,missing}) => ({
    option, minimum:points, maximum:points + missing.reduce((sum,id) => sum + 4 * weights.get(id),0), missing,
  })).sort((a,b) => byId(a.option,b.option));
  const bounds = ranges.map(row => {
    const rivals = ranges.filter(other => other !== row);
    const bestFloor = Math.max(...rivals.map(other => other.minimum));
    const bestCeiling = Math.max(...rivals.map(other => other.maximum));
    return {...row, canLead:row.maximum >= bestFloor, canLeadAlone:row.maximum > bestFloor,
      alwaysLeads:row.minimum >= bestCeiling};
  });
  return {revision,complete,rows:bounds};
}

export function sensitivity(state) {
  const baseline = compareOptions(state);
  return sortedById(state.criteria).map(({id}) => {
    const result = compareOptions(state, id);
    const changed = baseline.complete && result.complete
      ? baseline.leaders.length !== result.leaders.length ||
        result.leaders.some((leader, index) => leader !== baseline.leaders[index])
      : null;
    return {omitted: id, changed, ...result};
  });
}

// Revisit one recorded judgment at a time. All competing totals stay fixed.
export function scoreRanges(state, revision) {
  const {complete, leaders, rows} = compareOptions(state);
  const missing = rows.filter(row => row.missing.length)
    .map(row => ({option:row.option, criteria:row.missing}));
  const report = {revision, complete, leaders, missing, ratings:[]};
  if (!complete) return report;

  const weights = new Map(state.criteria.map(c => [c.id,c.weight]));
  const totals = new Map(rows.map(row => [row.option,row.points]));
  const ordered = [...state.ratings].sort((a,b) => byId(a.option,b.option) || byId(a.criterion,b.criterion));
  for (const {option,criterion,score} of ordered) {
    const rivals = rows.filter(row => row.option !== option);
    const best = rivals[0].points;
    const top = rivals.filter(row => row.points === best).map(row => row.option);
    const alternatives = [];
    for (let value = 0; value <= 4; value++) {
      const points = totals.get(option) + (value - score) * weights.get(criterion);
      const winners = points > best ? [option] : points < best ? top : [...top,option].sort(byId);
      const changed = winners.length !== leaders.length || winners.some((id,i) => id !== leaders[i]);
      alternatives.push({score:value, points, leaders:winners, changed});
    }
    report.ratings.push({option, criterion, score, bestRivalPoints:best, alternatives});
  }
  return report;
}

// Change one weight at a time. Reuse the fixed part of each score instead
// of rebuilding a full comparison and sorting it for every possible weight.
export function weightRanges(state, revision) {
  const {complete, leaders, rows} = compareOptions(state);
  const missing = rows.filter(row => row.missing.length)
    .map(row => ({option:row.option, criteria:row.missing}));
  const report = {revision, complete, leaders, missing, criteria:[]};
  if (!complete) return report;

  const points = new Map(rows.map(row => [row.option, row.points]));
  for (const {id,weight} of sortedById(state.criteria)) {
    const ratings = state.ratings.filter(r => r.criterion === id)
      .sort((a,b) => byId(a.option,b.option));
    const ranges = [];
    for (let w = 1; w <= 100; w++) {
      const scores = ratings.map(r => points.get(r.option) + (w - weight) * r.score);
      const best = Math.max(...scores);
      const winners = ratings.filter((_,i) => scores[i] === best).map(r => r.option);
      const last = ranges.at(-1);
      if (last && winners.length === last.leaders.length && winners.every((id,i) => id === last.leaders[i])) {
        last.to = w;
      } else {
        ranges.push({from:w, to:w, leaders:winners});
      }
    }
    report.criteria.push({criterion:id, weight, ranges});
  }
  return report;
}

// User-entered text stays on one logical line even when a report is printed
// to a terminal or copied into a review. Preserve Unicode prose and escape
// terminal and bidirectional formatting controls as visible code points.
function field(value) {
  return JSON.stringify(String(value)).replace(/[\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/gu,
    character => '\\u' + character.codePointAt(0).toString(16).padStart(4, '0'));
}

function rowLine(row) {
  const rank = row.rank === null ? 'unranked' : 'rank ' + row.rank;
  const missing = row.missing.length ? ', missing ' + row.missing.map(field).join(', ') : '';
  return `${field(row.option)} | ${row.points}/${row.possible} weighted points | ${rank}${missing}`;
}

function recheckHistoryLine(h) {
  let line = '  Revision ' + h.revision + ' | ' + h.date + ' | ' + h.status + ' | ';
  if (h.kind) {
    line += h.kind + ' filed ' + h.filingDate + ' by ' + field(h.reviewer) +
      ' | supersedes revision ' + h.supersedesRevision + ' | reason ' + field(h.reason);
    if (h.kind === 'withdrawal') return line;
    line += ' | ';
  }
  if (h.status === 'missing') return line + field(h.reason);
  return line + field(h.source) + (h.reading === null ? '' : ' | native reading ' + h.reading + ' | ' + h.movement);
}

export function renderReport(state, revision) {
  const comparison = compareOptions(state);
  const sections = [];
  function section(title, lines) {
    sections.push([title, ...(lines.length ? lines : ['(none)'])].join('\n'));
  }
  section('Decision workshop', [
    'Question ' + field(state.question), 'Workshop owner ' + field(state.owner),
    `Round ${state.round} | revision ${revision}`,
  ]);
  section('Alternatives', sortedById(state.options).map(o => field(o.id) + ' | ' + field(o.label)));
  section('Weighted criteria', sortedById(state.criteria).map(c =>
    `${field(c.id)} | weight ${c.weight} | ${field(c.label)}`));
  section('Native review evidence', sortedById(state.evidence).map(e =>
    `${field(e.id)} | ${field(e.app)} / ${field(e.tool)} | ${e.rows} rows | input SHA-256 ${field(e.input)} | result SHA-256 ${field(e.result)}`));
  if (state.experiments?.length) {
    section('Paired native experiments', state.experiments.flatMap(experiment => {
      const p = experiment.prediction;
      const number = n => n === null ? 'unavailable' : String(n);
      return [
        `Round ${experiment.round} | ${field(experiment.id)} | ${field(experiment.question)}`,
        ...experiment.inputs.map(input => `  Evidence ${field(input.id)} | input SHA-256 ${field(input.sha256)}`),
        ...experiment.changes.map(c => `  ${field(c.path)}: ${c.from} to ${c.to} | ${field(c.reason)}`),
        `  ${field(p.row)} / ${field(p.metric)} | ${field(p.label)} | ${number(p.before)} to ${number(p.after)} ${field(p.unit)} | delta ${number(p.delta)} ${field(p.deltaUnit)} | predicted ${p.direction} | ${p.verdict}`,
      ];
    }));
  }
  if (state.sweeps?.length) {
    section('Sampled decision thresholds', state.sweeps.flatMap(sweep => {
      const target = sweep.target;
      return [
        'Round ' + sweep.round + ' | ' + field(sweep.id) + ' | ' + field(sweep.question),
        '  Plan SHA-256 ' + sweep.planSha256,
        '  Input ' + field(sweep.axis.path) + ' | baseline ' + sweep.axis.from + ' | ' + field(sweep.axis.reason),
        '  Target ' + field(target.row) + ' / ' + field(target.metric) + ' ' + target.operator + ' ' + target.value + ' ' + field(target.unit),
        ...sweep.points.map(p => '  ' + field(p.id) + ' | input ' + p.value + (p.baseline ? ' (baseline)' : '') +
          ' | ' + field(p.label) + ' | reading ' + (p.reading === null ? 'unavailable' : p.reading) + ' | ' + p.status),
        ...(sweep.crossings.length ? sweep.crossings.map(c =>
          '  Crossing ' + c.number + ' ' + c.direction + ' between sampled inputs ' + c.from + ' and ' + c.to +
          ' | evidence ' + c.evidence.map(field).join(', ')) : ['  No crossing between adjacent available readings.']),
      ];
    }));
  }
  section('Reviewer judgments', [...state.ratings].sort((a, b) =>
    byId(a.option, b.option) || byId(a.criterion, b.criterion)).map(r =>
    `${field(r.option)} / ${field(r.criterion)} | ${r.score}/4 | reason ${field(r.reason)} | evidence ${[...r.evidence].sort(byId).map(field).join(', ')}`));
  section('Comparison', [
    'Weighted points sum the reviewer score times the criterion weight. Native replay verifies the cited packet results. The scores and weights express reviewer judgment.',
    comparison.complete ? 'Leaders ' + comparison.leaders.map(field).join(', ')
      : 'Incomplete comparison. Ranking requires two alternatives, at least one criterion and a score in every cell.',
    ...comparison.rows.map(rowLine),
  ]);
  section('Sensitivity to removing one criterion', sensitivity(state).map(s => {
    const change = s.changed === null ? 'leader change unassessable'
      : s.changed ? 'leaders change' : 'leaders unchanged';
    const leaders = s.complete ? ' | leaders ' + s.leaders.map(field).join(', ') : '';
    return `Omit ${field(s.omitted)} | ${change}${leaders}`;
  }));
  section('Dissent', state.challenges.map(c =>
    `Round ${c.round} | ${field(c.id)} | option ${field(c.option)} | ${field(c.reason)} | ${c.resolution === null ? 'open' : 'resolved: ' + field(c.resolution)}`));
  section('Recorded decisions', state.decisions.flatMap(d => [
    `Round ${d.round} | revision ${d.revision} | chose ${field(d.option)} | decision owner ${field(d.owner)} | reason ${field(d.reason)}`,
    ...(d.override === null ? [] : ['  Override rationale ' + field(d.override)]),
    ...d.ranking.map(row => '  At decision: ' + rowLine(row)),
  ]));
  if (state.forecasts?.length) {
    section('Prospective outcome reviews', state.forecasts.flatMap(f => [
      'Round ' + f.round + ' | forecast ' + field(f.id) + ' | option ' + field(f.option) +
        ' | committed at revision ' + f.revision + ' | ' + f.status,
      '  Review due ' + f.due + ' | ' + field(f.reference.app) + ' / ' + field(f.reference.tool) + ' / ' +
        field(f.row) + ' / ' + field(f.metric) + ' | expected ' + f.expected + ' ' + field(f.reference.unit) +
        ' | absolute tolerance ' + f.tolerance + ' ' + field(f.reference.deltaUnit),
      '  Reference ' + field(f.referenceId) + ' | ' + field(f.reference.rowLabel) + ' | reading ' +
        (f.reference.reading === null ? 'unavailable' : f.reference.reading) + ' | input SHA-256 ' +
        f.reference.inputSha256 + ' | result SHA-256 ' + f.reference.resultSha256,
      ...(f.history.some(h => h.kind) ? ['  Original numerical outcome revision ' + f.originalOutcomeRevision +
        ' | current outcome revision ' + f.currentOutcomeRevision] : []),
      ...f.history.map(h => {
        let at = '  Revision ' + h.revision + ' | ' + h.date + ' | ' + h.status;
        if (h.kind) {
          at += ' | ' + h.kind + ' filed ' + h.correctionDate + ' | supersedes revision ' + h.supersedesRevision +
            ' | reason ' + field(h.reason);
          if (h.kind === 'withdrawal') return at;
        }
        if (h.status === 'missing') return at + ' | ' + field(h.reason);
        const value = h.reading === null ? 'unavailable' : h.reading + ' ' + field(f.reference.unit);
        const variance = h.reading === null ? '' : ' | observed minus expected ' +
          (h.delta ?? h.deltaExact) + ' ' + field(f.reference.deltaUnit);
        return at + ' | ' + field(h.rowLabel) + ' | native reading ' + value + variance + ' | source ' +
          field(h.source) + ' | input SHA-256 ' + h.inputSha256 + ' | result SHA-256 ' + h.resultSha256 +
          (h.sameInputs ? ' | identical reference inputs' : '');
      }),
    ]));
  }
  if (state.dispositions?.length) {
    section('Forecast miss dispositions', exceptionReport(state,revision).dispositions.map(d =>
      'Round ' + d.basis.round + ' | forecast ' + field(d.id) + ' | observation revision ' + d.observationRevision +
      ' | disposition revision ' + d.revision + ' | ' + d.date + ' | ' + d.kind + ' | reviewer ' + field(d.reviewer) +
      ' | reason ' + field(d.reason) + (d.task ? ' | task ' + field(d.task.id) : '') +
      (d.basisCurrent ? ' | current evidence' : ' | superseded evidence')));
  }
  section('Commitments', state.tasks.map(t =>
    `Round ${t.round} | ${field(t.id)} | owner ${field(t.owner)} | due ${field(t.due)} | ${field(t.text)} | ${t.completion === null ? 'open' : 'completed: ' + field(t.completion)}`));
  const transfers = (state.taskHistory ?? []).filter(h =>
    ['offered','accepted','declined','cancelled'].includes(h.kind) || h.closedOfferRevision);
  if (transfers.length) {
    section('Task transfers', transfers.map(h => {
      const prefix = 'Task ' + field(h.id) + ' | revision ' + h.revision;
      if (h.kind === 'completed') return prefix + ' | completion closed pending offer ' + h.closedOfferRevision;
      if (h.kind === 'offered') return prefix + ' | ' + h.date + ' | offer from ' + field(h.from) +
        ' to ' + field(h.to) + ' | proposed due ' + h.due + ' | reason ' + field(h.reason);
      return prefix + ' | ' + h.date + ' | ' + h.kind + ' offer ' + h.offerRevision + ' | ' +
        field(h.from ?? h.to) + ' | reason ' + field(h.reason);
    }));
  }
  if (state.rechecks?.length) {
    section('Post-completion rechecks', state.rechecks.flatMap(plan => [
      'Task ' + field(plan.id) + ' | completion revision ' + plan.completionRevision + ' | forecast ' +
        field(plan.forecastId) + ' observation ' + plan.observationRevision + ' | planned ' + plan.date +
        ' at revision ' + plan.revision + ' | due ' + plan.due + ' | reviewer ' + field(plan.reviewer) +
        ' | purpose ' + field(plan.purpose) + ' | ' + plan.status,
      ...plan.history.map(recheckHistoryLine),
    ]));
  }
  section('Retrospective outcomes', state.outcomes.map(o => `Round ${o.round} | ${field(o.note)}`));
  section('Reopening history', state.reopenings.map(o => `Round ${o.round} | ${field(o.reason)}`));
  return sections.join('\n\n') + '\n';
}
