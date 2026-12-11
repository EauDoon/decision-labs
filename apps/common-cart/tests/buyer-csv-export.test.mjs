import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import {
  clonePreset,
  createOrganizerBuyerCsv,
  importBuyersFromCsv,
  parseBuyerTable,
  neutralizeSpreadsheetCell,
  validateScenario
} from "../src/model.js";

test("organizer buyer CSV uses import columns and round-trips through import", () => {
  const original = clonePreset("neighbourhood");
  original.buyers[0].maxOrderTotal = 400;
  original.buyers[1].label = "Hall, north";
  const csv = createOrganizerBuyerCsv(original);
  assert.match(csv, /^"label","category","quantity","max unit price","latest delivery days","variants","max order total","id"\r\n/u);
  assert.match(csv, /"North block"/);
  assert.match(csv, /"Hall, north"/);
  assert.match(csv, /"400"/);
  assert.equal(csv.endsWith("\r\n"), true);
  const imported = importBuyersFromCsv(original, csv);
  assert.equal(imported.buyers.length, original.buyers.length);
  assert.deepEqual(imported.buyers.map((buyer) => buyer.label), ["North block", "Hall, north", "Library crew", "Station flats", "West court"]);
  assert.deepEqual(imported.buyers.map((buyer) => buyer.category), original.buyers.map((buyer) => buyer.category));
  assert.deepEqual(imported.buyers.map((buyer) => buyer.quantity), original.buyers.map((buyer) => buyer.quantity));
  assert.deepEqual(imported.buyers.map((buyer) => buyer.maxUnitPrice), original.buyers.map((buyer) => buyer.maxUnitPrice));
  assert.deepEqual(imported.buyers.map((buyer) => buyer.latestDeliveryDays), original.buyers.map((buyer) => buyer.latestDeliveryDays));
  assert.deepEqual(imported.buyers.map((buyer) => buyer.allowedVariants), original.buyers.map((buyer) => buyer.allowedVariants));
  assert.equal(imported.buyers[0].maxOrderTotal, 400);
  assert.equal(Object.hasOwn(imported.buyers[1], "maxOrderTotal"), false);
  assert.deepEqual(imported.offers.map((offer) => offer.id), original.offers.map((offer) => offer.id));
  assert.equal(original.buyers[0].label, "North block");
  validateScenario(imported);
});

test("organizer buyer CSV is formula-safe and keeps private organizer rows", () => {
  const scenario = clonePreset("studio");
  scenario.buyers[0].label = '=HYPERLINK("x")';
  scenario.buyers[0].maxOrderTotal = 987654.32;
  const csv = createOrganizerBuyerCsv(scenario);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.equal(neutralizeSpreadsheetCell("'=HYPERLINK(\"x\")"), '=HYPERLINK("x")');
  assert.match(csv, /"987654.32"/);
  assert.doesNotMatch(csv, /^"id"/u);
});

test("organizer buyer CSV export is labeled private in the buyer room", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const buyerPanel = html.slice(html.indexOf('id="buyer-panel"'), html.indexOf('id="merchant-panel"'));
  const merchantPanel = html.slice(html.indexOf('id="merchant-panel"'), html.indexOf('id="method-panel"'));
  assert.match(buyerPanel, /id="export-buyers-csv"/u);
  assert.match(buyerPanel, /Export organizer buyer CSV/u);
  assert.equal(merchantPanel.includes("export-buyers-csv"), false);
  assert.match(app, /createOrganizerBuyerCsv\(/u);
  assert.match(app, /This is not a merchant export/u);
});

test("organizer CSV preserves buyer identity after sorting and editing in the analyst CLI", async t => {
  const dir = await mkdtemp(join(tmpdir(), "cart-roster-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const original = clonePreset("neighbourhood");
  const ids = ["hall-north", "B01", "West, wing", "'@desk", "''@desk"];
  original.buyers.forEach((buyer, index) => { buyer.id = ids[index]; });
  const edited = validateScenario(original);
  edited.buyers.reverse();
  edited.buyers[0].quantity += 1;
  const scenarioPath = join(dir, "room.json");
  const csvPath = join(dir, "buyers.csv");
  const csv = createOrganizerBuyerCsv(edited);
  const originalBytes = JSON.stringify(original);
  await writeFile(scenarioPath, originalBytes);
  await writeFile(csvPath, csv);
  const cli = fileURLToPath(new URL("../scripts/analyze.mjs", import.meta.url));
  const args = [cli, "import", "--input", scenarioPath, "--kind", "buyers", "--csv", csvPath];
  const result = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), edited);
  assert.equal(await readFile(csvPath, "utf8"), csv);
  const duplicate = csv.replace('"hall-north"', '"B01"');
  await writeFile(csvPath, duplicate);
  const invalid = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /CSV buyer 5: id B01 repeats CSV buyer 4/u);
  assert.equal(invalid.stdout, "");
  assert.equal(await readFile(scenarioPath, "utf8"), originalBytes);
  assert.equal(await readFile(csvPath, "utf8"), duplicate);
});

test("optional buyer IDs reserve explicit values before numbering blank rows", () => {
  const header = "label\tcategory\tquantity\tmax unit price\tlatest delivery days\tvariants";
  const row = "North\tBeans\t1\t10\t3\tDark";
  assert.deepEqual(parseBuyerTable(`${header}\n${row}\n${row}`).map(buyer => buyer.id), ["B01", "B02"]);
  assert.deepEqual(parseBuyerTable(`${header}\tbuyer id\n${row}\t\n${row}\tB01\n${row}\t`).map(buyer => buyer.id),
    ["B02", "B01", "B03"]);
});
