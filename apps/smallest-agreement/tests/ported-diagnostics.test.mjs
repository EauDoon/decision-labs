import test from "node:test";
import assert from "node:assert/strict";
import { findSmallestAgreement, formatApprovalGap, formatChangeCost, formatDecisionBrief } from "../src/model.js";

function option(id, original, support, changeCost = 0) {
  return { id, original, label: id, changeCost, support };
}

function proposal({ threshold = 70, groups = [{ id: "g", name: "Group", weight: 1 }], clauses } = {}) {
  return { title: "Test proposal", threshold, groups, clauses };
}

test("a budget diagnosis keeps locks, downside margins and group floors in force", () => {
  const input = proposal({
    groups: [{ id: "g", name: "Residents", weight: 1, supportUncertainty: 10, minSupport: 65 }],
    clauses: [{ id: "c", title: "Park", options: [
      option("o", true, { g: 50 }), option("a", false, { g: 90 }, 1.25), option("b", false, { g: 80 }, 2),
    ] }],
  });
  input.maxChangeCost = 0;
  const result = findSmallestAgreement(input);
  assert.equal(result.status, "infeasible");
  assert.equal(result.minimumPassingCost, 1.25);
  assert.equal(result.agreement, null);
  assert.deepEqual(result.nearMisses, []);
  assert.equal(input.maxChangeCost, 0);
  input.clauses[0].lockedOptionId = "b";
  assert.equal(findSmallestAgreement(input).minimumPassingCost, 2);
  input.groups[0].minSupport = 71;
  assert.equal(findSmallestAgreement(input).minimumPassingCost, null);
  input.groups[0].minSupport = 65;
  input.groups[0].supportUncertainty = 11;
  assert.equal(findSmallestAgreement(input).minimumPassingCost, null);
  delete input.clauses[0].lockedOptionId;
  input.maxChangeCost = 1.25;
  assert.equal(findSmallestAgreement(input).status, "found");
  assert.equal(findSmallestAgreement(input).minimumPassingCost, undefined);
});

test("the decision brief keeps the target that determined the winning option", () => {
  const input = proposal({ threshold: 70.51, clauses: [
    { id: "park", title: "Shade", options: [
      option("original", true, { g: 70.25 }),
      option("canopy", false, { g: 70.5 }, 1),
      option("trees", false, { g: 80 }, 2),
    ] },
  ] });
  const result = findSmallestAgreement(input);
  assert.equal(result.agreement.changeCost, 2);
  assert.match(formatDecisionBrief(input, result), /Approval threshold: 70\.51%/u);
  assert.match(formatDecisionBrief(input, result), /short by 0\.01 points/u);
});

test("costs keep the value that the search ranked", () => {
  const input = proposal({ clauses: [{ id: "c", title: "C", options: [
    option("o", true, { g: 10 }), option("a", false, { g: 80 }, 0.04), option("b", false, { g: 90 }, 0.05),
  ] }] });
  assert.match(formatDecisionBrief(input, findSmallestAgreement(input)), /Total change cost: 0\.04/u);
  assert.equal(formatChangeCost(0.1 + 0.2), "0.3");
  assert.equal(formatChangeCost(2), "2.0");
  assert.equal(formatApprovalGap(0.01), "0.01");
});

test("summation noise does not decide between equal costs", () => {
  // 0.1 + 0.2 exceeds 0.15 + 0.15 only through rounding, so approval decides.
  const input = proposal({ clauses: ["x", "y"].map((id, i) => ({ id, title: id, options: [
    option(`${id}0`, true, { g: 10 }), option(`${id}1`, false, { g: 90 }, i ? 0.2 : 0.1), option(`${id}2`, false, { g: 80 }, 0.15),
  ] })) });
  input.clauses[0].options[2].support.g = 60;
  const result = findSmallestAgreement(input);
  assert.deepEqual(result.agreement.options.map((entry) => entry.id), ["x1", "y2"]);
});
