import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  DEFAULT_SCENARIO,
  PRESETS,
  dayAndHourAt,
  formatTime,
  getOperationalStatus,
  runSimulation,
  sanitizeScenario
} from "../src/model.js";

function firstSundayPredawnFxOpenHour(scenario) {
  for (let hour = 0; hour < 72; hour += 1) {
    const { dayIndex, localHour } = dayAndHourAt(hour);
    if (dayIndex === 0 && localHour >= 0 && localHour < 2 && getOperationalStatus(scenario, hour).fxWeekday) {
      const ordinary = getOperationalStatus({
        ...scenario,
        sundayPredawnFxOpen: false
      }, hour).fxWeekday;
      if (!ordinary) return hour;
    }
  }
  return null;
}

test("Sunday predawn FX open keeps the Normal Friday calendar with a Sunday predawn FX window", () => {
  const preset = PRESETS.sundayPredawnFxOpen;
  assert.match(preset.name, /synthetic/i);
  assert.match(preset.name, /Sunday predawn FX open/i);
  assert.equal(preset.sundayPredawnFxOpen, true);
  assert.equal(DEFAULT_SCENARIO.sundayPredawnFxOpen, false);
  assert.equal(preset.saturdayLateNightFxOpen, false);
  assert.equal(preset.sundayDawnFxOpen, false);
  assert.equal(preset.saturdayNightFxOpen, false);
  assert.equal(preset.sundayLateNightFxOpen, false);
  assert.equal(preset.sundayNightFxOpen, false);
  assert.equal(preset.sundayEveningFxOpen, false);
  assert.equal(preset.saturdayEveningFxOpen, false);
  assert.equal(preset.sundayMorningFxOpen, false);
  assert.equal(preset.sundayAfternoonFxOpen, false);
  assert.equal(preset.sundayMiddayFxOpen, false);
  assert.equal(preset.saturdayAfternoonFxOpen, false);
  assert.equal(preset.saturdayMiddayFxOpen, false);
  assert.equal(preset.saturdayEarlyFxOpen, false);
  assert.equal(preset.saturdayLateFxOpen, false);
  assert.equal(preset.sundayEarlyFxOpen, false);
  assert.equal(preset.sundayLateFxOpen, false);
  assert.equal(preset.fridayEarlyFxOpen, false);
  assert.equal(preset.fridayLateFxOpen, false);
  assert.equal(preset.saturdayLatePayoutOpen, false);
  assert.equal(preset.demandProfile, DEFAULT_SCENARIO.demandProfile);
  assert.notDeepEqual(preset, PRESETS.normal);
  assert.notDeepEqual(preset, PRESETS.saturdayLateNightFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayDawnFxOpen);
  assert.notDeepEqual(preset, PRESETS.saturdayNightFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayLateNightFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayNightFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayEveningFxOpen);
  assert.notDeepEqual(preset, PRESETS.saturdayEveningFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayMorningFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayAfternoonFxOpen);
  assert.notDeepEqual(preset, PRESETS.saturdayAfternoonFxOpen);
  assert.notDeepEqual(preset, PRESETS.saturdayLateFxOpen);
  assert.notDeepEqual(preset, PRESETS.saturdayMiddayFxOpen);
  assert.notDeepEqual(preset, PRESETS.saturdayEarlyFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayLateFxOpen);
  assert.notDeepEqual(preset, PRESETS.sundayEarlyFxOpen);
  const predawn = runSimulation(preset);
  const normal = runSimulation(DEFAULT_SCENARIO);
  const saturdayLateNight = runSimulation(PRESETS.saturdayLateNightFxOpen);
  const saturdayNight = runSimulation(PRESETS.saturdayNightFxOpen);
  const sundayLateNight = runSimulation(PRESETS.sundayLateNightFxOpen);
  const sundayNight = runSimulation(PRESETS.sundayNightFxOpen);
  const sundayEvening = runSimulation(PRESETS.sundayEveningFxOpen);
  const saturdayEvening = runSimulation(PRESETS.saturdayEveningFxOpen);
  const sundayMorning = runSimulation(PRESETS.sundayMorningFxOpen);
  const sundayAfternoon = runSimulation(PRESETS.sundayAfternoonFxOpen);
  const saturdayAfternoon = runSimulation(PRESETS.saturdayAfternoonFxOpen);
  const saturdayLate = runSimulation(PRESETS.saturdayLateFxOpen);
  const saturdayMidday = runSimulation(PRESETS.saturdayMiddayFxOpen);
  const saturdayEarly = runSimulation(PRESETS.saturdayEarlyFxOpen);
  const sundayMidday = runSimulation(PRESETS.sundayMiddayFxOpen);
  const sundayLate = runSimulation(PRESETS.sundayLateFxOpen);
  const sundayEarly = runSimulation(PRESETS.sundayEarlyFxOpen);
  assert.equal(formatTime(29), "Sat 20:00");
  assert.equal(formatTime(30), "Sat 21:00");
  assert.equal(formatTime(31), "Sat 22:00");
  assert.equal(formatTime(32), "Sat 23:00");
  assert.equal(formatTime(33), "Sun 00:00");
  assert.equal(formatTime(34), "Sun 01:00");
  assert.equal(formatTime(35), "Sun 02:00");
  assert.equal(formatTime(55), "Sun 22:00");
  assert.equal(formatTime(56), "Sun 23:00");
  assert.equal(formatTime(53), "Sun 20:00");
  assert.equal(formatTime(51), "Sun 18:00");
  assert.equal(formatTime(27), "Sat 18:00");
  assert.equal(predawn.timeline[33].timeLabel, "Sun 00:00");
  assert.equal(predawn.timeline[33].weekend, true);
  assert.equal(predawn.timeline[33].fxWeekday, true);
  assert.equal(normal.timeline[33].fxWeekday, false);
  assert.equal(saturdayLateNight.timeline[33].fxWeekday, false);
  assert.equal(saturdayNight.timeline[33].fxWeekday, false);
  assert.equal(sundayLateNight.timeline[33].fxWeekday, false);
  assert.equal(predawn.timeline[34].timeLabel, "Sun 01:00");
  assert.equal(predawn.timeline[34].weekend, true);
  assert.equal(predawn.timeline[34].fxWeekday, true);
  assert.equal(normal.timeline[34].fxWeekday, false);
  assert.equal(saturdayLateNight.timeline[34].fxWeekday, false);
  assert.equal(predawn.timeline[32].timeLabel, "Sat 23:00");
  assert.equal(predawn.timeline[32].fxWeekday, false);
  assert.equal(saturdayLateNight.timeline[31].fxWeekday, true);
  assert.equal(predawn.timeline[31].fxWeekday, false);
  assert.equal(saturdayLateNight.timeline[32].fxWeekday, true);
  assert.equal(predawn.timeline[35].fxWeekday, false);
  assert.equal(saturdayNight.timeline[29].fxWeekday, true);
  assert.equal(predawn.timeline[29].fxWeekday, false);
  assert.equal(saturdayEvening.timeline[27].fxWeekday, true);
  assert.equal(predawn.timeline[27].fxWeekday, false);
  assert.equal(sundayLateNight.timeline[55].fxWeekday, true);
  assert.equal(predawn.timeline[55].fxWeekday, false);
  assert.equal(sundayLateNight.timeline[56].fxWeekday, true);
  assert.equal(predawn.timeline[56].fxWeekday, false);
  assert.equal(sundayNight.timeline[53].fxWeekday, true);
  assert.equal(predawn.timeline[53].fxWeekday, false);
  assert.equal(sundayEvening.timeline[51].fxWeekday, true);
  assert.equal(predawn.timeline[51].fxWeekday, false);
  assert.equal(sundayLate.timeline[49].fxWeekday, true);
  assert.equal(predawn.timeline[49].fxWeekday, false);
  assert.equal(sundayAfternoon.timeline[47].fxWeekday, true);
  assert.equal(predawn.timeline[47].fxWeekday, false);
  assert.equal(sundayMidday.timeline[45].fxWeekday, true);
  assert.equal(predawn.timeline[45].fxWeekday, false);
  assert.equal(sundayMorning.timeline[43].fxWeekday, true);
  assert.equal(predawn.timeline[43].fxWeekday, false);
  assert.equal(sundayEarly.timeline[41].fxWeekday, true);
  assert.equal(predawn.timeline[41].fxWeekday, false);
  assert.equal(saturdayLate.timeline[25].fxWeekday, true);
  assert.equal(predawn.timeline[25].fxWeekday, false);
  assert.equal(saturdayAfternoon.timeline[23].fxWeekday, true);
  assert.equal(predawn.timeline[23].fxWeekday, false);
  assert.equal(saturdayMidday.timeline[21].fxWeekday, true);
  assert.equal(predawn.timeline[21].fxWeekday, false);
  assert.equal(saturdayEarly.timeline[15].fxWeekday, true);
  assert.equal(predawn.timeline[15].fxWeekday, false);
  assert.equal(predawn.timeline[33].issuerOpen, false);
  assert.equal(predawn.timeline[33].bankOpen, false);
  assert.equal(predawn.timeline[33].payoutOpen, false);
  assert.equal(getOperationalStatus(preset, 33).fxWeekday, true);
  assert.equal(getOperationalStatus(DEFAULT_SCENARIO, 33).fxWeekday, false);
  assert.equal(getOperationalStatus(PRESETS.saturdayLateNightFxOpen, 31).fxWeekday, true);
  assert.equal(getOperationalStatus(preset, 31).fxWeekday, false);
  assert.equal(getOperationalStatus(PRESETS.saturdayNightFxOpen, 29).fxWeekday, true);
  assert.equal(getOperationalStatus(preset, 29).fxWeekday, false);
  assert.equal(getOperationalStatus(PRESETS.sundayLateNightFxOpen, 55).fxWeekday, true);
  assert.equal(getOperationalStatus(preset, 55).fxWeekday, false);
  const predawnOpen = firstSundayPredawnFxOpenHour(preset);
  assert.equal(predawnOpen, 33);
  assert.equal(firstSundayPredawnFxOpenHour(DEFAULT_SCENARIO), null);
  assert.equal(firstSundayPredawnFxOpenHour(PRESETS.saturdayLateNightFxOpen), null);
  assert.equal(firstSundayPredawnFxOpenHour(PRESETS.saturdayNightFxOpen), null);
  assert.equal(firstSundayPredawnFxOpenHour(PRESETS.sundayLateNightFxOpen), null);
  assert.equal(firstSundayPredawnFxOpenHour(PRESETS.sundayEveningFxOpen), null);
  assert.equal(firstSundayPredawnFxOpenHour(PRESETS.saturdayEveningFxOpen), null);
  assert.equal(firstSundayPredawnFxOpenHour(PRESETS.sundayNightFxOpen), null);
  assert.ok(predawnOpen > 32);
  assert.ok(predawnOpen < 35);
  const sundayPredawn = dayAndHourAt(33);
  const sundayCloseHour = dayAndHourAt(35);
  const saturdayLateNightHour = dayAndHourAt(31);
  const saturdayNightHour = dayAndHourAt(29);
  const sundayLateNightHour = dayAndHourAt(55);
  const sundayEarlyHour = dayAndHourAt(41);
  assert.equal(sundayPredawn.dayIndex, 0);
  assert.equal(sundayPredawn.localHour, 0);
  assert.equal(sundayCloseHour.dayIndex, 0);
  assert.equal(sundayCloseHour.localHour, 2);
  assert.equal(saturdayLateNightHour.dayIndex, 6);
  assert.equal(saturdayLateNightHour.localHour, 22);
  assert.equal(saturdayNightHour.dayIndex, 6);
  assert.equal(saturdayNightHour.localHour, 20);
  assert.equal(sundayLateNightHour.dayIndex, 0);
  assert.equal(sundayLateNightHour.localHour, 22);
  assert.equal(sundayEarlyHour.dayIndex, 0);
  assert.equal(sundayEarlyHour.localHour, 8);
  assert.notEqual(sundayPredawn.localHour, saturdayLateNightHour.localHour);
  assert.notEqual(sundayPredawn.localHour, saturdayNightHour.localHour);
  assert.notEqual(sundayPredawn.localHour, sundayLateNightHour.localHour);
  assert.notEqual(sundayPredawn.localHour, sundayEarlyHour.localHour);
  assert.notEqual(sundayPredawn.dayIndex, saturdayLateNightHour.dayIndex);
});

test("Sunday predawn FX open ORs into fxWeekday through isSundayPredawnFxOpenHour after saturdayLateNightFxOpen", async () => {
  const model = await readFile(new URL("../src/model.js", import.meta.url), "utf8");
  const helperStart = model.indexOf("function isSundayPredawnFxOpenHour");
  const dawnStart = model.indexOf("function isSundayDawnFxOpenHour", helperStart);
  const helperNext = dawnStart === -1 ? model.indexOf("\nexport function getOperationalStatus", helperStart) : dawnStart;
  const commentStart = model.lastIndexOf("/** Sunday 00:00-02:00", helperStart);
  const helper = model.slice(commentStart === -1 ? helperStart : commentStart, helperNext === -1 ? undefined : helperNext);
  assert.match(helper, /scenario\.sundayPredawnFxOpen !== true/);
  assert.match(helper, /localHour >= 0 && localHour < 2/);
  assert.match(helper, /dayIndex === 0/);
  assert.match(helper, /saturdayLateNightFxOpen/);
  assert.match(helper, /saturdayNightFxOpen/);
  assert.match(helper, /sundayLateNightFxOpen/);
  assert.match(helper, /sundayNightFxOpen/);
  assert.match(helper, /saturdayEveningFxOpen/);
  assert.match(helper, /sundayEveningFxOpen/);
  assert.match(helper, /sundayLateFxOpen/);
  assert.match(helper, /sundayAfternoonFxOpen/);
  assert.match(helper, /sundayMiddayFxOpen/);
  assert.match(helper, /sundayMorningFxOpen/);
  assert.match(helper, /sundayEarlyFxOpen/);
  assert.match(helper, /saturdayLateFxOpen/);
  assert.match(helper, /saturdayAfternoonFxOpen/);
  assert.match(helper, /saturdayMiddayFxOpen/);
  assert.match(helper, /saturdayEarlyFxOpen/);
  assert.match(helper, /saturdayLatePayoutOpen/);
  assert.doesNotMatch(helper, /isSaturdayLateNightFxOpenHour/);
  assert.doesNotMatch(helper, /isSaturdayNightFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayLateNightFxOpenHour/);
  assert.doesNotMatch(helper, /isSaturdayEveningFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayNightFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayEveningFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayLateFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayAfternoonFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayMiddayFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayMorningFxOpenHour/);
  assert.doesNotMatch(helper, /isSundayEarlyFxOpenHour/);
  assert.doesNotMatch(helper, /isSaturdayLateFxOpenHour/);
  assert.doesNotMatch(helper, /isSaturdayAfternoonFxOpenHour/);
  assert.doesNotMatch(helper, /isSaturdayMiddayFxOpenHour/);
  assert.match(model, /isSundayPredawnFxOpenHour\(hourOffset, scenario\)/);
  const saturdayLateNightStart = model.indexOf("function isSaturdayLateNightFxOpenHour");
  const sundayPredawnStart = model.indexOf("function isSundayPredawnFxOpenHour");
  const statusStart = model.indexOf("export function getOperationalStatus");
  assert.ok(saturdayLateNightStart !== -1 && sundayPredawnStart > saturdayLateNightStart);
  assert.ok(sundayPredawnStart !== -1 && statusStart > sundayPredawnStart);
  const statusNext = model.indexOf("\nexport function ", statusStart + 1);
  const status = model.slice(statusStart, statusNext === -1 ? undefined : statusNext);
  assert.match(status, /isSaturdayLateNightFxOpenHour\(hourOffset, scenario\)/);
  assert.match(status, /isSundayPredawnFxOpenHour\(hourOffset, scenario\)/);
  const saturdayLateNightCall = status.indexOf("isSaturdayLateNightFxOpenHour(hourOffset, scenario)");
  const sundayPredawnCall = status.indexOf("isSundayPredawnFxOpenHour(hourOffset, scenario)");
  assert.ok(saturdayLateNightCall !== -1 && sundayPredawnCall > saturdayLateNightCall);
  assert.doesNotMatch(model, /Date\.now/);
});

test("older scenario JSON without sundayPredawnFxOpen keeps Sunday predawn on ordinary weekend FX depth", () => {
  assert.equal(sanitizeScenario({}).scenario.sundayPredawnFxOpen, false);
  assert.equal(sanitizeScenario({ sundayPredawnFxOpen: "true" }).scenario.sundayPredawnFxOpen, false);
  assert.ok(sanitizeScenario({ sundayPredawnFxOpen: "true" }).errors.some((error) => error.includes("sundayPredawnFxOpen")));
});

test("Sunday predawn FX open is available as a preset button and is not an FX feed", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const saturdayLateNightPreset = html.indexOf('data-preset="saturdayLateNightFxOpen"');
  const sundayPredawnPreset = html.indexOf('data-preset="sundayPredawnFxOpen"');
  assert.ok(saturdayLateNightPreset !== -1 && sundayPredawnPreset > saturdayLateNightPreset);
  assert.match(html, /Sunday predawn FX open \(synthetic\)/);
  assert.match(html, /id="sundayPredawnFxOpen"/);
  assert.match(html, /Keep Sunday FX open 00:00 to 02:00/);
  assert.match(html, /Keep Saturday FX open 22:00 to 24:00/);
  assert.match(html, /not an FX feed/i);
  assert.doesNotMatch(html, /live queue/i);
  assert.doesNotMatch(html, /hosted API/i);
});
