import { constants } from 'node:fs';
import { open, readFile } from 'node:fs/promises';
import {
  findSmallestAgreement, proposalFromWorkshopDocument, evaluatePackage, stressPackage,
  compareScenarioInputs, createAgreementReviewPacket, replayAgreementReviewPacket,
  AGREEMENT_REVIEW_TOOLS, analyzeAgreementFrontier, MAX_CHANGE_COST, MAX_CLAUSES, previewLockedOption, summarizeRound, validateRound,
  formatDecisionBrief, formatEvidenceCsv, formatSupportMatrixCsv,
  formatParticipantGroupsCsv, formatClauseOptionsCsv, formatDiscussionWorksheetCsv,
  parseSupportMatrixCsv, parseParticipantGroupsCsv, parseClauseOptionsCsv, parseWorkspaceJson, canonicalProposal,
} from '../src/model.js';

process.stdout.on('error', () => {
  process.stderr.write(JSON.stringify({ status: 'error', error: 'Cannot write output stream.' }) + '\n');
  process.exitCode = 2;
});

const usage = `Usage: node scripts/analyze.mjs <command> <input.json|-> [arguments]
  solve
  evaluate <option IDs separated by commas, in clause order>
  stress <option IDs> <support drops separated by commas>
  compare <second workshop.json>
  review <tool: ${AGREEMENT_REVIEW_TOOLS.map(tool => tool.id).join(', ')}>
  replay (input is a review packet)
  batch (input is JSONL, one proposal or workspace per nonblank line)
  sweep <threshold|maxChangeCost> <numeric levels separated by commas>
  tradeoffs
    (lowest cost for each reachable approval level, under every constraint)
  rounds
  lock <clause ID> <option ID>
  export <brief|evidence|support|groups|options|worksheet>
  import <support|groups|options> <table.csv|table.tsv|->
    (applies an edited table; a workspace input keeps its rounds and settings)
Without an input: --help prints this text, --version prints the workbench name and version.`;

function localPath(path) {
  if (!path || /^[\\/]{2}/.test(path) || path.split(/[\\/]/).some(part => /^(con|conin\$|conout\$|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/i.test(part.split('.')[0].trimEnd())) || /:/.test(path.replace(/^[A-Za-z]:[\\/]/, ''))) {
    throw new TypeError('Use an ordinary local file path, not a device, stream, or network path.');
  }
  return path;
}

async function readText(path, limit = 262144) {
  const chunks = [];
  let bytes = 0;
  let file;
  try {
    let stream = process.stdin;
    if (path !== '-') {
      file = await open(localPath(path), constants.O_RDONLY | constants.O_NONBLOCK);
      if (!(await file.stat()).isFile()) throw new TypeError('Input must be a regular file.');
      stream = file.createReadStream({ autoClose: false });
    }
    for await (const chunk of stream) {
      bytes += chunk.length;
      if (bytes > limit) throw new TypeError(`Input exceeds ${limit / 1024} KiB.`);
      chunks.push(chunk);
    }
  } catch (error) {
    if (error instanceof TypeError) throw error;
    throw new TypeError('Cannot read input file or stream.');
  } finally { await file?.close(); }
  const input = Buffer.concat(chunks);
  // PowerShell 5.1 can also damage names while it writes UTF-16, so say how to
  // make the file again instead of decoding it.
  if (/^(?:fffe|feff)/.test(input.toString('hex', 0, 2))) throw new TypeError('Input is UTF-16, which is how Windows PowerShell 5.1 saves output sent to a file with >. Run the command that made the file again in Command Prompt or PowerShell 7.4 or later, or save the file as UTF-8.');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(input); }
  catch { throw new TypeError('Input must be UTF-8.'); }
}

function parseJson(text) {
  let value;
  try { value = JSON.parse(text); }
  catch { throw new TypeError('Input must contain valid JSON.'); }
  // Grammar is already valid; inspect member names before last-wins values reach the model.
  const scopes = [];
  let lastString;
  for (const [token] of text.matchAll(/"(?:\\.|[^"\\])*"|\{|\}|\[|\]|:/g)) {
    if (token === '{') scopes.push(new Set());
    else if (token === '[') scopes.push(null);
    else if (token === '}' || token === ']') scopes.pop();
    else if (token === ':') {
      const members = scopes.at(-1);
      const key = JSON.parse(lastString);
      if (members.has(key)) throw new TypeError('Input contains a duplicate JSON member.');
      members.add(key);
    } else lastString = token;
  }
  return value;
}

class TableError extends TypeError {
  constructor(errors) {
    super(errors.map(error => error.message).join(' '));
    // Keep the stable fields only. Row numbers that some parsers give only in
    // a path such as "row 3 weight" are surfaced as row.
    this.errors = errors.map(({ code, message, row, column, path }) => {
      const fromPath = typeof path === 'string' ? /^row (\d+)\b/iu.exec(path) : null;
      const rowNumber = row ?? (fromPath ? Number(fromPath[1]) : undefined);
      return { code, message, ...(rowNumber !== undefined ? { row: rowNumber } : {}), ...(column !== undefined ? { column } : {}) };
    });
  }
}

const importers = { support: parseSupportMatrixCsv, groups: parseParticipantGroupsCsv, options: parseClauseOptionsCsv };

// Apply one edited table to the validated proposal. A version-1 workspace keeps
// every other member, rounds and display settings included, unchanged.
function importTable(raw, proposal, kind, tableText) {
  const imported = importers[kind](tableText, proposal);
  if (imported.status !== 'ok') throw new TableError(imported.errors);
  const next = canonicalProposal(imported.proposal);
  if (!Object.hasOwn(raw, 'format')) return next;
  const workspace = { ...raw, proposal: next };
  const verified = parseWorkspaceJson(JSON.stringify(workspace));
  if (verified.status !== 'ok') throw new TableError(verified.errors);
  return workspace;
}

function checked(value) {
  if (value.status === 'invalid') throw new TypeError(value.errors.map(error => error.message ?? error).join(' '));
  return value;
}

function proposalFrom(raw) { return checked(proposalFromWorkshopDocument(raw)).proposal; }
function solve(proposal) { return findSmallestAgreement(proposal, { alternativesLimit: 5 }); }

function levels(text, maximum) {
  const parts = text.split(',');
  if (parts.length > 20 || parts.some(part => !part.trim() || !Number.isFinite(Number(part)) || Number(part) < 0 || Number(part) > maximum)) {
    throw new TypeError(`Supply 1 to 20 numeric levels from 0 to ${maximum}.`);
  }
  return parts.map(Number);
}

function batch(text) {
  const lines = text.split(/\r?\n/).map((text, index) => ({ text, line: index + 1 })).filter(row => row.text.trim());
  if (lines.length < 1 || lines.length > 20) throw new TypeError('Batch requires 1 to 20 nonblank JSONL records.');
  return lines.map(({ text, line }) => {
    try {
      if (Buffer.byteLength(text) > 262144) throw new TypeError('Record exceeds 256 KiB.');
      const proposal = proposalFrom(parseJson(text));
      return { line, status: 'ok', result: findSmallestAgreement(proposal, { alternativesLimit: 5, maxCombinations: 2500 }) };
    } catch (error) {
      process.exitCode = 1;
      return { line, status: 'error', error: error.message };
    }
  });
}

try {
  const [command, path, ...args] = process.argv.slice(2);
  if (command === '--help' && path === undefined) {
    process.stdout.write(usage + '\n');
  } else if (command === '--version' && path === undefined) {
    const { name, version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
    process.stdout.write(`${name} ${version}\n`);
  } else {
    const arity = { solve: 0, evaluate: 1, stress: 2, compare: 1, review: 1, replay: 0, batch: 0, sweep: 2, lock: 2, export: 1, rounds: 0, tradeoffs: 0, import: 2 };
    if (!Object.hasOwn(arity, command) || !path || args.length !== arity[command]) throw new TypeError(usage);
    if (command === 'compare' && path === '-' && args[0] === '-') throw new TypeError('Only one comparison input may use stdin.');
    if (command === 'import' && path === '-' && args[1] === '-') throw new TypeError('Only one import input may use stdin.');
    if (command === 'import' && !Object.hasOwn(importers, args[0])) throw new TypeError('Unknown import table. ' + usage);
    const inputText = await readText(path, ['replay', 'batch'].includes(command) ? 1048576 : 262144);
    const raw = command === 'batch' ? null : parseJson(inputText);
    const proposal = ['replay', 'batch'].includes(command) ? null : proposalFrom(raw);
    let output;
    switch (command) {
      case 'solve': output = solve(proposal); break;
      case 'tradeoffs': output = { format: 'smallest-agreement-frontier', version: 2, proposal, result: analyzeAgreementFrontier(proposal) }; break;
      case 'evaluate': output = checked(evaluatePackage(proposal, args[0].split(','))); break;
      case 'review': output = createAgreementReviewPacket(proposal, args[0]); break;
      case 'replay': output = replayAgreementReviewPacket(raw); break;
      case 'batch': output = batch(inputText); break;
      case 'lock': output = checked(previewLockedOption(proposal, args[0], args[1], { alternativesLimit: 5 })); break;
      case 'export': {
        const formats = {
          brief: p => formatDecisionBrief(p, solve(p)),
          evidence: p => formatEvidenceCsv(p, solve(p)),
          support: formatSupportMatrixCsv, groups: formatParticipantGroupsCsv,
          options: p => checked(formatClauseOptionsCsv(p)).csv,
          worksheet: p => checked(formatDiscussionWorksheetCsv(p)).csv,
        };
        if (!Object.hasOwn(formats, args[0])) throw new TypeError('Unknown export format. ' + usage);
        output = formats[args[0]](proposal);
        break;
      }
      case 'sweep': {
        const field = args[0];
        if (field !== 'threshold' && field !== 'maxChangeCost') throw new TypeError('Sweep field must be threshold or maxChangeCost.');
        const values = levels(args[1], field === 'threshold' ? 100 : MAX_CHANGE_COST * MAX_CLAUSES);
        const maxCombinations = Math.floor(50000 / values.length);
        output = { field, maxCombinationsPerRow: maxCombinations, rows: values.map(value => ({
          value, result: checked(findSmallestAgreement({ ...proposal, [field]: value }, { alternativesLimit: 5, maxCombinations })),
        })) };
        break;
      }
      case 'stress': output = {
        method: 'Fixed package, all support scores reduced and clamped at zero; no reoptimization or probabilities.',
        rows: levels(args[1], 100).map(drop => checked(stressPackage(proposal, args[0].split(','), drop))),
      }; break;
      case 'rounds': {
        const rounds = Array.isArray(raw.rounds) ? raw.rounds : (raw.proposal ? [] : null);
        if (rounds === null) throw new TypeError('rounds reads a version-1 workspace document.');
        for (const round of rounds) {
          const validation = validateRound(round);
          if (!validation.valid) throw new TypeError(`Invalid saved round: ${validation.errors[0]}`);
        }
        output = { count: rounds.length, rounds: rounds.map((round) => ({ id: round.id, name: round.name ?? null, notes: round.notes ?? null, decision: round.decision ?? null, summary: summarizeRound(round.proposal) })) };
        break;
      }
      case 'import': output = importTable(raw, proposal, args[0], await readText(args[1])); break;
      case 'compare': {
        const rightText = await readText(args[0]);
        const right = proposalFrom(parseJson(rightText));
        output = { inputs: compareScenarioInputs(proposal, right), before: solve(proposal), after: solve(right) };
        break;
      }
    }
    process.stdout.write(command === 'export' ? output : (command === 'batch' ? output.map(row => JSON.stringify(row)).join('\n') : JSON.stringify(output)) + '\n');
  }
} catch (error) {
  process.stderr.write(JSON.stringify({ status: 'error', error: error.message, ...(error instanceof TableError ? { errors: error.errors } : {}) }) + '\n');
  process.exitCode = 2;
}
