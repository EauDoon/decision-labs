import test from "node:test";
import assert from "node:assert/strict";
import { analyzeAgreementFrontier, analyzeSupportRobustness, approvalForOptions, findSmallestAgreement, selectionSummary, validateProposal } from "../src/model.js";

function proposal(weight = Number.MIN_VALUE) {
  return {
    title: "Tiny positive weight", threshold: 30.2,
    groups: [{ id: "g", name: "Group", weight }],
    clauses: [{ id: "c", title: "Clause", options: [
      { id: "original", label: "Original", original: true, changeCost: 0, support: { g: 30.5 } },
      { id: "alternative", label: "Alternative", changeCost: 1, support: { g: 31.5 } },
      { id: "higher", label: "Higher", changeCost: 2, support: { g: 80 } },
    ] }],
  };
}

test("a sole positive subnormal weight retains the support score and passing original", () => {
  for (const weight of [Number.MIN_VALUE, 2 * Number.MIN_VALUE, 1e-320, 1]) {
    const p = proposal(weight);
    assert.equal(validateProposal(p).valid, true);
    const result = findSmallestAgreement(p);
    assert.equal(result.status, "already_passing");
    assert.equal(result.agreement.changeCost, 0);
    assert.equal(result.baseline.approval, 30.5);
    assert.equal(result.baseline.byGroup[0].approval, 30.5);
    assert.equal(analyzeAgreementFrontier(p).frontier[0].approval, 30.5);
    assert.equal(analyzeSupportRobustness(p, ["original"]).additionalDropPoints, 0.3);
  }
});

test("equal tiny weights preserve both guarded and nominal group averages", () => {
  const p = proposal();
  p.threshold = 40.2;
  p.groups = [
    { id: "g", name: "G", weight: Number.MIN_VALUE, supportUncertainty: 10, minSupport: 30 },
    { id: "h", name: "H", weight: Number.MIN_VALUE, supportUncertainty: 10, minSupport: 50 },
  ];
  p.clauses[0].options.forEach((option) => {
    option.support.h = Math.min(100, option.support.g + 30);
    option.support.g += 10;
  });
  const result = findSmallestAgreement(p);
  assert.equal(result.status, "already_passing");
  assert.equal(result.baseline.approval, 40.5);
  assert.equal(result.baseline.nominalApproval, 50.5);
  assert.deepEqual(result.baseline.byGroup.map((group) => group.approval), [30.5, 50.5]);
  const frontier = analyzeAgreementFrontier(p);
  assert.equal(frontier.frontier[0].approval, 40.5);
  assert.equal(frontier.frontier[0].nominalApproval, 50.5);
  const robustness = analyzeSupportRobustness(p, ["original"]);
  assert.equal(robustness.additionalDropPoints, 0.3);
  assert.equal(robustness.atBoundary.constraints.met, true);
});

test("all analysis paths are invariant across representable common weight scales", () => {
  const p = proposal(1);
  p.threshold = 65;
  p.groups = [
    { id: "a", name: "A", weight: 1, supportUncertainty: 3.25 },
    { id: "b", name: "B", weight: 2, supportUncertainty: 5.5, minSupport: 55 },
    { id: "c", name: "C", weight: 4, supportUncertainty: 2 },
  ];
  p.clauses = [0, 1].map((index) => ({ id: `c${index}`, title: `Clause ${index}`, options: [
    { id: "original", label: "Original", original: true, changeCost: 0, support: { a: 40.5 + index, b: 55.5 + index, c: 70.5 + index } },
    { id: "alternative", label: "Alternative", changeCost: 1 + index, support: { a: 75, b: 80, c: 85 } },
    { id: "higher", label: "Higher", changeCost: 3 + index, support: { a: 90, b: 95, c: 100 } },
  ] }));
  const summarize = (input) => {
    const result = findSmallestAgreement(input);
    const ids = result.agreement.options.map((option) => option.id);
    const robustness = analyzeSupportRobustness(input, ids);
    return {
      status: result.status, ids, approval: result.agreement.approval, nominalApproval: result.agreement.nominalApproval,
      groups: result.agreement.byGroup.map((group) => [group.approval, group.nominalApproval]),
      frontier: analyzeAgreementFrontier(input),
      additionalDropPoints: robustness.additionalDropPoints,
      boundaryApproval: robustness.atBoundary.approval,
    };
  };
  const expected = summarize(p);
  for (const scale of [Number.MIN_VALUE, 2 ** -1022, 2 ** -500, 1, 2 ** 10]) {
    const scaled = structuredClone(p);
    scaled.groups.forEach((group) => { group.weight *= scale; });
    assert.equal(validateProposal(scaled).valid, true);
    assert.deepEqual(summarize(scaled), expected, `scale ${scale}`);
  }
});

test("ordinary weighted averages and extreme relative weights remain finite and consistent", () => {
  const groups = [{ id: "a", name: "A", weight: 3 }, { id: "b", name: "B", weight: 1 }];
  const options = [{ support: { a: 20, b: 80 } }, { support: { a: 40, b: 100 } }];
  assert.equal(approvalForOptions(groups, options), 45);
  groups[0].weight = 1e-300 * 3;
  groups[1].weight = 1e-300;
  assert.ok(Math.abs(approvalForOptions(groups, options) - 45) < 1e-12);
  groups[0].weight = Number.MIN_VALUE;
  groups[1].weight = 1_000_000;
  assert.equal(approvalForOptions(groups, options), 90);
  const p = proposal();
  p.groups[0].supportUncertainty = 10;
  p.clauses[0].options[0].support.g = 40.5;
  const summary = selectionSummary(p, [p.clauses[0].options[0]]);
  assert.equal(summary.approval, 30.5);
  assert.equal(summary.nominalApproval, 40.5);
  assert.equal(summary.byGroup[0].approval, summary.approval);
});
