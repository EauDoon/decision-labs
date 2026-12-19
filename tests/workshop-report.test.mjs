import assert from 'node:assert/strict';
import test from 'node:test';
import {compareOptions, sensitivity, renderReport, weightRanges, scoreBounds} from '../scripts/workshop-report.mjs';

function fixture() {
  const state = {
    question: 'Which timetable?', owner: 'chair', round: 2,
    options: ['west', 'east', 'north'].map(id => ({id, label: id + ' route'})),
    criteria: [{id: 'speed', label: 'Travel time', weight: 3}, {id: 'access', label: 'Coverage', weight: 1}],
    evidence: [{id: 'coverage', app: 'common-cart', tool: 'coverage', input: 'a'.repeat(64), result: 'b'.repeat(64), rows: 8}],
    ratings: [], challenges: [], decisions: [], tasks: [], outcomes: [], reopenings: [],
  };
  for (const [option, speed, access] of [['west', 4, 0], ['east', 3, 3], ['north', 0, 4]]) {
    for (const [criterion, score] of [['speed', speed], ['access', access]]) {
      state.ratings.push({option, criterion, score, reason: 'Reviewer inspected the local scenario', evidence: ['coverage']});
    }
  }
  return state;
}

test('compare weighted judgments with zero scores, shared first place and competition ranking', () => {
  const state = fixture();
  const before = structuredClone(state);
  const {rows, leaders, complete} = compareOptions(state);
  assert.equal(complete, true);
  assert.deepEqual(leaders, ['east', 'west']);
  assert.deepEqual(rows.map(r => [r.option, r.points, r.possible, r.rank, r.missing]), [
    ['east', 12, 16, 1, []], ['west', 12, 16, 1, []], ['north', 4, 16, 3, []],
  ]);
  assert.deepEqual(state, before);
});

test('integer weight ranges retain single-weight ties, two changes and both endpoints', () => {
  const state = fixture();
  const before = structuredClone(state);
  const result = weightRanges(state, 12);
  assert.deepEqual(result.leaders, ['east','west']);
  assert.deepEqual(result.criteria[0], {criterion:'access', weight:1, ranges:[
    {from:1, to:1, leaders:['east','west']},
    {from:2, to:8, leaders:['east']},
    {from:9, to:9, leaders:['east','north']},
    {from:10, to:100, leaders:['north']},
  ]});
  assert.deepEqual(state, before);
  state.criteria = state.criteria.slice(0,1);
  state.ratings = state.ratings.filter(r => r.criterion === 'speed');
  assert.deepEqual(weightRanges(state,13).criteria[0].ranges, [{from:1,to:100,leaders:['west']}]);
});

test('coverage gaps suppress all ranks, even on complete alternatives', () => {
  const state = fixture();
  state.ratings = state.ratings.filter(r => r.option !== 'north');
  const result = compareOptions(state);
  assert.equal(result.complete, false);
  assert.deepEqual(result.leaders, []);
  assert.ok(result.rows.every(r => r.rank === null));
  assert.deepEqual(result.rows.find(r => r.option === 'north').missing, ['access', 'speed']);
  assert.ok(sensitivity(state).every(r => r.changed === null));
  assert.equal(compareOptions({...state, criteria: []}).complete, false);
  assert.equal(compareOptions({...state, options: [state.options[0]]}).complete, false);
});

test('leave-one-out recomputes each set of leaders including tie breaks and stable results', () => {
  const state = fixture();
  assert.deepEqual(sensitivity(state).map(r => [r.omitted, r.changed, r.leaders, r.rows[0].possible]), [
    ['access', true, ['west'], 12], ['speed', true, ['north'], 4],
  ]);
  for (const r of state.ratings) r.score = r.option === 'west' ? 4 : 0;
  assert.ok(sensitivity(state).every(row => row.changed === false));
  state.criteria = state.criteria.slice(0, 1);
  const [single] = sensitivity(state);
  assert.equal(single.complete, false);
  assert.equal(single.changed, null);
});

test('report preserves evidence fingerprints, human rationale, past choice snapshot and follow-up across rounds', () => {
  const state = fixture();
  const ranking = compareOptions(state).rows;
  state.decisions.push({round: 1, revision: 13, option: 'north', owner: 'manager', reason: 'Access matters', override: 'Temporary waiver', ranking});
  state.challenges.push({round: 1, id: 'budget', option: 'north', reason: 'Constraint', resolution: 'Under cap'},
    {round: 2, id: 'queue', option: 'west', reason: 'Backlog', resolution: null});
  state.tasks.push({round: 1, id: 'measure', owner: 'analyst', due: '2026-12-10', text: 'Measure arrivals', completion: 'Counts collected'});
  state.outcomes.push({round: 1, note: 'Fewer transfers'});
  state.reopenings.push({round: 2, reason: 'New estimates'});
  state.ratings.find(r => r.option === 'north' && r.criterion === 'speed').score = 4;
  const report = renderReport(state, 21);
  for (const phrase of ['Which timetable?', 'revision 21', 'north route', 'Travel time', 'common-cart', '8 rows',
    'a'.repeat(64), 'b'.repeat(64), 'reason "Reviewer inspected', 'evidence "coverage"', 'reviewer judgment',
    '"north" | 16/16 weighted points | rank 1', 'resolved: "Under cap"', '"Backlog" | open', 'revision 13',
    'chose "north"', 'manager', 'Temporary waiver', 'At decision: "north" | 4/16 weighted points | rank 3',
    '2026-12-10', 'Counts collected', 'Fewer transfers', 'New estimates']) {
    assert.ok(report.includes(phrase), phrase);
  }
});

test('one-line fields keep embedded headers and terminal controls visible as data', () => {
  const state = fixture();
  state.question = 'Meeting\nRecorded decisions\u001b[31m\u202e\u2028';
  const report = renderReport(state, 1);
  assert.ok(report.includes('Meeting\\nRecorded decisions\\u001b[31m\\u202e\\u2028'));
  assert.ok(!report.includes('\u001b') && !report.includes('\u202e') && !report.includes('\u2028'));
});

test('score bounds agree with all 25 completions, including a tie for first', () => {
  const state = fixture();
  const blanks = state.ratings.filter(r => r.criterion === 'access' && r.option !== 'north');
  state.ratings = state.ratings.filter(r => !blanks.includes(r));
  const before = structuredClone(state);
  const results = [];
  for (let west = 0; west <= 4; west++) {
    for (let east = 0; east <= 4; east++) {
      const points = {west:12 + west, east:9 + east, north:4};
      const best = Math.max(...Object.values(points));
      results.push(Object.keys(points).filter(id => points[id] === best));
    }
  }
  const report = scoreBounds(state, 9);
  for (const row of report.rows) {
    assert.equal(row.canLead, results.some(ids => ids.includes(row.option)));
    assert.equal(row.alwaysLeads, results.every(ids => ids.includes(row.option)));
    assert.equal(row.canLeadAlone, results.some(ids => ids.length === 1 && ids[0] === row.option));
  }
  assert.deepEqual(state, before);
  state.ratings.push({...blanks[0], score:1});
  const tied = scoreBounds(state,10).rows;
  assert.equal(tied.find(r=>r.option==='west').alwaysLeads,true);
  assert.equal(tied.find(r=>r.option==='east').canLead,true);
  assert.equal(tied.find(r=>r.option==='east').canLeadAlone,false);
});
