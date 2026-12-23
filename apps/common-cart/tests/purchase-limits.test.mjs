import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  clonePreset, comparePlans, createCartReviewPacket, createMerchantPlanReport, createMerchantReport, decodeScenario,
  encodeRedactedScenario, encodeScenario, evaluateOffer, importBuyersFromCsv, analyzeCartReview, planContingency,
  planMultiMerchant, planPurchases, planningForBuyers, replayCartReviewPacket, restoreExampleOffers, scenarioFromFile, validateScenario,
} from "../src/model.js";

const buyer = (id, quantity = 1, extra = {}) => ({ id, label: `Label ${id}`, category: "Coffee", quantity, maxUnitPrice: 20, latestDeliveryDays: 5, allowedVariants: ["Roast"], ...extra });
const offer = (id, extra = {}) => ({ id, merchant: `Shop ${id}`, category: "Coffee", variant: "Roast", unitPrice: 10, minimumUnits: 1, deliveryDays: 2, capacity: 5, shippingPerBuyer: 2, ...extra });
const room = (planning, buyers = [buyer("a"), buyer("b")], offers = [offer("o")]) => ({ title: "Limits", currency: "AUD", buyers, offers, ...(planning ? { planning } : {}) });

// Independent reference: list every assignment, keep the ones the merchants
// would accept, then apply the limits as plain filters.
function everyValidPlan(scenario) {
  const plans = [];
  const width = scenario.offers.length + 1;
  for (let code = 0; code < width ** scenario.buyers.length; code += 1) {
    let rest = code;
    const places = scenario.buyers.map(() => { const place = rest % width; rest = Math.floor(rest / width); return place; });
    let units = 0, cost = 0, offers = 0, valid = true;
    const groups = [];
    scenario.offers.forEach((entry, index) => {
      const group = scenario.buyers.filter((_buyer, position) => places[position] === index);
      if (!group.length) return;
      const quantity = group.reduce((sum, item) => sum + item.quantity, 0);
      if (quantity < entry.minimumUnits || quantity > entry.capacity) { valid = false; return; }
      let price = entry.unitPrice;
      for (const tier of entry.tiers ?? []) if (quantity >= tier.minimumUnits) price = tier.unitPrice;
      for (const item of group) {
        if (price > item.maxUnitPrice || !item.allowedVariants.includes(entry.variant) || entry.deliveryDays > item.latestDeliveryDays) valid = false;
        if (item.maxOrderTotal !== undefined && item.quantity * price + entry.shippingPerBuyer > item.maxOrderTotal) valid = false;
      }
      units += quantity;
      cost += quantity * price + group.length * entry.shippingPerBuyer;
      offers += 1;
      groups.push([entry.id, group.map(({ id }) => id).sort()]);
    });
    if (valid) plans.push({ units, cost, offers, groups: JSON.stringify(groups), served: new Set(scenario.buyers.filter((_buyer, position) => places[position] < scenario.offers.length).map(({ id }) => id)) });
  }
  return plans;
}

const meets = (plan, limits) => plan.cost <= (limits.maxTotalCost ?? Infinity) && plan.units >= (limits.minimumUnits ?? 0)
  && plan.served.size >= (limits.minimumBuyers ?? 0) && plan.offers <= (limits.maxOffers ?? Infinity)
  && (limits.requiredBuyerIds ?? []).every((id) => plan.served.has(id));
const without = (limits, field) => { const { [field]: _dropped, ...rest } = limits; return rest; };
const most = (values) => (values.length ? Math.max(...values) : null);
const least = (values) => (values.length ? Math.min(...values) : null);

test("plans and every piece of advice match an exhaustive reference over 1,500 mixed rooms", () => {
  let seed = 20261223;
  const pick = (low, high) => { seed = (seed * 1103515245 + 12345) % 2147483648; return low + Math.floor(seed / 2147483648 * (high - low + 1)); };
  const seen = { optimal: 0, infeasible: 0, nextBudget: 0, budget: 0, units: 0, offers: 0, buyers: 0, one: 0, together: 0 };
  for (let round = 0; round < 1500; round += 1) {
    const buyers = Array.from({ length: pick(1, 5) }, (_, index) => buyer(`B${index}`, pick(1, 5), {
      maxUnitPrice: pick(4, 20), latestDeliveryDays: pick(3, 9), allowedVariants: pick(0, 3) ? ["Roast", "Dark"] : ["Roast"],
      ...(pick(0, 3) ? {} : { maxOrderTotal: pick(5, 80) }),
    }));
    const offers = Array.from({ length: pick(1, 3) }, (_, index) => {
      const minimumUnits = pick(1, 6);
      return offer(`O${index}`, { variant: pick(0, 2) ? "Roast" : "Dark", unitPrice: pick(8, 18), minimumUnits, deliveryDays: pick(1, 5),
        capacity: pick(8, 16), shippingPerBuyer: pick(0, 3), ...(pick(0, 1) ? { tiers: [{ minimumUnits: minimumUnits + 2, unitPrice: pick(3, 7) }] } : {}) });
    });
    const limits = {};
    if (pick(0, 2)) limits.maxTotalCost = pick(0, 150);
    if (!pick(0, 2)) limits.minimumUnits = pick(1, 16);
    if (!pick(0, 2)) limits.minimumBuyers = pick(1, buyers.length);
    if (!pick(0, 2)) limits.maxOffers = pick(0, offers.length);
    if (!pick(0, 1)) { const ids = buyers.filter(() => !pick(0, 1)).map(({ id }) => id); if (ids.length) limits.requiredBuyerIds = ids; }
    const scenario = room(limits, buyers, offers);
    const plans = everyValidPlan(scenario);
    const allowed = plans.filter((plan) => meets(plan, limits))
      .sort((x, y) => y.units - x.units || x.cost - y.cost || x.offers - y.offers || (x.groups < y.groups ? -1 : 1));
    const actual = planPurchases(scenario);
    const where = `round ${round} ${JSON.stringify(limits)}`;
    seen[actual.status] += 1;
    if (allowed.length) {
      assert.equal(actual.status, "optimal", where);
      assert.deepEqual([actual.fulfilledUnits, actual.totalCost, JSON.stringify(actual.assignments.map((entry) => [entry.offerId, entry.buyerIds]))],
        [allowed[0].units, allowed[0].cost, allowed[0].groups], where);
      if (limits.maxTotalCost === undefined) continue;
      const more = plans.filter((plan) => plan.units > allowed[0].units && meets(plan, without(limits, "maxTotalCost")))
        .sort((x, y) => x.cost - y.cost || y.units - x.units)[0];
      assert.deepEqual(actual.advice.nextBudget, more ? { totalCost: more.cost, fulfilledUnits: more.units } : null, where);
      if (more) seen.nextBudget += 1;
      continue;
    }
    assert.equal(actual.status, "infeasible", where);
    assert.equal(actual.assignments.length, 0, where);
    const relaxed = (field) => (limits[field] === undefined ? [] : plans.filter((plan) => meets(plan, without(limits, field))));
    const expected = {
      budget: least(relaxed("maxTotalCost").map((plan) => plan.cost)),
      units: most(relaxed("minimumUnits").map((plan) => plan.units)),
      offers: least(relaxed("maxOffers").map((plan) => plan.offers)),
      buyers: most(relaxed("minimumBuyers").map((plan) => plan.served.size)),
    };
    for (const [name, value] of Object.entries(expected)) { assert.equal(actual.advice[name], value, `${where} ${name}`); if (value !== null) seen[name] += 1; }
    const leftOut = relaxed("requiredBuyerIds").map((plan) => [...limits.requiredBuyerIds].sort().filter((id) => !plan.served.has(id)))
      .sort((x, y) => x.length - y.length || (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
    assert.deepEqual(actual.advice.releaseTogether, leftOut[0] ?? [], where);
    assert.deepEqual(actual.advice.releaseAnyOne, [...new Set(leftOut.filter((ids) => ids.length === 1).flat())].sort(), where);
    if (actual.advice.releaseAnyOne.length) seen.one += 1; else if (leftOut.length) seen.together += 1;
    assert.deepEqual(actual.advice.unchecked, [], where);
  }
  // Every branch has to be exercised, or the comparison proves nothing.
  for (const [name, count] of Object.entries(seen)) assert.ok(count >= 10, `${name} was reached ${count} times`);
});

test("without limits it agrees with the original planner and settles rooms that planner gives up on", () => {
  for (const name of ["neighbourhood", "studio", "pantry", "tiers"]) {
    const scenario = clonePreset(name);
    const [before, after] = [planMultiMerchant(scenario), planPurchases(scenario)];
    assert.equal(after.status, "optimal");
    assert.deepEqual(after.assignments, before.assignments);
    assert.equal(after.limits, null);
    assert.equal(after.advice, null);
  }
  const buyers = Array.from({ length: 20 }, (_, index) => buyer(`B${String(index).padStart(2, "0")}`, 1 + (index * 7) % 9));
  const offers = [0, 1, 2].map((index) => offer(`O${index}`, { unitPrice: 10 + index, minimumUnits: 6 + index * 3, capacity: 12 + index * 5, shippingPerBuyer: index }));
  const large = room(null, buyers, offers);
  assert.equal(planMultiMerchant(large).status, "too_large");
  const settled = planPurchases(large);
  assert.equal(settled.status, "optimal");
  assert.equal(settled.fulfilledUnits, 51);
  const reversed = planPurchases(room(null, [...buyers].reverse(), [...offers].reverse()));
  assert.deepEqual(reversed.assignments, settled.assignments);
});

test("a stopped search never claims an optimum, and what it shows still meets every limit", () => {
  const buyers = Array.from({ length: 12 }, (_, index) => buyer(`B${index}`, 1 + index % 4));
  const limits = { maxTotalCost: 150, maxOffers: 2, requiredBuyerIds: ["B3"] };
  const plan = planPurchases(room(limits, buyers, [offer("o"), offer("p", { capacity: 9 }), offer("q", { capacity: 7 })]), { nodeBudget: 5 });
  assert.equal(plan.status, "too_large");
  assert.equal(plan.optimal, false);
  assert.equal(plan.advice, null);
  assert.ok(plan.fulfilledUnits > 0);
  assert.ok(plan.totalCost <= 150 && plan.merchantCount <= 2);
  assert.ok(plan.assignments.some((entry) => entry.buyerIds.includes("B3")));
  assert.throws(() => planPurchases(room(), { nodeBudget: 0 }), /node budget/);
  assert.throws(() => planPurchases(room(), null), /must be an object/);
});

test("zero limits are active, and a budget exact to the cent is not lost to rounding", () => {
  assert.equal(planPurchases(room({ maxTotalCost: 0 })).fulfilledUnits, 0);
  assert.equal(planPurchases(room({ maxOffers: 0 })).status, "optimal");
  assert.equal(planPurchases(room({ maxOffers: 0, minimumUnits: 1 })).status, "infeasible");
  const cents = room({ maxTotalCost: 0.3, requiredBuyerIds: ["a"] }, [buyer("a", 1, { maxOrderTotal: 0.3 })], [offer("o", { unitPrice: 0.1, shippingPerBuyer: 0.2 })]);
  assert.equal(planPurchases(cents).status, "optimal");
});

test("pickup offers charge no shipping against the group budget", () => {
  const plan = planPurchases(room({ maxTotalCost: 20 }, undefined, [offer("o", { fulfillment: "pickup" })]));
  assert.equal(plan.fulfilledUnits, 2);
  assert.equal(plan.totalCost, 20);
});

test("limits survive files and links, and a room without them is stored exactly as before", () => {
  const limits = { maxTotalCost: 24, minimumUnits: 2, minimumBuyers: 1, maxOffers: 3, requiredBuyerIds: ["b", "a"] };
  const clean = validateScenario(room(limits));
  assert.deepEqual(clean.planning, { ...limits, requiredBuyerIds: ["a", "b"] });
  assert.deepEqual(decodeScenario(encodeScenario(clean)), clean);
  assert.equal(Object.hasOwn(validateScenario(room()), "planning"), false);
  assert.equal(Object.hasOwn(validateScenario(room({})), "planning"), false);
  assert.equal(Object.hasOwn(validateScenario(room({ requiredBuyerIds: [] })), "planning"), false);
});

test("malformed limits are named before any search", () => {
  for (const [planning, message] of [
    [null, /Purchase limits must be an object/], [[], /Purchase limits must be an object/], [{ extra: 1 }, /unexpected field: extra/],
    [{ maxTotalCost: -1 }, /Group budget/], [{ minimumUnits: 1.5 }, /Minimum units/], [{ minimumBuyers: 41 }, /Minimum buyers/],
    [{ maxOffers: -1 }, /Maximum offers/], [{ requiredBuyerIds: ["zz"] }, /Must-include buyers/], [{ requiredBuyerIds: ["a", "a"] }, /Must-include buyers/],
    [{ requiredBuyerIds: "a" }, /Must-include buyers/],
  ]) assert.throws(() => validateScenario({ ...room(), planning }), message);
});

test("rooms and plans saved by the earlier standalone Common Cart still open", () => {
  const old = room({ maxTotalCost: 30, requiredBuyerIds: ["a"] }, [buyer("a", 1, { maxLandedCost: 15 }), buyer("b", 1, { maxLandedCost: 1e12 })]);
  const opened = scenarioFromFile(old);
  assert.equal(opened.buyers[0].maxOrderTotal, 15);
  assert.equal(opened.buyers[1].maxOrderTotal, 5_001_000_000);
  assert.equal(Object.hasOwn(opened.buyers[0], "maxLandedCost"), false);
  assert.deepEqual(evaluateOffer(opened, "o").selectedBuyerIds, ["a", "b"]);
  assert.deepEqual(scenarioFromFile({ format: "common-cart-purchase-plan", version: 2, scenario: old, result: { status: "ignored" } }), opened);
  assert.throws(() => scenarioFromFile({ format: "common-cart-purchase-plan", version: 9, scenario: old }), /version 2/);
  assert.throws(() => validateScenario(room(null, [buyer("a", 1, { maxLandedCost: 15, maxOrderTotal: 15 })])), /not both/);
});

test("limits follow the room when buyers or offers are replaced", () => {
  const scenario = validateScenario(room({ maxTotalCost: 24, requiredBuyerIds: ["a", "b"] }));
  assert.deepEqual(planningForBuyers(scenario.planning, [{ id: "b" }]), { maxTotalCost: 24, requiredBuyerIds: ["b"] });
  assert.deepEqual(planningForBuyers(scenario.planning, []), { maxTotalCost: 24 });
  assert.equal(planningForBuyers(undefined, []), undefined);
  const csv = "id,label,category,quantity,max unit price,latest delivery days,variants\r\nb,Kept,Coffee,1,20,5,Roast\r\nc,New,Coffee,1,20,5,Roast\r\n";
  assert.deepEqual(importBuyersFromCsv(scenario, csv).planning, { maxTotalCost: 24, requiredBuyerIds: ["b"] });
  assert.deepEqual(restoreExampleOffers(scenario).planning, scenario.planning);
});

test("merchants never see the limits", () => {
  const scenario = room({ maxTotalCost: 98765, requiredBuyerIds: ["a"] });
  for (const shared of [createMerchantPlanReport(planPurchases(scenario), scenario), createMerchantReport(scenario), decodeScenario(encodeRedactedScenario(scenario))]) {
    assert.doesNotMatch(JSON.stringify(shared), /98765|"planning"|requiredBuyerIds/);
  }
});

test("reviews and supplier changes respect the limits, and packets still replay", () => {
  const scenario = room({ maxTotalCost: 12, requiredBuyerIds: ["b"] });
  const review = analyzeCartReview(scenario, "multimerchant");
  assert.match(review.note, /purchase limits applied/);
  assert.doesNotMatch(analyzeCartReview(room(), "multimerchant").note, /purchase limits/);
  assert.equal(review.rows[0][3], 1);
  for (const tool of ["multimerchant", "contingency", "withdrawal"]) {
    const packet = createCartReviewPacket(scenario, tool);
    assert.deepEqual(replayCartReviewPacket(JSON.parse(JSON.stringify(packet))), packet);
  }
  const outcome = planContingency(scenario, { type: "price", offerId: "o", priceMultiplier: 1.5 });
  assert.equal(outcome.baseline.fulfilledUnits, 1);
  assert.equal(outcome.contingency.status, "infeasible");
  assert.deepEqual(outcome.lostOrders.map(({ buyerId }) => buyerId), ["b"]);
});

test("comparing plans names each buyer whose outcome changed", () => {
  const before = room();
  const after = { ...room({ maxTotalCost: 12 }), buyers: [buyer("a"), buyer("b"), buyer("c")] };
  const result = comparePlans(before, after);
  assert.deepEqual(result.saved, { status: "optimal", fulfilledUnits: 2, totalCost: 24, merchantCount: 1 });
  assert.equal(result.current.fulfilledUnits, 1);
  assert.deepEqual(result.changes.map(({ buyerId, before: from, after: to }) => [buyerId, from?.offerId, to?.offerId]), [["b", "o", null], ["c", undefined, null]]);
  assert.deepEqual(comparePlans(before, before).changes, []);
  assert.throws(() => comparePlans(before, { ...room(), currency: "SGD" }), /AUD and SGD/);
});

test("the command line plans under limits and compares with an earlier room", () => {
  const cli = fileURLToPath(new URL("../scripts/analyze.mjs", import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [cli, "plan", "--input", "-", ...args], { input: JSON.stringify(room()), encoding: "utf8", timeout: 10000 });
  const limited = JSON.parse(run("--limits", '{"maxTotalCost":12}').stdout);
  assert.equal(limited.plan.fulfilledUnits, 1);
  assert.deepEqual(limited.plan.advice.nextBudget, { totalCost: 24, fulfilledUnits: 2 });
  assert.match(run("--limits", "{").stderr, /valid JSON/);
  assert.match(run("--limits", '{"maxTotalCost":-1}').stderr, /Group budget/);
  assert.match(run("--against-room", "1").stderr, /needs --against/);
});
