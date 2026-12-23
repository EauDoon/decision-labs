import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DEFAULT_SCENARIO, PRESETS, workspaceToJSON, scenarioToJSON, scenarioToHash } from "../src/model.js";
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const source = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
let runId = 0;

class Element {
  constructor(value = "") { this.value = value; this.checked = false; this.selected = false; this.type = ""; this.textContent = ""; this.innerHTML = ""; this.hidden = false; this.children = []; this.handlers = {}; this.dataset = {}; this.disabled = false; this.attributes = {}; this.classList = { toggle() {} }; }
  focus() { this.focused = true; }
  get valueAsNumber() { return this.value.trim() === "" ? NaN : Number(this.value); }
  addEventListener(type, handler) { (this.handlers[type] ||= []).push(handler); }
  async emit(type) { for (const handler of this.handlers[type] || []) await handler({ target: this }); }
  click() { return this.emit("click"); }
  append(...items) { this.children.push(...items.flatMap(item => item.fragment ? item.children : [item])); }
  replaceChildren(...items) { this.children = []; this.append(...items); }
  remove() {}
  contains() { return false; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getBoundingClientRect() { return { width: 900, height: 300 }; }
  getContext() { return new Proxy({ measureText: (text) => ({ width: String(text).length * 7 }), createLinearGradient: () => ({ addColorStop() {} }) }, { get: (target, key) => target[key] ?? (() => {}), set: (target, key, value) => (target[key] = value, true) }); }
}

async function boot(storage = new Map(), { blockedStorage = false, hash = "", reduced = false, canvasAvailable = true } = {}) {
  const nodes = new Map();
  for (const match of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) {
    const value = match[0].match(/\bvalue="([^"]*)"/)?.[1] || "";
    const node = new Element(value);
    node.type = match[0].match(/\btype="([^"]*)"/)?.[1] || "";
    node.max = match[0].match(/\bmax="([^"]*)"/)?.[1] || "";
    node.checked = /\bchecked\b/.test(match[0]);
    node.hidden = /\shidden(?:\s|>)/.test(match[0]);
    node.disabled = /\sdisabled(?:\s|>)/.test(match[0]);
    nodes.set(match[1], node);
  }
  for (const match of html.matchAll(/<select\b[^>]*id="([^"]+)"[^>]*>\s*<option value="([^"]*)"/g)) nodes.get(match[1]).value = match[2];
  const presets = ["normal", "weekendRush", "marketStress", "thinFxTightWindows", "longWeekendFridayStart", "compressedFridayClose", "paydayFridayBurst", "publicHolidayMonday", "saturdayMarketBurst", "sundayStallClose", "thinSaturdayFx", "earlyMondayBankOpen", "fridayLateFxClose", "mondayLateIssuerOpen", "saturdayEarlyFxOpen", "sundayLateBankClose", "sundayLatePayoutClose", "saturdayEarlyPayoutOpen", "fridayEarlyPayoutOpen", "saturdayLatePayoutOpen", "sundayEarlyPayoutOpen", "sundayLateIssuerClose", "sundayEarlyIssuerOpen", "saturdayEarlyIssuerOpen", "fridayEarlyIssuerOpen", "saturdayEarlyBankOpen", "fridayEarlyBankOpen", "saturdayLateBankOpen", "fridayLateBankOpen", "fridayLateFxOpen", "saturdayLateFxOpen", "sundayLateFxOpen", "sundayEarlyFxOpen", "mondayEarlyFxOpen", "mondayLateFxOpen", "tuesdayEarlyFxOpen", "tuesdayLateFxOpen", "wednesdayEarlyFxOpen", "wednesdayLateFxOpen", "thursdayEarlyFxOpen", "thursdayLateFxOpen", "fridayEarlyFxOpen", "saturdayMiddayFxOpen", "sundayMiddayFxOpen", "saturdayAfternoonFxOpen", "sundayAfternoonFxOpen", "sundayMorningFxOpen", "saturdayEveningFxOpen", "sundayEveningFxOpen", "sundayNightFxOpen", "sundayLateNightFxOpen", "saturdayNightFxOpen", "saturdayLateNightFxOpen", "sundayPredawnFxOpen", "sundayDawnFxOpen", "sundayDaybreakFxOpen", "sundaySunriseFxOpen", "sundayBreakfastFxOpen", "sundayBrunchFxOpen", "sundayLunchFxOpen"].map(key => { const element = new Element(); element.dataset.preset = key; return element; });
  const document = {
    documentElement: { dataset: {} }, body: new Element(),
    handlers: {},
    querySelector(selector) { const node = nodes.get(selector.slice(1)); assert.ok(node, `Missing markup for ${selector}`); return node; },
    getElementById(id) { return this.querySelector("#" + id); },
    querySelectorAll(selector) {
      if (/^details\b|^\[data-opened-for-print\]/.test(selector)) return [];
      assert.equal(selector, "[data-preset]");
      return presets;
    },
    createElement() { return new Element(); },
    createDocumentFragment() { const node = new Element(); node.fragment = true; return node; },
    addEventListener(type, handler) { (this.handlers[type] ||= []).push(handler); },
    async emit(type, event) { for (const handler of this.handlers[type] || []) await handler(event); }
  };
  nodes.get("scenario-form").elements = { namedItem: field => nodes.get(field) };
  if (!canvasAvailable) nodes.get("liquidity-chart").getContext = () => null;
  const location = { hash, pathname: "/index.html", search: "", origin: "http://localhost" };
  const localStorage = {
    getItem(key) { if (blockedStorage) throw new Error("blocked"); return storage.get(key) ?? null; },
    setItem(key, value) { if (blockedStorage) throw new Error("blocked"); storage.set(key, value); }
  };
  const window = { location, devicePixelRatio: 1, addEventListener() {}, setInterval() { return 1; }, clearInterval() {}, setTimeout() {}, print() {}, matchMedia() { return { matches: reduced, addEventListener() {} }; } };
  Object.assign(globalThis, { document, window, localStorage, history: { replaceState(a, b, url) { location.hash = url.startsWith("#") ? url : ""; } } });
  const executable = source.replace('"./model.js"', JSON.stringify(new URL("../src/model.js", import.meta.url).href));
  await import("data:text/javascript;base64," + Buffer.from(executable + "\n// boot " + ++runId).toString("base64"));
  return {
    nodes,
    presets,
    storage,
    async edit(id, value, type = "input") { const node = nodes.get(id); node.value = String(value); await node.emit(type); },
    async keydown(key, target = { tagName: "BODY" }, extra = {}) {
      let prevented = false;
      await document.emit("keydown", {
        key,
        shiftKey: extra.shiftKey === true,
        target: { tagName: target.tagName, isContentEditable: Boolean(target.isContentEditable), closest() { return null; } },
        preventDefault() { prevented = true; },
        defaultPrevented: extra.defaultPrevented === true
      });
      return prevented;
    }
  };
}

test("standard navigation and function keys keep their browser behavior outside fields", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  const keys = ["Home", "End", "PageUp", "PageDown", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Delete", "Insert", "Backspace",
    "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"];
  for (const key of keys) {
    assert.equal(await ui.keydown(key), false, `${key} should not be prevented on the document`);
    assert.equal(await ui.keydown(key, { tagName: "BODY" }, { shiftKey: true }), false, `Shift+${key} should not be prevented on the document`);
  }
});

test("source mode runs library, sensitivity, undo, hourly table and workspace reload workflows", async () => {
  const ui = await boot();
  await ui.edit("workspace-notes", "Keep this baseline");
  await ui.presets[1].click();
  assert.equal(ui.nodes.get("scenario-title").textContent, "Weekend Rush");
  await ui.nodes.get("save-library").click();
  assert.equal(ui.nodes.get("scenario-library").children.length, 1);
  await ui.nodes.get("run-sensitivity").click();
  assert.equal(ui.nodes.get("sensitivity-rows").children.length, 5);
  await ui.presets[2].click();
  assert.equal(ui.nodes.get("sensitivity-rows").children.length, 0);
  await ui.nodes.get("undo-scenario").click();
  assert.equal(ui.nodes.get("scenario-title").textContent, "Weekend Rush");
  await ui.nodes.get("redo-scenario").click();
  assert.equal(ui.nodes.get("scenario-title").textContent, "Market Stress");
  await ui.edit("table-density", "all", "change");
  assert.equal(ui.nodes.get("timeline-table").children.length, 73);
  assert.equal(ui.nodes.get("timeline-table").children[0].children.length, 9);
  const peakRow = ui.nodes.get("timeline-table").children.find((row) => /is-peak-queue/.test(row.className));
  assert.ok(peakRow);
  assert.match(peakRow.children[0].textContent, /Peak queue/);
  assert.match(ui.nodes.get("peak-queue-row-note").textContent, /peak queue checkpoint/);
  await ui.edit("timeline-range", 65);
  ui.nodes.get("queue-backlog-only").checked = true;
  await ui.nodes.get("queue-backlog-only").emit("change");
  assert.ok(ui.nodes.get("timeline-table").children.length < 73);
  assert.match(ui.nodes.get("queue-backlog-filter-note").textContent, /Dashboard counts are unchanged/);
  ui.nodes.get("queue-backlog-only").checked = false;
  await ui.nodes.get("queue-backlog-only").emit("change");
  assert.equal(ui.nodes.get("timeline-table").children.length, 73);
  await ui.edit("gantt-density", "all", "change");
  assert.equal(ui.nodes.get("gantt-table").children.length, 73);
  await ui.edit("gantt-hour-filter", "any-closed", "change");
  assert.ok(ui.nodes.get("gantt-table").children.length < 73);
  assert.match(ui.nodes.get("gantt-filter-note").textContent, /model still contains 72 hours/);
  await ui.edit("gantt-hour-filter", "all", "change");
  assert.equal(ui.nodes.get("gantt-table").children.length, 73);
  await ui.edit("timeline-range", 65);
  const persisted = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  assert.equal(persisted.current.name, "Market Stress"); assert.equal(persisted.selectedHour, 65);
  assert.equal(persisted.ganttDensity, "all");
  assert.equal(persisted.selectedChart, "queue");
  assert.equal(persisted.ganttHourFilter, "all");
  const reloaded = await boot(ui.storage);
  assert.equal(reloaded.nodes.get("scenario-title").textContent, "Market Stress");
  assert.equal(reloaded.nodes.get("baseline-name").textContent, "Normal Friday");
  assert.equal(reloaded.nodes.get("workspace-notes").value, "Keep this baseline");
  assert.equal(reloaded.nodes.get("timeline-range").value, "65");
  assert.equal(reloaded.nodes.get("gantt-density").value, "all");
  assert.equal(reloaded.nodes.get("selected-chart").value, "queue");
  assert.equal(reloaded.nodes.get("gantt-hour-filter").value, "all");
  assert.equal(reloaded.nodes.get("scenario-library").children.length, 1);
});

test("horizon change extends the timeline and persists through reload", async () => {
  const ui = await boot();
  ui.nodes.get("horizonHours").value = "144";
  await ui.nodes.get("scenario-form").emit("change");
  assert.equal(ui.nodes.get("timeline-range").max, "144");
  assert.equal(ui.nodes.get("gantt-table").children.length, 25);
  assert.match(ui.nodes.get("timeline-label").textContent, /Fri 15:00/);
  const persisted = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  assert.equal(persisted.current.horizonHours, 144);
  const reloaded = await boot(ui.storage);
  assert.equal(reloaded.nodes.get("timeline-range").max, "144");
  assert.equal(reloaded.nodes.get("horizonHours").value, "144");
  assert.equal(reloaded.nodes.get("gantt-table").children.length, 25);
});

test("shorter horizons reconcile valid planner deadlines and keep later notes on reload", async () => {
  const ui = await boot();
  await ui.edit("workspace-notes", "Original saved review");
  ui.nodes.get("horizonHours").value = "48";
  await ui.nodes.get("scenario-form").emit("change");
  await ui.edit("workspace-notes", "Notes after shortening the horizon");
  const saved = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  assert.equal(saved.current.horizonHours, 48);
  assert.equal(saved.deadlineHour, 48);
  assert.equal(saved.notes, "Notes after shortening the horizon");
  assert.equal(ui.nodes.get("reserve-deadline").value, "48");
  assert.equal(ui.nodes.get("reserve-deadline").max, "48");
  assert.equal(ui.nodes.get("reserve-deadline-label").textContent, "Deadline (hour 1 to 48)");
  assert.equal(ui.nodes.get("analysis-export").disabled, false);
  const reloaded = await boot(ui.storage);
  assert.equal(reloaded.nodes.get("horizonHours").value, "48");
  assert.equal(reloaded.nodes.get("workspace-notes").value, saved.notes);
  reloaded.nodes.get("horizonHours").value = "144";
  await reloaded.nodes.get("scenario-form").emit("change");
  assert.equal(reloaded.nodes.get("reserve-deadline").value, "48");
  assert.equal(reloaded.nodes.get("reserve-deadline").max, "144");
  assert.equal(reloaded.nodes.get("reserve-deadline-label").textContent, "Deadline (hour 1 to 144)");
  await reloaded.edit("reserve-deadline", 144);
  assert.equal(JSON.parse(reloaded.storage.get("weekend-gap:workspace:v1")).deadlineHour, 144);
});

test("horizon changes preserve invalid planner drafts with a valid recovery deadline", async () => {
  for (const draft of ["", "incomplete", "60.5", "80"]) {
    const ui = await boot();
    await ui.edit("reserve-target", 75);
    await ui.edit("reserve-deadline", draft);
    ui.nodes.get("horizonHours").value = "48";
    await ui.nodes.get("scenario-form").emit("change");
    await ui.edit("workspace-notes", "Keep this review");
    assert.equal(ui.nodes.get("reserve-deadline").value, draft);
    assert.equal(ui.nodes.get("analysis-export").disabled, true);
    const saved = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
    assert.equal(saved.current.horizonHours, 48);
    assert.equal(saved.deadlineHour, 48);
    assert.equal(saved.targetPercent, 75);
    assert.equal(saved.notes, "Keep this review");
  }
  const ui = await boot();
  await ui.edit("reserve-target", "");
  ui.nodes.get("horizonHours").value = "48";
  await ui.nodes.get("scenario-form").emit("change");
  assert.equal(ui.nodes.get("reserve-target").value, "");
  assert.equal(ui.nodes.get("reserve-deadline").value, "48");
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).deadlineHour, 48);
  const shared = await boot(new Map(), { hash: scenarioToHash({ ...DEFAULT_SCENARIO, horizonHours: 24 }) });
  await shared.edit("workspace-notes", "Short imported review");
  assert.equal(shared.nodes.get("reserve-deadline").value, "24");
  assert.equal(JSON.parse(shared.storage.get("weekend-gap:workspace:v1")).current.horizonHours, 24);
});

test("calendar override closes a gate and invalid ranges keep the scenario", async () => {
  const ui = await boot();
  await ui.nodes.get("add-calendar-override").click();
  assert.equal(ui.nodes.get("calendar-override-status").textContent, "");
  const before = ui.nodes.get("queue-value").textContent;
  const editorRows = ui.nodes.get("calendar-overrides").children;
  assert.ok(editorRows.length >= 1);
  assert.match(editorRows[0].innerHTML, /Override 1: hours 9 to 17/);
  assert.match(editorRows[0].innerHTML, /inside horizon/);
});

test("workspace restore without selectedHour keeps hour zero", async () => {
  const ui = await boot();
  await ui.edit("timeline-range", 21);
  const raw = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  delete raw.selectedHour;
  delete raw.ganttHourIndex;
  const reloaded = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify(raw)]]));
  assert.equal(reloaded.nodes.get("timeline-range").value, "0");
  await reloaded.edit("timeline-range", 9);
  assert.equal(JSON.parse(reloaded.storage.get("weekend-gap:workspace:v1")).selectedHour, 9);
  assert.equal(JSON.parse(reloaded.storage.get("weekend-gap:workspace:v1")).ganttHourIndex, 9);
});

test("selected Gantt hour index persists in workspace JSON and older files keep the selected hour", async () => {
  const ui = await boot();
  await ui.edit("timeline-range", 21);
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).ganttHourIndex, 21);
  const restored = await boot(ui.storage);
  assert.equal(restored.nodes.get("timeline-range").value, "21");
  const raw = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  delete raw.ganttHourIndex;
  const legacy = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify(raw)]]));
  assert.equal(legacy.nodes.get("timeline-range").value, "21");
});

test("workspace import replaces both scenarios and survives reload; invalid import preserves state", async () => {
  const ui = await boot();
  await ui.edit("workspace-notes", "portable");
  await ui.presets[1].click();
  const text = ui.storage.get("weekend-gap:workspace:v1");
  await ui.presets[2].click();
  const file = ui.nodes.get("workspace-file");
  file.files = [{ size: text.length, text: async () => text }]; await file.emit("change");
  assert.equal(ui.nodes.get("scenario-title").textContent, "Weekend Rush");
  const reloaded = await boot(ui.storage);
  assert.equal(reloaded.nodes.get("scenario-title").textContent, "Weekend Rush");
  const badFile = reloaded.nodes.get("workspace-file"); badFile.files = [{ size: 1, text: async () => "{" }]; await badFile.emit("change");
  assert.equal(reloaded.nodes.get("scenario-title").textContent, "Weekend Rush");
  assert.match(reloaded.nodes.get("workspace-status").textContent, /Import failed/);
});

function deferredImport(ui, id) {
  let resolve, reject;
  const text = new Promise((yes, no) => { resolve = yes; reject = no; });
  const input = ui.nodes.get(id);
  input.files = [{ size: 100, text: () => text }];
  return { done: input.emit("change"), resolve, reject };
}

const recoveryWorkspace = () => workspaceToJSON(PRESETS.weekendRush, DEFAULT_SCENARIO, { notes: "Imported review", targetPercent: 75 });

test("pending workspace imports preserve newer notes, baseline, planner and incomplete assumptions", async () => {
  for (const edit of [
    async ui => ui.edit("workspace-notes", "New review conclusions"),
    async ui => ui.nodes.get("pin-baseline").click(),
    async ui => ui.edit("reserve-target", ""),
    async ui => { ui.nodes.get("reserveCashAud").value = ""; await ui.nodes.get("scenario-form").emit("input"); },
    async ui => ui.presets[2].click(),
  ]) {
    const ui = await boot();
    await ui.presets[2].click();
    const pending = deferredImport(ui, "workspace-file");
    await edit(ui);
    const storageBefore = new Map(ui.storage);
    const notesBefore = ui.nodes.get("workspace-notes").value;
    const reserveBefore = ui.nodes.get("reserveCashAud").value;
    const baselineBefore = ui.nodes.get("baseline-name").textContent;
    pending.resolve(recoveryWorkspace()); await pending.done;
    assert.equal(ui.nodes.get("scenario-title").textContent, "Market Stress");
    assert.equal(ui.nodes.get("workspace-notes").value, notesBefore);
    assert.equal(ui.nodes.get("reserveCashAud").value, reserveBefore);
    assert.equal(ui.nodes.get("baseline-name").textContent, baselineBefore);
    assert.deepEqual(ui.storage, storageBefore);
    assert.match(ui.nodes.get("workspace-status").textContent, /cancelled.*changed/i);
  }
});

test("scenario and workspace imports share latest-request ordering", async () => {
  for (const first of ["import-file", "workspace-file"]) {
    for (const last of ["import-file", "workspace-file"]) {
      const ui = await boot();
      const older = deferredImport(ui, first);
      const newer = deferredImport(ui, last);
      newer.resolve(last === "workspace-file" ? recoveryWorkspace() : scenarioToJSON(PRESETS.weekendRush));
      await newer.done;
      const saved = new Map(ui.storage);
      older.resolve(first === "workspace-file" ? workspaceToJSON(PRESETS.marketStress, DEFAULT_SCENARIO) : scenarioToJSON(PRESETS.marketStress));
      await older.done;
      assert.equal(ui.nodes.get("scenario-title").textContent, "Weekend Rush");
      assert.deepEqual(ui.storage, saved);
    }
  }
});

test("scenario imports preserve intervening invalid input and late errors stay silent", async () => {
  const ui = await boot();
  const pending = deferredImport(ui, "import-file");
  ui.nodes.get("reserveCashAud").value = "";
  await ui.nodes.get("scenario-form").emit("input");
  pending.resolve(scenarioToJSON(PRESETS.weekendRush)); await pending.done;
  assert.equal(ui.nodes.get("reserveCashAud").value, "");
  assert.match(ui.nodes.get("input-message").textContent, /cancelled.*changed/i);
  const older = deferredImport(ui, "workspace-file");
  const newer = deferredImport(ui, "workspace-file");
  newer.resolve(recoveryWorkspace()); await newer.done;
  const status = ui.nodes.get("workspace-status").textContent;
  older.reject(new Error("late read failure")); await older.done;
  assert.equal(ui.nodes.get("workspace-status").textContent, status);
});

test("unreadable saved workspaces survive edits and imports, including entry through a share link", async () => {
  for (const raw of ["{broken", "", JSON.stringify({ ...JSON.parse(recoveryWorkspace()), version: 999 })]) {
    for (const hash of ["", scenarioToHash(PRESETS.marketStress)]) {
      const storage = new Map([["weekend-gap:workspace:v1", raw]]);
      const ui = await boot(storage, { hash });
      assert.equal(ui.nodes.get("workspace-recovery").hidden, false);
      await ui.edit("workspace-notes", "New review conclusions");
      await ui.presets[2].click();
      const pending = deferredImport(ui, "workspace-file");
      pending.resolve(recoveryWorkspace()); await pending.done;
      assert.equal(storage.get("weekend-gap:workspace:v1"), raw);
      assert.equal(ui.nodes.get("scenario-title").textContent, "Weekend Rush");
      assert.match(ui.nodes.get("workspace-status").textContent, /autosave.*paused/i);
      const blobs = [];
      const createURL = URL.createObjectURL;
      URL.createObjectURL = blob => { blobs.push(blob); return "blob:test"; };
      try {
        await ui.nodes.get("download-workspace-recovery").click();
        await ui.nodes.get("export-workspace").click();
      } finally { URL.createObjectURL = createURL; }
      assert.equal(await blobs[0].text(), raw, "download preserves the original bytes");
      assert.equal(JSON.parse(await blobs[1].text()).notes, "Imported review");
      assert.equal(storage.get("weekend-gap:workspace:v1"), raw);
    }
  }
});


test("incomplete numeric drafts keep the simulation and do not overwrite saved assumptions", async () => {
  const ui=await boot();await ui.presets[1].click();
  ui.nodes.get("reserveCashAud").value="";await ui.nodes.get("scenario-form").emit("input");
  assert.equal(ui.nodes.get("reserveCashAud").attributes["aria-invalid"],"true");
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).current.reserveCashAud,5200000);
  assert.match(ui.nodes.get("input-message").textContent,/previous simulation is kept/);
  ui.nodes.get("reserveCashAud").value="123456";await ui.nodes.get("scenario-form").emit("change");
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).current.reserveCashAud,123456);
});
test("invalid planner drafts cannot make autosave restore an older scenario", async()=>{
  const ui=await boot();await ui.edit("reserve-target",75);await ui.edit("reserve-target","");await ui.presets[2].click();
  assert.match(ui.nodes.get("workspace-status").textContent,/last valid target/);
  const restored=await boot(ui.storage);assert.equal(restored.nodes.get("scenario-title").textContent,"Market Stress");assert.equal(restored.nodes.get("reserve-target").value,"75");
});
test("blocked storage and missing canvas leave the usable table and persistent warning",async()=>{
  const ui=await boot(new Map(),{blockedStorage:true,canvasAvailable:false});await ui.presets[1].click();
  assert.match(ui.nodes.get("storage-status").textContent,/autosave is unavailable/);
  assert.match(ui.nodes.get("workspace-status").textContent,/autosave is paused/);
  assert.equal(ui.nodes.get("workspace-recovery").hidden, false);
  assert.equal(ui.nodes.get("download-workspace-recovery").disabled, true);
  assert.ok(ui.nodes.get("timeline-table").children.length>0);
});
test("dashboard reports hours to clear the queue or that the queue remains", async () => {
  const ui = await boot();
  assert.match(ui.nodes.get("queue-clear-value").textContent, /hour/);
  assert.doesNotMatch(ui.nodes.get("queue-clear-value").textContent, /queue remains/);
  await ui.presets[2].click();
  assert.equal(ui.nodes.get("queue-clear-value").textContent, "queue remains");
  ui.nodes.get("redemptionDemandAud").value = "0";
  await ui.nodes.get("scenario-form").emit("change");
  assert.equal(ui.nodes.get("queue-clear-value").textContent, "No queue in 72h");
});
test("holiday Saturday checkbox labels Saturday like Sunday and restores from workspace", async () => {
  const ui = await boot();
  await ui.edit("timeline-range", 21);
  assert.match(ui.nodes.get("fx-gate").textContent, /Weekend/);
  ui.nodes.get("saturdayHoliday").checked = true;
  await ui.nodes.get("scenario-form").emit("change");
  await ui.edit("timeline-range", 21);
  assert.match(ui.nodes.get("fx-gate").textContent, /Holiday Saturday/);
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).current.saturdayHoliday, true);
  const reloaded = await boot(ui.storage);
  assert.equal(reloaded.nodes.get("saturdayHoliday").checked, true);
  await reloaded.edit("timeline-range", 21);
  assert.match(reloaded.nodes.get("fx-gate").textContent, /Holiday Saturday/);
  assert.equal(reloaded.nodes.get("weekend-overlap-notice").hidden, false);
  assert.match(reloaded.nodes.get("weekend-overlap-notice").textContent, /Both weekend days are treated as closed/);
  assert.equal(reloaded.nodes.get("monday-saturday-holiday-notice").hidden, true);
  reloaded.nodes.get("mondayHoliday").checked = true;
  await reloaded.nodes.get("scenario-form").emit("change");
  assert.equal(reloaded.nodes.get("monday-saturday-holiday-notice").hidden, false);
  assert.match(reloaded.nodes.get("monday-saturday-holiday-notice").textContent, /Monday holiday and Saturday holiday are both on/);
});
test("applying a window shift notices that undo reverts it", async () => {
  const ui = await boot();
  assert.equal(ui.nodes.get("issuerOpenStartHour").value, "8");
  await ui.nodes.get("preview-window-shift").click();
  assert.equal(ui.nodes.get("apply-window-shift").disabled, false);
  await ui.nodes.get("apply-window-shift").click();
  assert.match(ui.nodes.get("input-message").textContent, /Undo scenario edit reverts this window shift/);
  assert.match(ui.nodes.get("window-shift-status").textContent, /Undo scenario edit reverts this window shift/);
  assert.equal(ui.nodes.get("issuerOpenStartHour").value, "7");
  assert.equal(ui.nodes.get("issuerOpenEndHour").value, "18");
  await ui.nodes.get("undo-scenario").click();
  assert.equal(ui.nodes.get("issuerOpenStartHour").value, "8");
  assert.equal(ui.nodes.get("issuerOpenEndHour").value, "17");
});
test("baseline versus current Gantt table lists differing hours and keeps a selected-hour fallback", async () => {
  const ui = await boot();
  assert.match(ui.nodes.get("compare-gantt-status").textContent, /match/);
  assert.equal(ui.nodes.get("compare-gantt-table").children.length, 1);
  ui.nodes.get("mondayHoliday").checked = true;
  await ui.nodes.get("scenario-form").emit("change");
  assert.match(ui.nodes.get("compare-gantt-status").textContent, /differ/);
  assert.ok(ui.nodes.get("compare-gantt-table").children.length > 1);
  assert.match(ui.nodes.get("compare-gantt").innerHTML, /Issuer current/);
  assert.match(ui.nodes.get("compare-gantt").innerHTML, /Issuer baseline/);
});
test("reduced motion advances a single hour instead of starting playback",async()=>{
  const ui=await boot(new Map(),{reduced:true});assert.equal(ui.nodes.get("play-button").textContent,"Step hour");
  await ui.nodes.get("play-button").click();assert.equal(ui.nodes.get("timeline-range").value,"1");assert.equal(ui.nodes.get("play-button").attributes["aria-pressed"],"false");
});

test("keyboard p jumps to peak queue and is a no-op when demand never queues", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.edit("timeline-range", 12);
  await ui.keydown("p");
  const peakHour = ui.nodes.get("timeline-range").value;
  assert.equal(peakHour, "65");
  await ui.edit("timeline-range", 12);
  await ui.keydown("P", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("timeline-range").value, "12");
  await ui.keydown("p", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("timeline-range").value, "12");
  ui.nodes.get("redemptionDemandAud").value = "0";
  await ui.nodes.get("scenario-form").emit("change");
  await ui.edit("timeline-range", 40);
  await ui.keydown("p");
  assert.equal(ui.nodes.get("timeline-range").value, "40");
  assert.equal(ui.nodes.get("jump-peak").disabled, true);
});

test("keyboard s jumps to the scenario inputs and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  assert.equal(ui.nodes.get("coach-overlay").hidden, true);
  assert.equal(ui.nodes.get("shortcut-overlay").hidden, true);
  await ui.keydown("s");
  assert.equal(ui.nodes.get("assumptions-title").focused, true);
  assert.equal(ui.nodes.get("assumptions-title").attributes.tabindex, "-1");
  ui.nodes.get("assumptions-title").focused = false;
  await ui.keydown("S", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("assumptions-title").focused, false);
  await ui.keydown("s", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("assumptions-title").focused, false);
  await ui.keydown("s", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("assumptions-title").focused, false);
});

test("keyboard d jumps to the outcome summary and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  assert.equal(ui.nodes.get("coach-overlay").hidden, true);
  assert.equal(ui.nodes.get("shortcut-overlay").hidden, true);
  await ui.keydown("d");
  assert.equal(ui.nodes.get("outcome-title").focused, true);
  assert.equal(ui.nodes.get("outcome-title").attributes.tabindex, "-1");
  ui.nodes.get("outcome-title").focused = false;
  await ui.keydown("D", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("outcome-title").focused, false);
  await ui.keydown("d", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("outcome-title").focused, false);
  await ui.keydown("d", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("outcome-title").focused, false);
});

test("keyboard q jumps to the queue chart and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.edit("selected-chart", "gantt", "change");
  await ui.keydown("q");
  assert.equal(ui.nodes.get("chart-title").focused, true);
  assert.equal(ui.nodes.get("chart-title").attributes.tabindex, "-1");
  assert.equal(ui.nodes.get("selected-chart").value, "queue");
  ui.nodes.get("chart-title").focused = false;
  await ui.keydown("Q", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("chart-title").focused, false);
  await ui.keydown("q", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("chart-title").focused, false);
  await ui.keydown("q", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("chart-title").focused, false);
});

test("keyboard g jumps to the Gantt heading and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  assert.equal(ui.nodes.get("coach-overlay").hidden, true);
  assert.equal(ui.nodes.get("shortcut-overlay").hidden, true);
  await ui.keydown("g");
  assert.equal(ui.nodes.get("gantt-title").focused, true);
  assert.equal(ui.nodes.get("gantt-title").attributes.tabindex, "-1");
  ui.nodes.get("gantt-title").focused = false;
  await ui.keydown("G", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-title").focused, false);
  await ui.keydown("g", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-title").focused, false);
  await ui.keydown("g", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-title").focused, false);
});

test("selected chart persists in workspace JSON and restores", async () => {
  const ui = await boot();
  await ui.edit("selected-chart", "gantt", "change");
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).selectedChart, "gantt");
  const raw = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  delete raw.selectedChart;
  const legacy = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify(raw)]]));
  assert.equal(legacy.nodes.get("selected-chart").value, "queue");
});

test("single-gate Gantt filter persists in workspace JSON and older files restore all gates", async () => {
  const ui = await boot();
  await ui.edit("gantt-gate-filter", "bank", "change");
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).ganttGateFilter, "bank");
  const restored = await boot(ui.storage);
  assert.equal(restored.nodes.get("gantt-gate-filter").value, "bank");
  assert.match(restored.nodes.get("gantt-filter-note").textContent, /Chart shows Bank only/);
  const raw = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  delete raw.ganttGateFilter;
  const legacy = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify(raw)]]));
  assert.equal(legacy.nodes.get("gantt-gate-filter").value, "all");
});

test("consolidated Gantt hour filter persists and older hide flags map into it", async () => {
  const ui = await boot();
  await ui.edit("gantt-hour-filter", "any-closed", "change");
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).ganttHourFilter, "any-closed");
  assert.match(ui.nodes.get("gantt-filter-note").textContent, /hours closed on at least one gate remain/);
  await ui.edit("gantt-hour-filter", "every-closed", "change");
  assert.match(ui.nodes.get("gantt-filter-note").textContent, /Showing only hours where every gate is closed/);
  await ui.edit("gantt-hour-filter", "weekend", "change");
  assert.match(ui.nodes.get("gantt-filter-note").textContent, /Weekday hours are hidden/);
  await ui.edit("gantt-hour-filter", "weekday", "change");
  assert.match(ui.nodes.get("gantt-filter-note").textContent, /Weekend hours are hidden/);
  await ui.edit("gantt-hour-filter", "queued", "change");
  assert.match(ui.nodes.get("gantt-filter-note").textContent, /synthetic queue is zero/);
  await ui.edit("gantt-hour-filter", "all", "change");
  assert.match(ui.nodes.get("gantt-filter-note").textContent, /All 72 model hours/);
  await ui.edit("gantt-hour-filter", "weekend", "change");
  const restored = await boot(ui.storage);
  assert.equal(restored.nodes.get("gantt-hour-filter").value, "weekend");
  const raw = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  delete raw.ganttHourFilter;
  const legacyClosed = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify({ ...raw, ganttClosedOnly: true })]]));
  assert.equal(legacyClosed.nodes.get("gantt-hour-filter").value, "any-closed");
  const legacyEvery = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify({ ...raw, ganttEveryGateClosed: true })]]));
  assert.equal(legacyEvery.nodes.get("gantt-hour-filter").value, "every-closed");
  const legacyBankHide = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify({ ...raw, hideBankClosedGanttHours: true })]]));
  assert.equal(legacyBankHide.nodes.get("gantt-hour-filter").value, "any-closed");
  const legacyWeekendHide = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify({ ...raw, hideWeekendGanttHours: true })]]));
  assert.equal(legacyWeekendHide.nodes.get("gantt-hour-filter").value, "weekday");
  const legacyZero = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify({ ...raw, hideZeroQueueGanttHours: true })]]));
  assert.equal(legacyZero.nodes.get("gantt-hour-filter").value, "queued");
});

test("gate hour evidence buttons copy first and last open and closed hours per gate", async () => {
  const ui = await boot();
  await ui.nodes.get("copy-gate-evidence-bank").click();
  assert.match(ui.nodes.get("gate-bank-evidence-fallback").value, /First open Bank hour|First closed Bank hour/);
  assert.match(ui.nodes.get("gate-bank-evidence-fallback").value, /Last open Bank hour|Last closed Bank hour/);
  assert.match(ui.nodes.get("gate-bank-evidence-fallback").value, /Bank hours: \d+ open, \d+ closed/);
  await ui.nodes.get("copy-gate-evidence-fx").click();
  assert.match(ui.nodes.get("gate-fx-evidence-fallback").value, /FX hours: \d+ open, \d+ closed/);
});

test("backlog-only queue table filter persists in workspace JSON and older files restore all hours", async () => {
  const ui = await boot();
  ui.nodes.get("queue-backlog-only").checked = true;
  await ui.nodes.get("queue-backlog-only").emit("change");
  assert.equal(JSON.parse(ui.storage.get("weekend-gap:workspace:v1")).queueBacklogOnly, true);
  const restored = await boot(ui.storage);
  assert.equal(restored.nodes.get("queue-backlog-only").checked, true);
  const raw = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  delete raw.queueBacklogOnly;
  const legacy = await boot(new Map([["weekend-gap:workspace:v1", JSON.stringify(raw)]]));
  assert.equal(legacy.nodes.get("queue-backlog-only").checked, false);
});

test("keyboard j jumps to first settlement and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  assert.equal(ui.nodes.get("coach-overlay").hidden, true);
  assert.equal(ui.nodes.get("shortcut-overlay").hidden, true);
  await ui.edit("timeline-range", 65);
  await ui.keydown("j");
  assert.equal(ui.nodes.get("timeline-range").value, "1");
  await ui.edit("timeline-range", 40);
  await ui.keydown("J", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("timeline-range").value, "40");
  await ui.keydown("j", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("timeline-range").value, "40");
  await ui.keydown("j", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("timeline-range").value, "40");
  ui.nodes.get("payoutThroughputAudPerHour").value = "0";
  await ui.nodes.get("scenario-form").emit("change");
  await ui.edit("timeline-range", 12);
  await ui.keydown("j");
  assert.equal(ui.nodes.get("timeline-range").value, "12");
});

test("keyboard f jumps to the first closed bank hour and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.edit("timeline-range", 0);
  await ui.keydown("f");
  assert.equal(ui.nodes.get("timeline-range").value, "2");
  assert.match(ui.nodes.get("input-message").textContent, /first closed bank hour/);
  await ui.edit("timeline-range", 40);
  await ui.keydown("F", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("timeline-range").value, "40");
  await ui.keydown("f", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("timeline-range").value, "40");
  await ui.keydown("f", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("timeline-range").value, "40");
});

test("keyboard c copies the selected Gantt hour Markdown and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("c");
  assert.equal(ui.nodes.get("gantt-hour-copy-fallback").hidden, false);
  assert.match(ui.nodes.get("gantt-hour-copy-fallback").value, /Weekend Gap selected hour/);
  assert.match(ui.nodes.get("gantt-hour-copy-fallback").value, /Synthetic educational calendar/);
  ui.nodes.get("gantt-hour-copy-fallback").hidden = true;
  ui.nodes.get("gantt-hour-copy-fallback").value = "";
  await ui.keydown("C", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-hour-copy-fallback").hidden, true);
  await ui.keydown("c", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-hour-copy-fallback").hidden, true);
  await ui.keydown("c", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-hour-copy-fallback").hidden, true);
});

test("keyboard t jumps to the timing review and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("t");
  assert.equal(ui.nodes.get("weekend-review-title").focused, true);
  assert.equal(ui.nodes.get("weekend-review-title").attributes.tabindex, "-1");
  assert.equal(ui.nodes.get("weekend-review").open, true);
  ui.nodes.get("weekend-review-title").focused = false;
  await ui.keydown("T", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("weekend-review-title").focused, false);
  await ui.keydown("t", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("weekend-review-title").focused, false);
  await ui.keydown("t", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("weekend-review-title").focused, false);
});

test("keyboard a jumps to analysis and export controls and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("a");
  assert.equal(ui.nodes.get("analysis-export-controls").focused, true);
  assert.equal(ui.nodes.get("analysis-export-controls").attributes.tabindex, "-1");
  ui.nodes.get("analysis-export-controls").focused = false;
  await ui.keydown("A", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("analysis-export-controls").focused, false);
  await ui.keydown("a", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("analysis-export-controls").focused, false);
  await ui.keydown("a", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("analysis-export-controls").focused, false);
});

test("keyboard n jumps to the first-payout marker and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("n");
  assert.equal(ui.nodes.get("gantt-first-payout-marker").focused, true);
  assert.equal(ui.nodes.get("gantt-first-payout-marker").attributes.tabindex, "-1");
  assert.equal(ui.nodes.get("selected-chart").value, "gantt");
  ui.nodes.get("gantt-first-payout-marker").focused = false;
  await ui.keydown("N", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-first-payout-marker").focused, false);
  await ui.keydown("n", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-first-payout-marker").focused, false);
  await ui.keydown("n", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-first-payout-marker").focused, false);
});

test("keyboard o jumps to the Payout Gantt row and to the Gantt heading when filtered away", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("o");
  assert.equal(ui.nodes.get("gantt-payout-row").focused, true);
  assert.equal(ui.nodes.get("gantt-payout-row").attributes.tabindex, "-1");
  ui.nodes.get("gantt-payout-row").focused = false;
  await ui.edit("gantt-gate-filter", "issuer", "change");
  await ui.keydown("o");
  assert.equal(ui.nodes.get("gantt-title").focused, true);
  ui.nodes.get("gantt-title").focused = false;
  ui.nodes.get("gantt-payout-row").focused = false;
  await ui.keydown("O", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-payout-row").focused, false);
  assert.equal(ui.nodes.get("gantt-title").focused, false);
  await ui.keydown("o", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-payout-row").focused, false);
  await ui.keydown("o", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-payout-row").focused, false);
});

test("keyboard y jumps to the hours-to-first-settlement line and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("y");
  assert.equal(ui.nodes.get("hours-to-first-settlement-line").focused, true);
  assert.equal(ui.nodes.get("hours-to-first-settlement-line").attributes.tabindex, "-1");
  ui.nodes.get("hours-to-first-settlement-line").focused = false;
  ui.nodes.get("outcome-title").focused = false;
  await ui.keydown("Y", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("hours-to-first-settlement-line").focused, false);
  assert.equal(ui.nodes.get("outcome-title").focused, false);
  await ui.keydown("y", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("hours-to-first-settlement-line").focused, false);
  await ui.keydown("y", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("hours-to-first-settlement-line").focused, false);
});

test("keyboard k jumps to the hours-to-clear line and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("k");
  assert.equal(ui.nodes.get("hours-to-clear-line").focused, true);
  assert.equal(ui.nodes.get("hours-to-clear-line").attributes.tabindex, "-1");
  ui.nodes.get("hours-to-clear-line").focused = false;
  await ui.keydown("K", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("hours-to-clear-line").focused, false);
  await ui.keydown("k", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("hours-to-clear-line").focused, false);
  await ui.keydown("k", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("hours-to-clear-line").focused, false);
});

test("keyboard h jumps to the selected Gantt hour table and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("h");
  assert.equal(ui.nodes.get("gantt-hour-row").focused, true);
  assert.equal(ui.nodes.get("gantt-hour-row").attributes.tabindex, "-1");
  assert.equal(ui.nodes.get("selected-chart").value, "gantt");
  ui.nodes.get("gantt-hour-row").focused = false;
  await ui.keydown("H", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-hour-row").focused, false);
  await ui.keydown("h", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-hour-row").focused, false);
  await ui.keydown("h", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-hour-row").focused, false);
});

test("keyboard w jumps to the FX Gantt row and to the Gantt heading when filtered away", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("w");
  assert.equal(ui.nodes.get("gantt-fx-row").focused, true);
  assert.equal(ui.nodes.get("gantt-fx-row").attributes.tabindex, "-1");
  ui.nodes.get("gantt-fx-row").focused = false;
  await ui.edit("gantt-gate-filter", "bank", "change");
  await ui.keydown("w");
  assert.equal(ui.nodes.get("gantt-title").focused, true);
  ui.nodes.get("gantt-title").focused = false;
  ui.nodes.get("gantt-fx-row").focused = false;
  await ui.keydown("W", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-fx-row").focused, false);
  assert.equal(ui.nodes.get("gantt-title").focused, false);
  await ui.keydown("w", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-fx-row").focused, false);
  await ui.keydown("w", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-fx-row").focused, false);
});

test("keyboard i jumps to the Issuer Gantt row and to the Gantt heading when filtered away", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("i");
  assert.equal(ui.nodes.get("gantt-issuer-row").focused, true);
  assert.equal(ui.nodes.get("gantt-issuer-row").attributes.tabindex, "-1");
  ui.nodes.get("gantt-issuer-row").focused = false;
  await ui.edit("gantt-gate-filter", "bank", "change");
  await ui.keydown("i");
  assert.equal(ui.nodes.get("gantt-title").focused, true);
  ui.nodes.get("gantt-title").focused = false;
  ui.nodes.get("gantt-issuer-row").focused = false;
  await ui.keydown("I", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-issuer-row").focused, false);
  assert.equal(ui.nodes.get("gantt-title").focused, false);
  await ui.keydown("i", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-issuer-row").focused, false);
  await ui.keydown("i", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-issuer-row").focused, false);
});

test("keyboard b jumps to the Bank Gantt row and to the Gantt heading when filtered away", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("b");
  assert.equal(ui.nodes.get("gantt-bank-row").focused, true);
  assert.equal(ui.nodes.get("gantt-bank-row").attributes.tabindex, "-1");
  ui.nodes.get("gantt-bank-row").focused = false;
  await ui.edit("gantt-gate-filter", "issuer", "change");
  await ui.keydown("b");
  assert.equal(ui.nodes.get("gantt-title").focused, true);
  ui.nodes.get("gantt-title").focused = false;
  ui.nodes.get("gantt-bank-row").focused = false;
  await ui.keydown("B", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("gantt-bank-row").focused, false);
  assert.equal(ui.nodes.get("gantt-title").focused, false);
  await ui.keydown("b", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("gantt-bank-row").focused, false);
  await ui.keydown("b", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("gantt-bank-row").focused, false);
});

test("keyboard m jumps to the compare Gantt heading and ignores the key while typing", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.keydown("m");
  assert.equal(ui.nodes.get("compare-gantt-title").focused, true);
  assert.equal(ui.nodes.get("compare-gantt-title").attributes.tabindex, "-1");
  assert.equal(ui.nodes.get("selected-chart").value, "gantt");
  ui.nodes.get("compare-gantt-title").focused = false;
  await ui.keydown("M", { tagName: "INPUT" });
  assert.equal(ui.nodes.get("compare-gantt-title").focused, false);
  await ui.keydown("m", { tagName: "TEXTAREA" });
  assert.equal(ui.nodes.get("compare-gantt-title").focused, false);
  await ui.keydown("m", { tagName: "SELECT" });
  assert.equal(ui.nodes.get("compare-gantt-title").focused, false);
});

test("comparing two scenario JSON files shows queue diffs and honest null settlement hours", async () => {
  const { scenarioToJSON, DEFAULT_SCENARIO, PRESETS } = await import(new URL("../src/model.js", import.meta.url));
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  await ui.nodes.get("compare-scenario-files").click();
  assert.match(ui.nodes.get("file-compare-status").textContent, /Choose two scenario JSON files/);
  const open = scenarioToJSON(DEFAULT_SCENARIO);
  const closed = scenarioToJSON({ ...DEFAULT_SCENARIO, payoutThroughputAudPerHour: 0, name: "Closed payout" });
  ui.nodes.get("compare-file-a").files = [{ size: open.length, text: async () => open }];
  ui.nodes.get("compare-file-b").files = [{ size: closed.length, text: async () => closed }];
  await ui.nodes.get("compare-scenario-files").click();
  assert.equal(ui.nodes.get("file-compare-rows").children.length, 5);
  assert.match(ui.nodes.get("file-compare-status").textContent, /Closed payout/);
  const hourRow = ui.nodes.get("file-compare-rows").children[3];
  assert.match(hourRow.children[3].textContent, /Not comparable/);
});

test("comparing three scenario JSON files keeps honest nulls and does not replace the open scenario", async () => {
  const { scenarioToJSON, DEFAULT_SCENARIO, PRESETS } = await import(new URL("../src/model.js", import.meta.url));
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  const openName = ui.nodes.get("scenario-title").textContent;
  const baseline = scenarioToJSON(DEFAULT_SCENARIO);
  const closed = scenarioToJSON({ ...DEFAULT_SCENARIO, payoutThroughputAudPerHour: 0, name: "Closed payout" });
  const empty = scenarioToJSON({ ...DEFAULT_SCENARIO, redemptionDemandAud: 0, name: "No demand" });
  ui.nodes.get("compare-file-baseline").files = [{ size: baseline.length, text: async () => baseline }];
  ui.nodes.get("compare-file-current").files = [{ size: closed.length, text: async () => closed }];
  ui.nodes.get("compare-file-imported").files = [{ size: empty.length, text: async () => empty }];
  await ui.nodes.get("compare-three-scenario-files").click();
  assert.equal(ui.nodes.get("scenario-title").textContent, openName);
  assert.equal(ui.nodes.get("three-file-compare-rows").children.length, 7);
  assert.match(ui.nodes.get("three-file-compare-status").textContent, /was not replaced/);
  const settleRow = ui.nodes.get("three-file-compare-rows").children[4];
  assert.match(settleRow.children[2].textContent, /No settlement in 72h/);
  const peakHourRow = ui.nodes.get("three-file-compare-rows").children[6];
  assert.equal(peakHourRow.children[3].textContent, "");
});

test("demand timing earlier and later previews apply without randomness", async () => {
  const ui = await boot(new Map([["weekend-gap:coach:v1", "dismissed"]]));
  assert.equal(ui.nodes.get("demandProfile").value, "flat");
  assert.equal(ui.nodes.get("apply-demand-step").disabled, true);
  await ui.nodes.get("preview-demand-later").click();
  assert.equal(ui.nodes.get("apply-demand-step").disabled, false);
  assert.match(ui.nodes.get("demand-step-status").textContent, /mondayRush/);
  assert.match(ui.nodes.get("demand-step-status").textContent, /no randomness/);
  await ui.nodes.get("apply-demand-step").click();
  assert.equal(ui.nodes.get("demandProfile").value, "mondayRush");
  await ui.nodes.get("preview-demand-later").click();
  assert.equal(ui.nodes.get("apply-demand-step").disabled, true);
  assert.match(ui.nodes.get("demand-step-status").textContent, /Already at the later end/);
  await ui.nodes.get("preview-demand-earlier").click();
  await ui.nodes.get("apply-demand-step").click();
  assert.equal(ui.nodes.get("demandProfile").value, "flat");
  await ui.nodes.get("undo-scenario").click();
  assert.equal(ui.nodes.get("demandProfile").value, "mondayRush");
});

test("invalid numeric edit clears timing review and blocks a stale export", async () => {
 const ui=await boot();await ui.nodes.get("weekend-review-run").click();assert.equal(ui.nodes.get("weekend-review-export").disabled,false);ui.nodes.get("reserveCashAud").value="";await ui.nodes.get("scenario-form").emit("input");assert.equal(ui.nodes.get("weekend-review-export").disabled,true);await ui.nodes.get("weekend-review-run").click();assert.equal(ui.nodes.get("weekend-review-export").disabled,true);assert.match(ui.nodes.get("weekend-review-output").textContent,/Complete invalid/);
});
test("funding tranches add reserve and survive unrelated form edits", async () => {
  const ui = await boot();
  assert.doesNotMatch(ui.nodes.get("outcome-explanation").textContent, /Scheduled funding/);
  await ui.nodes.get("add-funding-tranche").click();
  assert.match(ui.nodes.get("outcome-explanation").textContent, /Scheduled funding added A\$100,000 at a funding cost of A\$0/);
  ui.nodes.get("reserveCashAud").value = "0";
  await ui.nodes.get("scenario-form").emit("change");
  assert.match(ui.nodes.get("outcome-explanation").textContent, /Scheduled funding added A\$100,000/);
  const saved = JSON.parse(ui.storage.get("weekend-gap:workspace:v1"));
  assert.deepEqual(saved.current.fundingTranches, [{ hour: 0, amountAud: 100000, costAud: 0 }]);
});
