/**
 * Deterministic model for a Friday afternoon to Monday afternoon AUD payout gap.
 * All amounts are AUD. All rates are AUD per hour. All time values are local hours.
 */

export const SIMULATION_HOURS = 72;
export const START_DAY_INDEX = 5; // Friday, where Sunday is 0.
export const START_HOUR = 15;
export const MIN_HORIZON_HOURS = 24;
export const MAX_HORIZON_HOURS = 336;
export const MAX_CALENDAR_OVERRIDES = 32;
export const MAX_FUNDING_TRANCHES = 16;

const SCENARIO_FORMAT = "weekend-gap-scenario";
const SCENARIO_VERSION = 1;
const ANALYSIS_FORMAT = "weekend-gap-analysis";

export const DEFAULT_SCENARIO = Object.freeze({
  name: "Normal Friday",
  horizonHours: 72,
  issuerLabel: "Issuer",
  bankLabel: "Bank",
  payoutLabel: "Payout",
  fxLabel: "FX",
  demandProfile: "flat",
  nominalLiquidityAud: 10000000,
  reserveCashAud: 6500000,
  issuerThroughputAudPerHour: 450000,
  issuerOpenStartHour: 8,
  issuerOpenEndHour: 17,
  bankOpenStartHour: 8,
  bankOpenEndHour: 17,
  fxDepthAudPerHour: 700000,
  fxSpreadBps: 18,
  weekendFxMultiplier: 2.5,
  payoutThroughputAudPerHour: 300000,
  payoutOpenStartHour: 8,
  payoutOpenEndHour: 17,
  redemptionDemandAud: 1200000,
  mondayHoliday: false,
  saturdayHoliday: false,
  fridayFxLateClose: false,
  saturdayEarlyFxOpen: false,
  sundayLateBankClose: false,
  sundayLatePayoutClose: false,
  saturdayEarlyPayoutOpen: false,
  fridayEarlyPayoutOpen: false,
  saturdayLatePayoutOpen: false,
  sundayEarlyPayoutOpen: false,
  sundayLateIssuerClose: false,
  sundayEarlyIssuerOpen: false,
  saturdayEarlyIssuerOpen: false,
  fridayEarlyIssuerOpen: false,
  saturdayEarlyBankOpen: false,
  fridayEarlyBankOpen: false,
  saturdayLateBankOpen: false,
  fridayLateBankOpen: false,
  fridayLateFxOpen: false,
  saturdayLateFxOpen: false,
  sundayLateFxOpen: false,
  sundayEarlyFxOpen: false,
  mondayEarlyFxOpen: false,
  mondayLateFxOpen: false,
  tuesdayEarlyFxOpen: false,
  tuesdayLateFxOpen: false,
  wednesdayEarlyFxOpen: false,
  wednesdayLateFxOpen: false,
  thursdayEarlyFxOpen: false,
  thursdayLateFxOpen: false,
  fridayEarlyFxOpen: false,
  saturdayMiddayFxOpen: false,
  sundayMiddayFxOpen: false,
  saturdayAfternoonFxOpen: false,
  sundayAfternoonFxOpen: false,
  sundayMorningFxOpen: false,
  saturdayEveningFxOpen: false,
  sundayEveningFxOpen: false,
  sundayNightFxOpen: false,
  sundayLateNightFxOpen: false,
  saturdayNightFxOpen: false,
  saturdayLateNightFxOpen: false,
  sundayPredawnFxOpen: false,
  sundayDawnFxOpen: false,
  sundayDaybreakFxOpen: false,
  sundaySunriseFxOpen: false,
  sundayBreakfastFxOpen: false,
  sundayBrunchFxOpen: false,
  sundayLunchFxOpen: false
});

export const PRESETS = Object.freeze({
  normal: Object.freeze({ ...DEFAULT_SCENARIO, name: "Normal Friday" }),
  weekendRush: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Weekend Rush",
    reserveCashAud: 5200000,
    issuerThroughputAudPerHour: 300000,
    fxDepthAudPerHour: 380000,
    fxSpreadBps: 28,
    weekendFxMultiplier: 3.5,
    payoutThroughputAudPerHour: 180000,
    redemptionDemandAud: 3100000
  }),
  marketStress: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Market Stress",
    reserveCashAud: 3400000,
    issuerThroughputAudPerHour: 150000,
    issuerOpenEndHour: 16,
    fxDepthAudPerHour: 170000,
    fxSpreadBps: 70,
    weekendFxMultiplier: 6,
    payoutThroughputAudPerHour: 95000,
    redemptionDemandAud: 7200000
  }),
  thinFxTightWindows: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Thin FX, Tight Windows (synthetic)",
    reserveCashAud: 4800000,
    issuerThroughputAudPerHour: 220000,
    issuerOpenStartHour: 10,
    issuerOpenEndHour: 15,
    bankOpenStartHour: 10,
    bankOpenEndHour: 14,
    fxDepthAudPerHour: 90000,
    fxSpreadBps: 45,
    weekendFxMultiplier: 4.5,
    payoutThroughputAudPerHour: 140000,
    payoutOpenStartHour: 11,
    payoutOpenEndHour: 14,
    redemptionDemandAud: 2800000,
    mondayHoliday: true
  }),
  longWeekendFridayStart: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Long-weekend Friday start (synthetic)",
    reserveCashAud: 6000000,
    redemptionDemandAud: 2100000,
    weekendFxMultiplier: 3,
    saturdayHoliday: true,
    mondayHoliday: true
  }),
  compressedFridayClose: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Compressed Friday close (synthetic)",
    demandProfile: "fridayBurst",
    issuerOpenEndHour: 16,
    bankOpenEndHour: 16,
    payoutOpenEndHour: 16,
    reserveCashAud: 5800000,
    redemptionDemandAud: 1800000,
    weekendFxMultiplier: 3.2
  }),
  paydayFridayBurst: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Payday Friday burst (synthetic)",
    demandProfile: "fridayBurst",
    reserveCashAud: 6100000,
    redemptionDemandAud: 4500000,
    weekendFxMultiplier: 2.8
  }),
  publicHolidayMonday: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Public-holiday Monday (synthetic)",
    mondayHoliday: true
  }),
  saturdayMarketBurst: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday market burst (synthetic)",
    demandProfile: "saturdayBurst",
    reserveCashAud: 5900000,
    redemptionDemandAud: 3600000,
    weekendFxMultiplier: 3.1
  }),
  sundayStallClose: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday stall close (synthetic)",
    demandProfile: "sundayBurst",
    payoutOpenEndHour: 16,
    reserveCashAud: 5750000,
    redemptionDemandAud: 3400000,
    weekendFxMultiplier: 2.9
  }),
  thinSaturdayFx: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Thin Saturday FX (synthetic)",
    demandProfile: "saturdayBurst",
    fxDepthAudPerHour: 260000,
    fxSpreadBps: 32,
    weekendFxMultiplier: 5.4,
    reserveCashAud: 5550000,
    redemptionDemandAud: 3050000
  }),
  earlyMondayBankOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Early Monday bank open (synthetic)",
    bankOpenStartHour: 7
  }),
  fridayLateFxClose: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Friday late FX close (synthetic)",
    fridayFxLateClose: true
  }),
  mondayLateIssuerOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Monday late issuer open (synthetic)",
    issuerOpenStartHour: 9
  }),
  saturdayEarlyFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday early FX open (synthetic)",
    saturdayEarlyFxOpen: true
  }),
  sundayLateBankClose: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday late bank close (synthetic)",
    sundayLateBankClose: true
  }),
  sundayLatePayoutClose: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday late payout close (synthetic)",
    sundayLatePayoutClose: true
  }),
  saturdayEarlyPayoutOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday early payout open (synthetic)",
    saturdayEarlyPayoutOpen: true
  }),
  fridayEarlyPayoutOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Friday early payout open (synthetic)",
    fridayEarlyPayoutOpen: true
  }),
  saturdayLatePayoutOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday late payout open (synthetic)",
    saturdayLatePayoutOpen: true
  }),
  sundayEarlyPayoutOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday early payout open (synthetic)",
    sundayEarlyPayoutOpen: true
  }),
  sundayLateIssuerClose: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday late issuer close (synthetic)",
    sundayLateIssuerClose: true
  }),
  sundayEarlyIssuerOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday early issuer open (synthetic)",
    sundayEarlyIssuerOpen: true
  }),
  saturdayEarlyIssuerOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday early issuer open (synthetic)",
    saturdayEarlyIssuerOpen: true
  }),
  fridayEarlyIssuerOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Friday early issuer open (synthetic)",
    fridayEarlyIssuerOpen: true
  }),
  saturdayEarlyBankOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday early bank open (synthetic)",
    saturdayEarlyBankOpen: true
  }),
  fridayEarlyBankOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Friday early bank open (synthetic)",
    fridayEarlyBankOpen: true
  }),
  saturdayLateBankOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday late bank open (synthetic)",
    saturdayLateBankOpen: true
  }),
  fridayLateBankOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Friday late bank open (synthetic)",
    fridayLateBankOpen: true
  }),
  fridayLateFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Friday late FX open (synthetic)",
    fridayLateFxOpen: true
  }),
  saturdayLateFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday late FX open (synthetic)",
    saturdayLateFxOpen: true
  }),
  sundayLateFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday late FX open (synthetic)",
    sundayLateFxOpen: true
  }),
  sundayEarlyFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday early FX open (synthetic)",
    sundayEarlyFxOpen: true
  }),
  mondayEarlyFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Monday early FX open (synthetic)",
    mondayEarlyFxOpen: true
  }),
  mondayLateFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Monday late FX open (synthetic)",
    mondayLateFxOpen: true
  }),
  tuesdayEarlyFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Tuesday early FX open (synthetic)",
    tuesdayEarlyFxOpen: true
  }),
  tuesdayLateFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Tuesday late FX open (synthetic)",
    tuesdayLateFxOpen: true
  }),
  wednesdayEarlyFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Wednesday early FX open (synthetic)",
    wednesdayEarlyFxOpen: true
  }),
  wednesdayLateFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Wednesday late FX open (synthetic)",
    wednesdayLateFxOpen: true
  }),
  thursdayEarlyFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Thursday early FX open (synthetic)",
    thursdayEarlyFxOpen: true
  }),
  thursdayLateFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Thursday late FX open (synthetic)",
    thursdayLateFxOpen: true
  }),
  fridayEarlyFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Friday early FX open (synthetic)",
    fridayEarlyFxOpen: true
  }),
  saturdayMiddayFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday midday FX open (synthetic)",
    saturdayMiddayFxOpen: true
  }),
  sundayMiddayFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday midday FX open (synthetic)",
    sundayMiddayFxOpen: true
  }),
  saturdayAfternoonFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday afternoon FX open (synthetic)",
    saturdayAfternoonFxOpen: true
  }),
  sundayAfternoonFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday afternoon FX open (synthetic)",
    sundayAfternoonFxOpen: true
  }),
  sundayMorningFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday morning FX open (synthetic)",
    sundayMorningFxOpen: true
  }),
  saturdayEveningFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday evening FX open (synthetic)",
    saturdayEveningFxOpen: true
  }),
  sundayEveningFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday evening FX open (synthetic)",
    sundayEveningFxOpen: true
  }),
  sundayNightFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday night FX open (synthetic)",
    sundayNightFxOpen: true
  }),
  sundayLateNightFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday late-night FX open (synthetic)",
    sundayLateNightFxOpen: true
  }),
  saturdayNightFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday night FX open (synthetic)",
    saturdayNightFxOpen: true
  }),
  saturdayLateNightFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Saturday late-night FX open (synthetic)",
    saturdayLateNightFxOpen: true
  }),
  sundayPredawnFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday predawn FX open (synthetic)",
    sundayPredawnFxOpen: true
  }),
  sundayDawnFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday dawn FX open (synthetic)",
    sundayDawnFxOpen: true
  }),
  sundayDaybreakFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday daybreak FX open (synthetic)",
    sundayDaybreakFxOpen: true
  }),
  sundaySunriseFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday sunrise FX open (synthetic)",
    sundaySunriseFxOpen: true
  }),
  sundayBreakfastFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday breakfast FX open (synthetic)",
    sundayBreakfastFxOpen: true
  }),
  sundayBrunchFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday brunch FX open (synthetic)",
    sundayBrunchFxOpen: true
  }),
  sundayLunchFxOpen: Object.freeze({
    ...DEFAULT_SCENARIO,
    name: "Sunday lunch FX open (synthetic)",
    sundayLunchFxOpen: true
  })
});

const FIELD_RULES = Object.freeze({
  name: { type: "text", maxLength: 80 },
  horizonHours: { min: MIN_HORIZON_HOURS, max: MAX_HORIZON_HOURS, integer: true },
  issuerLabel: { type: "text", maxLength: 40 },
  bankLabel: { type: "text", maxLength: 40 },
  payoutLabel: { type: "text", maxLength: 40 },
  fxLabel: { type: "text", maxLength: 40 },
  demandProfile: { type: "choice", values: ["flat", "fridayBurst", "mondayRush", "saturdayBurst", "sundayBurst"] },
  nominalLiquidityAud: { min: 10000, max: 5000000000 },
  reserveCashAud: { min: 0, max: 5000000000 },
  issuerThroughputAudPerHour: { min: 0, max: 1000000000 },
  issuerOpenStartHour: { min: 0, max: 23, integer: true },
  issuerOpenEndHour: { min: 1, max: 24, integer: true },
  bankOpenStartHour: { min: 0, max: 23, integer: true },
  bankOpenEndHour: { min: 1, max: 24, integer: true },
  fxDepthAudPerHour: { min: 0, max: 1000000000 },
  fxSpreadBps: { min: 0, max: 10000 },
  weekendFxMultiplier: { min: 1, max: 100 },
  payoutThroughputAudPerHour: { min: 0, max: 1000000000 },
  payoutOpenStartHour: { min: 0, max: 23, integer: true },
  payoutOpenEndHour: { min: 1, max: 24, integer: true },
  redemptionDemandAud: { min: 0, max: 5000000000 },
  mondayHoliday: { type: "boolean" },
  saturdayHoliday: { type: "boolean" },
  fridayFxLateClose: { type: "boolean" },
  saturdayEarlyFxOpen: { type: "boolean" },
  sundayLateBankClose: { type: "boolean" },
  sundayLatePayoutClose: { type: "boolean" },
  saturdayEarlyPayoutOpen: { type: "boolean" },
  fridayEarlyPayoutOpen: { type: "boolean" },
  saturdayLatePayoutOpen: { type: "boolean" },
  sundayEarlyPayoutOpen: { type: "boolean" },
  sundayLateIssuerClose: { type: "boolean" },
  sundayEarlyIssuerOpen: { type: "boolean" },
  saturdayEarlyIssuerOpen: { type: "boolean" },
  fridayEarlyIssuerOpen: { type: "boolean" },
  saturdayEarlyBankOpen: { type: "boolean" },
  fridayEarlyBankOpen: { type: "boolean" },
  saturdayLateBankOpen: { type: "boolean" },
  fridayLateBankOpen: { type: "boolean" },
  fridayLateFxOpen: { type: "boolean" },
  saturdayLateFxOpen: { type: "boolean" },
  sundayLateFxOpen: { type: "boolean" },
  sundayEarlyFxOpen: { type: "boolean" },
  mondayEarlyFxOpen: { type: "boolean" },
  mondayLateFxOpen: { type: "boolean" },
  tuesdayEarlyFxOpen: { type: "boolean" },
  tuesdayLateFxOpen: { type: "boolean" },
  wednesdayEarlyFxOpen: { type: "boolean" },
  wednesdayLateFxOpen: { type: "boolean" },
  thursdayEarlyFxOpen: { type: "boolean" },
  thursdayLateFxOpen: { type: "boolean" },
  fridayEarlyFxOpen: { type: "boolean" },
  saturdayMiddayFxOpen: { type: "boolean" },
  sundayMiddayFxOpen: { type: "boolean" },
  saturdayAfternoonFxOpen: { type: "boolean" },
  sundayAfternoonFxOpen: { type: "boolean" },
  sundayMorningFxOpen: { type: "boolean" },
  saturdayEveningFxOpen: { type: "boolean" },
  sundayEveningFxOpen: { type: "boolean" },
  sundayNightFxOpen: { type: "boolean" },
  sundayLateNightFxOpen: { type: "boolean" },
  saturdayNightFxOpen: { type: "boolean" },
  saturdayLateNightFxOpen: { type: "boolean" },
  sundayPredawnFxOpen: { type: "boolean" },
  sundayDawnFxOpen: { type: "boolean" },
  sundayDaybreakFxOpen: { type: "boolean" },
  sundaySunriseFxOpen: { type: "boolean" },
  sundayBreakfastFxOpen: { type: "boolean" },
  sundayBrunchFxOpen: { type: "boolean" },
  sundayLunchFxOpen: { type: "boolean" }
});

export function finiteNumber(value, fallback) {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value !== "string") return fallback;
  let trimmed = value.trim();
  if (trimmed === "") return fallback;
  // Number("1,000") is NaN, so a grouped demand string used to become the
  // fallback and a schedule summed to zero. NaN and a broken group still do.
  if (/^[+-]?\d{1,3}(?:[, \u00A0\u202F]\d{3})+(?:\.\d+)?$/u.test(trimmed)) {
    trimmed = trimmed.replace(/[, \u00A0\u202F]/gu, "");
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function normaliseWindow(start, end) {
  const safeStart = clamp(Math.round(start), 0, 23);
  const safeEnd = clamp(Math.round(end), 1, 24);
  return safeEnd <= safeStart ? [safeStart, Math.min(24, safeStart + 1)] : [safeStart, safeEnd];
}

/**
 * Coerces an untrusted scenario to bounded values. Clamps are returned so callers
 * can keep the simulator usable instead of failing on a malformed saved scenario.
 */
export function sanitizeScenario(raw = {}) {
  const errors = [];
  const source = raw && typeof raw === "object" ? raw : {};
  const scenario = {};

  for (const [field, rule] of Object.entries(FIELD_RULES)) {
    const fallback = DEFAULT_SCENARIO[field];
    if (rule.type === "choice") {
      scenario[field] = rule.values.includes(source[field]) ? source[field] : fallback;
      if (source[field] !== undefined && scenario[field] !== source[field]) errors.push(`${field} was unsupported; the default was used.`);
      continue;
    }
    if (rule.type === "boolean") {
      if (source[field] === undefined) {
        scenario[field] = fallback;
      } else if (source[field] === true || source[field] === false) {
        scenario[field] = source[field];
      } else {
        scenario[field] = fallback;
        errors.push(`${field} was unsupported; the default was used.`);
      }
      continue;
    }
    if (rule.type === "text") {
      const name = typeof source[field] === "string" ? source[field].trim() : "";
      scenario[field] = (name || fallback).slice(0, rule.maxLength);
      if (source[field] !== undefined && scenario[field] !== source[field]) {
        errors.push(`${field} was normalised.`);
      }
      continue;
    }
    const validNumeric = finiteNumber(source[field], NaN);
    if (source[field] !== undefined && !Number.isFinite(validNumeric)) {
      errors.push(`${field} was not a finite number; the default was used.`);
    }
    const numeric = finiteNumber(source[field], fallback);
    const rounded = rule.integer ? Math.round(numeric) : numeric;
    const bounded = clamp(rounded, rule.min, rule.max);
    scenario[field] = bounded;
    if (source[field] !== undefined && bounded !== numeric) {
      errors.push(`${field} was clamped to its allowed range.`);
    }
  }

  // Compare with the range-clamped value, not the raw input, so a reserve that
  // was only out of range is not also reported as exceeding nominal liquidity.
  const boundedReserveAud = scenario.reserveCashAud;
  scenario.reserveCashAud = Math.min(boundedReserveAud, scenario.nominalLiquidityAud);
  if (scenario.reserveCashAud !== boundedReserveAud) {
    errors.push("reserveCashAud cannot exceed nominalLiquidityAud.");
  }

  for (const prefix of ["issuer", "bank", "payout"]) {
    const startKey = `${prefix}OpenStartHour`;
    const endKey = `${prefix}OpenEndHour`;
    const [start, end] = normaliseWindow(scenario[startKey], scenario[endKey]);
    if (start !== scenario[startKey] || end !== scenario[endKey]) {
      errors.push(`${prefix} operating hours were adjusted to a one-hour minimum window.`);
    }
    scenario[startKey] = start;
    scenario[endKey] = end;
  }

  const overrides = sanitizeCalendarOverrides(source.calendarOverrides, scenario.horizonHours);
  if (overrides.errors.length) {
    errors.push(...overrides.errors);
  } else if (source.calendarOverrides !== undefined) {
    scenario.calendarOverrides = overrides.overrides;
  }

  const funding = sanitizeFundingTranches(source.fundingTranches, scenario.horizonHours);
  if (funding.errors.length) {
    errors.push(...funding.errors);
  } else if (source.fundingTranches !== undefined) {
    scenario.fundingTranches = funding.tranches;
  }

  return { scenario, errors: [...new Set(errors)] };
}

/** Validated simulation horizon in whole hours. Sanitized scenarios always carry one. */
export function scenarioHours(scenarioInput) {
  const scenario = scenarioInput && typeof scenarioInput === "object" ? scenarioInput : {};
  const hours = scenario.horizonHours;
  if (Number.isInteger(hours) && hours >= MIN_HORIZON_HOURS && hours <= MAX_HORIZON_HOURS) return hours;
  return SIMULATION_HOURS;
}

/**
 * Validates explicit dated operating-window overrides. Each override names a
 * half-open hour range [startHour, endHour) inside the horizon plus any subset
 * of gate states and throughput changes. Overlapping ranges are allowed;
 * later entries win per field. Ranges outside the horizon are rejected, not
 * clamped, so a horizon change cannot silently reinterpret saved overrides.
 */
export function sanitizeCalendarOverrides(raw, horizon) {
  const errors = [];
  if (raw === undefined) return { overrides: undefined, errors };
  if (!Array.isArray(raw)) return { overrides: undefined, errors: ["Calendar overrides must be an array."] };
  if (raw.length > MAX_CALENDAR_OVERRIDES) {
    return { overrides: undefined, errors: [`Calendar overrides allow at most ${MAX_CALENDAR_OVERRIDES} entries.`] };
  }
  const limit = Number.isInteger(horizon) && horizon >= MIN_HORIZON_HOURS && horizon <= MAX_HORIZON_HOURS ? horizon : SIMULATION_HOURS;
  const gates = ["issuer", "bank", "payout"];
  const overrides = [];
  raw.forEach((entry, index) => {
    const prefix = `Calendar override ${index + 1}`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${prefix} must be an object.`);
      return;
    }
    for (const key of Object.keys(entry)) {
      if (!["startHour", "endHour", "gates", "fx", "throughput"].includes(key)) {
        errors.push(`${prefix} has unexpected field: ${key}.`);
      }
    }
    const startHour = entry.startHour;
    const endHour = entry.endHour;
    if (!Number.isInteger(startHour) || startHour < 0 || startHour >= limit) {
      errors.push(`${prefix} start hour must be a whole hour from 0 through ${limit - 1}.`);
    }
    if (!Number.isInteger(endHour) || endHour <= 0 || endHour > limit) {
      errors.push(`${prefix} end hour must be a whole hour from 1 through ${limit}.`);
    }
    if (Number.isInteger(startHour) && Number.isInteger(endHour) && startHour < limit && endHour <= limit && startHour >= endHour) {
      errors.push(`${prefix} must end after it starts.`);
    }
    const normalized = { startHour, endHour };
    if (entry.gates !== undefined) {
      if (!entry.gates || typeof entry.gates !== "object" || Array.isArray(entry.gates)) {
        errors.push(`${prefix} gates must be an object.`);
      } else {
        normalized.gates = {};
        for (const key of Object.keys(entry.gates)) {
          if (!gates.includes(key)) errors.push(`${prefix} gates has unexpected gate: ${key}.`);
          else if (entry.gates[key] !== "open" && entry.gates[key] !== "closed") errors.push(`${prefix} gate ${key} must be open or closed.`);
          else normalized.gates[key] = entry.gates[key];
        }
      }
    }
    if (entry.fx !== undefined) {
      if (entry.fx !== "weekday" && entry.fx !== "weekend") errors.push(`${prefix} FX must be weekday or weekend.`);
      else normalized.fx = entry.fx;
    }
    if (entry.throughput !== undefined) {
      if (!entry.throughput || typeof entry.throughput !== "object" || Array.isArray(entry.throughput)) {
        errors.push(`${prefix} throughput must be an object.`);
      } else {
        normalized.throughput = {};
        for (const key of ["issuer", "fx", "payout"]) {
          if (entry.throughput[key] === undefined) continue;
          if (typeof entry.throughput[key] !== "number" || !Number.isFinite(entry.throughput[key]) || entry.throughput[key] < 0 || entry.throughput[key] > 1000000000) {
            errors.push(`${prefix} ${key} throughput must be finite from 0 through 1,000,000,000.`);
          } else {
            normalized.throughput[key] = entry.throughput[key];
          }
        }
        for (const key of Object.keys(entry.throughput)) {
          if (!["issuer", "fx", "payout"].includes(key)) errors.push(`${prefix} throughput has unexpected field: ${key}.`);
        }
      }
    }
    overrides.push(normalized);
  });
  if (errors.length) return { overrides: undefined, errors };
  return { overrides: Object.freeze(overrides.map((entry) => Object.freeze(entry))), errors };
}

/**
 * Merged override in force at one hour offset. Later entries win per field,
 * so a dated closure can carry a narrower reopening inside it.
 */
export function overrideAtHour(scenarioInput, hourOffset) {
  return mergedOverride(sanitizeScenario(scenarioInput).scenario, hourOffset);
}

function mergedOverride(scenario, hourOffset) {
  const overrides = Array.isArray(scenario.calendarOverrides) ? scenario.calendarOverrides : [];
  const hour = Math.floor(hourOffset);
  const merged = { gates: {}, fx: null, throughput: {} };
  let found = false;
  for (const entry of overrides) {
    if (hour < entry.startHour || hour >= entry.endHour) continue;
    found = true;
    for (const [gate, state] of Object.entries(entry.gates ?? {})) merged.gates[gate] = state;
    if (entry.fx !== undefined) merged.fx = entry.fx;
    for (const [key, value] of Object.entries(entry.throughput ?? {})) merged.throughput[key] = value;
  }
  return found ? merged : null;
}

/**
 * Validates scheduled funding tranches. Each tranche names a whole hour inside
 * the horizon when reserve cash is added before that hour settles, plus an
 * optional cost of securing the funds. Costs are tracked as an expense; they
 * never reduce the reserve. Any invalid entry rejects the whole schedule, so a
 * horizon change cannot silently reinterpret saved tranches.
 */
export function sanitizeFundingTranches(raw, horizon) {
  const errors = [];
  if (raw === undefined) return { tranches: undefined, errors };
  if (!Array.isArray(raw)) return { tranches: undefined, errors: ["Funding tranches must be an array."] };
  if (raw.length > MAX_FUNDING_TRANCHES) {
    return { tranches: undefined, errors: [`Funding tranches allow at most ${MAX_FUNDING_TRANCHES} entries.`] };
  }
  const limit = Number.isInteger(horizon) && horizon >= MIN_HORIZON_HOURS && horizon <= MAX_HORIZON_HOURS ? horizon : SIMULATION_HOURS;
  const tranches = [];
  raw.forEach((entry, index) => {
    const prefix = `Funding tranche ${index + 1}`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${prefix} must be an object.`);
      return;
    }
    for (const key of Object.keys(entry)) {
      if (!["hour", "amountAud", "costAud"].includes(key)) {
        errors.push(`${prefix} has unexpected field: ${key}.`);
      }
    }
    const hour = entry.hour;
    if (!Number.isInteger(hour) || hour < 0 || hour >= limit) {
      errors.push(`${prefix} hour must be a whole hour from 0 through ${limit - 1}.`);
    }
    const amount = typeof entry.amountAud === "number" && Number.isFinite(entry.amountAud)
      ? Math.round(entry.amountAud * 100) / 100 : NaN;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000) {
      errors.push(`${prefix} amount must be more than A$0 and at most A$1,000,000,000.`);
    }
    let cost = 0;
    if (entry.costAud !== undefined) {
      cost = typeof entry.costAud === "number" && Number.isFinite(entry.costAud)
        ? Math.round(entry.costAud * 100) / 100 : NaN;
      if (!Number.isFinite(cost) || cost < 0 || cost > 1000000000) {
        errors.push(`${prefix} cost must be from A$0 through A$1,000,000,000.`);
      }
    }
    tranches.push({ hour, amountAud: amount, costAud: cost });
  });
  if (errors.length) return { tranches: undefined, errors };
  return { tranches: Object.freeze(tranches.map((entry) => Object.freeze(entry))), errors };
}

/**
 * Funding scheduled at one hour offset: cash added to the reserve before that
 * hour settles, plus the tracked cost of securing it. Costs never reduce the
 * reserve; they are reported as an expense beside the funded total.
 */
export function fundingAtHour(scenarioInput, hourOffset) {
  const { scenario } = sanitizeScenario(scenarioInput);
  const tranches = Array.isArray(scenario.fundingTranches) ? scenario.fundingTranches : [];
  const hour = Math.floor(hourOffset);
  let amountAud = 0;
  let costAud = 0;
  for (const entry of tranches) {
    if (entry.hour !== hour) continue;
    amountAud = Math.round((amountAud + entry.amountAud) * 100) / 100;
    costAud = Math.round((costAud + entry.costAud) * 100) / 100;
  }
  return { amountAud, costAud };
}

/** Hourly throughput inputs with any scheduled capacity change applied. */
export function throughputAtHour(scenarioInput, hourOffset) {
  const { scenario } = sanitizeScenario(scenarioInput);
  return hourlyThroughput(scenario, mergedOverride(scenario, hourOffset));
}

function hourlyThroughput(scenario, schedule) {
  const override = schedule?.throughput ?? {};
  return {
    issuer: override.issuer ?? scenario.issuerThroughputAudPerHour,
    fx: override.fx ?? scenario.fxDepthAudPerHour,
    payout: override.payout ?? scenario.payoutThroughputAudPerHour,
  };
}

export function dayAndHourAt(hourOffset) {
  const absoluteHour = START_HOUR + Math.max(0, Math.floor(hourOffset));
  return {
    dayIndex: (START_DAY_INDEX + Math.floor(absoluteHour / 24)) % 7,
    localHour: absoluteHour % 24
  };
}

export function formatTime(hourOffset) {
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return `${days[dayIndex]} ${String(localHour).padStart(2, "0")}:00`;
}

export function isBusinessDay(hourOffset, mondayHoliday = false, saturdayHoliday = false) {
  const { dayIndex } = dayAndHourAt(hourOffset);
  if (mondayHoliday && dayIndex === 1) return false;
  if (saturdayHoliday && dayIndex === 6) return false;
  return dayIndex >= 1 && dayIndex <= 5;
}

/** Visible when Saturday is a holiday like Sunday, so both weekend days are closed. */
export function weekendCloseOverlapNotice(scenarioInput) {
  const { scenario } = sanitizeScenario(scenarioInput);
  if (!scenario.saturdayHoliday) return "";
  return "Saturday holiday and Sunday-style close overlap. Both weekend days are treated as closed.";
}

/** Visible when Monday and Saturday holidays are both selected. */
export function mondaySaturdayHolidayNotice(scenarioInput) {
  const { scenario } = sanitizeScenario(scenarioInput);
  if (!(scenario.mondayHoliday && scenario.saturdayHoliday)) return "";
  return "Monday holiday and Saturday holiday are both on. Saturday, Sunday and Monday stay closed under Sunday-style rules.";
}

export function isWithinHours(hourOffset, startHour, endHour) {
  const { localHour } = dayAndHourAt(hourOffset);
  return localHour >= startHour && localHour < endHour;
}

export function isOperational(hourOffset, startHour, endHour, mondayHoliday = false, saturdayHoliday = false) {
  return isBusinessDay(hourOffset, mondayHoliday, saturdayHoliday) && isWithinHours(hourOffset, startHour, endHour);
}

/** Saturday 00:00 is the hour after Friday when Friday FX close is delayed by one hour. */
function isFridayLateFxHour(hourOffset, scenario) {
  if (scenario.fridayFxLateClose !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour === 0;
}

/** Saturday 06:00-11:00 keeps weekday FX depth when Saturday early FX open is on. */
function isSaturdayEarlyFxHour(hourOffset, scenario) {
  if (scenario.saturdayEarlyFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 6 && localHour < 12;
}

/** Sunday 16:00-18:00 keeps the bank gate open when Sunday late bank close is on. */
function isSundayLateBankHour(hourOffset, scenario) {
  if (scenario.sundayLateBankClose !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 16 && localHour < 18;
}

/** Sunday 16:00-18:00 keeps the payout gate open when Sunday late payout close is on. */
function isSundayLatePayoutHour(hourOffset, scenario) {
  if (scenario.sundayLatePayoutClose !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 16 && localHour < 18;
}

/** Saturday 07:00-09:00 keeps the payout gate open when Saturday early payout open is on. */
function isSaturdayEarlyPayoutHour(hourOffset, scenario) {
  if (scenario.saturdayEarlyPayoutOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 7 && localHour < 9;
}

/** Friday 18:00-20:00 keeps the payout gate open when Friday early payout open is on. */
function isFridayEarlyPayoutHour(hourOffset, scenario) {
  if (scenario.fridayEarlyPayoutOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 5 && localHour >= 18 && localHour < 20;
}

/** Saturday 18:00-20:00 keeps the payout gate open when Saturday late payout open is on. */
function isSaturdayLatePayoutHour(hourOffset, scenario) {
  if (scenario.saturdayLatePayoutOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 18 && localHour < 20;
}

/** Sunday 08:00-10:00 keeps the payout gate open when Sunday early payout open is on. */
function isSundayEarlyPayoutHour(hourOffset, scenario) {
  if (scenario.sundayEarlyPayoutOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 8 && localHour < 10;
}

/** Sunday 16:00-18:00 keeps the issuer gate open when Sunday late issuer close is on. */
function isSundayLateIssuerHour(hourOffset, scenario) {
  if (scenario.sundayLateIssuerClose !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 16 && localHour < 18;
}

/** Sunday 08:00-10:00 keeps the issuer gate open when Sunday early issuer open is on. */
function isSundayEarlyIssuerHour(hourOffset, scenario) {
  if (scenario.sundayEarlyIssuerOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 8 && localHour < 10;
}

/** Saturday 08:00-10:00 keeps the issuer gate open when Saturday early issuer open is on. */
function isSaturdayEarlyIssuerHour(hourOffset, scenario) {
  if (scenario.saturdayEarlyIssuerOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 8 && localHour < 10;
}

/** Friday 08:00-10:00 keeps the issuer gate open when Friday early issuer open is on. */
function isFridayEarlyIssuerHour(hourOffset, scenario) {
  if (scenario.fridayEarlyIssuerOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 5 && localHour >= 8 && localHour < 10;
}

/** Saturday 08:00-10:00 keeps the bank gate open when Saturday early bank open is on. */
function isSaturdayEarlyBankHour(hourOffset, scenario) {
  if (scenario.saturdayEarlyBankOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 8 && localHour < 10;
}

/** Friday 08:00-10:00 keeps the bank gate open when Friday early bank open is on. */
function isFridayEarlyBankHour(hourOffset, scenario) {
  if (scenario.fridayEarlyBankOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 5 && localHour >= 8 && localHour < 10;
}

/** Saturday 16:00-18:00 keeps the bank gate open when Saturday late bank open is on. */
function isSaturdayLateBankHour(hourOffset, scenario) {
  if (scenario.saturdayLateBankOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 16 && localHour < 18;
}

/** Friday 16:00-18:00 keeps the bank gate open when Friday late bank open is on. */
function isFridayLateBankHour(hourOffset, scenario) {
  if (scenario.fridayLateBankOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 5 && localHour >= 16 && localHour < 18;
}

/** Friday 16:00-18:00 keeps weekday FX depth when Friday late FX open is on. Distinct from isFridayLateFxHour (Saturday 00:00 delayed Friday FX close). */
function isFridayLateFxOpenHour(hourOffset, scenario) {
  if (scenario.fridayLateFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 5 && localHour >= 16 && localHour < 18;
}

/** Saturday 16:00-18:00 keeps weekday FX depth when Saturday late FX open is on. Distinct from saturdayAfternoonFxOpen (Sat 14:00-16:00), saturdayMiddayFxOpen (Sat 12:00-14:00), saturdayLateBankOpen, saturdayLatePayoutOpen, saturdayEarlyFxOpen, and fridayLateFxOpen. */
function isSaturdayLateFxOpenHour(hourOffset, scenario) {
  if (scenario.saturdayLateFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 16 && localHour < 18;
}

/** Sunday 16:00-18:00 keeps weekday FX depth when Sunday late FX open is on. Distinct from saturdayLateFxOpen, fridayLateFxOpen, saturdayLateBankOpen, saturdayLatePayoutOpen, sundayLateIssuerClose, sundayLatePayoutClose, and sundayLateBankClose. */
function isSundayLateFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayLateFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 16 && localHour < 18;
}

/** Sunday 08:00-10:00 keeps weekday FX depth when Sunday early FX open is on. Distinct from isSundayLateFxOpenHour (Sun 16:00-18:00), saturdayLateFxOpen, fridayLateFxOpen, sundayEarlyPayoutOpen, and sundayEarlyIssuerOpen. */
function isSundayEarlyFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayEarlyFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 8 && localHour < 10;
}

/** Monday 08:00-10:00 keeps weekday FX depth when Monday early FX open is on. Distinct from sundayEarlyFxOpen (Sun 08:00-10:00) and fridayLateFxOpen (Fri 16:00-18:00). */
function isMondayEarlyFxOpenHour(hourOffset, scenario) {
  if (scenario.mondayEarlyFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 1 && localHour >= 8 && localHour < 10;
}

/** Monday 16:00-18:00 keeps weekday FX depth when Monday late FX open is on. Distinct from isMondayEarlyFxOpenHour (Mon 08:00-10:00), fridayLateFxOpen (Fri 16:00-18:00), sundayEarlyFxOpen (Sun 08:00-10:00), and saturdayLateFxOpen (Sat 16:00-18:00). */
function isMondayLateFxOpenHour(hourOffset, scenario) {
  if (scenario.mondayLateFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 1 && localHour >= 16 && localHour < 18;
}

/** Tuesday 08:00-10:00 keeps weekday FX depth when Tuesday early FX open is on. Distinct from mondayEarlyFxOpen (Mon 08:00-10:00), mondayLateFxOpen (Mon 16:00-18:00), fridayLateFxOpen (Fri 16:00-18:00), sundayEarlyFxOpen (Sun 08:00-10:00), and saturdayLateFxOpen (Sat 16:00-18:00). */
function isTuesdayEarlyFxOpenHour(hourOffset, scenario) {
  if (scenario.tuesdayEarlyFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 2 && localHour >= 8 && localHour < 10;
}

/** Tuesday 16:00-18:00 keeps weekday FX depth when Tuesday late FX open is on. Distinct from isTuesdayEarlyFxOpenHour (Tue 08:00-10:00), mondayLateFxOpen (Mon 16:00-18:00), mondayEarlyFxOpen, fridayLateFxOpen, sundayEarlyFxOpen, saturdayLateFxOpen, wednesdayEarlyFxOpen, wednesdayLateFxOpen, thursdayEarlyFxOpen, and thursdayLateFxOpen. */
function isTuesdayLateFxOpenHour(hourOffset, scenario) {
  if (scenario.tuesdayLateFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 2 && localHour >= 16 && localHour < 18;
}

/** Wednesday 08:00-10:00 keeps weekday FX depth when Wednesday early FX open is on. Distinct from tuesdayLateFxOpen (Tue 16:00-18:00), tuesdayEarlyFxOpen (Tue 08:00-10:00), mondayLateFxOpen, mondayEarlyFxOpen, fridayLateFxOpen, sundayEarlyFxOpen, saturdayLateFxOpen, wednesdayLateFxOpen, thursdayEarlyFxOpen, and thursdayLateFxOpen. */
function isWednesdayEarlyFxOpenHour(hourOffset, scenario) {
  if (scenario.wednesdayEarlyFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 3 && localHour >= 8 && localHour < 10;
}

/** Wednesday 16:00-18:00 keeps weekday FX depth when Wednesday late FX open is on. Distinct from wednesdayEarlyFxOpen (Wed 08:00-10:00), tuesdayLateFxOpen (Tue 16:00-18:00), tuesdayEarlyFxOpen (Tue 08:00-10:00), mondayLateFxOpen, mondayEarlyFxOpen, fridayLateFxOpen, sundayEarlyFxOpen, saturdayLateFxOpen, thursdayEarlyFxOpen, and thursdayLateFxOpen. */
function isWednesdayLateFxOpenHour(hourOffset, scenario) {
  if (scenario.wednesdayLateFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 3 && localHour >= 16 && localHour < 18;
}

/** Thursday 08:00-10:00 keeps weekday FX depth when Thursday early FX open is on. Distinct from thursdayLateFxOpen (Thu 16:00-18:00), wednesdayLateFxOpen (Wed 16:00-18:00), wednesdayEarlyFxOpen (Wed 08:00-10:00), tuesdayLateFxOpen (Tue 16:00-18:00), tuesdayEarlyFxOpen (Tue 08:00-10:00), mondayLateFxOpen, mondayEarlyFxOpen, fridayLateFxOpen, sundayEarlyFxOpen, and saturdayLateFxOpen. */
function isThursdayEarlyFxOpenHour(hourOffset, scenario) {
  if (scenario.thursdayEarlyFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 4 && localHour >= 8 && localHour < 10;
}

/** Thursday 16:00-18:00 keeps weekday FX depth when Thursday late FX open is on. Distinct from thursdayEarlyFxOpen (Thu 08:00-10:00), wednesdayLateFxOpen (Wed 16:00-18:00), wednesdayEarlyFxOpen (Wed 08:00-10:00), tuesdayLateFxOpen (Tue 16:00-18:00), tuesdayEarlyFxOpen (Tue 08:00-10:00), mondayLateFxOpen, mondayEarlyFxOpen, fridayLateFxOpen, sundayEarlyFxOpen, saturdayLateFxOpen, and fridayEarlyFxOpen. */
function isThursdayLateFxOpenHour(hourOffset, scenario) {
  if (scenario.thursdayLateFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 4 && localHour >= 16 && localHour < 18;
}

/** Friday 08:00-10:00 keeps weekday FX depth when Friday early FX open is on. Distinct from fridayLateFxOpen (Fri 16:00-18:00), fridayFxLateClose (Saturday 00:00 delayed Friday FX close), fridayEarlyIssuerOpen, fridayEarlyBankOpen, fridayEarlyPayoutOpen, and thursdayLateFxOpen. */
function isFridayEarlyFxOpenHour(hourOffset, scenario) {
  if (scenario.fridayEarlyFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 5 && localHour >= 8 && localHour < 10;
}

/** Saturday 12:00-14:00 keeps weekday FX depth when Saturday midday FX open is on. Distinct from saturdayAfternoonFxOpen (Sat 14:00-16:00), saturdayEarlyFxOpen (Sat 06:00-11:00), saturdayLateFxOpen (Sat 16:00-18:00), fridayEarlyFxOpen (Fri 08:00-10:00), fridayLateFxOpen, sundayEarlyFxOpen, sundayMiddayFxOpen, saturdayEarlyIssuerOpen, saturdayEarlyBankOpen, and saturdayEarlyPayoutOpen. */
function isSaturdayMiddayFxOpenHour(hourOffset, scenario) {
  if (scenario.saturdayMiddayFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 12 && localHour < 14;
}

/** Sunday 12:00-14:00 keeps weekday FX depth when Sunday midday FX open is on. Distinct from saturdayAfternoonFxOpen (Sat 14:00-16:00), saturdayMiddayFxOpen (Sat 12:00-14:00), sundayEarlyFxOpen (Sun 08:00-10:00), sundayLateFxOpen (Sun 16:00-18:00), saturdayEarlyFxOpen (Sat 06:00-11:00), saturdayLateFxOpen (Sat 16:00-18:00), fridayEarlyFxOpen, and fridayLateFxOpen. */
function isSundayMiddayFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayMiddayFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 12 && localHour < 14;
}

/** Saturday 14:00-16:00 keeps weekday FX depth when Saturday afternoon FX open is on. Distinct from saturdayMiddayFxOpen (Sat 12:00-14:00), saturdayLateFxOpen (Sat 16:00-18:00), saturdayEarlyFxOpen (Sat 06:00-11:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayEarlyFxOpen, sundayLateFxOpen, fridayEarlyFxOpen, and fridayLateFxOpen. */
function isSaturdayAfternoonFxOpenHour(hourOffset, scenario) {
  if (scenario.saturdayAfternoonFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 14 && localHour < 16;
}

/** Sunday 14:00-16:00 keeps weekday FX depth when Sunday afternoon FX open is on. Distinct from saturdayAfternoonFxOpen (Sat 14:00-16:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayLateFxOpen (Sun 16:00-18:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayMiddayFxOpen, saturdayLateFxOpen, fridayEarlyFxOpen, and fridayLateFxOpen. */
function isSundayAfternoonFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayAfternoonFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 14 && localHour < 16;
}

/** Sunday 10:00-12:00 keeps weekday FX depth when Sunday morning FX open is on. Distinct from sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayEarlyFxOpen (Sun 08:00-10:00), sundayLateFxOpen (Sun 16:00-18:00), saturdayAfternoonFxOpen (Sat 14:00-16:00), saturdayEveningFxOpen (Sat 18:00-20:00), saturdayMiddayFxOpen, saturdayLateFxOpen, fridayEarlyFxOpen, and fridayLateFxOpen. */
function isSundayMorningFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayMorningFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 10 && localHour < 12;
}

/** Saturday 18:00-20:00 keeps weekday FX depth when Saturday evening FX open is on. Distinct from sundayMorningFxOpen (Sun 10:00-12:00), saturdayLateFxOpen (Sat 16:00-18:00), saturdayAfternoonFxOpen (Sat 14:00-16:00), saturdayMiddayFxOpen (Sat 12:00-14:00), saturdayEarlyFxOpen (Sat 06:00-11:00), sundayAfternoonFxOpen, sundayMiddayFxOpen, sundayLateFxOpen, sundayEveningFxOpen (Sun 18:00-20:00), sundayNightFxOpen (Sun 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSaturdayEveningFxOpenHour(hourOffset, scenario) {
  if (scenario.saturdayEveningFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 18 && localHour < 20;
}

/** Sunday 18:00-20:00 keeps weekday FX depth when Sunday evening FX open is on. Distinct from saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayEveningFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayEveningFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 18 && localHour < 20;
}

/** Sunday 20:00-22:00 keeps weekday FX depth when Sunday night FX open is on. Distinct from saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayEveningFxOpen (Sun 18:00-20:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayNightFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayNightFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 20 && localHour < 22;
}

/** Sunday 22:00-24:00 keeps weekday FX depth when Sunday late-night FX open is on. Distinct from saturdayNightFxOpen (Sat 20:00-22:00), sundayNightFxOpen (Sun 20:00-22:00), sundayEveningFxOpen (Sun 18:00-20:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayLateNightFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayLateNightFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 22 && localHour < 24;
}

/** Saturday 20:00-22:00 keeps weekday FX depth when Saturday night FX open is on. Distinct from saturdayLateNightFxOpen (Sat 22:00-24:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSaturdayNightFxOpenHour(hourOffset, scenario) {
  if (scenario.saturdayNightFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 20 && localHour < 22;
}

/** Saturday 22:00-24:00 keeps weekday FX depth when Saturday late-night FX open is on. Distinct from sundayLunchFxOpen (Sun 10:00-12:00), sundayBrunchFxOpen (Sun 09:00-11:00), sundayBreakfastFxOpen (Sun 07:00-09:00), sundaySunriseFxOpen (Sun 06:00-08:00), sundayDaybreakFxOpen (Sun 04:00-06:00), sundayDawnFxOpen (Sun 02:00-04:00), sundayPredawnFxOpen (Sun 00:00-02:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSaturdayLateNightFxOpenHour(hourOffset, scenario) {
  if (scenario.saturdayLateNightFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 6 && localHour >= 22 && localHour < 24;
}

/** Sunday 00:00-02:00 keeps weekday FX depth when Sunday predawn FX open is on. Distinct from sundayLunchFxOpen (Sun 10:00-12:00), sundayBrunchFxOpen (Sun 09:00-11:00), sundayBreakfastFxOpen (Sun 07:00-09:00), sundaySunriseFxOpen (Sun 06:00-08:00), sundayDaybreakFxOpen (Sun 04:00-06:00), sundayDawnFxOpen (Sun 02:00-04:00), saturdayLateNightFxOpen (Sat 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayPredawnFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayPredawnFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 0 && localHour < 2;
}

/** Sunday 02:00-04:00 keeps weekday FX depth when Sunday dawn FX open is on. Distinct from sundayLunchFxOpen (Sun 10:00-12:00), sundayBrunchFxOpen (Sun 09:00-11:00), sundayBreakfastFxOpen (Sun 07:00-09:00), sundaySunriseFxOpen (Sun 06:00-08:00), sundayDaybreakFxOpen (Sun 04:00-06:00), sundayPredawnFxOpen (Sun 00:00-02:00), saturdayLateNightFxOpen (Sat 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayDawnFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayDawnFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 2 && localHour < 4;
}

/** Sunday 04:00-06:00 keeps weekday FX depth when Sunday daybreak FX open is on. Distinct from sundayDawnFxOpen (Sun 02:00-04:00), sundayPredawnFxOpen (Sun 00:00-02:00), saturdayLateNightFxOpen (Sat 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayDaybreakFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayDaybreakFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 4 && localHour < 6;
}

/** Sunday 06:00-08:00 keeps weekday FX depth when Sunday sunrise FX open is on. Distinct from sundayDaybreakFxOpen (Sun 04:00-06:00), sundayDawnFxOpen (Sun 02:00-04:00), sundayPredawnFxOpen (Sun 00:00-02:00), saturdayLateNightFxOpen (Sat 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundaySunriseFxOpenHour(hourOffset, scenario) {
  if (scenario.sundaySunriseFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 6 && localHour < 8;
}

/** Sunday 07:00-09:00 keeps weekday FX depth when Sunday breakfast FX open is on. Distinct from sundaySunriseFxOpen (Sun 06:00-08:00), sundayDaybreakFxOpen (Sun 04:00-06:00), sundayDawnFxOpen (Sun 02:00-04:00), sundayPredawnFxOpen (Sun 00:00-02:00), saturdayLateNightFxOpen (Sat 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayBreakfastFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayBreakfastFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 7 && localHour < 9;
}

/** Sunday 09:00-11:00 keeps weekday FX depth when Sunday brunch FX open is on. Distinct from sundayLunchFxOpen (Sun 10:00-12:00), sundayBreakfastFxOpen (Sun 07:00-09:00), sundaySunriseFxOpen (Sun 06:00-08:00), sundayDaybreakFxOpen (Sun 04:00-06:00), sundayDawnFxOpen (Sun 02:00-04:00), sundayPredawnFxOpen (Sun 00:00-02:00), saturdayLateNightFxOpen (Sat 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayBrunchFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayBrunchFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 9 && localHour < 11;
}

/** Sunday 10:00-12:00 keeps weekday FX depth when Sunday lunch FX open is on. Distinct from sundayBrunchFxOpen (Sun 09:00-11:00), sundayBreakfastFxOpen (Sun 07:00-09:00), sundaySunriseFxOpen (Sun 06:00-08:00), sundayDaybreakFxOpen (Sun 04:00-06:00), sundayDawnFxOpen (Sun 02:00-04:00), sundayPredawnFxOpen (Sun 00:00-02:00), saturdayLateNightFxOpen (Sat 22:00-24:00), saturdayNightFxOpen (Sat 20:00-22:00), sundayLateNightFxOpen (Sun 22:00-24:00), sundayNightFxOpen (Sun 20:00-22:00), saturdayEveningFxOpen (Sat 18:00-20:00), sundayEveningFxOpen (Sun 18:00-20:00), sundayLateFxOpen (Sun 16:00-18:00), sundayAfternoonFxOpen (Sun 14:00-16:00), sundayMiddayFxOpen (Sun 12:00-14:00), sundayMorningFxOpen (Sun 10:00-12:00), sundayEarlyFxOpen (Sun 08:00-10:00), saturdayLateFxOpen, saturdayAfternoonFxOpen, saturdayMiddayFxOpen, saturdayEarlyFxOpen, fridayEarlyFxOpen, fridayLateFxOpen, and saturdayLatePayoutOpen. */
function isSundayLunchFxOpenHour(hourOffset, scenario) {
  if (scenario.sundayLunchFxOpen !== true) return false;
  const { dayIndex, localHour } = dayAndHourAt(hourOffset);
  return dayIndex === 0 && localHour >= 10 && localHour < 12;
}

export function getOperationalStatus(scenarioInput, hourOffset) {
  const { scenario } = sanitizeScenario(scenarioInput);
  return operationalStatus(scenario, hourOffset, mergedOverride(scenario, hourOffset));
}

function operationalStatus(scenario, hourOffset, schedule) {
  const weekend = !isBusinessDay(hourOffset, scenario.mondayHoliday, scenario.saturdayHoliday);
  const scheduledFx = schedule?.fx;
  const fxWeekday = scheduledFx !== null && scheduledFx !== undefined
    ? scheduledFx === "weekday"
    : !weekend || isFridayLateFxHour(hourOffset, scenario) || isSaturdayEarlyFxHour(hourOffset, scenario) || isFridayLateFxOpenHour(hourOffset, scenario) || isSaturdayLateFxOpenHour(hourOffset, scenario) || isSundayLateFxOpenHour(hourOffset, scenario) || isSundayEarlyFxOpenHour(hourOffset, scenario) || isMondayEarlyFxOpenHour(hourOffset, scenario) || isMondayLateFxOpenHour(hourOffset, scenario) || isTuesdayEarlyFxOpenHour(hourOffset, scenario) || isTuesdayLateFxOpenHour(hourOffset, scenario) || isWednesdayEarlyFxOpenHour(hourOffset, scenario) || isWednesdayLateFxOpenHour(hourOffset, scenario) || isThursdayEarlyFxOpenHour(hourOffset, scenario) || isThursdayLateFxOpenHour(hourOffset, scenario) || isFridayEarlyFxOpenHour(hourOffset, scenario) || isSaturdayMiddayFxOpenHour(hourOffset, scenario) || isSundayMiddayFxOpenHour(hourOffset, scenario) || isSaturdayAfternoonFxOpenHour(hourOffset, scenario) || isSundayAfternoonFxOpenHour(hourOffset, scenario) || isSundayMorningFxOpenHour(hourOffset, scenario) || isSaturdayEveningFxOpenHour(hourOffset, scenario) || isSundayEveningFxOpenHour(hourOffset, scenario) || isSundayNightFxOpenHour(hourOffset, scenario) || isSundayLateNightFxOpenHour(hourOffset, scenario) || isSaturdayNightFxOpenHour(hourOffset, scenario) || isSaturdayLateNightFxOpenHour(hourOffset, scenario) || isSundayPredawnFxOpenHour(hourOffset, scenario) || isSundayDawnFxOpenHour(hourOffset, scenario) || isSundayDaybreakFxOpenHour(hourOffset, scenario) || isSundaySunriseFxOpenHour(hourOffset, scenario) || isSundayBreakfastFxOpenHour(hourOffset, scenario) || isSundayBrunchFxOpenHour(hourOffset, scenario) || isSundayLunchFxOpenHour(hourOffset, scenario);
  const scheduledGates = schedule?.gates ?? {};
  const issuerOpen = scheduledGates.issuer !== undefined
    ? scheduledGates.issuer === "open"
    : isOperational(hourOffset, scenario.issuerOpenStartHour, scenario.issuerOpenEndHour, scenario.mondayHoliday, scenario.saturdayHoliday) || isSundayLateIssuerHour(hourOffset, scenario) || isSundayEarlyIssuerHour(hourOffset, scenario) || isSaturdayEarlyIssuerHour(hourOffset, scenario) || isFridayEarlyIssuerHour(hourOffset, scenario);
  const bankOpen = scheduledGates.bank !== undefined
    ? scheduledGates.bank === "open"
    : isOperational(hourOffset, scenario.bankOpenStartHour, scenario.bankOpenEndHour, scenario.mondayHoliday, scenario.saturdayHoliday) || isSundayLateBankHour(hourOffset, scenario) || isSaturdayEarlyBankHour(hourOffset, scenario) || isFridayEarlyBankHour(hourOffset, scenario) || isSaturdayLateBankHour(hourOffset, scenario) || isFridayLateBankHour(hourOffset, scenario);
  const payoutOpen = scheduledGates.payout !== undefined
    ? scheduledGates.payout === "open"
    : isOperational(hourOffset, scenario.payoutOpenStartHour, scenario.payoutOpenEndHour, scenario.mondayHoliday, scenario.saturdayHoliday) || isSundayLatePayoutHour(hourOffset, scenario) || isSaturdayEarlyPayoutHour(hourOffset, scenario) || isFridayEarlyPayoutHour(hourOffset, scenario) || isSaturdayLatePayoutHour(hourOffset, scenario) || isSundayEarlyPayoutHour(hourOffset, scenario);
  const fxMultiplier = fxWeekday ? 1 : scenario.weekendFxMultiplier;
  const scheduledThroughput = schedule?.throughput ?? {};
  return {
    issuerOpen,
    bankOpen,
    payoutOpen,
    weekend,
    fxWeekday,
    fxDepthAudPerHour: scheduledThroughput.fx ?? scenario.fxDepthAudPerHour / fxMultiplier,
    fxSpreadBps: scenario.fxSpreadBps * fxMultiplier
  };
}

/** Weighted synthetic arrivals, bounded to 720 hours and conserving total demand. */
export function buildDemandSchedule(totalDemandAud, hours = SIMULATION_HOURS, profile = "flat") {
  const total = Math.max(0, finiteNumber(totalDemandAud, 0));
  if (!Number.isInteger(hours) || hours < 1 || hours > 720) throw new RangeError("Demand schedule requires 1 to 720 whole hours.");
  if (!["flat", "fridayBurst", "mondayRush", "saturdayBurst", "sundayBurst"].includes(profile)) throw new RangeError("Unknown demand profile.");
  const weights = Array.from({ length: hours }, (_, hour) =>
    profile === "fridayBurst" && hour < 9 ? 8
      : profile === "saturdayBurst" && hour >= 9 && hour < 33 ? 8
      : profile === "sundayBurst" && hour >= 48 && hour < 57 ? 8
      : profile === "mondayRush" && hour >= 57 && hour < 72 ? 8
      : 1);
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map(weight => total * (weight / weightTotal));
}

export function capacityForHour(scenarioInput, hourOffset, reserveRemainingAud) {
  const { scenario } = sanitizeScenario(scenarioInput);
  return hourlyCapacity(scenario, hourOffset, reserveRemainingAud);
}

// The public entry points normalize inputs. A search can reuse that scenario
// and merge overlapping calendar overrides just once for each hour it visits.
function hourlyCapacity(scenario, hourOffset, reserveRemainingAud) {
  const schedule = mergedOverride(scenario, hourOffset);
  const status = operationalStatus(scenario, hourOffset, schedule);
  const throughput = hourlyThroughput(scenario, schedule);
  const gatesOpen = status.issuerOpen && status.bankOpen && status.payoutOpen;
  if (!gatesOpen || reserveRemainingAud <= 0) {
    return { capacityAud: 0, status, limitingGate: !status.issuerOpen ? "issuer" : !status.bankOpen ? "bank" : !status.payoutOpen ? "payout" : "reserve" };
  }
  const capacityAud = Math.max(0, Math.min(
    throughput.issuer,
    status.fxDepthAudPerHour,
    throughput.payout,
    reserveRemainingAud
  ));
  const limits = [
    [throughput.issuer, "issuer throughput"],
    [status.fxDepthAudPerHour, "FX depth"],
    [throughput.payout, "payout throughput"],
    [reserveRemainingAud, "AUD reserve"]
  ];
  const limitingGate = limits.find(([value]) => value === capacityAud)?.[1] || "none";
  return { capacityAud, status, limitingGate };
}

export function estimateDiscountBps({ immediateAud, nominalLiquidityAud, queuedAud, totalDemandAud, fxSpreadBps }) {
  const liquidityRatio = nominalLiquidityAud > 0 ? immediateAud / nominalLiquidityAud : 0;
  const queuePressure = totalDemandAud > 0 ? queuedAud / totalDemandAud : 0;
  const accessPenalty = (1 - clamp(liquidityRatio, 0, 1)) * 550;
  const queuePenalty = clamp(queuePressure, 0, 2) * 400;
  return Math.round(clamp(fxSpreadBps + accessPenalty + queuePenalty, 0, 10000));
}

/** Search using checkpoint reserve (starting cash if omitted) plus pending funding only. */
export function nextPayoutTime(scenarioInput, fromHour, reserveRemainingAud) {
  const { scenario } = sanitizeScenario(scenarioInput);
  let reserve = reserveRemainingAud === undefined ? scenario.reserveCashAud : Math.max(0, finiteNumber(reserveRemainingAud, 0));
  let start = Math.max(0, Math.floor(fromHour));
  if (reserve === 0) {
    // Tranches can arrive out of order. Only the first pending deposit is
    // needed because this search stops before any cash is spent.
    let first;
    for (const entry of scenario.fundingTranches ?? []) {
      if (entry.hour >= start && (!first || entry.hour < first.hour)) first = entry;
    }
    if (!first) return null;
    start = first.hour;
    reserve = first.amountAud;
  }
  // A horizon can be longer than a week, so search to its end as well.
  const last = Math.max(fromHour + 7 * 24, scenarioHours(scenario) - 1);
  for (let offset = start; offset <= last; offset += 1) {
    if (hourlyCapacity(scenario, offset, reserve).capacityAud > 0) return offset;
  }
  return null;
}

/** Hour offset of the first settling interval, or null when none settle in 72 hours. */
export function hoursToFirstSettlement(timeline) {
  if (!Array.isArray(timeline)) return null;
  const point = timeline.find((item) => item.settledThisHour > 0);
  return point ? point.hour - 1 : null;
}

/** First checkpoint where queued AUD is 0 after having been positive, or null if it never clears. */
export function hoursToClearQueue(timeline) {
  if (!Array.isArray(timeline)) return null;
  let seenPositive = false;
  for (const point of timeline) {
    if (point.queuedAud > 0) {
      seenPositive = true;
      continue;
    }
    if (seenPositive && point.queuedAud === 0) return point.hour;
  }
  return null;
}

export function createSnapshot(scenario, hour, state, demandThisHour = 0, settledThisHour = 0, limitingGate = "none") {
  const capacity = capacityForHour(scenario, hour, state.reserveRemainingAud + fundingAtHour(scenario, hour).amountAud);
  const immediateAud = capacity.capacityAud;
  const liquidityRatio = scenario.nominalLiquidityAud > 0 ? immediateAud / scenario.nominalLiquidityAud : 0;
  const discountBps = estimateDiscountBps({
    immediateAud,
    nominalLiquidityAud: scenario.nominalLiquidityAud,
    queuedAud: state.queuedAud,
    totalDemandAud: scenario.redemptionDemandAud,
    fxSpreadBps: capacity.status.fxSpreadBps
  });
  return Object.freeze({
    hour,
    timeLabel: formatTime(hour),
    reserveRemainingAud: state.reserveRemainingAud,
    fundedThisHour: state.fundedThisHour ?? 0,
    fundedTotalAud: state.fundedTotalAud ?? 0,
    queuedAud: state.queuedAud,
    settledAud: state.settledAud,
    demandArrivedAud: state.demandArrivedAud,
    immediateAud,
    liquidityRatio,
    discountBps,
    nextPayoutHour: nextPayoutTime(scenario, hour, state.reserveRemainingAud),
    demandThisHour,
    settledThisHour,
    limitingGate: limitingGate === "none" ? capacity.limitingGate : limitingGate,
    ...capacity.status
  });
}

/**
 * Runs an entirely deterministic discrete-event simulation. Demand joins a queue
 * each hour; a payout settles only when issuer, bank and payout windows all open.
 */
export function runSimulation(input = {}) {
  const { scenario, errors } = sanitizeScenario(input);
  const hours = scenarioHours(scenario);
  const demandSchedule = buildDemandSchedule(scenario.redemptionDemandAud, hours, scenario.demandProfile);
  const tranches = Array.isArray(scenario.fundingTranches) ? scenario.fundingTranches : [];
  const fundingByHour = new Map();
  for (const entry of tranches) {
    const prior = fundingByHour.get(entry.hour) ?? { amountAud: 0, costAud: 0 };
    fundingByHour.set(entry.hour, {
      amountAud: Math.round((prior.amountAud + entry.amountAud) * 100) / 100,
      costAud: Math.round((prior.costAud + entry.costAud) * 100) / 100
    });
  }
  const state = { reserveRemainingAud: scenario.reserveCashAud, queuedAud: 0, settledAud: 0, demandArrivedAud: 0,
    fundedThisHour: 0, fundedTotalAud: 0, fundingCostTotalAud: 0 };
  const timeline = [createSnapshot(scenario, 0, state)];

  for (let hour = 0; hour < hours; hour += 1) {
    const funding = fundingByHour.get(hour) ?? { amountAud: 0, costAud: 0 };
    state.fundedThisHour = funding.amountAud;
    if (funding.amountAud !== 0 || funding.costAud !== 0) {
      state.reserveRemainingAud += funding.amountAud;
      state.fundedTotalAud = Math.round((state.fundedTotalAud + funding.amountAud) * 100) / 100;
      state.fundingCostTotalAud = Math.round((state.fundingCostTotalAud + funding.costAud) * 100) / 100;
    }
    const demandThisHour = demandSchedule[hour];
    state.demandArrivedAud += demandThisHour;
    state.queuedAud += demandThisHour;
    const capacity = capacityForHour(scenario, hour, state.reserveRemainingAud);
    const settledThisHour = Math.min(state.queuedAud, capacity.capacityAud);
    state.queuedAud = Math.max(0, state.queuedAud - settledThisHour);
    state.reserveRemainingAud = Math.max(0, state.reserveRemainingAud - settledThisHour);
    state.settledAud += settledThisHour;
    timeline.push(createSnapshot(scenario, hour + 1, state, demandThisHour, settledThisHour));
  }

  return Object.freeze({
    scenario: Object.freeze({ ...scenario }),
    errors: Object.freeze(errors),
    demandSchedule: Object.freeze(demandSchedule),
    timeline: Object.freeze(timeline),
    summary: Object.freeze({
      totalDemandAud: scenario.redemptionDemandAud,
      totalSettledAud: state.settledAud,
      finalQueuedAud: state.queuedAud,
      finalReserveAud: state.reserveRemainingAud,
      peakQueuedAud: timeline.reduce((peak, point) => Math.max(peak, point.queuedAud), 0),
      peakQueueHour: timeline.reduce(
        (peak, point) => point.queuedAud > peak.queuedAud ? point : peak,
        timeline[0],
      ).hour,
      hoursWithQueue: timeline.filter((point) => point.queuedAud > 0).length,
      hoursToFirstSettlement: hoursToFirstSettlement(timeline),
      hoursToClearQueue: hoursToClearQueue(timeline),
      totalFundedAud: state.fundedTotalAud,
      totalFundingCostAud: state.fundingCostTotalAud,
    })
  });
}

/** Compare detached canonical inputs; positive deltas mean candidate minus baseline. */
export function compareScenarios(baselineInput, candidateInput) {
  const baseline = runSimulation(baselineInput);
  const candidate = runSimulation(candidateInput);
  const changes = Object.keys(DEFAULT_SCENARIO)
    .filter((key) => baseline.scenario[key] !== candidate.scenario[key])
    .map((key) => ({ field: key, baseline: baseline.scenario[key], candidate: candidate.scenario[key] }));
  for (const key of ["calendarOverrides", "fundingTranches"]) {
    const before = JSON.stringify(baseline.scenario[key] ?? []);
    const after = JSON.stringify(candidate.scenario[key] ?? []);
    if (before !== after) changes.push({ field: key, baseline: JSON.parse(before), candidate: JSON.parse(after) });
  }
  const deltas = Object.fromEntries(Object.keys(baseline.summary)
    .map((key) => {
      const before = baseline.summary[key];
      const after = candidate.summary[key];
      if (typeof before === "number" && typeof after === "number") return [key, after - before];
      return [key, before === after ? 0 : null];
    }));
  return { baseline, candidate, changes, deltas };
}

// Same hourly settlement recurrence as runSimulation, without chart snapshots.
function settlementByDeadline(scenario, reserveAud, deadlineHour) {
  let reserve = reserveAud;
  let queued = 0;
  let settled = 0;
  const tranches = Array.isArray(scenario.fundingTranches) ? scenario.fundingTranches : [];
  const demand = buildDemandSchedule(scenario.redemptionDemandAud, scenarioHours(scenario), scenario.demandProfile);
  for (let hour = 0; hour < deadlineHour; hour += 1) {
    for (const entry of tranches) {
      if (entry.hour === hour) reserve += entry.amountAud;
    }
    queued += demand[hour];
    const amount = Math.min(queued, capacityForHour(scenario, hour, reserve).capacityAud);
    queued = Math.max(0, queued - amount);
    reserve = Math.max(0, reserve - amount);
    settled += amount;
  }
  return settled;
}

/** Minimum whole-cent starting reserve for a share of TOTAL 72-hour demand. */
export function planReserve(input, targetPercent = 100, deadlineHour = null) {
  if (typeof targetPercent !== "number" || !Number.isFinite(targetPercent) || targetPercent < 0 || targetPercent > 100) {
    throw new RangeError("Settlement target must be a number from 0 to 100.");
  }
  const { scenario } = sanitizeScenario(input);
  const hours = scenarioHours(scenario);
  if (deadlineHour === null) deadlineHour = hours;
  if (!Number.isInteger(deadlineHour) || deadlineHour < 1 || deadlineHour > hours) {
    throw new RangeError(`Deadline must be a whole hour from 1 to ${hours}.`);
  }
  const targetAud = scenario.redemptionDemandAud * targetPercent / 100;
  const scaledCap = scenario.nominalLiquidityAud * 100;
  const maximumCents = Math.floor(scaledCap + Number.EPSILON * Math.max(1, scaledCap));
  const maximumReserveAud = maximumCents / 100;
  const currentSettledAud = settlementByDeadline(scenario, scenario.reserveCashAud, deadlineHour);
  const maximumSettledAud = settlementByDeadline(scenario, maximumReserveAud, deadlineHour);
  // Scale with at most 72 hourly additions; stay well below one cent at the cap.
  // No absolute floor: tiny positive targets must never pass with zero settlement.
  const meets = (amount) => amount >= targetAud ||
    targetAud - amount <= 128 * Number.EPSILON * Math.max(Math.abs(amount), Math.abs(targetAud));
  const shared = { targetPercent, deadlineHour, targetAud, currentSettledAud, maximumSettledAud, maximumReserveAud };
  if (!meets(maximumSettledAud)) {
    return { ...shared, status: "unreachable", minimumReserveAud: null, reserveChangeAud: null,
      reason: "The target cannot be reached by changing reserve alone within nominal liquidity. Demand arrival, operating windows, throughput, or the nominal cap also constrain settlement." };
  }
  let low = 0;
  let high = maximumCents;
  let iterations = 0;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (meets(settlementByDeadline(scenario, mid / 100, deadlineHour))) high = mid;
    else low = mid + 1;
    iterations += 1;
  }
  const minimumReserveAud = low / 100;
  return { ...shared, status: "reachable", minimumReserveAud,
    reserveChangeAud: minimumReserveAud - scenario.reserveCashAud,
    achievedSettledAud: settlementByDeadline(scenario, minimumReserveAud, deadlineHour), iterations,
    reason: "Minimum whole-cent reserve under the unchanged scenario assumptions. This is a synthetic funding calculation, not a liquidity recommendation." };
}

export function analysisToJSON(baselineInput, candidateInput, targetPercent = 100, deadlineHour = null) {
  const comparison = compareScenarios(baselineInput, candidateInput);
  return JSON.stringify({ format: ANALYSIS_FORMAT, version: 1,
    baseline: comparison.baseline.scenario, candidate: comparison.candidate.scenario,
    changes: comparison.changes, deltas: comparison.deltas,
    baselineSummary: comparison.baseline.summary, candidateSummary: comparison.candidate.summary,
    reservePlan: planReserve(candidateInput, targetPercent, deadlineHour),
    timeline: comparison.candidate.timeline.map((point, index) => ({
      hour: point.hour, time: point.timeLabel, baselineQueuedAud: index < comparison.baseline.timeline.length ? comparison.baseline.timeline[index].queuedAud : null,
      candidateQueuedAud: point.queuedAud, candidateSettledAud: point.settledAud,
      candidateReserveAud: point.reserveRemainingAud
    })) }, null, 2);
}

export function scenarioToHash(scenarioInput) {
  const { scenario } = sanitizeScenario(scenarioInput);
  return `#scenario=${encodeURIComponent(JSON.stringify(scenario))}`;
}

export function scenarioFromHash(hash) {
  if (typeof hash !== "string" || !hash.startsWith("#scenario=")) return { scenario: null, errors: [] };
  if (hash.length > 60_000) return { scenario: null, errors: ["The shared scenario link is too large. Defaults were kept."] };
  try {
    const decoded = decodeURIComponent(hash.slice("#scenario=".length));
    const parsed = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Scenario must be an object.");
    return sanitizeScenario(parsed);
  } catch {
    return { scenario: null, errors: ["The shared scenario link could not be read. Defaults were kept."] };
  }
}

export function scenarioToJSON(scenarioInput) {
  const { scenario } = sanitizeScenario(scenarioInput);
  return JSON.stringify({ format: SCENARIO_FORMAT, version: SCENARIO_VERSION, scenario }, null, 2);
}

export function scenarioFromJSON(text) {
  if (typeof text !== "string" || text.length > 250_000) {
    return { scenario: null, errors: ["Import failed. Scenario JSON must be 250 KB or smaller."] };
  }
  try {
    const parsed = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Scenario must be an object.");
    }
    if (parsed.format === ANALYSIS_FORMAT) {
      return { scenario: null, errors: ["Import failed. Analysis reports are not scenario files."] };
    }

    const isClaimedEnvelope = ["format", "version", "scenario"].some((field) =>
      Object.prototype.hasOwnProperty.call(parsed, field)
    );
    if (isClaimedEnvelope && (parsed.format !== SCENARIO_FORMAT || parsed.version !== SCENARIO_VERSION)) {
      return { scenario: null, errors: ["Import failed. This scenario format or version is not supported."] };
    }
    const candidate = isClaimedEnvelope ? parsed.scenario : parsed;
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) throw new Error("Scenario must be an object.");
    return sanitizeScenario(candidate);
  } catch {
    return { scenario: null, errors: ["Import failed. Choose a valid Weekend Gap scenario JSON file."] };
  }
}

/** Queue and settlement diffs for two scenario JSON files. Mixed null hours stay null. */
export function compareScenarioFiles(leftText, rightText) {
  const left = scenarioFromJSON(leftText);
  const right = scenarioFromJSON(rightText);
  const errors = [...left.errors, ...right.errors];
  if (!left.scenario || !right.scenario) {
    return Object.freeze({
      comparison: null,
      deltas: null,
      errors: Object.freeze(errors.length ? errors : ["Compare failed. Choose two valid Weekend Gap scenario JSON files."])
    });
  }
  const comparison = compareScenarios(left.scenario, right.scenario);
  return Object.freeze({
    comparison,
    deltas: Object.freeze({
      peakQueuedAud: comparison.deltas.peakQueuedAud,
      finalQueuedAud: comparison.deltas.finalQueuedAud,
      totalSettledAud: comparison.deltas.totalSettledAud,
      hoursToFirstSettlement: comparison.deltas.hoursToFirstSettlement,
      hoursToClearQueue: comparison.deltas.hoursToClearQueue
    }),
    errors: Object.freeze(errors)
  });
}

/** Side-by-side summaries for three scenario JSON files. Null hours stay null. Does not load a scenario. */
export function compareThreeScenarioFiles(baselineText, currentText, importedText) {
  const baseline = scenarioFromJSON(baselineText);
  const current = scenarioFromJSON(currentText);
  const imported = scenarioFromJSON(importedText);
  const errors = [...baseline.errors, ...current.errors, ...imported.errors];
  if (!baseline.scenario || !current.scenario || !imported.scenario) {
    return Object.freeze({
      runs: null,
      errors: Object.freeze(errors.length ? errors : ["Compare failed. Choose three valid Weekend Gap scenario JSON files."])
    });
  }
  const pack = (role, scenario) => {
    const result = runSimulation(scenario);
    const queued = result.summary.peakQueuedAud > 0;
    return Object.freeze({
      role,
      name: result.scenario.name,
      peakQueuedAud: result.summary.peakQueuedAud,
      finalQueuedAud: result.summary.finalQueuedAud,
      totalSettledAud: result.summary.totalSettledAud,
      hoursToFirstSettlement: result.summary.hoursToFirstSettlement,
      hoursToClearQueue: result.summary.hoursToClearQueue,
      peakQueueHour: queued ? result.summary.peakQueueHour : null
    });
  };
  return Object.freeze({
    runs: Object.freeze([
      pack("baseline", baseline.scenario),
      pack("current", current.scenario),
      pack("imported", imported.scenario)
    ]),
    errors: Object.freeze(errors)
  });
}

/** End-of-interval exposure and simultaneous blockers, never causal attribution. */
export function analyzeTimeline(input) {
  const result = runSimulation(input);
  const rows = [];
  const counts = new Map();
  let queueAudHours = 0;
  let backlogIntervals = 0;
  let longestBacklogRun = 0;
  let currentRun = 0;
  const timelineHours = scenarioHours(result.scenario);
  for (let hour = 0; hour < timelineHours; hour += 1) {
    const before = result.timeline[hour];
    const after = result.timeline[hour + 1];
    const reserve = before.reserveRemainingAud + after.fundedThisHour;
    const capacity = capacityForHour(result.scenario, hour, reserve);
    const blockers = [];
    if (!capacity.status.issuerOpen) blockers.push("Issuer closed");
    if (!capacity.status.bankOpen) blockers.push("Bank closed");
    if (!capacity.status.payoutOpen) blockers.push("Payout closed");
    if (reserve <= 0) blockers.push("Reserve exhausted");
    if (capacity.capacityAud === 0 && blockers.length === 0) blockers.push("Zero throughput or FX depth");
    if (after.queuedAud > 0 && blockers.length === 0) blockers.push(capacity.limitingGate);
    const backlog = after.queuedAud > 0;
    if (backlog) {
      backlogIntervals += 1;
      currentRun += 1;
      for (const blocker of blockers) counts.set(blocker, (counts.get(blocker) || 0) + 1);
    } else currentRun = 0;
    longestBacklogRun = Math.max(longestBacklogRun, currentRun);
    queueAudHours += after.queuedAud;
    rows.push({ hour, endHour: hour + 1, demandAud: after.demandThisHour,
      settledAud: after.settledThisHour, queuedAud: after.queuedAud, capacityAud: capacity.capacityAud,
      fundedAud: after.fundedThisHour, blockers });
  }
  return { rows, queueAudHours, backlogIntervals, longestBacklogRun,
    blockers: [...counts].map(([label, intervals]) => ({ label, intervals })),
    firstBacklogHour: result.timeline.find(point => point.queuedAud > 0)?.hour ?? null,
    reserveExhaustionHour: result.scenario.reserveCashAud > 0 ? result.timeline.find(point => point.reserveRemainingAud === 0)?.hour ?? null : 0,
    lastSettlementHour: [...result.timeline].reverse().find(point => point.settledThisHour > 0)?.hour ?? null,
    peakQueueHour: result.summary.peakQueueHour };
}

/** A bounded one-factor experiment, with effective values after model caps. */
export function runSensitivity(input, field) {
  const fields = ["reserveCashAud", "redemptionDemandAud", "issuerThroughputAudPerHour", "fxDepthAudPerHour", "payoutThroughputAudPerHour"];
  if (!fields.includes(field)) throw new RangeError("Choose a supported sensitivity assumption.");
  const base = runSimulation(input);
  return [0.5, 0.75, 1, 1.25, 1.5].map(multiplier => {
    const requestedValue = base.scenario[field] * multiplier;
    const candidate = runSimulation({ ...base.scenario, [field]: requestedValue });
    return { multiplier, requestedValue, effectiveValue: candidate.scenario[field],
      adjusted: requestedValue !== candidate.scenario[field], scenario: candidate.scenario,
      summary: candidate.summary, settlementDeltaAud: candidate.summary.totalSettledAud - base.summary.totalSettledAud };
  });
}

/** A small local library, decoded atomically before any UI state is replaced. */
export function libraryFromJSON(text) {
  try {
    if (typeof text !== "string" || text.length > 250000) throw new Error("Library exceeds 250 KB.");
    const parsed = JSON.parse(text);
    if (parsed?.format !== "weekend-gap-library" || parsed.version !== 1 || !Array.isArray(parsed.scenarios) || parsed.scenarios.length > 12) throw new Error("Unsupported library format or more than 12 scenarios.");
    const errors = [];
    const scenarios = parsed.scenarios.map(raw => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Every library entry must be a scenario object.");
      const result = sanitizeScenario(raw); errors.push(...result.errors); return result.scenario;
    });
    return { scenarios, errors };
  } catch (error) { return { scenarios: null, errors: [error.message || "Library could not be read."] }; }
}

export const CHART_VIEWS = Object.freeze(["queue", "gantt"]);

const LEGACY_HIDE_GANTT_KEYS = Object.freeze([
  "hideWeekdayGanttHours",
  "hideWeekendGanttHours",
  "hideOpenGanttHours",
  "hideClosedGanttHours",
  "hideZeroQueueGanttHours",
  "hideBankClosedGanttHours",
  "hideIssuerClosedGanttHours",
  "hidePayoutClosedGanttHours",
  "hideFxClosedGanttHours",
  "hidePayoutOpenGanttHours",
  "hideFxOpenGanttHours",
  "hideBankOpenGanttHours",
  "hideIssuerOpenGanttHours",
  "hideWeekendIssuerOpenGanttHours",
  "hideWeekendIssuerClosedGanttHours",
  "hideWeekendBankClosedGanttHours",
  "hideWeekendBankOpenGanttHours",
  "hideWeekendPayoutOpenGanttHours",
  "hideWeekendFxOpenGanttHours",
  "hideWeekendPayoutClosedGanttHours",
  "hideWeekendFxClosedGanttHours",
  "hideWeekdayFxClosedGanttHours",
  "hideWeekdayFxOpenGanttHours"
]);

const WORKSPACE_KEYS = Object.freeze([
  "format",
  "version",
  "current",
  "baseline",
  "targetPercent",
  "deadlineHour",
  "selectedHour",
  "notes",
  "ganttDensity",
  "selectedChart",
  "ganttClosedOnly",
  "ganttGateFilter",
  "queueBacklogOnly",
  "ganttHourIndex",
  "ganttEveryGateClosed",
  "ganttHourFilter",
  ...LEGACY_HIDE_GANTT_KEYS
]);

/** Map legacy per-gate hide flags to the consolidated hour filter. The first matching
 * legacy filter wins so old workspaces still show roughly what they saved. */
export function legacyHourFilterFromKeys(raw) {
  if (raw?.hideWeekdayGanttHours === true) return "weekend";
  if (raw?.hideWeekendGanttHours === true) return "weekday";
  if (raw?.hideOpenGanttHours === true) return "any-closed";
  if (raw?.hideClosedGanttHours === true) return "any-open";
  if (raw?.ganttClosedOnly === true) return "any-closed";
  if (raw?.ganttEveryGateClosed === true) return "every-closed";
  if (raw?.hideZeroQueueGanttHours === true) return "queued";
  for (const gate of ["bank", "issuer", "payout", "fx"]) {
    if (raw?.[`hide${gate.charAt(0).toUpperCase()}${gate.slice(1)}ClosedGanttHours`] === true) return "any-closed";
  }
  return "all";
}

function assertWorkspaceKeys(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Unsupported workspace format.");
  for (const key of ["__proto__", "constructor", "prototype"]) {
    if (Object.prototype.hasOwnProperty.call(raw, key)) throw new Error("Workspace contains a reserved key.");
  }
  for (const key of Object.keys(raw)) {
    if (!WORKSPACE_KEYS.includes(key)) throw new Error("Unknown workspace field.");
  }
}

/** Portable editing state; computed results are always regenerated on restore. */
export function workspaceToJSON(current, baseline, options = {}) {
  const { targetPercent = 100, deadlineHour = 72, selectedHour = 0, notes = "", ganttDensity = "snapshots", selectedChart = "queue", ganttClosedOnly = false, ganttGateFilter = "all", queueBacklogOnly = false, ganttEveryGateClosed = false, ganttHourFilter = "all" } = options;
  const ganttHourIndex = options.ganttHourIndex === undefined ? selectedHour : options.ganttHourIndex;
  const horizon = scenarioHours(sanitizeScenario(current).scenario);
  if (!Number.isFinite(targetPercent) || targetPercent < 0 || targetPercent > 100 || !Number.isInteger(deadlineHour) || deadlineHour < 1 || deadlineHour > horizon || !Number.isInteger(selectedHour) || selectedHour < 0 || selectedHour > horizon) throw new RangeError("Workspace target, deadline or selected hour is invalid.");
  if (!Number.isInteger(ganttHourIndex) || ganttHourIndex < 0 || ganttHourIndex > horizon) throw new RangeError("Workspace Gantt hour index is invalid.");
  if (ganttHourIndex !== selectedHour) throw new RangeError("Workspace Gantt hour index is invalid.");
  if (typeof notes !== "string" || notes.length > 4000) throw new RangeError("Workspace notes must be 4000 characters or fewer.");
  if (!["snapshots", "all", "open"].includes(ganttDensity)) throw new RangeError("Workspace Gantt density is invalid.");
  if (!CHART_VIEWS.includes(selectedChart)) throw new RangeError("Workspace selected chart is invalid.");
  if (ganttClosedOnly !== true && ganttClosedOnly !== false) throw new RangeError("Workspace Gantt closed-hours filter is invalid.");
  if (!GANTT_GATE_FILTERS.includes(ganttGateFilter)) throw new RangeError("Workspace Gantt gate filter is invalid.");
  if (queueBacklogOnly !== true && queueBacklogOnly !== false) throw new RangeError("Workspace queue backlog filter is invalid.");
  if (ganttEveryGateClosed !== true && ganttEveryGateClosed !== false) throw new RangeError("Workspace Gantt every-gate-closed filter is invalid.");
  if (!GANTT_HOUR_FILTERS.includes(ganttHourFilter)) throw new RangeError("Workspace Gantt hour filter is invalid.");
  return JSON.stringify({ format: "weekend-gap-workspace", version: 1, current: sanitizeScenario(current).scenario,
    baseline: sanitizeScenario(baseline).scenario, targetPercent, deadlineHour, selectedHour, notes, ganttDensity, selectedChart, ganttClosedOnly, ganttGateFilter, queueBacklogOnly, ganttHourIndex, ganttEveryGateClosed, ganttHourFilter }, null, 2);
}
export function workspaceFromJSON(text) {
  try {
    if (typeof text !== "string" || text.length > 250000) throw new Error("Workspace must be 250 KB or smaller.");
    const raw = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
    if (raw?.format !== "weekend-gap-workspace" || raw.version !== 1) throw new Error("Unsupported workspace format.");
    assertWorkspaceKeys(raw);
    for (const field of ["current", "baseline"]) if (!raw[field] || typeof raw[field] !== "object" || Array.isArray(raw[field])) throw new Error("Workspace requires current and baseline scenario objects.");
    if (raw.ganttHourIndex !== undefined && raw.selectedHour !== undefined && raw.ganttHourIndex !== raw.selectedHour) {
      throw new RangeError("Workspace Gantt hour index is invalid.");
    }
    const current = sanitizeScenario(raw.current), baseline = sanitizeScenario(raw.baseline);
    const restoredHour = raw.ganttHourIndex === undefined
      ? (raw.selectedHour === undefined ? 0 : raw.selectedHour)
      : raw.ganttHourIndex;
    const options = {
      targetPercent: raw.targetPercent,
      deadlineHour: raw.deadlineHour,
      selectedHour: restoredHour,
      notes: raw.notes,
      ganttDensity: raw.ganttDensity === undefined ? "snapshots" : raw.ganttDensity,
      selectedChart: raw.selectedChart === undefined ? "queue" : raw.selectedChart,
      ganttClosedOnly: raw.ganttClosedOnly === undefined ? false : raw.ganttClosedOnly,
      ganttGateFilter: raw.ganttGateFilter === undefined ? "all" : raw.ganttGateFilter,
      queueBacklogOnly: raw.queueBacklogOnly === undefined ? false : raw.queueBacklogOnly,
      ganttHourIndex: restoredHour,
      ganttEveryGateClosed: raw.ganttEveryGateClosed === undefined ? false : raw.ganttEveryGateClosed,
      ganttHourFilter: raw.ganttHourFilter === undefined ? legacyHourFilterFromKeys(raw) : raw.ganttHourFilter
    };
    const workspace = JSON.parse(workspaceToJSON(current.scenario, baseline.scenario, options));
    return { workspace, errors: [...current.errors, ...baseline.errors] };
  } catch (error) { return { workspace: null, errors: [error.message || "Workspace could not be read."] }; }
}

/** In-memory, bounded scenario recovery. Returned values cannot mutate history. */
export function createScenarioHistory(initial, limit = 40) {
  if (!Number.isInteger(limit) || limit < 2 || limit > 100) throw new RangeError("History limit must be 2 to 100.");
  let entries = [sanitizeScenario(initial).scenario], index = 0;
  const copy = () => ({ ...entries[index] });
  return {
    record(next) {
      const scenario = sanitizeScenario(next).scenario;
      if (JSON.stringify(scenario) === JSON.stringify(entries[index])) return copy();
      entries = entries.slice(0,index + 1); entries.push(scenario);
      if (entries.length > limit) entries.shift();
      index = entries.length - 1; return copy();
    },
    undo() { if (index > 0) index -= 1; return copy(); },
    redo() { if (index < entries.length - 1) index += 1; return copy(); },
    get canUndo() { return index > 0; }, get canRedo() { return index < entries.length - 1; },
    get size() { return entries.length; }
  };
}

function spreadsheetUnsafeCell(text) {
  return /^[\s\u0000-\u001f]*[=+@-]/u.test(text);
}

function csvCell(value) {
  let text = String(value);
  if (typeof value === "string" && spreadsheetUnsafeCell(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function csvTable(rows) {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** All 73 checkpoints; demand/settlement columns describe the preceding interval. */
export function timelineToCSV(current, baseline = current) {
  const comparison = compareScenarios(baseline, current);
  const headers = ["checkpoint_hour", "local_time", "interval_start_hour", "arrived_previous_interval_aud", "settled_previous_interval_aud", "cumulative_settled_aud", "queued_aud", "reserve_remaining_aud", "next_hour_capacity_aud", "baseline_queued_aud"];
  const rows = comparison.candidate.timeline.map((point, index) => [point.hour, point.timeLabel, point.hour === 0 ? "" : point.hour - 1,
    point.demandThisHour, point.settledThisHour, point.settledAud, point.queuedAud, point.reserveRemainingAud, point.immediateAud, index < comparison.baseline.timeline.length ? comparison.baseline.timeline[index].queuedAud : ""]);
  return [headers, ...rows].map(row => row.join(",")).join("\r\n") + "\r\n";
}

/** Formula-safe hourly queue path: hour label and queue size at every checkpoint. */
export function queueToCSV(current, baseline = current) {
  const comparison = compareScenarios(baseline, current);
  const headers = ["hour", "time_label", "queued_aud", "baseline_queued_aud", "scenario_name"];
  const rows = comparison.candidate.timeline.map((point, index) => [
    point.hour,
    point.timeLabel,
    point.queuedAud,
    index < comparison.baseline.timeline.length ? comparison.baseline.timeline[index].queuedAud : "",
    comparison.candidate.scenario.name
  ]);
  return csvTable([headers, ...rows]);
}

/** Static, script-free report. Escape every user-controlled value before HTML output. */
export function reportToHTML(current, baseline, options = {}) {
  const workspace = JSON.parse(workspaceToJSON(current, baseline, options));
  const comparison = compareScenarios(workspace.baseline, workspace.current);
  const diagnostics = analyzeTimeline(workspace.current);
  const plan = planReserve(workspace.current, workspace.targetPercent, workspace.deadlineHour);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const money = value => value.toLocaleString("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2 });
  const horizon = scenarioHours(workspace.current);
  const summaryRows = [["Total demand", "totalDemandAud"], [`Settled by ${formatTime(horizon)}`, "totalSettledAud"], ["Final queue", "finalQueuedAud"], ["Peak queue", "peakQueuedAud"], ["Final reserve", "finalReserveAud"], ["Scheduled funding", "totalFundedAud"], ["Funding cost", "totalFundingCostAud"]]
    .map(([label, field]) => "<tr><th scope=row>" + escape(label) + "</th><td>" + escape(money(comparison.baseline.summary[field])) + "</td><td>" + escape(money(comparison.candidate.summary[field])) + "</td></tr>").join("");
  const scheduleRows = [["calendarOverrides", "calendarOverrides"], ["fundingTranches", "fundingTranches"]]
    .filter(([, field]) => workspace.baseline[field] !== undefined || workspace.current[field] !== undefined)
    .map(([label, field]) => "<tr><th scope=row>" + escape(label) + "</th><td>" + escape(JSON.stringify(workspace.baseline[field] ?? [])) + "</td><td>" + escape(JSON.stringify(workspace.current[field] ?? [])) + "</td></tr>").join("");
  const assumptionRows = Object.keys(DEFAULT_SCENARIO).map(field => "<tr><th scope=row>" + escape(field) + "</th><td>" + escape(workspace.baseline[field]) + "</td><td>" + escape(workspace.current[field]) + "</td></tr>").join("") + scheduleRows;
  const planText = plan.status === "reachable" ? "Minimum whole-cent starting reserve: " + money(plan.minimumReserveAud) : "Unreachable by reserve alone. Maximum modeled settlement: " + money(plan.maximumSettledAud);
  const firstSettlementText = (hours) => hours === null ? `No settlement in ${horizon}h` : hours + " hour" + (hours === 1 ? "" : "s");
  const firstSettlementRow = "<tr><th scope=row>" + escape("Hours to first settlement") + "</th><td>" + escape(firstSettlementText(comparison.baseline.summary.hoursToFirstSettlement)) + "</td><td>" + escape(firstSettlementText(comparison.candidate.summary.hoursToFirstSettlement)) + "</td></tr>";
  const queueClearText = (hours, peak) => hours === null ? (peak > 0 ? "queue remains" : `No queue in ${horizon}h`) : hours + " hour" + (hours === 1 ? "" : "s");
  const queueClearRow = "<tr><th scope=row>" + escape("Hours to clear queue") + "</th><td>" + escape(queueClearText(comparison.baseline.summary.hoursToClearQueue, comparison.baseline.summary.peakQueuedAud)) + "</td><td>" + escape(queueClearText(comparison.candidate.summary.hoursToClearQueue, comparison.candidate.summary.peakQueuedAud)) + "</td></tr>";
  const bottleneckRows = attributeBottlenecks(workspace.current).rows.map((row) =>
    "<tr><th scope=row>" + escape(row.label) + "</th><td>" + escape(String(row.hours)) + "</td><td>" + escape((row.share * 100).toFixed(1) + "%") + "</td></tr>").join("");
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;"><title>Weekend Gap experiment report</title><style>body{font:16px/1.5 system-ui,sans-serif;color:#172b35;background:white;max-width:1000px;margin:2rem auto;padding:1rem}h1,h2{line-height:1.2}table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border:1px solid #9aa9b0;padding:.55rem;text-align:left;overflow-wrap:anywhere}th{background:#eff3f5}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}.notice{border-left:4px solid #54727f;padding:1rem;background:#f2f5f6}@media print{body{margin:0;padding:0;font-size:10pt}h2{break-after:avoid}tr{break-inside:avoid}thead{display:table-header-group}}</style></head><body><main><h1>Weekend Gap experiment report</h1><p class="notice">Synthetic educational analysis. No live data, issuer claims, financial advice or payout operations. ' + horizon + '-hour horizon: ' + formatTime(0) + ' to ' + formatTime(horizon) + ', using abstract local time.</p><p>Current: <strong>' + escape(workspace.current.name) + '</strong>. Baseline: <strong>' + escape(workspace.baseline.name) + '</strong>.</p><h2>Experiment notes</h2><pre>' + escape(workspace.notes || "No experiment notes provided.") + '</pre><h2>Outcome comparison</h2><p>AUD display values are rounded to cents. Compare total demand alongside settlement and queue size.</p><table><thead><tr><th scope="col">Metric</th><th scope="col">Baseline</th><th scope="col">Current</th></tr></thead><tbody>' + summaryRows + firstSettlementRow + queueClearRow + '</tbody></table><h2>Queue diagnostics</h2><p>' + diagnostics.backlogIntervals + ' of ' + horizon + ' intervals end with backlog. Longest run: ' + diagnostics.longestBacklogRun + ' hours. End-of-hour queue exposure: ' + escape(money(diagnostics.queueAudHours)) + '·hours.</p><ul>' + diagnostics.blockers.map(item => '<li>' + escape(item.label) + ': ' + item.intervals + ' backlog intervals</li>').join("") + '</ul><p>Concurrent blockers overlap. Counts describe observations, not marginal causal impact.</p><h2>Gate Gantt</h2><p>Open versus closed hours for the current scenario. The green dashed marker is the first hour the payout chain can settle given starting reserve. The solid marker is the selected hour from the workspace.</p>' + buildGateGanttSvg(workspace.current, workspace.selectedHour) + '<h2>Baseline versus current Gantt</h2><p>Paired rows compare current and baseline operating calendars. This is not a forecast.</p>' + buildComparisonGanttSvg(workspace.baseline, workspace.current, workspace.selectedHour) + '<h2>Queue path</h2><p>Printable queued AUD versus hour for the current scenario. The dashed path is the pinned baseline. The vertical line is the selected workspace hour.</p>' + buildQueueChartSvg(workspace.current, workspace.baseline, workspace.selectedHour) + '<h2>Hourly limiting gate</h2><p>Count of the ' + horizon + ' interval-start limitingGate values on the current scenario. Closed issuer, bank or payout gates are named before throughput or reserve. This is an observation count, not a ranking of which change would raise settlement.</p><table><thead><tr><th scope="col">Limiter</th><th scope="col">Hours</th><th scope="col">Share of ' + horizon + 'h</th></tr></thead><tbody>' + bottleneckRows + '</tbody></table><h2>Reserve experiment</h2><p>Target: ' + workspace.targetPercent + '% of total ' + horizon + '-hour demand by ' + escape(formatTime(workspace.deadlineHour)) + '. ' + escape(planText) + '.</p><p>' + escape(plan.reason) + '</p><h2>Complete assumptions</h2><table><thead><tr><th scope="col">Assumption</th><th scope="col">Baseline</th><th scope="col">Current</th></tr></thead><tbody>' + assumptionRows + '</tbody></table><h2>Method and limits</h2><p>Demand joins once per hour under the selected deterministic arrival profile. Settlement requires all three business-day operating windows to overlap. Capacity is the minimum of issuer throughput, FX depth, payout throughput and remaining starting reserve. ' + (scheduleRows.includes('fundingTranches') ? 'Scheduled funding tranches add reserve cash before their named hours settle; funding costs are tracked expenses, not reserve deductions.' : 'No reserve replenishment occurs.') + ' Queue exposure sums end-of-hour balances; it is not a customer waiting-time estimate. The optional Monday and Saturday holiday flags are modeled. Other public holidays, time zones, settlement uncertainty and counterparty risk are not modeled. No result is a liquidity recommendation.</p><p>Report format: weekend-gap-report v1. Export the separate workspace JSON for editable inputs and hourly CSV for the complete ledger. Use your browser Print command to save or print this report.</p></main></body></html>';
}

export function hoursToClearLabel(hours, peak, horizon = SIMULATION_HOURS) {
  if (hours === null) return peak > 0 ? "queue remains" : `No queue in ${horizon}h`;
  return hours + " hour" + (hours === 1 ? "" : "s");
}

export function hoursToFirstSettlementLabel(hours, horizon = SIMULATION_HOURS) {
  return hours === null ? `No settlement in ${horizon}h` : hours + " hour" + (hours === 1 ? "" : "s");
}

export function peakQueueHourLabel(summary, horizon = SIMULATION_HOURS) {
  if (!(summary.peakQueuedAud > 0)) return `No queue in ${horizon}h`;
  return formatTime(summary.peakQueueHour) + " (hour " + summary.peakQueueHour + ")";
}

function markdownPlain(value) {
  return String(value).replace(/\r\n?/g, " ").replace(/[|#*`<>]/g, "");
}

/** Copyable Markdown outcome brief. Includes hours to clear and peak queue hour. */
export function reportToMarkdown(current, baseline, options = {}) {
  const workspace = JSON.parse(workspaceToJSON(current, baseline, options));
  const comparison = compareScenarios(workspace.baseline, workspace.current);
  const notes = markdownPlain(workspace.notes || "No experiment notes provided.");
  return [
    "# Weekend Gap experiment report",
    "",
    "Synthetic educational analysis. No live data, issuer claims, financial advice or payout operations.",
    "",
    "Current: " + markdownPlain(workspace.current.name),
    "Baseline: " + markdownPlain(workspace.baseline.name),
    "",
    "## Experiment notes",
    "",
    notes,
    "",
    "## Outcome",
    "",
    "| Metric | Baseline | Current |",
    "| --- | --- | --- |",
    "| Hours to clear queue | " + hoursToClearLabel(comparison.baseline.summary.hoursToClearQueue, comparison.baseline.summary.peakQueuedAud, scenarioHours(comparison.baseline.scenario)) + " | " + hoursToClearLabel(comparison.candidate.summary.hoursToClearQueue, comparison.candidate.summary.peakQueuedAud, scenarioHours(comparison.candidate.scenario)) + " |",
    "| Peak queue hour | " + peakQueueHourLabel(comparison.baseline.summary, scenarioHours(comparison.baseline.scenario)) + " | " + peakQueueHourLabel(comparison.candidate.summary, scenarioHours(comparison.candidate.scenario)) + " |",
    "| Peak queue | " + comparison.baseline.summary.peakQueuedAud + " | " + comparison.candidate.summary.peakQueuedAud + " |",
    "| Scheduled funding AUD | " + comparison.baseline.summary.totalFundedAud + " | " + comparison.candidate.summary.totalFundedAud + " |",
    "| Funding cost AUD | " + comparison.baseline.summary.totalFundingCostAud + " | " + comparison.candidate.summary.totalFundingCostAud + " |",
    "",
    "This is a synthetic comparison, not a liquidity recommendation.",
    ""
  ].join("\n");
}

/** Copyable Markdown for the visible dashboard numbers. No timestamps. */
export function dashboardToMarkdown(input) {
  const result = runSimulation(input);
  const summary = result.summary;
  const hours = scenarioHours(result.scenario);
  const lines = [
    "# Weekend Gap dashboard",
    "",
    "Synthetic educational numbers. Not financial advice or live market data.",
    "",
    "- Hours to clear queue: " + hoursToClearLabel(summary.hoursToClearQueue, summary.peakQueuedAud, hours),
    "- Peak queue hour: " + peakQueueHourLabel(summary, hours),
    "- Hours to first settlement: " + hoursToFirstSettlementLabel(summary.hoursToFirstSettlement, hours)
  ];
  const tranches = Array.isArray(result.scenario.fundingTranches) ? result.scenario.fundingTranches : [];
  if (tranches.length) {
    lines.push("- Scheduled funding: A$" + summary.totalFundedAud + " across " + tranches.length +
      (tranches.length === 1 ? " tranche" : " tranches") + " (funding cost A$" + summary.totalFundingCostAud + ")");
  }
  lines.push("");
  return lines.join("\n");
}

/** One funding row per tranche: hour label, amount, and cost. Costs are expenses, not reserve deductions. */
export function fundingToMarkdown(input) {
  const result = runSimulation(input);
  const tranches = Array.isArray(result.scenario.fundingTranches) ? result.scenario.fundingTranches : [];
  if (!tranches.length) return "No scheduled funding tranches. Synthetic educational snapshot, not a funding recommendation.";
  const rows = tranches.map((entry) =>
    "| " + formatTime(entry.hour) + " (hour " + entry.hour + ") | " + entry.amountAud + " | " + entry.costAud + " |");
  return [
    "Scheduled funding adds reserve cash before the named hour settles. Costs are tracked expenses, not reserve deductions.",
    "",
    "| Funding hour | Amount AUD | Cost AUD |",
    "| --- | --- | --- |",
    ...rows,
    "",
    "Total funded A$" + result.summary.totalFundedAud + " at a funding cost of A$" + result.summary.totalFundingCostAud + ". Synthetic educational snapshot, not a funding recommendation."
  ].join("\n");
}

/** One-line Markdown for hours to clear the queue. Synthetic, not live. */
export function hoursToClearQueueToMarkdown(input) {
  const result = runSimulation(input);
  const label = hoursToClearLabel(result.summary.hoursToClearQueue, result.summary.peakQueuedAud, scenarioHours(result.scenario));
  return "Hours to clear queue: " + label + ". Synthetic educational snapshot, not live market data.";
}

/** One-line Markdown for hours to first settlement. Synthetic, not live, and distinct from hours-to-clear. */
export function hoursToFirstSettlementToMarkdown(input) {
  const result = runSimulation(input);
  const label = hoursToFirstSettlementLabel(result.summary.hoursToFirstSettlement, scenarioHours(result.scenario));
  return "Hours to first settlement: " + label + ". Synthetic educational snapshot, not live market data.";
}

/** One-row formula-safe dashboard CSV. Empty cells mean the queue never cleared or never settled. */
export function dashboardToCSV(input) {
  const result = runSimulation(input);
  const summary = result.summary;
  const hoursToClear = summary.hoursToClearQueue === null ? "" : String(summary.hoursToClearQueue);
  const peakLabel = summary.peakQueuedAud > 0
    ? formatTime(summary.peakQueueHour) + " (hour " + summary.peakQueueHour + ")"
    : "";
  const firstSettle = summary.hoursToFirstSettlement === null ? "" : String(summary.hoursToFirstSettlement);
  return csvTable([
    ["hours_to_clear", "peak_hour_label", "hours_to_first_settlement"],
    [hoursToClear, peakLabel, firstSettle]
  ]);
}

export const BOTTLENECK_LABELS = Object.freeze([
  "issuer",
  "bank",
  "payout",
  "reserve",
  "issuer throughput",
  "FX depth",
  "payout throughput",
  "AUD reserve",
  "none"
]);

/** Count of the 72 interval-start limiting gates. Observation only, not causal impact. */
export function attributeBottlenecks(input) {
  const result = runSimulation(input);
  const hours = scenarioHours(result.scenario);
  const counts = Object.fromEntries(BOTTLENECK_LABELS.map((label) => [label, 0]));
  for (let hour = 0; hour < hours; hour += 1) {
    const label = result.timeline[hour].limitingGate;
    counts[label] = (counts[label] || 0) + 1;
  }
  const rows = Object.freeze(BOTTLENECK_LABELS.map((label) => Object.freeze({
    label,
    hours: counts[label] || 0,
    share: (counts[label] || 0) / hours
  })));
  const extra = Object.keys(counts).filter((label) => !BOTTLENECK_LABELS.includes(label));
  const extraRows = extra.map((label) => Object.freeze({
    label,
    hours: counts[label],
    share: counts[label] / hours
  }));
  return Object.freeze({
    hours,
    counts: Object.freeze(counts),
    rows: Object.freeze([...rows, ...extraRows])
  });
}

/** Markdown table of 72-hour limiting-gate observation counts. Not a causal ranking. */
export function bottleneckCountsToMarkdown(input) {
  const attribution = attributeBottlenecks(input);
  const rows = attribution.rows.map((row) =>
    "| " + markdownPlain(row.label) + " | " + row.hours + " | " + (row.share * 100).toFixed(1) + "% |"
  );
  return [
    "# Weekend Gap hourly limiting-gate counts",
    "",
    `Observation counts of the ${attribution.hours} interval-start limitingGate values. Not a causal ranking.`,
    "",
    "| Limiter | Hours | Share of " + attribution.hours + "h |",
    "| --- | --- | --- |",
    ...rows,
    "",
    "Synthetic educational counts. Not financial advice or live operations.",
    ""
  ].join("\n");
}

export const WINDOW_GATES = Object.freeze(["issuer", "bank", "payout"]);

/** Shift one operating window by whole hours, then clamp to a valid one-hour-minimum window. */
export function shiftOperatingWindow(scenarioInput, gate, startDeltaHours, endDeltaHours) {
  if (!WINDOW_GATES.includes(gate)) throw new RangeError("Choose issuer, bank or payout.");
  if (!Number.isInteger(startDeltaHours) || !Number.isInteger(endDeltaHours)) {
    throw new RangeError("Window shifts must be whole hours.");
  }
  const { scenario } = sanitizeScenario(scenarioInput);
  const startKey = `${gate}OpenStartHour`;
  const endKey = `${gate}OpenEndHour`;
  const [start, end] = normaliseWindow(scenario[startKey] + startDeltaHours, scenario[endKey] + endDeltaHours);
  return sanitizeScenario({ ...scenario, [startKey]: start, [endKey]: end }).scenario;
}

/** Re-run the simulation after a window shift. Does not mutate the input scenario. */
export function previewWindowShift(scenarioInput, gate, startDeltaHours, endDeltaHours) {
  const current = runSimulation(scenarioInput);
  const applied = shiftOperatingWindow(current.scenario, gate, startDeltaHours, endDeltaHours);
  const candidate = runSimulation(applied);
  const startKey = `${gate}OpenStartHour`;
  const endKey = `${gate}OpenEndHour`;
  return Object.freeze({
    gate,
    startDeltaHours,
    endDeltaHours,
    applied,
    current: Object.freeze({
      peakQueuedAud: current.summary.peakQueuedAud,
      totalSettledAud: current.summary.totalSettledAud,
      hoursToFirstSettlement: current.summary.hoursToFirstSettlement,
      startHour: current.scenario[startKey],
      endHour: current.scenario[endKey]
    }),
    candidate: Object.freeze({
      peakQueuedAud: candidate.summary.peakQueuedAud,
      totalSettledAud: candidate.summary.totalSettledAud,
      hoursToFirstSettlement: candidate.summary.hoursToFirstSettlement,
      startHour: applied[startKey],
      endHour: applied[endKey]
    }),
    deltas: Object.freeze({
      peakQueuedAud: candidate.summary.peakQueuedAud - current.summary.peakQueuedAud,
      totalSettledAud: candidate.summary.totalSettledAud - current.summary.totalSettledAud,
      hoursToFirstSettlement: typeof current.summary.hoursToFirstSettlement === "number" && typeof candidate.summary.hoursToFirstSettlement === "number"
        ? candidate.summary.hoursToFirstSettlement - current.summary.hoursToFirstSettlement
        : current.summary.hoursToFirstSettlement === candidate.summary.hoursToFirstSettlement ? 0 : null
    })
  });
}

export const DEMAND_PROFILES = Object.freeze(["flat", "fridayBurst", "mondayRush"]);

/** Earlier arrivals first: Friday burst, then flat, then Monday rush. */
export const DEMAND_PROFILE_STEP_ORDER = Object.freeze(["fridayBurst", "flat", "mondayRush"]);

const DEMAND_PROFILE_LABELS = Object.freeze({
  flat: "Even across the horizon",
  fridayBurst: "Friday burst",
  mondayRush: "Monday rush"
});

/** Adjacent arrival profile with no randomness. Stays put at either end. */
export function stepDemandProfile(profile, direction) {
  if (direction !== "earlier" && direction !== "later") throw new RangeError("Demand timing steps must be earlier or later.");
  if (profile === "saturdayBurst") return direction === "earlier" ? "fridayBurst" : "flat";
  if (profile === "sundayBurst") return direction === "earlier" ? "saturdayBurst" : "mondayRush";
  if (!DEMAND_PROFILES.includes(profile)) throw new RangeError("Unknown demand profile.");
  const index = DEMAND_PROFILE_STEP_ORDER.indexOf(profile);
  const nextIndex = direction === "earlier" ? Math.max(0, index - 1) : Math.min(DEMAND_PROFILE_STEP_ORDER.length - 1, index + 1);
  return DEMAND_PROFILE_STEP_ORDER[nextIndex];
}

/** Re-run after one earlier or later arrival step. Does not mutate the input. */
export function previewDemandProfileStep(input, direction) {
  const { scenario } = sanitizeScenario(input);
  const candidateProfile = stepDemandProfile(scenario.demandProfile, direction);
  const current = runSimulation(scenario);
  const applied = { ...scenario, demandProfile: candidateProfile };
  const candidate = runSimulation(applied);
  return Object.freeze({
    direction,
    currentProfile: scenario.demandProfile,
    candidateProfile,
    unchanged: candidateProfile === scenario.demandProfile,
    applied,
    current: Object.freeze({
      peakQueuedAud: current.summary.peakQueuedAud,
      totalSettledAud: current.summary.totalSettledAud,
      hoursToFirstSettlement: current.summary.hoursToFirstSettlement
    }),
    candidate: Object.freeze({
      peakQueuedAud: candidate.summary.peakQueuedAud,
      totalSettledAud: candidate.summary.totalSettledAud,
      hoursToFirstSettlement: candidate.summary.hoursToFirstSettlement
    }),
    deltas: Object.freeze({
      peakQueuedAud: candidate.summary.peakQueuedAud - current.summary.peakQueuedAud,
      totalSettledAud: candidate.summary.totalSettledAud - current.summary.totalSettledAud,
      hoursToFirstSettlement: typeof current.summary.hoursToFirstSettlement === "number" && typeof candidate.summary.hoursToFirstSettlement === "number"
        ? candidate.summary.hoursToFirstSettlement - current.summary.hoursToFirstSettlement
        : current.summary.hoursToFirstSettlement === candidate.summary.hoursToFirstSettlement ? 0 : null
    })
  });
}

/** Same other inputs, three arrival timings. Timing experiment, not a forecast. */
export function compareDemandProfiles(input) {
  const { scenario } = sanitizeScenario(input);
  return Object.freeze(DEMAND_PROFILES.map((demandProfile) => {
    const result = runSimulation({ ...scenario, demandProfile });
    return Object.freeze({
      demandProfile,
      label: DEMAND_PROFILE_LABELS[demandProfile],
      peakQueuedAud: result.summary.peakQueuedAud,
      finalQueuedAud: result.summary.finalQueuedAud,
      totalSettledAud: result.summary.totalSettledAud,
      hoursToFirstSettlement: result.summary.hoursToFirstSettlement
    });
  }));
}

function svgEscape(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function ganttPatternDefs(prefix) {
  return `<defs>` +
    `<pattern id="${prefix}-closed" patternUnits="userSpaceOnUse" width="6" height="6">` +
      `<rect width="6" height="6" fill="#c45c54"/>` +
      `<path d="M0 6 L6 0 M-1.5 1.5 L1.5 -1.5 M4.5 7.5 L7.5 4.5" stroke="#17324a" stroke-width="1.2"/>` +
    `</pattern>` +
    `<pattern id="${prefix}-fx-closed" patternUnits="userSpaceOnUse" width="6" height="6">` +
      `<rect width="6" height="6" fill="#c9a227"/>` +
      `<path d="M0 0 L6 6 M-1.5 4.5 L1.5 7.5 M4.5 -1.5 L7.5 1.5" stroke="#17324a" stroke-width="1.2"/>` +
    `</pattern>` +
  `</defs>`;
}

function ganttCellFill(open, openColor, prefix, fx = false) {
  if (open) return openColor;
  return `url(#${prefix}-${fx ? "fx-closed" : "closed"})`;
}

export const GENERIC_GATE_LABELS = Object.freeze({
  issuer: "Issuer",
  bank: "Bank",
  payout: "Payout",
  fx: "FX"
});

function isGenericGateLabel(value, generic) {
  return String(value).trim().toLowerCase() === generic.toLowerCase();
}

/** Keep already-generic spellings. Replace custom institution names with Issuer, Bank, Payout or FX. */
export function redactGateLabels(labels = {}) {
  const redacted = {};
  for (const key of Object.keys(GENERIC_GATE_LABELS)) {
    const generic = GENERIC_GATE_LABELS[key];
    const value = typeof labels[key] === "string" ? labels[key].trim() : "";
    redacted[key] = !value || !isGenericGateLabel(value, generic) ? generic : value;
  }
  return Object.freeze(redacted);
}

/** Live or print-redacted gate headings. Does not mutate the scenario. */
export function gateDisplayLabels(input, redacted = false) {
  const { scenario } = sanitizeScenario(input);
  const live = Object.freeze({
    issuer: scenario.issuerLabel,
    bank: scenario.bankLabel,
    payout: scenario.payoutLabel,
    fx: scenario.fxLabel
  });
  return redacted ? redactGateLabels(live) : live;
}

/** Hourly open/closed state for issuer, bank, payout and weekday vs weekend FX. */
export function buildGateSchedule(input) {
  const { scenario } = sanitizeScenario(input);
  const horizon = scenarioHours(scenario);
  const hours = [];
  for (let hour = 0; hour <= horizon; hour += 1) {
    const status = getOperationalStatus(scenario, hour);
    hours.push(Object.freeze({
      hour,
      timeLabel: formatTime(hour),
      issuerOpen: status.issuerOpen,
      bankOpen: status.bankOpen,
      payoutOpen: status.payoutOpen,
      fxWeekday: status.fxWeekday
    }));
  }
  return Object.freeze({ scenario: Object.freeze({ ...scenario }), hours: Object.freeze(hours) });
}

/** First chart hour where the bank gate is closed, else the first closed issuer/bank/payout hour. */
export function firstClosedGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const chartHours = schedule.hours.filter((point) => point.hour < schedule.hours.length - 1);
  const bankClosed = chartHours.find((point) => !point.bankOpen);
  if (bankClosed) return bankClosed.hour;
  const closedGate = chartHours.find((point) => !point.issuerOpen || !point.bankOpen || !point.payoutOpen);
  return closedGate ? closedGate.hour : null;
}

/** First chart hour where FX is weekend-thinned. Honest empty when none of the 72 hours is closed. */
export function firstClosedFxGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && !point.fxWeekday);
  return closed ? closed.hour : null;
}

/** First chart hour where the issuer gate is closed. Honest empty when none of the 72 hours is closed. */
export function firstClosedIssuerGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && !point.issuerOpen);
  return closed ? closed.hour : null;
}

/** First chart hour where the payout gate is closed. Honest empty when none of the 72 hours is closed. */
export function firstClosedPayoutGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && !point.payoutOpen);
  return closed ? closed.hour : null;
}

/** First chart hour where the payout gate is open. Honest empty when none of the 72 hours is open. */
export function firstOpenPayoutGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && point.payoutOpen);
  return open ? open.hour : null;
}

/** First chart hour where FX is weekday depth. Honest empty when none of the 72 hours is open. */
export function firstOpenFxGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && point.fxWeekday);
  return open ? open.hour : null;
}

/** First chart hour where the bank gate is open. Honest empty when none of the 72 hours is open. */
export function firstOpenBankGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && point.bankOpen);
  return open ? open.hour : null;
}

/** First chart hour where the issuer gate is open. Honest empty when none of the 72 hours is open. */
export function firstOpenIssuerGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && point.issuerOpen);
  return open ? open.hour : null;
}

/** Last chart hour where the issuer gate is open. Honest empty when none of the 72 hours is open. */
export function lastOpenIssuerGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && point.issuerOpen);
  return open ? open.hour : null;
}

/** Last chart hour where the bank gate is open. Honest empty when none of the 72 hours is open. */
export function lastOpenBankGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && point.bankOpen);
  return open ? open.hour : null;
}

/** Last chart hour where the payout gate is open. Honest empty when none of the 72 hours is open. Distinct from last-open-bank and first-open-payout. */
export function lastOpenPayoutGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && point.payoutOpen);
  return open ? open.hour : null;
}

/** Last chart hour where FX is weekday depth. Honest empty when none of the 72 hours is open. Distinct from last-open-bank, last-open-payout and first-open-FX. */
export function lastOpenFxGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && point.fxWeekday);
  return open ? open.hour : null;
}

/** Last chart hour where the issuer gate is closed. Honest empty when none of the 72 hours is closed. */
export function lastClosedIssuerGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && !point.issuerOpen);
  return closed ? closed.hour : null;
}

/** Last chart hour where the bank gate is closed. Honest empty when none of the 72 hours is closed. */
export function lastClosedBankGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && !point.bankOpen);
  return closed ? closed.hour : null;
}

/** Last chart hour where FX is weekend-thinned. Honest empty when none of the 72 hours is closed. Distinct from last-open-FX, last-open-payout and first-closed-FX. */
export function lastClosedFxGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && !point.fxWeekday);
  return closed ? closed.hour : null;
}

/** Last chart hour where the payout gate is closed. Honest empty when none of the 72 hours is closed. Distinct from last-closed-FX, last-closed-bank, last-closed-issuer and last-open-payout. */
export function lastClosedPayoutGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && !point.payoutOpen);
  return closed ? closed.hour : null;
}

/** Last chart hour that is weekend and FX-closed. Honest empty when none of the 72 hours matches. Distinct from last-closed-FX, last-closed-payout, last-closed-bank and last-closed-issuer. */
export function lastWeekendFxClosedGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekendFxClosed(point));
  return closed ? closed.hour : null;
}

/** Last chart hour that is weekday and FX-closed. Honest empty when none of the 72 hours matches. Distinct from last-weekend-FX-closed, last-closed-FX and last-closed-payout. */
export function lastWeekdayFxClosedGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekdayFxClosed(point));
  return closed ? closed.hour : null;
}

/** Last chart hour that is weekend and FX-open. Honest empty when none of the 72 hours matches. Distinct from last-weekday-FX-closed, last-weekend-FX-closed and last-closed-FX. */
export function lastWeekendFxOpenGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekendFxOpen(point));
  return open ? open.hour : null;
}

/** Last chart hour that is weekday and FX-open. Honest empty when none of the 72 hours matches. Distinct from last-weekend-FX-open, last-weekday-FX-closed and last-weekend-FX-closed. */
export function lastWeekdayFxOpenGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.findLast((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekdayFxOpen(point));
  return open ? open.hour : null;
}

/** First chart hour that is weekday and FX-open. Honest empty when none of the 72 hours matches. Distinct from last-weekday-FX-open, last-weekend-FX-open and last-weekday-FX-closed. */
export function firstWeekdayFxOpenGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekdayFxOpen(point));
  return open ? open.hour : null;
}

/** First chart hour that is weekday and FX-closed. Honest empty when none of the 72 hours matches. Distinct from last-weekday-FX-closed, first-weekday-FX-open, last-weekday-FX-open and last-weekend-FX-closed. */
export function firstWeekdayFxClosedGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekdayFxClosed(point));
  return closed ? closed.hour : null;
}

/** First chart hour that is weekend and FX-open. Honest empty when none of the 72 hours matches. Distinct from first-weekday-FX-closed, first-weekday-FX-open, last-weekday-FX-open, last-weekend-FX-open, last-weekday-FX-closed, last-weekend-FX-closed and last-closed-FX. */
export function firstWeekendFxOpenGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const open = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekendFxOpen(point));
  return open ? open.hour : null;
}

/** First chart hour that is weekend and FX-closed. Honest empty when none of the 72 hours matches. Distinct from first-weekend-FX-open, last-weekend-FX-closed, last-weekday-FX-closed, first-weekday-FX-closed, first-weekday-FX-open and last-closed-FX. */
export function firstWeekendFxClosedGanttHour(input) {
  const schedule = buildGateSchedule(input);
  const closed = schedule.hours.find((point) => point.hour < schedule.hours.length - 1 && ganttHourWeekendFxClosed(point));
  return closed ? closed.hour : null;
}

/** True when issuer, bank or payout is closed, or FX is weekend-thinned. */
export function ganttHourClosedOnAnyGate(point) {
  if (!point || typeof point !== "object") return false;
  return !point.issuerOpen || !point.bankOpen || !point.payoutOpen || !point.fxWeekday;
}

/** True when issuer, bank and payout are closed, and FX is weekend-thinned. */
export function ganttHourClosedOnEveryGate(point) {
  if (!point || typeof point !== "object") return false;
  return !point.issuerOpen && !point.bankOpen && !point.payoutOpen && !point.fxWeekday;
}

/** True when issuer, bank and payout are open, and FX is weekday depth. */
export function ganttHourOpenOnEveryGate(point) {
  if (!point || typeof point !== "object") return false;
  return point.issuerOpen && point.bankOpen && point.payoutOpen && point.fxWeekday;
}

/** True when the Gantt hour falls on Saturday or Sunday. */
export function ganttHourIsWeekend(point) {
  if (!point || typeof point !== "object" || !Number.isInteger(point.hour)) return false;
  const { dayIndex } = dayAndHourAt(point.hour);
  return dayIndex === 0 || dayIndex === 6;
}

/** True when the synthetic queue at this hour is zero. Display filter only. */
export function ganttHourHasZeroQueue(point) {
  if (!point || typeof point !== "object") return false;
  return !(point.queuedAud > 0);
}

/** True when the bank gate is closed. Display filter only. Distinct from every-gate-closed. */
export function ganttHourBankClosed(point) {
  if (!point || typeof point !== "object") return false;
  return point.bankOpen === false;
}

/** True when the issuer gate is closed. Display filter only. Distinct from bank-closed. */
export function ganttHourIssuerClosed(point) {
  if (!point || typeof point !== "object") return false;
  return point.issuerOpen === false;
}

/** True when the payout gate is closed. Display filter only. Distinct from issuer-closed and bank-closed. */
export function ganttHourPayoutClosed(point) {
  if (!point || typeof point !== "object") return false;
  return point.payoutOpen === false;
}

/** True when FX is weekend-thinned. Display filter only. Distinct from payout-closed. */
export function ganttHourFxClosed(point) {
  if (!point || typeof point !== "object") return false;
  return point.fxWeekday === false;
}

/** True when the payout gate is open. Display filter only. Distinct from payout-closed and every-gate-open. */
export function ganttHourPayoutOpen(point) {
  if (!point || typeof point !== "object") return false;
  return point.payoutOpen === true;
}

/** True when FX is weekday depth. Display filter only. Distinct from FX-closed and payout-open. */
export function ganttHourFxOpen(point) {
  if (!point || typeof point !== "object") return false;
  return point.fxWeekday === true;
}

/** True when the bank gate is open. Display filter only. Distinct from bank-closed and FX-open. */
export function ganttHourBankOpen(point) {
  if (!point || typeof point !== "object") return false;
  return point.bankOpen === true;
}

/** True when the issuer gate is open. Display filter only. Distinct from issuer-closed and bank-open. */
export function ganttHourIssuerOpen(point) {
  if (!point || typeof point !== "object") return false;
  return point.issuerOpen === true;
}

/** True when the hour is a weekend hour and the issuer gate is open. Display filter only. */
export function ganttHourWeekendIssuerOpen(point) {
  return ganttHourIsWeekend(point) && ganttHourIssuerOpen(point);
}

/** True when the hour is a weekend hour and the issuer gate is closed. Display filter only. */
export function ganttHourWeekendIssuerClosed(point) {
  return ganttHourIsWeekend(point) && ganttHourIssuerClosed(point);
}

/** True when the hour is a weekend hour and the bank gate is closed. Display filter only. */
export function ganttHourWeekendBankClosed(point) {
  return ganttHourIsWeekend(point) && ganttHourBankClosed(point);
}

/** True when the hour is a weekend hour and the bank gate is open. Display filter only. Distinct from weekend-bank-closed and weekend-issuer-open. */
export function ganttHourWeekendBankOpen(point) {
  return ganttHourIsWeekend(point) && ganttHourBankOpen(point);
}

/** True when the hour is a weekend hour and the payout gate is open. Display filter only. Distinct from weekend-bank-open, payout-open and weekend-issuer-open. */
export function ganttHourWeekendPayoutOpen(point) {
  return ganttHourIsWeekend(point) && ganttHourPayoutOpen(point);
}

/** True when the hour is a weekend hour and FX is weekday-depth / open. Display filter only. Distinct from weekend-payout-open, FX-open and weekend-bank-open. */
export function ganttHourWeekendFxOpen(point) {
  return ganttHourIsWeekend(point) && ganttHourFxOpen(point);
}

/** True when the hour is a weekday hour and FX is weekday-depth / open. Display filter only. Complementary to weekend-FX-open. Distinct from FX-open and weekday-FX-closed. */
export function ganttHourWeekdayFxOpen(point) {
  return !ganttHourIsWeekend(point) && ganttHourFxOpen(point);
}

/** True when the hour is a weekend hour and the payout gate is closed. Display filter only. Distinct from weekend-FX-open, weekend-payout-open and payout-closed. */
export function ganttHourWeekendPayoutClosed(point) {
  return ganttHourIsWeekend(point) && ganttHourPayoutClosed(point);
}

/** True when the hour is a weekend hour and FX is weekend-thinned / closed. Display filter only. Distinct from FX-closed, weekend-FX-open and weekend-payout-closed. */
export function ganttHourWeekendFxClosed(point) {
  return ganttHourIsWeekend(point) && ganttHourFxClosed(point);
}

/** True when the hour is a weekday hour and FX is weekend-thinned / closed. Display filter only. Distinct from FX-closed, weekend-FX-closed and weekend-FX-open. */
export function ganttHourWeekdayFxClosed(point) {
  return !ganttHourIsWeekend(point) && ganttHourFxClosed(point);
}

export const GANTT_GATE_FILTERS = Object.freeze(["all", "issuer", "bank", "payout", "fx"]);

/** Consolidated Gantt hour-filter values. Replaces the earlier per-gate hide checkboxes. */
export const GANTT_HOUR_FILTERS = Object.freeze([
  "all",
  "any-closed",
  "every-closed",
  "any-open",
  "weekend",
  "weekday",
  "queued"
]);

/**
 * True when a schedule hour passes the consolidated Gantt hour filter.
 * "any-closed" keeps hours closed on at least one gate; "any-open" keeps hours
 * open on at least one gate (FX weekend thinning counts as closed); "queued"
 * keeps hours whose synthetic queue is nonzero. selectedHour always passes.
 */
export function ganttHourMatchesFilter(point, hourFilter = "all", queuePoint = null, selectedHour = null) {
  if (!point || typeof point !== "object") return false;
  if (selectedHour !== null && point.hour === selectedHour) return true;
  switch (hourFilter) {
    case "any-closed":
      return ganttHourClosedOnAnyGate(point);
    case "every-closed":
      return ganttHourClosedOnEveryGate(point);
    case "any-open":
      return !ganttHourClosedOnEveryGate(point);
    case "weekend":
      return ganttHourIsWeekend(point);
    case "weekday":
      return !ganttHourIsWeekend(point);
    case "queued":
      return !(queuePoint ? ganttHourHasZeroQueue(queuePoint) : false);
    default:
      return true;
  }
}

/** One-line first/last open or closed hour label for one gate. Honest empty when none exists. */
export function gateHourToMarkdown(input, gate, boundary = "first", open = true) {
  const gateKey = `${gate}Open`;
  const schedule = buildGateSchedule(input);
  const matches = (point) => point.hour < schedule.hours.length - 1
    && (gate === "fx" ? (open ? point.fxWeekday : !point.fxWeekday) : (open ? point[gateKey] === true : point[gateKey] === false));
  const point = boundary === "last"
    ? schedule.hours.findLast(matches)
    : schedule.hours.find(matches);
  const gateName = gate === "fx" ? "FX" : gate.charAt(0).toUpperCase() + gate.slice(1);
  const state = open ? "open" : "closed";
  if (!point) {
    return `${gateName} ${state} hours: none in the 72-hour window. Counts of modeled hours, not a bank calendar.`;
  }
  const boundaryLabel = boundary === "last" ? "Last" : "First";
  return `${boundaryLabel} ${state} ${gateName} hour: ${formatTime(point.hour)} (hour ${point.hour}). Counts of modeled hours, not a bank calendar.`;
}

/** Multi-line hour evidence for one gate: first and last open and closed hours plus gate hour counts. */
export function gateHourEvidenceToMarkdown(input, gate) {
  return [
    `# Weekend Gap ${gate === "fx" ? "FX" : gate} hours`,
    "",
    gateHourToMarkdown(input, gate, "first", true),
    gateHourToMarkdown(input, gate, "last", true),
    gateHourToMarkdown(input, gate, "first", false),
    gateHourToMarkdown(input, gate, "last", false),
    gateHourCountsToMarkdown(input, gate)
  ].join("\n");
}

/** Counts of open and closed modeled hours for one gate. Not a bank calendar. */
export function gateHourCountsToMarkdown(input, gate) {
  const schedule = buildGateSchedule(input);
  const hours = schedule.hours.length - 1;
  let open = 0;
  for (let hour = 0; hour < hours; hour += 1) {
    const point = schedule.hours[hour];
    const isOpen = gate === "fx" ? point.fxWeekday : point[`${gate}Open`] === true;
    if (isOpen) open += 1;
  }
  const gateName = gate === "fx" ? "FX" : gate.charAt(0).toUpperCase() + gate.slice(1);
  return `${gateName} hours: ${open} open, ${hours - open} closed out of ${hours}. Counts of modeled hours, not a bank calendar.`;
}

/** Light, print-friendly SVG of 72 operating hours plus a selected-hour marker. */
/** Tick hours for time SVGs: hour 0, every local midnight, and the final hour. */
export function svgTickHours(hours) {
  const ticks = [0];
  for (let hour = 1; hour < hours; hour += 1) {
    if (dayAndHourAt(hour).localHour === 0) ticks.push(hour);
  }
  if (ticks[ticks.length - 1] !== hours) ticks.push(hours);
  return ticks;
}

/** Hour labels under a chart. The last one ends at its tick, so a fixed viewBox never clips it. */
function svgTimeAxis(span, xAt, y) {
  const labelWidth = 52;
  const finalX = xAt(span);
  return svgTickHours(span).map((hour) => {
    const x = xAt(hour);
    if (hour !== span && x + labelWidth / 2 > finalX - labelWidth) return "";
    return `<text x="${x.toFixed(1)}" y="${y}" font-size="10" text-anchor="${hour === span ? "end" : "middle"}" fill="#3e5360">${svgEscape(formatTime(hour))}</text>`;
  }).join("");
}

export function buildGateGanttSvg(input, selectedHour = 0, options = {}) {
  const schedule = buildGateSchedule(input);
  const hours = schedule.hours.length - 1;
  const markerHour = clamp(Math.round(finiteNumber(selectedHour, 0)), 0, hours);
  const hourFilter = GANTT_HOUR_FILTERS.includes(options.hourFilter) ? options.hourFilter : "all";
  const gateFilter = GANTT_GATE_FILTERS.includes(options.gateFilter) ? options.gateFilter : "all";
  const labelsForChart = gateDisplayLabels(input, options.redacted === true);
  const width = 720;
  const rowHeight = 28;
  const labelWidth = 88;
  const top = 34;
  const plotWidth = width - labelWidth - 16;
  const allRows = [
    ["issuer", labelsForChart.issuer, (hour) => schedule.hours[hour].issuerOpen, "#2f9e6b", false],
    ["bank", labelsForChart.bank, (hour) => schedule.hours[hour].bankOpen, "#2f9e6b", false],
    ["payout", labelsForChart.payout, (hour) => schedule.hours[hour].payoutOpen, "#2f9e6b", false],
    ["fx", labelsForChart.fx, (hour) => schedule.hours[hour].fxWeekday, "#3d7ea6", true]
  ];
  const rows = gateFilter === "all" ? allRows : allRows.filter((row) => row[0] === gateFilter);
  const height = top + rows.length * rowHeight + 32;
  const hourWidth = plotWidth / hours;
  const firstPayout = nextPayoutTime(schedule.scenario, 0);
  const queueTimeline = hourFilter === "queued" ? runSimulation(input).timeline : null;
  const visibleHours = new Set([markerHour]);
  for (let hour = 0; hour < hours; hour += 1) {
    if (ganttHourMatchesFilter(schedule.hours[hour], hourFilter, queueTimeline ? queueTimeline[hour] : null, markerHour)) {
      visibleHours.add(hour);
    }
  }
  let cells = "";
  rows.forEach((row, rowIndex) => {
    const y = top + rowIndex * rowHeight;
    for (let hour = 0; hour < hours; hour += 1) {
      if (!visibleHours.has(hour)) continue;
      const open = row[2](hour);
      const x = labelWidth + hour * hourWidth;
      cells += `<rect x="${x.toFixed(2)}" y="${y + 5}" width="${Math.max(0.4, hourWidth).toFixed(2)}" height="${rowHeight - 10}" fill="${ganttCellFill(open, row[3], "wg-gantt", row[4])}" />`;
    }
  });
  const markerX = labelWidth + (markerHour / hours) * plotWidth;
  const labels = rows.map((row, index) => `<text x="8" y="${top + index * rowHeight + 18}" font-size="12" fill="#17324a">${svgEscape(row[1])}</text>`).join("");
  const ticks = svgTimeAxis(hours, (hour) => labelWidth + (hour / hours) * plotWidth, height - 8);
  const selectedLabel = `<text x="${width - 8}" y="14" font-size="11" text-anchor="end" fill="#17324a">Selected ${svgEscape(formatTime(markerHour))}</text>`;
  const payoutX = firstPayout === null || firstPayout > hours ? null : labelWidth + (firstPayout / hours) * plotWidth;
  const payoutMark = payoutX === null ? "" :
    `<line x1="${payoutX.toFixed(2)}" y1="${top}" x2="${payoutX.toFixed(2)}" y2="${top + rows.length * rowHeight}" stroke="#2f9e6b" stroke-width="2" stroke-dasharray="4 3" />` +
    `<text x="${Math.min(width - 80, Math.max(labelWidth, payoutX + 6)).toFixed(1)}" y="${top - 4}" font-size="10" fill="#1f6b49">First payout ${svgEscape(formatTime(firstPayout))}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${hours}-hour gate Gantt for issuer, bank, payout and FX. Solid fill is open or weekday depth. Hatched fill is closed or weekend thinning. Current hour is the solid vertical marker. First payout window is the dashed marker. A table follows.">` +
    ganttPatternDefs("wg-gantt") +
    `<rect width="${width}" height="${height}" fill="#f7fafb"/>` +
    `<text x="8" y="14" font-size="10" fill="#3e5360">Solid open or weekday. Hatched closed or weekend.</text>` +
    selectedLabel + labels + cells + payoutMark +
    `<line x1="${markerX.toFixed(2)}" y1="${top}" x2="${markerX.toFixed(2)}" y2="${top + rows.length * rowHeight}" stroke="#17324a" stroke-width="2" />` +
    ticks +
    "</svg>";
}

/** Gate open/closed for the modeled hours drawn on the Gantt chart. */
export function ganttToCSV(input) {
  const schedule = buildGateSchedule(input);
  const headers = ["hour", "time_label", "issuer", "bank", "payout", "fx"];
  const rows = [];
  for (let hour = 0; hour < schedule.hours.length - 1; hour += 1) {
    const point = schedule.hours[hour];
    rows.push([
      point.hour,
      point.timeLabel,
      point.issuerOpen ? "open" : "closed",
      point.bankOpen ? "open" : "closed",
      point.payoutOpen ? "open" : "closed",
      point.fxWeekday ? "weekday" : "weekend"
    ]);
  }
  return csvTable([headers, ...rows]);
}

function ganttGateStateLabel(open, fx = false) {
  if (fx) return open ? "Weekday depth" : "Weekend thinned";
  return open ? "Open" : "Closed";
}

/** Markdown table for one Gantt hour. Synthetic calendar, not a live queue. */
export function selectedGanttHourToMarkdown(input, selectedHour = 0) {
  const schedule = buildGateSchedule(input);
  const hour = clamp(Math.round(finiteNumber(selectedHour, 0)), 0, schedule.hours.length - 1);
  const point = schedule.hours[hour];
  return [
    "# Weekend Gap selected hour",
    "",
    "Synthetic educational calendar. Not a live bank or payout queue.",
    "",
    "Hour: " + point.timeLabel + " (hour " + point.hour + ")",
    "",
    "| Gate | State |",
    "| --- | --- |",
    "| Issuer | " + ganttGateStateLabel(point.issuerOpen) + " |",
    "| Bank | " + ganttGateStateLabel(point.bankOpen) + " |",
    "| Payout | " + ganttGateStateLabel(point.payoutOpen) + " |",
    "| FX | " + ganttGateStateLabel(point.fxWeekday, true) + " |",
    ""
  ].join("\n");
}

/** One-line remaining reserve and queued AUD at the selected Gantt hour. Synthetic snapshot, not live. */
export function remainingReserveAtHourToMarkdown(input, selectedHour = 0) {
  const result = runSimulation(input);
  const hour = clamp(Math.round(finiteNumber(selectedHour, 0)), 0, result.timeline.length - 1);
  const point = result.timeline[hour];
  return "Remaining reserve: " + point.reserveRemainingAud + " AUD. Queued AUD: " + point.queuedAud + ". Hour: " + point.timeLabel + " (hour " + point.hour + "). Synthetic educational snapshot, not live market data.";
}

/** Markdown for the peak-queue checkpoint. Synthetic snapshot, not a live queue. */
export function peakQueueHourToMarkdown(input) {
  const result = runSimulation(input);
  const queuedAud = result.summary.peakQueuedAud;
  if (!(queuedAud > 0)) {
    return [
      "# Weekend Gap peak queue hour",
      "",
      "Synthetic educational snapshot. Not a live bank or payout queue.",
      "",
      "No queue in 72h",
      ""
    ].join("\n");
  }
  const hour = result.summary.peakQueueHour;
  const schedule = buildGateSchedule(result.scenario);
  const point = schedule.hours[hour];
  const queued = result.timeline[hour].queuedAud;
  return [
    "# Weekend Gap peak queue hour",
    "",
    "Synthetic educational snapshot. Not a live bank or payout queue.",
    "",
    "Hour: " + point.timeLabel + " (hour " + point.hour + ")",
    "Queued AUD: " + queued,
    "",
    "| Gate | State |",
    "| --- | --- |",
    "| Issuer | " + ganttGateStateLabel(point.issuerOpen) + " |",
    "| Bank | " + ganttGateStateLabel(point.bankOpen) + " |",
    "| Payout | " + ganttGateStateLabel(point.payoutOpen) + " |",
    "| FX | " + ganttGateStateLabel(point.fxWeekday, true) + " |",
    ""
  ].join("\n");
}

/** Two-line selected Gantt hour versus peak-queue hour. Not a forecast. */
export function selectedVersusPeakHourToMarkdown(input, selectedHour = 0) {
  const result = runSimulation(input);
  const hour = clamp(Math.round(finiteNumber(selectedHour, 0)), 0, result.timeline.length - 1);
  const selected = result.timeline[hour];
  const selectedLine = "Selected Gantt hour: " + selected.timeLabel + " (hour " + selected.hour + ").";
  const peakLine = result.summary.peakQueuedAud > 0
    ? "Peak-queue hour: " + formatTime(result.summary.peakQueueHour) + " (hour " + result.summary.peakQueueHour + "). Not a forecast."
    : "Peak-queue hour: none. Not a forecast.";
  return selectedLine + "\n" + peakLine;
}

/** One-line next-payout hour label. Honest empty when none exists. */
export function nextPayoutHourToMarkdown(input, selectedHour = 0) {
  const result = runSimulation(input);
  const hour = clamp(Math.round(finiteNumber(selectedHour, 0)), 0, result.timeline.length - 1);
  const nextHour = result.timeline[hour].nextPayoutHour;
  if (nextHour === null) {
    return "Next payout hour: none. Synthetic educational label, not a live payout time.";
  }
  return "Next payout hour: " + formatTime(nextHour) + " (hour " + nextHour + "). Synthetic educational label, not a live payout time.";
}

/** Markdown list of hours with closed gates. Local drawing, not a bank feed. */
export function closedGanttHoursToMarkdown(input) {
  const schedule = buildGateSchedule(input);
  const rows = [];
  for (let hour = 0; hour < schedule.hours.length - 1; hour += 1) {
    const point = schedule.hours[hour];
    const closed = [];
    if (!point.issuerOpen) closed.push("Issuer");
    if (!point.bankOpen) closed.push("Bank");
    if (!point.payoutOpen) closed.push("Payout");
    if (!point.fxWeekday) closed.push("FX");
    if (closed.length === 0) continue;
    rows.push("| " + point.timeLabel + " (hour " + point.hour + ") | " + closed.join(", ") + " |");
  }
  return [
    "# Weekend Gap closed hours",
    "",
    "Local drawing of modeled gate hours. Not a bank feed.",
    "",
    "| Hour | Closed gates |",
    "| --- | --- |",
    ...rows,
    ""
  ].join("\n");
}

/** Markdown of FX weekday versus weekend hours. Local drawing, not a bank feed. */
export function fxGanttHoursToMarkdown(input) {
  const schedule = buildGateSchedule(input);
  const rows = [];
  for (let hour = 0; hour < schedule.hours.length - 1; hour += 1) {
    const point = schedule.hours[hour];
    rows.push("| " + point.timeLabel + " (hour " + point.hour + ") | " + ganttGateStateLabel(point.fxWeekday, true) + " |");
  }
  return [
    "# Weekend Gap FX hours",
    "",
    "Local drawing of modeled FX hours. Not a bank feed.",
    "",
    "| Hour | FX |",
    "| --- | --- |",
    ...rows,
    ""
  ].join("\n");
}

/** Compact count of weekend FX open versus closed hours. Counts of hours, not a bank calendar. */
export function weekendFxHourCountsToMarkdown(input) {
  const schedule = buildGateSchedule(input);
  let open = 0;
  let closed = 0;
  for (let hour = 0; hour < schedule.hours.length - 1; hour += 1) {
    const point = schedule.hours[hour];
    if (!ganttHourIsWeekend(point)) continue;
    if (point.fxWeekday) open += 1;
    else closed += 1;
  }
  return "Weekend FX hours: " + open + " open, " + closed + " closed. Counts of modeled hours, not a bank calendar.";
}

/** One-line first closed FX hour label. Honest empty when none exists. Counts of modeled hours, not a bank calendar. */
export function firstClosedFxHourToMarkdown(input) {
  const hour = firstClosedFxGanttHour(input);
  if (hour === null) {
    return "First closed FX hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First closed FX hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line first closed bank hour label. Honest empty when none exists. Distinct from first-closed-FX copy. */
export function firstClosedBankHourToMarkdown(input) {
  const hour = firstClosedGanttHour(input);
  if (hour === null) {
    return "First closed bank hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First closed bank hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line first closed issuer hour label. Honest empty when none exists. Distinct from first-closed-FX and first-closed-bank copy. */
export function firstClosedIssuerHourToMarkdown(input) {
  const hour = firstClosedIssuerGanttHour(input);
  if (hour === null) {
    return "First closed issuer hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First closed issuer hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line first closed payout hour label. Honest empty when none exists. Distinct from first-closed-FX, first-closed-bank and first-closed-issuer copy. */
export function firstClosedPayoutHourToMarkdown(input) {
  const hour = firstClosedPayoutGanttHour(input);
  if (hour === null) {
    return "First closed payout hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First closed payout hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line first open payout hour label. Honest empty when none exists. Distinct from first-closed-payout copy. */
export function firstOpenPayoutHourToMarkdown(input) {
  const hour = firstOpenPayoutGanttHour(input);
  if (hour === null) {
    return "First open payout hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First open payout hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line first open FX hour label. Honest empty when none exists. Distinct from first-open-payout and first-closed-FX copy. */
export function firstOpenFxHourToMarkdown(input) {
  const hour = firstOpenFxGanttHour(input);
  if (hour === null) {
    return "First open FX hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First open FX hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line first open bank hour label. Honest empty when none exists. Distinct from first-open-FX copy. */
export function firstOpenBankHourToMarkdown(input) {
  const hour = firstOpenBankGanttHour(input);
  if (hour === null) {
    return "First open bank hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First open bank hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line first open issuer hour label. Honest empty when none exists. Distinct from first-open-bank and first-closed-issuer copy. */
export function firstOpenIssuerHourToMarkdown(input) {
  const hour = firstOpenIssuerGanttHour(input);
  if (hour === null) {
    return "First open issuer hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "First open issuer hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line last open issuer hour label. Honest empty when none exists. Distinct from first-open-issuer copy. */
export function lastOpenIssuerHourToMarkdown(input) {
  const hour = lastOpenIssuerGanttHour(input);
  if (hour === null) {
    return "Last open issuer hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "Last open issuer hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line last open bank hour label. Honest empty when none exists. Distinct from last-closed-bank copy and last-open-issuer copy. */
export function lastOpenBankHourToMarkdown(input) {
  const hour = lastOpenBankGanttHour(input);
  if (hour === null) {
    return "Last open bank hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "Last open bank hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line last open payout hour label. Honest empty when none exists. Distinct from last-open-bank, last-open-issuer and first-open-payout copy. */
export function lastOpenPayoutHourToMarkdown(input) {
  const hour = lastOpenPayoutGanttHour(input);
  if (hour === null) {
    return "Last open payout hour: none. Counts of modeled hours, not a payout calendar.";
  }
  return "Last open payout hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a payout calendar.";
}

/** One-line last open FX hour label. Honest empty when none exists. Distinct from last-open-bank, last-open-payout and first-open-FX copy. */
export function lastOpenFxHourToMarkdown(input) {
  const hour = lastOpenFxGanttHour(input);
  if (hour === null) {
    return "Last open FX hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "Last open FX hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line last closed issuer hour label. Honest empty when none exists. Distinct from last-open-issuer and first-closed-issuer copy. */
export function lastClosedIssuerHourToMarkdown(input) {
  const hour = lastClosedIssuerGanttHour(input);
  if (hour === null) {
    return "Last closed issuer hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "Last closed issuer hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line last closed bank hour label. Honest empty when none exists. Distinct from last-closed-issuer copy. */
export function lastClosedBankHourToMarkdown(input) {
  const hour = lastClosedBankGanttHour(input);
  if (hour === null) {
    return "Last closed bank hour: none. Counts of modeled hours, not a bank calendar.";
  }
  return "Last closed bank hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a bank calendar.";
}

/** One-line last closed FX hour label. Honest empty when none exists. Distinct from last-open-FX, last-open-payout and first-closed-FX copy. */
export function lastClosedFxHourToMarkdown(input) {
  const hour = lastClosedFxGanttHour(input);
  if (hour === null) {
    return "Last closed FX hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "Last closed FX hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line last closed payout hour label. Honest empty when none exists. Distinct from last-closed-FX, last-closed-bank, last-closed-issuer and last-open-payout copy. */
export function lastClosedPayoutHourToMarkdown(input) {
  const hour = lastClosedPayoutGanttHour(input);
  if (hour === null) {
    return "Last closed payout hour: none. Counts of modeled hours, not a payout calendar.";
  }
  return "Last closed payout hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not a payout calendar.";
}

/** One-line last weekend-FX-closed hour label. Honest empty when none exists. Distinct from last-closed-FX, last-closed-payout, last-closed-bank and last-closed-issuer copy. */
export function lastWeekendFxClosedHourToMarkdown(input) {
  const hour = lastWeekendFxClosedGanttHour(input);
  if (hour === null) {
    return "Last weekend-FX-closed hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "Last weekend-FX-closed hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line last weekday-FX-closed hour label. Honest empty when none exists. Distinct from last-weekend-FX-closed, last-closed-FX and last-closed-payout copy. */
export function lastWeekdayFxClosedHourToMarkdown(input) {
  const hour = lastWeekdayFxClosedGanttHour(input);
  if (hour === null) {
    return "Last weekday-FX-closed hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "Last weekday-FX-closed hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line last weekend-FX-open hour label. Honest empty when none exists. Distinct from last-weekday-FX-closed, last-weekend-FX-closed and last-closed-FX copy. */
export function lastWeekendFxOpenHourToMarkdown(input) {
  const hour = lastWeekendFxOpenGanttHour(input);
  if (hour === null) {
    return "Last weekend-FX-open hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "Last weekend-FX-open hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line last weekday-FX-open hour label. Honest empty when none exists. Distinct from last-weekend-FX-open, last-weekday-FX-closed and last-weekend-FX-closed copy. */
export function lastWeekdayFxOpenHourToMarkdown(input) {
  const hour = lastWeekdayFxOpenGanttHour(input);
  if (hour === null) {
    return "Last weekday-FX-open hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "Last weekday-FX-open hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line first weekday-FX-open hour label. Honest empty when none exists. Distinct from last-weekday-FX-open, last-weekend-FX-open and last-weekday-FX-closed copy. */
export function firstWeekdayFxOpenHourToMarkdown(input) {
  const hour = firstWeekdayFxOpenGanttHour(input);
  if (hour === null) {
    return "First weekday-FX-open hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "First weekday-FX-open hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line first weekday-FX-closed hour label. Honest empty when none exists. Distinct from last-weekday-FX-closed, first-weekday-FX-open, last-weekday-FX-open and last-weekend-FX-closed copy. */
export function firstWeekdayFxClosedHourToMarkdown(input) {
  const hour = firstWeekdayFxClosedGanttHour(input);
  if (hour === null) {
    return "First weekday-FX-closed hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "First weekday-FX-closed hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line first weekend-FX-open hour label. Honest empty when none exists. Distinct from first-weekday-FX-closed, first-weekday-FX-open, last-weekday-FX-open, last-weekend-FX-open, last-weekday-FX-closed, last-weekend-FX-closed and last-closed-FX copy. */
export function firstWeekendFxOpenHourToMarkdown(input) {
  const hour = firstWeekendFxOpenGanttHour(input);
  if (hour === null) {
    return "First weekend-FX-open hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "First weekend-FX-open hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** One-line first weekend-FX-closed hour label. Honest empty when none exists. Distinct from first-weekend-FX-open, last-weekend-FX-closed, last-weekday-FX-closed, first-weekday-FX-closed, first-weekday-FX-open and last-closed-FX copy. */
export function firstWeekendFxClosedHourToMarkdown(input) {
  const hour = firstWeekendFxClosedGanttHour(input);
  if (hour === null) {
    return "First weekend-FX-closed hour: none. Counts of modeled hours, not an FX calendar.";
  }
  return "First weekend-FX-closed hour: " + formatTime(hour) + " (hour " + hour + "). Counts of modeled hours, not an FX calendar.";
}

/** Markdown for arrival-hour cohorts. Remaining is unfinished after the horizon. Not a forecast. */
export function arrivalCohortsToMarkdown(input) {
  const result = runSimulation(input);
  const cohorts = [];
  let front = 0;
  for (let hour = 0; hour < result.timeline.length - 1; hour += 1) {
    const point = result.timeline[hour + 1];
    cohorts.push({ hour, arrived: point.demandThisHour, remaining: point.demandThisHour });
    let available = point.settledThisHour;
    while (available > 0 && front < cohorts.length) {
      const cohort = cohorts[front];
      const amount = Math.min(available, cohort.remaining);
      cohort.remaining = Math.max(0, cohort.remaining - amount);
      available = Math.max(0, available - amount);
      if (cohort.remaining === 0) front += 1;
      else break;
    }
  }
  const rows = cohorts.map((cohort) =>
    "| " + formatTime(cohort.hour) + " (hour " + cohort.hour + ") | " + cohort.arrived + " | " + cohort.remaining + " |"
  );
  return [
    "# Weekend Gap arrival cohorts",
    "",
    "Synthetic educational ledger. Not a forecast.",
    "",
    "| Cohort window | Arrivals AUD | Remaining AUD |",
    "| --- | --- | --- |",
    ...rows,
    ""
  ].join("\n");
}

/** Hourly current versus baseline gate state. Observation only, not a ranking. */
export function compareGateSchedules(baselineInput, currentInput) {
  const baseline = buildGateSchedule(baselineInput);
  const current = buildGateSchedule(currentInput);
  const span = Math.max(baseline.hours.length, current.hours.length) - 1;
  const hours = [];
  for (let hour = 0; hour <= span; hour += 1) {
    const before = hour < baseline.hours.length ? baseline.hours[hour] : null;
    const after = hour < current.hours.length ? current.hours[hour] : null;
    const differs = !before || !after || before.issuerOpen !== after.issuerOpen
      || before.bankOpen !== after.bankOpen
      || before.payoutOpen !== after.payoutOpen
      || before.fxWeekday !== after.fxWeekday;
    const side = (point) => point === null ? null : Object.freeze({
      issuerOpen: point.issuerOpen,
      bankOpen: point.bankOpen,
      payoutOpen: point.payoutOpen,
      fxWeekday: point.fxWeekday
    });
    hours.push(Object.freeze({
      hour,
      timeLabel: (after ?? before).timeLabel,
      differs,
      current: side(after),
      baseline: side(before)
    }));
  }
  return Object.freeze({
    hours: Object.freeze(hours),
    differingHours: hours.filter((row) => row.differs).length
  });
}

/** Paired-row Gantt: current above baseline for each gate. */
export function buildComparisonGanttSvg(baselineInput, currentInput, selectedHour = 0) {
  const currentSchedule = buildGateSchedule(currentInput);
  const baselineSchedule = buildGateSchedule(baselineInput);
  const hours = Math.max(currentSchedule.hours.length, baselineSchedule.hours.length) - 1;
  const markerHour = clamp(Math.round(finiteNumber(selectedHour, 0)), 0, hours);
  const width = 720;
  const rowHeight = 24;
  const labelWidth = 132;
  const top = 28;
  const plotWidth = width - labelWidth - 16;
  const hourWidth = plotWidth / hours;
  const pairs = [
    ["Issuer current", currentSchedule, (point) => point.issuerOpen, "#2f9e6b", false],
    ["Issuer baseline", baselineSchedule, (point) => point.issuerOpen, "#2f9e6b", false],
    ["Bank current", currentSchedule, (point) => point.bankOpen, "#2f9e6b", false],
    ["Bank baseline", baselineSchedule, (point) => point.bankOpen, "#2f9e6b", false],
    ["Payout current", currentSchedule, (point) => point.payoutOpen, "#2f9e6b", false],
    ["Payout baseline", baselineSchedule, (point) => point.payoutOpen, "#2f9e6b", false],
    ["FX current", currentSchedule, (point) => point.fxWeekday, "#3d7ea6", true],
    ["FX baseline", baselineSchedule, (point) => point.fxWeekday, "#3d7ea6", true]
  ];
  const height = top + pairs.length * rowHeight + 32;
  let cells = "";
  const span = Math.max(currentSchedule.hours.length, baselineSchedule.hours.length) - 1;
  const labels = pairs.map((row, rowIndex) => {
    const y = top + rowIndex * rowHeight;
    for (let hour = 0; hour < span; hour += 1) {
      if (hour >= row[1].hours.length - 1) continue;
      const open = row[2](row[1].hours[hour]);
      const x = labelWidth + hour * hourWidth;
      cells += `<rect x="${x.toFixed(2)}" y="${y + 4}" width="${Math.max(0.4, hourWidth).toFixed(2)}" height="${rowHeight - 8}" fill="${ganttCellFill(open, row[3], "wg-compare", row[4])}" />`;
    }
    return `<text x="8" y="${y + 16}" font-size="11" fill="#17324a">${svgEscape(row[0])}</text>`;
  }).join("");
  const markerX = labelWidth + (markerHour / span) * plotWidth;
  const ticks = svgTimeAxis(span, (hour) => labelWidth + (hour / span) * plotWidth, height - 8);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Two-row gate Gantt comparing current and baseline issuer, bank, payout and FX hours. Solid fill is open or weekday depth. Hatched fill is closed or weekend thinning. A table follows.">` +
    ganttPatternDefs("wg-compare") +
    `<rect width="${width}" height="${height}" fill="#f7fafb"/>` +
    `<text x="8" y="16" font-size="12" fill="#17324a">Current versus baseline, paired rows. Solid open, hatched closed.</text>` +
    labels + cells +
    `<line x1="${markerX.toFixed(2)}" y1="${top}" x2="${markerX.toFixed(2)}" y2="${top + pairs.length * rowHeight}" stroke="#17324a" stroke-width="2" />` +
    ticks +
    "</svg>";
}

/** Printable SVG of queued AUD versus hour, with optional baseline and playhead. */
export function buildQueueChartSvg(currentInput, baselineInput = currentInput, selectedHour = 0) {
  const comparison = compareScenarios(baselineInput, currentInput);
  const current = comparison.candidate.timeline;
  const baseline = comparison.baseline.timeline;
  const width = 720;
  const height = 220;
  const left = 56;
  const top = 18;
  const plotWidth = width - 72;
  const plotHeight = height - 50;
  const maximum = Math.max(1, ...current.map((point) => point.queuedAud), ...baseline.map((point) => point.queuedAud));
  const span = Math.max(current.length, baseline.length) - 1;
  const markerHour = clamp(Math.round(finiteNumber(selectedHour, 0)), 0, span);
  const xAt = (hour) => left + (hour / span) * plotWidth;
  const yAt = (value) => top + plotHeight - (value / maximum) * plotHeight;
  const pathFor = (points) => points.map((point, index) => `${index ? "L" : "M"}${xAt(point.hour).toFixed(2)} ${yAt(point.queuedAud).toFixed(2)}`).join(" ");
  const ticks = svgTimeAxis(span, xAt, height - 8);
  const yLabels = [0, 0.5, 1].map((share) => {
    const value = maximum * share;
    const y = yAt(value);
    return `<text x="8" y="${(y + 4).toFixed(1)}" font-size="10" fill="#3e5360">${svgEscape((value / 1000000).toFixed(value >= 10000000 ? 0 : 1) + "m")}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Printable queued AUD versus hour. The vertical line is the selected hour. A data table follows.">` +
    `<rect width="${width}" height="${height}" fill="#f7fafb"/>` +
    yLabels +
    `<path d="${pathFor(baseline)}" fill="none" stroke="#7f93b8" stroke-width="2" stroke-dasharray="6 4" />` +
    `<path d="${pathFor(current)}" fill="none" stroke="#b57914" stroke-width="2.5" />` +
    `<line x1="${xAt(markerHour).toFixed(2)}" y1="${top}" x2="${xAt(markerHour).toFixed(2)}" y2="${top + plotHeight}" stroke="#17324a" stroke-width="1.5" />` +
    ticks +
    "</svg>";
}

/** Horizontal bars for one-factor sensitivity cases. Table remains the text equivalent. */
export function buildSensitivityBarsSvg(rows, metric = "totalSettledAud") {
  if (metric !== "totalSettledAud" && metric !== "peakQueuedAud") {
    throw new RangeError("Choose settled total or peak queue.");
  }
  if (!Array.isArray(rows) || rows.length === 0) return "";
  const width = 720;
  const rowHeight = 28;
  const left = 70;
  const top = 24;
  const plotWidth = width - left - 140;
  const height = top + rows.length * rowHeight + 16;
  const values = rows.map((row) => row.summary[metric]);
  const maximum = Math.max(1, ...values);
  const bars = rows.map((row, index) => {
    const value = row.summary[metric];
    const y = top + index * rowHeight;
    const barWidth = (value / maximum) * plotWidth;
    const label = `${Math.round(row.multiplier * 100)}%`;
    const amount = value.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
    return `<text x="8" y="${y + 16}" font-size="12" fill="#17324a">${label}</text>` +
      `<rect x="${left}" y="${y + 6}" width="${Math.max(0.5, barWidth).toFixed(2)}" height="16" fill="${metric === "peakQueuedAud" ? "#c9a227" : "#2f9e6b"}" />` +
      `<text x="${(left + Math.max(8, barWidth) + 8).toFixed(1)}" y="${y + 18}" font-size="11" fill="#3e5360">${svgEscape(amount)}</text>`;
  }).join("");
  const title = metric === "peakQueuedAud" ? "Peak queue" : "Settled total";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${title} for five sensitivity cases. A table follows.">` +
    `<rect width="${width}" height="${height}" fill="#f7fafb"/>` +
    `<text x="8" y="16" font-size="12" fill="#17324a">${title}</text>` +
    bars +
    "</svg>";
}

/** Compare two or three canonical scenarios. Observation only, not a ranking. */
export function compareSavedExperiments(scenarios) {
  if (!Array.isArray(scenarios) || scenarios.length < 2 || scenarios.length > 3) {
    throw new RangeError("Compare two or three saved experiments.");
  }
  return Object.freeze(scenarios.map((input) => {
    const result = runSimulation(input);
    return Object.freeze({
      name: result.scenario.name,
      peakQueuedAud: result.summary.peakQueuedAud,
      finalQueuedAud: result.summary.finalQueuedAud,
      totalSettledAud: result.summary.totalSettledAud,
      hoursToFirstSettlement: result.summary.hoursToFirstSettlement
    });
  }));
}


export const WEEKEND_REVIEW_TOOLS=Object.freeze([
 {id:'days',title:'Queue exposure by day'},
 {id:'cohorts',title:'Arrival-cohort waiting ledger'},
 {id:'deadlines',title:'Settlement checkpoints'},
 {id:'closures',title:'Complete-chain closure spells'},
 {id:'overlap',title:'Operating-window overlap'},
 {id:'reserve',title:'Reserve needed by service target'},
 {id:'throughput',title:'Joint-throughput ladder'},
 {id:'holidays',title:'Holiday assumption comparison'},
 {id:'reserve-hours',title:'Hourly effect of extra reserve'},
// WG_REVIEW_TOOLS
]);
function validateWeekendReviewScenario(raw){
 const fields=Object.keys(DEFAULT_SCENARIO);
 const extras=['calendarOverrides','fundingTranches'];
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!fields.every(field=>Object.hasOwn(raw,field)&&typeof raw[field]===typeof DEFAULT_SCENARIO[field]))throw new TypeError('Review requires a complete scenario with the declared field types.');
 for(const key of Object.keys(raw))if(!fields.includes(key)&&!extras.includes(key))throw new TypeError('Review requires a complete scenario with the declared field types.');
 for(const key of extras)if(raw[key]!==undefined&&!Array.isArray(raw[key]))throw new TypeError('Review requires a complete scenario with the declared field types.');
 if(Object.keys(raw).length>fields.length+extras.length)throw new TypeError('Review requires a complete scenario with the declared field types.');
 const cleaned=sanitizeScenario(raw);if(cleaned.errors.length)throw new TypeError(cleaned.errors.join(' '));return cleaned.scenario;
}
export function analyzeWeekendReview(rawScenario,tool){
 const scenario=validateWeekendReviewScenario(rawScenario);const selected=WEEKEND_REVIEW_TOOLS.find(entry=>entry.id===tool);if(!selected)throw new TypeError('Unknown weekend review.');
 const hours=scenarioHours(scenario);
 const result=runSimulation(scenario);const report=(columns,rows,note)=>({tool,title:selected.title,currency:'AUD',columns,rows,note});
 switch(tool){
 case 'days':{

 const days=new Map();for(let hour=0;hour<hours;hour++){const name=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][dayAndHourAt(hour).dayIndex];if(!days.has(name))days.set(name,[name,0,0,0,0,0]);const row=days.get(name),point=result.timeline[hour+1];row[1]++;row[2]+=point.demandThisHour;row[3]+=point.settledThisHour;row[4]+=point.queuedAud;row[5]=Math.max(row[5],point.queuedAud);}
 return report(['Day','Modeled hours','Demand arrived AUD','Settled AUD','Queue AUD-hours','Peak end-hour queue AUD'],[...days.values()],'Queue AUD-hours sums the queue after each hourly step, multiplied by one hour. Friday and Monday are partial days. It measures modeled backlog exposure, not a charge or real customer waiting time.');

 }
 case 'cohorts':{

 const cohorts=[];let front=0;for(let hour=0;hour<hours;hour++){const point=result.timeline[hour+1];cohorts.push({hour,arrived:point.demandThisHour,remaining:point.demandThisHour,settled:0,wait:0});let available=point.settledThisHour;while(available>0&&front<cohorts.length){const cohort=cohorts[front],amount=Math.min(available,cohort.remaining);cohort.remaining=Math.max(0,cohort.remaining-amount);available=Math.max(0,available-amount);cohort.settled+=amount;cohort.wait+=amount*(hour-cohort.hour);if(cohort.remaining===0)front++;else break;}}
 return report(['Arrival hour','Arrived AUD','Settled by hour '+hours+' AUD','Remaining AUD','Mean completed wait hours','Unfinished wait AUD-hours'],cohorts.map(c=>[c.hour,c.arrived,c.settled,c.remaining,c.settled>0?c.wait/c.settled:null,c.remaining*(hours-c.hour)]),'Analytical FIFO attribution only: the core model has no customer priority. Same-step settlement has zero completed wait. Remaining amounts accumulate wait through hour '+hours+' and have no assumed later payout. Means exclude unfinished amounts.');

 }
 case 'deadlines':{

 const marks=[12,24,36,48,60,72].filter(mark=>mark<=hours);if(marks[marks.length-1]!==hours)marks.push(hours);
 return report(['Checkpoint hour','Arrived AUD','Settled AUD','Queued AUD','Settled / arrived %','Settled / total demand %'],marks.map(hour=>{const p=result.timeline[hour];return[hour,p.demandArrivedAud,p.settledAud,p.queuedAud,p.demandArrivedAud>0?p.settledAud/p.demandArrivedAud*100:null,scenario.redemptionDemandAud>0?p.settledAud/scenario.redemptionDemandAud*100:null];}),'Checkpoints every 12 hours within the horizon plus the final checkpoint. The total-demand denominator includes future arrivals, while arrived demand includes only arrivals by that checkpoint. Blank percentage means zero demand, not a promised service level.');

 }
 case 'closures':{

 const rows=[];let start=null;for(let hour=0;hour<=hours;hour++){const status=hour<hours?getOperationalStatus(scenario,hour):null;const closed=status&&!(status.issuerOpen&&status.bankOpen&&status.payoutOpen);if(closed&&start===null)start=hour;if(!closed&&start!==null){const arrived=result.timeline.slice(start+1,hour+1).reduce((sum,p)=>sum+p.demandThisHour,0);rows.push([start,hour,hour-start,result.timeline[start].queuedAud,arrived,result.timeline[hour].queuedAud]);start=null;}}
 return report(['Start hour inclusive','End hour exclusive','Consecutive closed hours','Queue at start AUD','Arrivals during closure AUD','Queue at end AUD'],rows,'A closure means at least one issuer, bank or payout window is closed. Zero reserve and zero throughput are separate constraints. Spells end at the '+hours+'-hour horizon; no reopening beyond that horizon is inferred.');

 }
 case 'overlap':{

 const counts={issuer:0,bank:0,payout:0};let common=0;for(let hour=0;hour<hours;hour++){const status=getOperationalStatus(scenario,hour);for(const gate of Object.keys(counts))if(status[gate+'Open'])counts[gate]++;if(status.issuerOpen&&status.bankOpen&&status.payoutOpen)common++;}
 return report(['Gate','Individually open hours','Complete-chain open hours','Open hours without complete chain'],Object.entries(counts).map(([gate,hours])=>[gate,hours,common,hours-common]),'Hours use operating windows and holidays only. Open hours do not establish available reserve, FX depth, throughput or demand. The lost overlap counts are per gate and must not be summed as unique closure hours.');

 }
 case 'reserve':{

 return report(['Target of total demand %','Target AUD','Status','Minimum starting reserve AUD','Change from current AUD','Maximum possible settlement AUD'],[25,50,75,100].map(target=>{const p=planReserve(scenario,target,hours);return[target,p.targetAud,p.status,p.minimumReserveAud,p.reserveChangeAud,p.maximumSettledAud];}),'Four targets at hour '+hours+' use the existing whole-cent reserve planner. All gates, throughput, demand timing and scheduled funding stay fixed. Unreachable means reserve alone cannot meet that target within nominal liquidity. Synthetic calculation only; no funding action or recommendation.');

 }
 case 'throughput':{

 const fields=['issuerThroughputAudPerHour','fxDepthAudPerHour','payoutThroughputAudPerHour'];const rows=[1,2,4,8].map(multiplier=>{const candidate={...scenario};for(const field of fields)candidate[field]=Math.min(1000000000,scenario[field]*multiplier);const r=runSimulation(candidate);return[multiplier,...fields.map(f=>candidate[f]),r.summary.totalSettledAud,r.summary.totalSettledAud-result.summary.totalSettledAud,r.summary.finalQueuedAud];});
 return report(['Multiplier','Issuer AUD/hour','FX AUD/hour before weekend factor','Payout AUD/hour','Settled by '+hours+' AUD','Extra settled AUD','Final queue AUD'],rows,'All three throughput assumptions scale together up to their 1 billion AUD/hour caps. Reserve and windows remain unchanged. Repeated settlements show a plateau only at these four tested points, not a global optimum. Zero rates remain zero.');

 }
 case 'holidays':{

 const rows=[];for(const saturdayHoliday of [false,true])for(const mondayHoliday of [false,true]){const r=runSimulation({...scenario,saturdayHoliday,mondayHoliday});rows.push([saturdayHoliday?'Yes':'No',mondayHoliday?'Yes':'No',r.summary.totalSettledAud,r.summary.totalSettledAud-result.summary.totalSettledAud,r.summary.finalQueuedAud]);}
 return report(['Saturday holiday','Monday holiday','Settled by '+hours+' AUD','Change from current AUD','Final queue AUD'],rows,'These four declared holiday combinations are synthetic, not a calendar lookup. Saturday is already closed in the current business-day model, so its flag may have no numerical effect. No actual holiday or service availability is verified.');

 }
 case 'reserve-hours':{

 const added=Math.min(scenario.nominalLiquidityAud-scenario.reserveCashAud,Math.max(.01,scenario.reserveCashAud*.1));const candidate=runSimulation({...scenario,reserveCashAud:scenario.reserveCashAud+added});
 return report(['Hour ending','Base settled this hour AUD','With extra reserve AUD','Extra settled this hour AUD','Extra cumulative settled AUD'],result.timeline.slice(1).map((point,i)=>{const other=candidate.timeline[i+1];return[point.hour,point.settledThisHour,other.settledThisHour,other.settledThisHour-point.settledThisHour,other.settledAud-point.settledAud];}),'A single counterfactual adds '+added+' AUD starting reserve (10% or one cent, capped at nominal liquidity). All other assumptions stay fixed, including any scheduled funding tranches. With fixed rates, extra starting reserve cannot reduce hourly settlement; the cumulative column tracks the added payout. No reserve is actually moved.');

 }
// WG_REVIEW_CASES
 default:throw new TypeError('Unavailable weekend review.');
 }
}

export function createWeekendReviewPacket(rawScenario, tool) {
  const scenario = validateWeekendReviewScenario(rawScenario);
  const packet = { format: 'weekend-review', version: 1, tool, scenario, inputJSON: JSON.stringify(scenario), review: analyzeWeekendReview(scenario, tool) };
  if (new TextEncoder().encode(JSON.stringify(packet)).length > 1048576) throw new TypeError('Review packet exceeds 1 MiB. Choose a narrower review.');
  return packet;
}

export function replayWeekendReviewPacket(candidate) {
  const fields = ['format', 'version', 'tool', 'scenario', 'inputJSON', 'review'];
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || Object.keys(candidate).length !== fields.length || !fields.every((field) => Object.hasOwn(candidate, field)) || candidate.format !== 'weekend-review' || candidate.version !== 1) throw new TypeError('Unsupported review packet.');
  const current = createWeekendReviewPacket(candidate.scenario, candidate.tool);
  if (candidate.inputJSON !== current.inputJSON) throw new TypeError('Review input snapshot changed. Run a new review.');
  const supplied = candidate.review, expected = current.review;
  if (!supplied || typeof supplied !== 'object' || Array.isArray(supplied) || Object.keys(supplied).length !== Object.keys(expected).length || !Object.keys(expected).every((field) => Object.hasOwn(supplied, field))) throw new TypeError('Review result fields changed.');
  for (const field of ['tool', 'title', 'currency', 'note']) if (supplied[field] !== expected[field]) throw new TypeError('Review result does not match the input snapshot.');
  if (!Array.isArray(supplied.columns) || supplied.columns.length !== expected.columns.length || expected.columns.some((value, index) => !Object.hasOwn(supplied.columns, index) || supplied.columns[index] !== value) || !Array.isArray(supplied.rows) || supplied.rows.length !== expected.rows.length || expected.rows.some((row, index) => !Object.hasOwn(supplied.rows, index) || !Array.isArray(supplied.rows[index]) || supplied.rows[index].length !== row.length || row.some((value, column) => !Object.hasOwn(supplied.rows[index], column) || supplied.rows[index][column] !== value))) throw new TypeError('Review result does not match the input snapshot.');
  return current;
}
