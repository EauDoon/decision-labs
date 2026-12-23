import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAgreementFrontier, selectionSummary } from '../src/model.js';
const proposal = () => ({ title: 'Trade-offs', threshold: 60, groups: [{ id: 'a', name: 'A', weight: 1 }], clauses: [{ id: 'one', title: 'One', options: [
  { id: 'original', label: 'Original', original: true, changeCost: 0, support: { a: 30 } },
  { id: 'middle', label: 'Middle', changeCost: 2, support: { a: 60 } },
  { id: 'high', label: 'High', changeCost: 4, support: { a: 90 } }
] }] });

test('reports the exact cost/approval frontier and threshold feasibility', () => {
  const result = analyzeAgreementFrontier(proposal());
  assert.equal(result.status, 'complete');
  assert.equal(result.checkedCombinations, 3);
  assert.deepEqual(result.frontier.map(p => [p.changeCost, p.approval]), [[0, 30], [2, 60], [4, 90]]);
  assert.equal(result.thresholds.find(p => p.threshold === 60).minimumChangeCost, 2);
  assert.equal(result.thresholds.find(p => p.threshold === 100).minimumChangeCost, null);
});

test('does not stop at an already-passing original', () => {
  const input = proposal(); input.threshold = 0;
  assert.equal(analyzeAgreementFrontier(input).frontier.length, 3);
  assert.equal(analyzeAgreementFrontier(input).checkedCombinations, 3);
});

test('cost budget, group floor and lock remain active, including zero budget', () => {
  const input = proposal(); input.maxChangeCost = 0;
  assert.deepEqual(analyzeAgreementFrontier(input).frontier.map(p => p.changeCost), [0]);
  input.groups[0].minSupport = 40;
  assert.equal(analyzeAgreementFrontier(input).status, 'infeasible');
  delete input.maxChangeCost;
  input.clauses[0].lockedOptionId = 'middle';
  const result = analyzeAgreementFrontier(input);
  assert.equal(result.checkedCombinations, 1);
  assert.deepEqual(result.frontier[0].optionIds, ['middle']);
});

test('dominated points are removed and equal points use stable IDs', () => {
  const input = proposal();
  input.clauses[0].options[2].support.a = 60;
  assert.equal(analyzeAgreementFrontier(input).frontier.length, 2);
  input.clauses[0].options[2].changeCost = 2;
  const first = analyzeAgreementFrontier(input);
  assert.deepEqual(first.frontier[1].optionIds, ['high']);
  input.clauses[0].options.reverse();
  assert.deepEqual(analyzeAgreementFrontier(input), first);
});

test('invalid and over-bound proposals return no frontier without mutation', () => {
  assert.equal(analyzeAgreementFrontier(null).status, 'invalid');
  const input = proposal();
  input.clauses = Array.from({ length: 11 }, (_, i) => ({ ...structuredClone(input.clauses[0]), id: `c${i}` }));
  const before = structuredClone(input);
  assert.equal(analyzeAgreementFrontier(input).status, 'too_large');
  assert.deepEqual(analyzeAgreementFrontier(input).frontier, []);
  assert.deepEqual(input, before);
});

test('frontier agrees with pairwise dominance oracle on 60 constrained cases', () => {
  for (let seed = 0; seed < 60; seed += 1) {
    const input = proposal();
    input.groups.push({ id: 'b', name: 'B', weight: 2, minSupport: seed % 2 ? 25 : 0 });
    input.maxChangeCost = seed % 8;
    input.clauses = Array.from({ length: 3 }, (_, i) => ({ id: `c${i}`, title: `Clause ${i}`, ...(seed % 7 === 0 && i === 0 ? { lockedOptionId: 'o1' } : {}), options: Array.from({ length: 3 }, (_, j) => ({
      id: `o${j}`, label: `Option ${j}`, original: j === 0, changeCost: j === 0 ? 0 : (seed + i + j) % 5,
      support: { a: (seed * 7 + i * 13 + j * 19) % 101, b: (seed * 11 + i * 17 + j * 23) % 101 }
    })) }));
    const candidates = [];
    for (const a of input.clauses[0].options) for (const b of input.clauses[1].options) for (const c of input.clauses[2].options) {
      const s = selectionSummary(input, [a, b, c]);
      if (s.constraints.met) candidates.push(s);
    }
    const expected = candidates.filter(p => !candidates.some(q => q.changeCost <= p.changeCost && q.approval + 1e-9 >= p.approval && (q.changeCost < p.changeCost || q.approval > p.approval + 1e-9)));
    const expectedPairs = [...new Set(expected.map(p => JSON.stringify([p.changeCost, p.approval])))].sort();
    const actual = analyzeAgreementFrontier(input);
    assert.deepEqual(actual.frontier.map(p => JSON.stringify([p.changeCost, p.approval])).sort(), expectedPairs, `seed ${seed}`);
    assert.equal(actual.eligibleCombinations, candidates.length);
    for (const point of actual.frontier) {
      const summary = selectionSummary(input, input.clauses.map((clause, i) => clause.options.find(o => o.id === point.optionIds[i])));
      assert.equal(summary.constraints.met, true);
      assert.equal(summary.approval, point.approval);
      assert.equal(summary.changeCost, point.changeCost);
    }
  }
});

test('sub-epsilon approval differences retain the true maximum for every option permutation', () => {
  const input = proposal();
  const original = input.clauses[0].options[0];
  const alternatives = ['a', 'b', 'c'].map((id, i) => ({ id, label: id, changeCost: 1, support: { a: 50 + i * 0.75e-9 } }));
  const permutations = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  let first;
  for (const order of permutations) {
    input.clauses[0].options = [original, ...order.map(i => alternatives[i])];
    const result = analyzeAgreementFrontier(input);
    assert.deepEqual(result.frontier.at(-1).optionIds, ['c']);
    assert.ok(Math.abs(result.maximumApproval - (50 + 1.5e-9)) < 1e-13);
    if (first) assert.deepEqual(result, first);
    first = result;
  }
});
