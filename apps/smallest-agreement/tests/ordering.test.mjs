import test from "node:test";
import assert from "node:assert/strict";
import { analyzeAgreementFrontier, compareAgreements, compareNearMisses, findSmallestAgreement, selectionSummary } from "../src/model.js";

function proposal() {
  return {
    title: "Order probe", threshold: 70,
    groups: [{ id: "g", name: "G", weight: 1, supportUncertainty: 10 }],
    clauses: [{ id: "c", title: "C", options: [
      { id: "original", label: "Original", original: true, changeCost: 0, support: { g: 0 } },
      { id: "z", label: "Z", changeCost: 1, support: { g: 90 } },
      { id: "m", label: "M", changeCost: 1 + 0.75e-9, support: { g: 90 } },
      { id: "a", label: "A", changeCost: 1 + 1.5e-9, support: { g: 90 } },
    ] }],
  };
}

function permutations(values) {
  if (!values.length) return [[]];
  return values.flatMap((value, index) => permutations(values.filter((_, i) => i !== index)).map((rest) => [value, ...rest]));
}

test("epsilon-separated costs always choose the actual minimum across all option orders", () => {
  const p = proposal();
  const referenceFrontier = analyzeAgreementFrontier(p);
  for (const options of permutations(p.clauses[0].options)) {
    const reordered = { ...p, clauses: [{ ...p.clauses[0], options }] };
    const result = findSmallestAgreement(reordered);
    assert.equal(result.agreement.options[0].id, "z");
    assert.equal(result.agreement.changeCost, 1);
    assert.deepEqual(analyzeAgreementFrontier(reordered), referenceFrontier);
    for (const candidate of options.filter((option) => !option.original)) {
      assert.ok(compareAgreements(result.agreement, selectionSummary(p, [candidate])) <= 0);
    }
  }
});

test("equal-cost recommendations and frontier retain the strictly highest approval", () => {
  const p = proposal();
  p.clauses[0].options.slice(1).forEach((option, index) => {
    option.changeCost = 1;
    option.support.g = 90 + index * 0.75e-9;
  });
  for (const options of permutations(p.clauses[0].options)) {
    const reordered = { ...p, clauses: [{ ...p.clauses[0], options }] };
    assert.equal(findSmallestAgreement(reordered).agreement.options[0].id, "a");
    assert.equal(analyzeAgreementFrontier(reordered).frontier.at(-1).optionIds[0], "a");
  }
});

test("near-miss truncation uses strictly decreasing approval in every traversal order", () => {
  const p = proposal();
  p.threshold = 100;
  p.clauses[0].options.slice(1).forEach((option, index) => { option.support.g += index * 0.75e-9; });
  for (const options of permutations(p.clauses[0].options)) {
    const reordered = { ...p, clauses: [{ ...p.clauses[0], options }] };
    const result = findSmallestAgreement(reordered, { nearMissLimit: 2 });
    assert.equal(result.status, "infeasible");
    assert.deepEqual(result.nearMisses.map((candidate) => candidate.options[0].id), ["a", "m"]);
  }
});

test("agreement and near-miss comparators are transitive across near-equal numeric triples", () => {
  const p = proposal();
  const candidates = [];
  for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) {
    candidates.push({ changeCost: 1 + i * 0.75e-9, approval: 80 + j * 0.75e-9,
      changedClauseCount: (i + j) % 2, options: [{ id: `${2 - i}${2 - j}` }] });
  }
  for (const compare of [compareAgreements, (a, b) => compareNearMisses(a, b)]) {
    for (const a of candidates) for (const b of candidates) for (const c of candidates) {
      if (compare(a, b) <= 0 && compare(b, c) <= 0) assert.ok(compare(a, c) <= 0);
    }
  }
});

test("strict ranking preserves threshold, floor and budget feasibility tolerance", () => {
  const p = proposal();
  p.threshold = 80 + 0.75e-9;
  p.groups[0].minSupport = 80 + 0.75e-9;
  p.maxChangeCost = 1 - 0.75e-9;
  assert.equal(findSmallestAgreement(p).agreement.options[0].id, "z");
  for (const field of ["threshold", "floor", "budget"]) {
    const invalid = structuredClone(p);
    if (field === "threshold") invalid.threshold = 80 + 1.5e-9;
    if (field === "floor") invalid.groups[0].minSupport = 80 + 1.5e-9;
    if (field === "budget") invalid.maxChangeCost = 1 - 1.5e-9;
    assert.equal(findSmallestAgreement(invalid).status, "infeasible", field);
  }
});
