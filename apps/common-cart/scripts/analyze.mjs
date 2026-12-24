#!/usr/bin/env node
import { open, readFile, unlink } from 'node:fs/promises';
import { constants } from 'node:fs';
import { parseArgs } from 'node:util';
import { evaluateMarket, evaluateOffer, groupExclusionReasons, unitsToNextTier, capacityBar } from '../src/model.js';
import { createMerchantReport, createMerchantResidualReport } from '../src/model.js';
import { CART_REVIEW_TOOLS, analyzeCartReview } from '../src/model.js';
import { createCartReviewPacket, replayCartReviewPacket } from '../src/model.js';
import { compareScenarios, compareRoomsByOfferIdentity } from '../src/model.js';
import { validateScenario, validateWorkspace } from '../src/model.js';
import { planPurchases, comparePlans, scenarioFromFile, createMerchantPlanReport } from '../src/model.js';
import { planContingency, planContingencies, createMerchantContingencyReport } from '../src/model.js';
import { importBuyersFromCsv, importOffersFromCsv } from '../src/model.js';

const LIMIT = 1048576;
const help = `Common Cart offline analyst (Node 20+)
Usage: node scripts/analyze.mjs market --input scenario.json [--output result.json]
       node scripts/analyze.mjs offer --input scenario.json --offer O01
       node scripts/analyze.mjs merchant --input scenario.json
       node scripts/analyze.mjs tools
       node scripts/analyze.mjs review --input scenario.json --tool withdrawal
       node scripts/analyze.mjs packet --input scenario.json --tool coverage --output packet.json
       node scripts/analyze.mjs replay --input packet.json
       node scripts/analyze.mjs compare --input before.json --against after.json
       node scripts/analyze.mjs sweep --input scenario.json --offer O01 --field capacity --values '[10,20,30]'
       node scripts/analyze.mjs batch --input scenarios.jsonl --output results.jsonl
       node scripts/analyze.mjs import --input scenario.json --kind buyers --csv buyers.csv --output updated.json
       node scripts/analyze.mjs import --input scenario.json --kind offers --csv offers.csv --output updated-offers.json
       node scripts/analyze.mjs rooms --input workspace.json
       node scripts/analyze.mjs plan --input scenario.json
       node scripts/analyze.mjs plan --input scenario.json --limits '{"maxTotalCost":500,"maxOffers":2}'
       node scripts/analyze.mjs plan --input after.json --against before.json
       node scripts/analyze.mjs contingency --input scenario.json --experiment '{"type":"withdraw","offerId":"O01"}'
       node scripts/analyze.mjs market --input workspace.json --room 2
       node scripts/analyze.mjs compare --input workspace.json --room 1 --against workspace.json --against-room 2
       node scripts/analyze.mjs --version
Use --input - for piped UTF-8 JSON. Output defaults to stdout.
Inputs are limited to 1 MiB. Output files must not exist.
Results are organizer-private, synthetic planning aids, never orders.
`;

function localPath(path) {
  if (!path || /^[\\/]{2}/.test(path) || path.split(/[\\/]/).some(part => /^(con|conin\$|conout\$|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/i.test(part.split('.')[0].trimEnd())) || /:/.test(path.replace(/^[A-Za-z]:[\\/]/, ''))) {
    throw new Error('Use an ordinary local file path, not a device, stream, or network path.');
  }
  return path;
}

async function readText(path) {
  let bytes;
  if (path === '-') {
    if (process.stdin.isTTY) throw new Error('Pipe input to stdin or supply a file.');
    const chunks = [];
    let size = 0;
    for await (const chunk of process.stdin) {
      size += chunk.length;
      if (size > LIMIT) throw new Error('Input exceeds 1 MiB.');
      chunks.push(chunk);
    }
    bytes = Buffer.concat(chunks);
  } else {
    const file = await open(localPath(path), constants.O_RDONLY | constants.O_NONBLOCK);
    try {
      const stat = await file.stat();
      if (!stat.isFile()) throw new Error('Input must be a regular file.');
      if (stat.size > LIMIT) throw new Error('Input exceeds 1 MiB.');
      bytes = Buffer.alloc(LIMIT + 1);
      let size = 0;
      while (size < bytes.length) {
        const { bytesRead } = await file.read(bytes, size, bytes.length - size, null);
        if (!bytesRead) break;
        size += bytesRead;
      }
      if (size > LIMIT) throw new Error('Input exceeds 1 MiB.');
      bytes = bytes.subarray(0, size);
    } finally { await file.close(); }
  }
  // PowerShell 5.1 can also damage names while it writes UTF-16, so say how to
  // make the file again instead of decoding it.
  if (/^(?:fffe|feff)/.test(bytes.toString('hex', 0, 2))) throw new Error('Input is UTF-16, which is how Windows PowerShell 5.1 saves output sent to a file with >. Run the command that made the file again in Command Prompt or PowerShell 7.4 or later, or save the file as UTF-8.');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new Error('Input must be valid UTF-8.'); }
}

function json(text) {
  let parsed;
  try { parsed = JSON.parse(text); }
  catch { throw new Error('Input must contain valid JSON.'); }
  // Syntax is already checked. Track keys per object before JSON's last-wins
  // behavior can reach the model; decode escapes so equivalent names collide.
  const containers = [];
  for (const token of text.matchAll(/"(?:\\.|[^"\\])*"|[{}\[\]]/g)) {
    const value = token[0];
    if (value === '{' || value === '[') containers.push(value === '{' ? new Set() : null);
    else if (value === '}' || value === ']') containers.pop();
    else if (/^[ \t\r\n]*:/.test(text.slice(token.index + value.length))) {
      const key = JSON.parse(value);
      const keys = containers.at(-1);
      if (keys.has(key)) throw new Error('Input contains a duplicate object member.');
      keys.add(key);
    }
  }
  return parsed;
}

function selectScenario(candidate, room) {
  if (room === undefined) return scenarioFromFile(candidate);
  if (!/^[1-9]\d?$/.test(room)) throw new Error('--room and --against-room must be positive whole-number indices.');
  const workspace = validateWorkspace(candidate);
  const selected = workspace.rooms[Number(room) - 1];
  if (!selected) throw new Error('Room index is outside this workspace. Use rooms to list indices.');
  return selected;
}

async function writeResult(value, path, jsonl = false) {
  const text = jsonl ? value.map(row => JSON.stringify(row)).join('\n') + '\n' : JSON.stringify(value, null, 2) + '\n';
  if (!path || path === '-') {
    await new Promise((resolve, reject) => process.stdout.write(text, error => error ? reject(error) : resolve()));
    return;
  }
  const file = await open(localPath(path), 'wx', 0o600);
  try { await file.writeFile(text); }
  catch (error) { await file.close(); await unlink(path); throw error; }
  await file.close();
}

async function main() {
  const { values, positionals, tokens } = parseArgs({ allowPositionals: true, tokens: true, options: {
    input: { type: 'string' }, output: { type: 'string' }, help: { type: 'boolean' }, version: { type: 'boolean' }, offer: { type: 'string' },
    tool: { type: 'string' },
    against: { type: 'string' },
    field: { type: 'string' }, values: { type: 'string' },
    kind: { type: 'string' }, csv: { type: 'string' },
    room: { type: 'string' }, 'against-room': { type: 'string' }, experiment: { type: 'string' }, limits: { type: 'string' },
  } });
  const names = tokens.filter(token => token.kind === 'option').map(token => token.name);
  if (new Set(names).size !== names.length) throw new Error('Duplicate options are not allowed.');
  if (Object.values(values).some(value => value === '')) throw new Error('Option values must not be empty.');
  if (values.version) {
    if (names.length !== 1 || positionals.length) throw new Error('--version takes no command or other options.');
    const { name, version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
    process.stdout.write(`${name} ${version}\n`);
    return;
  }
  if (values.help) { process.stdout.write(help); return; }
  const [command] = positionals;
  const allowed = { market: [], offer: ['offer'], merchant: [], tools: [], review: ['tool'], packet: ['tool'], replay: [], compare: ['against', 'against-room'], sweep: ['offer', 'field', 'values'], batch: [], import: ['kind', 'csv'], rooms: [], plan: ['limits', 'against', 'against-room'], contingency: ['experiment'] };
  if (positionals.length !== 1 || !Object.hasOwn(allowed, command)) throw new Error('Choose a supported command. Use --help for usage.');
  for (const name of names) {
    if (name === 'room' && !['tools', 'batch', 'replay', 'rooms'].includes(command)) continue;
    if (!['input', 'output'].includes(name) && !allowed[command].includes(name)) throw new Error(`--${name} is not supported by ${command}.`);
  }
  if (command === 'tools') {
    if (values.input) throw new Error('tools does not accept --input.');
    await writeResult(CART_REVIEW_TOOLS, values.output); return;
  }
  if (!values.input) throw new Error('--input is required.');
  if (values.input === '-' && (values.against === '-' || values.csv === '-')) throw new Error('Only one input may use stdin.');
  const inputText = await readText(values.input);
  if (command === 'batch') {
    const lines = inputText.split(/\r?\n/);
    if (lines.at(-1) === '') lines.pop();
    if (!lines.length || lines.length > 25) throw new Error('Batch must contain 1 to 25 scenario lines.');
    const scenarios = lines.map((line, index) => {
      try { return validateScenario(json(line)); }
      catch (error) { throw new Error(`Line ${index + 1}: ${error.message}`); }
    });
    await writeResult(scenarios.map((scenario, index) => ({ line: index + 1, market: evaluateMarket(scenario) })), values.output, true);
    return;
  }
  const candidate = json(inputText);
  if (command === 'rooms') {
    const workspace = validateWorkspace(candidate);
    await writeResult(workspace.rooms.map((room, index) => ({ index: index + 1, title: room.title, currency: room.currency, buyerCount: room.buyers.length, offerCount: room.offers.length })), values.output);
    return;
  }
  const scenario = command === 'replay' ? candidate : selectScenario(candidate, values.room);
  let result;
  if (command === 'market') result = evaluateMarket(scenario);
  if (command === 'review' || command === 'packet') {
    if (!values.tool) throw new Error('--tool is required. Use tools to list reviews.');
    result = command === 'packet' ? createCartReviewPacket(scenario, values.tool) : analyzeCartReview(scenario, values.tool);
  }
  if (command === 'replay') result = replayCartReviewPacket(scenario);
  if (command === 'import') {
    if (!['buyers', 'offers'].includes(values.kind) || !values.csv) throw new Error('import requires --kind buyers|offers and --csv file.');
    const csv = await readText(values.csv);
    result = values.kind === 'buyers' ? importBuyersFromCsv(scenario, csv) : importOffersFromCsv(scenario, csv);
  }
  if (command === 'compare') {
    if (!values.against) throw new Error('--against is required.');
    const other = selectScenario(json(await readText(values.against)), values['against-room']);
    result = { summary: compareScenarios(scenario, other), offers: compareRoomsByOfferIdentity(scenario, other) };
  }
  if (command === 'sweep') {
    if (!['capacity', 'minimumUnits', 'unitPrice', 'shippingPerBuyer', 'deliveryDays'].includes(values.field)) throw new Error('--field must name a supported numeric offer field.');
    const baseline = validateScenario(scenario);
    if (!baseline.offers.some(offer => offer.id === values.offer)) throw new Error('--offer must identify an existing offer.');
    const points = json(values.values);
    if (!Array.isArray(points) || points.length < 1 || points.length > 25 || points.some(value => typeof value !== 'number' || !Number.isFinite(value))) throw new Error('--values must contain 1 to 25 finite JSON numbers.');
    const candidates = points.map(value => validateScenario({ ...baseline, offers: baseline.offers.map(offer => offer.id === values.offer ? { ...offer, [values.field]: value } : offer) }));
    result = { currency: baseline.currency, offerId: values.offer, field: values.field,
      note: 'Independent counterfactuals with all other terms fixed; no capacity, price or merchant commitment is verified.',
      rows: candidates.map((candidate, index) => {
        const market = evaluateMarket(candidate);
        const offer = market.results.find(entry => entry.offer.id === values.offer);
        return { value: points[index], winnerOfferId: market.winner?.offer.id ?? null, fulfilledUnits: market.winner?.fulfilledUnits ?? 0, totalCost: market.winner?.totalCost ?? null,
          offer: { qualifies: offer.qualifies, fulfilledUnits: offer.fulfilledUnits, totalCost: offer.qualifies ? offer.totalCost : null, activeTierIndex: offer.activeTierIndex } };
      }) };
  }
  if (command === 'merchant') result = { market: createMerchantReport(scenario), residual: createMerchantResidualReport(scenario) };
  if (command === 'plan') {
    let room = scenario;
    if (values.limits) {
      let limits;
      try { limits = json(values.limits); }
      catch { throw new Error('--limits must contain valid JSON.'); }
      room = validateScenario({ ...scenario, planning: limits });
    }
    if (values['against-room'] && !values.against) throw new Error('--against-room needs --against.');
    const multiMerchant = planPurchases(room);
    result = { plan: multiMerchant, merchant: createMerchantPlanReport(multiMerchant, room) };
    if (values.against) {
      const other = selectScenario(json(await readText(values.against)), values['against-room']);
      result.comparison = comparePlans(other, room);
    }
  }
  if (command === 'contingency') {
    if (!values.experiment) throw new Error('--experiment is required as JSON, for example \'{"type":"withdraw","offerId":"O01"}\'.');
    let experiment;
    try { experiment = JSON.parse(values.experiment); }
    catch { throw new Error('--experiment must contain valid JSON.'); }
    const outcome = planContingency(scenario, experiment);
    result = { contingency: outcome, merchant: createMerchantContingencyReport(scenario, experiment) };
  }
  if (command === 'offer') {
    if (!values.offer) throw new Error('--offer is required.');
    result = { evaluation: evaluateOffer(scenario, values.offer), exclusions: groupExclusionReasons(scenario, values.offer), nextTier: unitsToNextTier(scenario, values.offer), capacity: capacityBar(scenario, values.offer) };
  }
  await writeResult(result, values.output);
}

process.stdout.on('error', error => {
  process.stderr.write(error.code === 'EPIPE' ? 'Output pipe closed.\n' : 'Output failed.\n');
  process.exitCode = 1;
});
main().catch(error => {
  process.stderr.write(`Common Cart: ${String(error.message).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ')}\n`);
  process.exitCode = 1;
});
