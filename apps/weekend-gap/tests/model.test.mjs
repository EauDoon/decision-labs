import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_SCENARIO,
  PRESETS,
  SIMULATION_HOURS,
  analyzeTimeline,
  buildDemandSchedule,
  buildGateGanttSvg,
  capacityForHour,
  createSnapshot,
  finiteNumber,
  getOperationalStatus,
  nextPayoutTime,
  nextPayoutHourToMarkdown,
  runSimulation,
  sanitizeScenario,
  scenarioFromHash,
  scenarioFromJSON,
  scenarioToHash,
  scenarioToJSON
} from "../src/model.js";

test("demand schedule is deterministic and conserves the requested total", () => {
  const first = buildDemandSchedule(1234567.89);
  const second = buildDemandSchedule(1234567.89);
  assert.deepEqual(first, second);
  assert.equal(first.length, SIMULATION_HOURS);
  assert.ok(Math.abs(first.reduce((sum, value) => sum + value, 0) - 1234567.89) < 0.000001);
});

test("weekend closure leaves ledger demand queued while issuer, bank and payout gates close", () => {
  const result = runSimulation(PRESETS.weekendRush);
  const saturdayNoon = result.timeline[21]; // Fri 15:00 plus 21 hours.
  assert.equal(saturdayNoon.timeLabel, "Sat 12:00");
  assert.equal(saturdayNoon.issuerOpen, false);
  assert.equal(saturdayNoon.bankOpen, false);
  assert.equal(saturdayNoon.payoutOpen, false);
  assert.equal(saturdayNoon.immediateAud, 0);
  assert.ok(saturdayNoon.queuedAud > 0);
  assert.ok(saturdayNoon.discountBps > PRESETS.weekendRush.fxSpreadBps);
});

test("normal scenario permits settlement in the Friday overlap and on Monday", () => {
  const result = runSimulation(DEFAULT_SCENARIO);
  assert.ok(result.timeline[1].settledThisHour > 0);
  assert.equal(result.timeline[60].settledThisHour, 0); // Monday 03:00.
  assert.ok(result.timeline[66].settledThisHour > 0); // Monday 09:00.
  assert.ok(result.summary.totalSettledAud > 0);
  assert.ok(result.summary.totalSettledAud <= result.summary.totalDemandAud);
});

test("checkpoint bottlenecks match current capacity across operating transitions", () => {
  const result = runSimulation(DEFAULT_SCENARIO);
  const fridayClose = result.timeline[2];
  const mondayOpen = result.timeline[65];

  assert.equal(fridayClose.timeLabel, "Fri 17:00");
  assert.equal(fridayClose.immediateAud, 0);
  assert.equal(fridayClose.issuerOpen, false);
  assert.equal(fridayClose.limitingGate, "issuer");

  assert.equal(mondayOpen.timeLabel, "Mon 08:00");
  assert.ok(mondayOpen.immediateAud > 0);
  assert.equal(mondayOpen.issuerOpen, true);
  assert.equal(mondayOpen.limitingGate, "payout throughput");

  for (const point of result.timeline) {
    const capacity = capacityForHour(result.scenario, point.hour, point.reserveRemainingAud);
    assert.equal(point.immediateAud, capacity.capacityAud);
    assert.equal(point.limitingGate, capacity.limitingGate);
  }
});

test("direct snapshot callers can still supply a limiting-gate override", () => {
  const result = runSimulation(DEFAULT_SCENARIO);
  const snapshot = createSnapshot(
    result.scenario,
    0,
    result.timeline[0],
    0,
    0,
    "external override"
  );

  assert.equal(snapshot.limitingGate, "external override");
});

test("reserve exhaustion is explicit and never allows negative balances", () => {
  const result = runSimulation({ ...DEFAULT_SCENARIO, reserveCashAud: 10000, redemptionDemandAud: 3000000 });
  assert.equal(result.summary.finalReserveAud, 0);
  assert.ok(result.summary.finalQueuedAud > 0);
  assert.ok(result.timeline.every((point) => point.reserveRemainingAud >= 0 && point.queuedAud >= 0));
  assert.equal(result.timeline.at(-1).immediateAud, 0);
});

test("summary reports the overall settlement result and peak queue", () => {
  const result = runSimulation(PRESETS.weekendRush);
  const peakPoint = result.timeline.reduce(
    (peak, point) => point.queuedAud > peak.queuedAud ? point : peak,
    result.timeline[0],
  );
  assert.equal(result.summary.totalDemandAud, PRESETS.weekendRush.redemptionDemandAud);
  assert.equal(result.summary.totalSettledAud, result.timeline.at(-1).settledAud);
  assert.equal(result.summary.finalQueuedAud, result.timeline.at(-1).queuedAud);
  assert.equal(result.summary.peakQueuedAud, peakPoint.queuedAud);
  assert.equal(result.summary.peakQueueHour, peakPoint.hour);
  assert.equal(result.summary.hoursWithQueue, result.timeline.filter((point) => point.queuedAud > 0).length);
  assert.ok(result.summary.peakQueuedAud >= result.summary.finalQueuedAud);
});

test("invalid input is clamped to safe operational values", () => {
  const { scenario, errors } = sanitizeScenario({
    nominalLiquidityAud: -1,
    reserveCashAud: Number.POSITIVE_INFINITY,
    issuerOpenStartHour: 23,
    issuerOpenEndHour: 2,
    weekendFxMultiplier: 0,
    name: "  "
  });
  assert.equal(scenario.nominalLiquidityAud, 10000);
  assert.equal(scenario.reserveCashAud, 10000);
  assert.equal(scenario.issuerOpenStartHour, 23);
  assert.equal(scenario.issuerOpenEndHour, 24);
  assert.equal(scenario.weekendFxMultiplier, 1);
  assert.equal(scenario.name, DEFAULT_SCENARIO.name);
  assert.ok(errors.length > 0);
  for (const value of [null, false, [], {}, "", " "]) assert.equal(finiteNumber(value, 42), 42);
  assert.equal(finiteNumber("12.5", 42), 12.5);
});

test("current payout capacity is bounded by every operational bottleneck", () => {
  const input = {
    ...DEFAULT_SCENARIO,
    issuerThroughputAudPerHour: 300,
    fxDepthAudPerHour: 200,
    payoutThroughputAudPerHour: 100,
    reserveCashAud: 50
  };
  const available = capacityForHour(input, 0, 50);
  assert.equal(available.capacityAud, 50);
  assert.equal(available.limitingGate, "AUD reserve");
  assert.equal(capacityForHour(input, 21, 50).capacityAud, 0);
});

test("next payout searches through the weekend to Monday business hours", () => {
  assert.equal(nextPayoutTime(DEFAULT_SCENARIO, 2), 65);
  assert.equal(getOperationalStatus(DEFAULT_SCENARIO, 65).payoutOpen, true);
  assert.equal(nextPayoutTime(DEFAULT_SCENARIO, 0, 0), null);
  assert.equal(nextPayoutTime({ ...DEFAULT_SCENARIO, issuerThroughputAudPerHour: 0 }, 0), null);
  assert.equal(nextPayoutTime({ ...DEFAULT_SCENARIO, fxDepthAudPerHour: 0 }, 0), null);
  assert.equal(nextPayoutTime({ ...DEFAULT_SCENARIO, payoutThroughputAudPerHour: 0 }, 0), null);
});

test("payout search skips spent funding and respects overlapping calendar changes", () => {
  const input = { ...DEFAULT_SCENARIO, reserveCashAud: 0,
    fundingTranches: [{ hour: 65, amountAud: 20 }, { hour: 10, amountAud: 80 }],
    calendarOverrides: [
      { startHour: 10, endHour: 14, gates: { issuer: "open", bank: "open", payout: "open" } },
      { startHour: 10, endHour: 12, throughput: { payout: 0 } },
    ] };
  const before = structuredClone(input);
  assert.equal(nextPayoutTime(input, 0), 12);
  assert.equal(nextPayoutTime(input, 10, 0), 12);
  assert.equal(nextPayoutTime(input, 11, 0), 65);
  assert.equal(nextPayoutTime(input, 11, 80), 12);
  assert.equal(nextPayoutTime(input, 66, 0), null);
  const { summary, timeline, errors } = runSimulation(input);
  assert.deepEqual(errors, []);
  assert.equal(timeline[13].settledThisHour, 80);
  assert.equal(timeline[13].nextPayoutHour, 65);
  assert.equal(timeline[66].settledThisHour, 20);
  assert.equal(summary.totalSettledAud, 100);
  assert.deepEqual(input, before);
});

test("payout diagnostics count pending funding without reusing spent tranches", () => {
  for (const [fundingHour, payoutHour] of [[0, 0], [10, 65], [65, 65]]) {
    const input = { ...DEFAULT_SCENARIO, reserveCashAud: 0,
      fundingTranches: [{ hour: fundingHour, amountAud: 100, costAud: 999 }] };
    const result = runSimulation(input);
    // Pin the existing settlement recurrence; only its diagnostics change.
    assert.equal(result.summary.totalSettledAud, 100);
    assert.equal(result.summary.finalReserveAud, 0);
    assert.equal(result.summary.totalFundedAud, 100);
    assert.equal(result.summary.totalFundingCostAud, 999);
    assert.equal(result.summary.hoursToFirstSettlement, payoutHour);
    assert.equal(nextPayoutTime(input, 0), payoutHour);
    assert.equal(result.timeline[0].nextPayoutHour, payoutHour);
    assert.equal(result.timeline[payoutHour].immediateAud, 100);
    assert.equal(result.timeline[payoutHour].limitingGate, "AUD reserve");
    assert.equal(result.timeline[payoutHour + 1].immediateAud, 0);
    assert.equal(result.timeline[payoutHour + 1].nextPayoutHour, null);
    assert.equal(nextPayoutTime(input, payoutHour + 1, 0), null);
    assert.equal(result.timeline[fundingHour].fundedTotalAud, 0);
    assert.equal(result.timeline[fundingHour + 1].fundedTotalAud, 100);
    assert.match(nextPayoutHourToMarkdown(input), new RegExp(`\\(hour ${payoutHour}\\)`));
    assert.match(buildGateGanttSvg(input), new RegExp(`>First payout ${result.timeline[payoutHour].timeLabel}`));
    const row = analyzeTimeline(input).rows[payoutHour];
    assert.equal(row.capacityAud, 100);
    assert.equal(row.settledAud, 100);
    assert.deepEqual(row.blockers, ["AUD reserve"]);
  }
});

test("payout search reaches the end of a horizon longer than a week", () => {
  const input = { ...DEFAULT_SCENARIO, horizonHours: 336, reserveCashAud: 0,
    fundingTranches: [{ hour: 200, amountAud: 100000, costAud: 0 }] };
  const result = runSimulation(input);
  const first = result.summary.hoursToFirstSettlement;
  assert.equal(first, 233);
  for (let hour = 0; hour <= first; hour += 1) assert.equal(result.timeline[hour].nextPayoutHour, first);
  assert.match(nextPayoutHourToMarkdown(input), /\(hour 233\)/);
  assert.match(buildGateGanttSvg(input), /First payout/);
});

test("funding diagnostics keep gate, throughput, validation and search limits", () => {
  const input = { ...DEFAULT_SCENARIO, reserveCashAud: 0,
    fundingTranches: [{ hour: 0, amountAud: 40 }, { hour: 0, amountAud: 60 }] };
  const result = runSimulation(input);
  assert.equal(result.summary.totalSettledAud, 100);
  assert.equal(result.summary.finalReserveAud, 0);
  assert.equal(result.summary.totalFundedAud, 100);
  assert.equal(result.timeline[0].immediateAud, 100);
  assert.equal(nextPayoutTime(input, 1), null);
  assert.equal(nextPayoutTime({ ...input, reserveCashAud: 50 }, 1), 1);
  assert.equal(nextPayoutTime({ ...input, reserveCashAud: 50 }, 1, 0), null);
  const replenished = { ...input, fundingTranches: [{ hour: 0, amountAud: 100 }, { hour: 65, amountAud: 200 }] };
  const replenishedResult = runSimulation(replenished);
  assert.equal(replenishedResult.summary.totalSettledAud, 300);
  assert.equal(replenishedResult.summary.finalReserveAud, 0);
  assert.equal(replenishedResult.summary.totalFundedAud, 300);
  assert.equal(nextPayoutTime(replenished, 1, 0), 65);
  assert.equal(replenishedResult.timeline[1].nextPayoutHour, 65);
  assert.equal(replenishedResult.timeline[65].immediateAud, 200);
  assert.equal(nextPayoutTime(replenished, 66, 0), null);
  assert.equal(nextPayoutTime({ ...input, payoutThroughputAudPerHour: 0 }, 0), null);
  assert.equal(nextPayoutTime({ ...input, fundingTranches: [{ hour: 72, amountAud: 100 }] }, 0), null);
  const late = { ...input, horizonHours: 336, fundingTranches: [{ hour: 200, amountAud: 100 }] };
  assert.equal(nextPayoutTime(late, 0), 233);
  assert.equal(nextPayoutTime(late, 168, 0), 233);
});

test("scenario JSON and hash round trips preserve valid editable assumptions", () => {
  const source = { ...DEFAULT_SCENARIO, name: "Shared stress check", redemptionDemandAud: 987654 };
  const exported = scenarioToJSON(source);
  const imported = scenarioFromJSON(exported);
  assert.deepEqual(imported.scenario, sanitizeScenario(source).scenario);
  assert.deepEqual(
    scenarioFromJSON(`\uFEFF${exported}`).scenario,
    sanitizeScenario(source).scenario,
  );
  const restored = scenarioFromHash(scenarioToHash(source));
  assert.deepEqual(restored.scenario, sanitizeScenario(source).scenario);
  assert.equal(scenarioFromJSON("not json").scenario, null);
  assert.equal(scenarioFromHash("#scenario=%7Bbad").scenario, null);
  assert.equal(scenarioFromJSON("x".repeat(250001)).scenario, null);
  assert.equal(scenarioFromHash(`#scenario=${"x".repeat(60000)}`).scenario, null);
});

test("scenario import validates claimed envelopes without breaking raw scenario objects", () => {
  const rawScenario = { ...DEFAULT_SCENARIO, name: "Raw scenario" };
  assert.deepEqual(
    scenarioFromJSON(JSON.stringify(rawScenario)).scenario,
    sanitizeScenario(rawScenario).scenario
  );

  const malformedEnvelopes = [
    { format: "weekend-gap-scenario", version: 2, scenario: rawScenario },
    { format: "another-format", version: 1, scenario: rawScenario },
    { format: "weekend-gap-scenario", version: 1 },
    { format: "weekend-gap-scenario", version: 1, scenario: null },
    { version: 1, scenario: rawScenario },
    { scenario: rawScenario }
  ];
  for (const envelope of malformedEnvelopes) {
    const imported = scenarioFromJSON(JSON.stringify(envelope));
    assert.equal(imported.scenario, null);
    assert.ok(imported.errors.length > 0);
  }

  const analysis = scenarioFromJSON(JSON.stringify({ format: "weekend-gap-analysis", version: 1 }));
  assert.equal(analysis.scenario, null);
  assert.match(analysis.errors[0], /Analysis reports are not scenario files/);
});

test("scenario import does not require the newer Object.hasOwn API", () => {
  const exported = scenarioToJSON({ ...DEFAULT_SCENARIO, name: "Compatible import" });
  const originalHasOwn = Object.hasOwn;
  try {
    Object.hasOwn = undefined;
    assert.equal(scenarioFromJSON(exported).scenario.name, "Compatible import");
  } finally {
    Object.hasOwn = originalHasOwn;
  }
});

test("invalid numeric imports disclose default substitution while missing legacy fields stay quiet", () => {
  for (const value of [null, false, [], {}, "", " ", "NaN", Infinity]) {
    const result = sanitizeScenario({ fxDepthAudPerHour: value });
    assert.equal(result.scenario.fxDepthAudPerHour, DEFAULT_SCENARIO.fxDepthAudPerHour);
    assert.ok(result.errors.some(error => error.includes("fxDepthAudPerHour was not a finite number")));
  }
  assert.deepEqual(sanitizeScenario({}).errors, []);
});

test("demand profiles conserve volume and change arrival timing", () => {
  for (const profile of ["flat", "fridayBurst", "mondayRush"]) {
    const schedule = buildDemandSchedule(987654.32, 72, profile);
    assert.ok(Math.abs(schedule.reduce((a,b)=>a+b,0)-987654.32)<1e-7);
    assert.ok(schedule.every(value=>value>=0));
  }
  assert.equal(buildDemandSchedule(72,72,"fridayBurst")[0] / buildDemandSchedule(72,72,"fridayBurst")[10],8);
  assert.equal(sanitizeScenario({}).scenario.demandProfile,"flat");
  assert.equal(sanitizeScenario({demandProfile:"unknown"}).scenario.demandProfile,"flat");
  for (const hours of [Infinity,NaN,0,-1,1.5,10000000]) assert.throws(()=>buildDemandSchedule(1,hours),RangeError);
});

test("an out-of-range reserve is not reported as exceeding nominal liquidity", () => {
  const cap = "reserveCashAud cannot exceed nominalLiquidityAud.";
  const negative = sanitizeScenario({ ...DEFAULT_SCENARIO, reserveCashAud: -5 });
  assert.equal(negative.scenario.reserveCashAud, 0);
  assert.deepEqual(negative.errors, ["reserveCashAud was clamped to its allowed range."]);
  const capped = sanitizeScenario({ ...DEFAULT_SCENARIO, nominalLiquidityAud: 20000, reserveCashAud: 50000 });
  assert.equal(capped.scenario.reserveCashAud, 20000);
  assert.deepEqual(capped.errors, [cap]);
  const defaulted = sanitizeScenario({ nominalLiquidityAud: 20000 });
  assert.equal(defaulted.scenario.reserveCashAud, 20000);
  assert.deepEqual(defaulted.errors, [cap]);
});
