// Offline review packets stay private; no execution, URL resolution or storage.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readReviewFile } from './review-input.mjs';
import { PARTNERSHIP_REVIEW_TOOLS, replayPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { CART_REVIEW_TOOLS, replayCartReviewPacket } from '../apps/common-cart/src/model.js';
import { AGREEMENT_REVIEW_TOOLS, replayAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { WEEKEND_REVIEW_TOOLS, replayWeekendReviewPacket } from '../apps/weekend-gap/src/model.js';

const registry = new Map([
  ['partnership-review', ['partnership-breakpoint', PARTNERSHIP_REVIEW_TOOLS, replayPartnershipReviewPacket]],
  ['common-cart-review', ['common-cart', CART_REVIEW_TOOLS, replayCartReviewPacket]],
  ['agreement-review', ['smallest-agreement', AGREEMENT_REVIEW_TOOLS, replayAgreementReviewPacket]],
  ['weekend-review', ['weekend-gap', WEEKEND_REVIEW_TOOLS, replayWeekendReviewPacket]],
]);
const FORMAT = 'decision-labs-casebook/v1', MAX = 16, MIB = 1048576;
const digest = text => createHash('sha256').update(text).digest('hex');
const sorted = values => [...values].sort();
const book = entries => ({ format: FORMAT, entries });
const check = (ok, reason) => { if (!ok) throw Error(reason); };
const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) &&
  keys.length === Object.keys(value).length && keys.every(k => Object.hasOwn(value, k));
const validId = id => typeof id === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(id);

function review(entries) {
  check(Array.isArray(entries) && entries.length >= 1 && entries.length <= MAX, 'Expected 1 to 16 cases.');
  const ids = new Set();
  return entries.map(entry => {
    check(exact(entry, ['id', 'packet']) && validId(entry.id) && !ids.has(entry.id), 'Invalid or duplicate case ID.');
    ids.add(entry.id);
    const spec = registry.get(entry.packet?.format);
    check(spec && Buffer.byteLength(JSON.stringify(entry.packet)) <= MIB, 'Unsupported or oversized packet.');
    let packet;
    try { packet = spec[2](entry.packet); } catch { throw Error('Native replay failed for ' + entry.id + '.'); }
    return { id: entry.id, app: spec[0], tool: packet.tool, input: digest(packet.inputJSON),
      result: digest(JSON.stringify(packet.review)), rows: packet.review.rows.length, packet };
  }).sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
export function checkedBook(value) {
  check(exact(value, ['format', 'entries']) && value.format === FORMAT, 'Unsupported casebook.');
  return review(value.entries);
}
function portable(rows) { return book(rows.map(({id,packet}) => ({id,packet}))); }
const readBook = async path => checkedBook(await readReviewFile(path, 17 * MIB));
function coverage(rows) {
  return [...registry.values()].map(([app,tools]) => {
    const ran = new Set(rows.filter(r => r.app === app).map(r => r.tool));
    return { app, reviewed: sorted(ran), missing: sorted(tools.map(t=>t.id).filter(id=>!ran.has(id))) };
  });
}
function groups(rows, field) {
  const buckets = new Map();
  for (const r of rows) {
    const key = r.app+':'+r.input+(field === 'result' ? ':'+r.tool+':'+r.result : '');
    if (!buckets.has(key)) buckets.set(key, { app:r.app, cases:[], tools:new Set() });
    const g = buckets.get(key); g.cases.push(r.id); g.tools.add(r.tool);
  }
  return [...buckets.values()].filter(g=>field !== 'result'||g.cases.length>1)
    .map(g=>({...g,tools:sorted(g.tools)}));
}
const USAGE = 'casebook.mjs tools | pack ID=PACKET... | verify|index|coverage|cohorts|duplicates|unique|summary BOOK | extract BOOK ID | subset BOOK APP | diff|changed|merge BEFORE AFTER | require|require-each BOOK APP:TOOL...';
export async function run(argv) {
  const [mode, ...args] = argv;
  if (mode === 'tools' && !args.length) return [...registry.values()].map(([app,tools])=>({app,tools}));
  if (mode === 'pack') {
    check(args.length && args.length<=MAX, 'Expected 1 to 16 ID=PACKET arguments.');
    const entries=[];
    for (const pair of args) {
      const cut = pair.indexOf('='), id=pair.slice(0,cut);
      check(cut>0 && validId(id), 'Expected ID=PACKET.');
      entries.push({id,packet:await readReviewFile(pair.slice(cut+1),MIB)});
    }
    return portable(review(entries));
  }
  const one=['verify','index','coverage','cohorts','duplicates','unique','summary'], two=['extract','subset','diff','changed','merge'];
  check(one.includes(mode) && args.length===1 || two.includes(mode) && args.length===2 ||
        ['require','require-each'].includes(mode) && args.length>=2 && args.length<=65, USAGE);
  const rows = await readBook(args[0]);
  if (mode==='verify') return { verified:rows.length, meaning:'Native replay matched stored results; no claim of authorship or approval.' };
  if (mode==='index') return rows.map(({packet,...metadata})=>metadata);
  if (mode==='coverage') return coverage(rows);
  if (mode==='cohorts'||mode==='duplicates') return groups(rows, mode==='duplicates'?'result':'input');
  if (mode==='unique') {
    const repeats = new Set(groups(rows,'result').flatMap(group=>group.cases.slice(1)));
    return portable(rows.filter(row=>!repeats.has(row.id)));
  }
  if (mode==='summary') return {cases:rows.length,byApp:coverage(rows).map(({app,reviewed})=>({
    app, cases:rows.filter(r=>r.app===app).length, distinctTools:reviewed.length,
  }))}; // Count-only: no labels, row data, case IDs or fingerprints.
  if (mode==='extract') {
    const r=rows.find(r=>r.id===args[1]); check(r,'Case ID not found.'); return r.packet;
  }
  if (mode==='subset') {
    const match=rows.filter(r=>r.app===args[1]); check(match.length,'No cases for that workbench.'); return portable(match);
  }
  if (mode==='require'||mode==='require-each') {
    const requested = sorted(new Set(args.slice(1)));
    const known=new Set([...registry.values()].flatMap(([app,tools])=>tools.map(t=>app+':'+t.id)));
    check(requested.every(k=>known.has(k)), 'Unknown coverage requirement.');
    if (mode==='require-each') {
      const cohorts = groups(rows,'input'), gaps = [];
      for (const app of sorted(new Set(requested.map(key=>key.split(':')[0])))) {
        const tools = requested.filter(key=>key.startsWith(app+':')).map(key=>key.split(':')[1]);
        const inputs = cohorts.filter(c=>c.app===app);
        if (!inputs.length) gaps.push({app,cases:[],missing:tools});
        for (const input of inputs) {
          const missing = tools.filter(tool=>!input.tools.includes(tool));
          if (missing.length) gaps.push({app,cases:input.cases,missing});
        }
      }
      return {met:gaps.length===0,gaps};
    }
    const observed=new Set(rows.map(r=>r.app+':'+r.tool));
    return {met:requested.every(k=>observed.has(k)), missing:requested.filter(k=>!observed.has(k))};
  }
  const next=await readBook(args[1]), a=new Map(rows.map(r=>[r.id,r])), b=new Map(next.map(r=>[r.id,r]));
  const ids=sorted(new Set([...a.keys(),...b.keys()]));
  const change=id=>{
    const x=a.get(id), y=b.get(id);
    if (!x) return 'added'; if (!y) return 'removed';
    if (x.app!==y.app||x.tool!==y.tool) return 'retargeted';
    if (x.input!==y.input) return x.result===y.result?'input-only':'input-and-result';
    return x.result===y.result?'unchanged':'result-only';
  };
  if (mode==='diff') return ids.map(id=>({id,change:change(id)}));
  if (mode==='changed') {
    const updates = next.filter(row=>change(row.id)!=='unchanged');
    check(updates.length,'No added or changed cases to export.');
    return portable(updates);
  }
  check(ids.length<=MAX,'Merged collection exceeds 16 cases.');
  check(ids.every(id=>['unchanged','added','removed'].includes(change(id))), 'Conflicting case IDs; no merge produced.');
  return portable(ids.map(id=>a.get(id)??b.get(id)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (['-h','--help'].includes(process.argv[2])) console.log(USAGE);
  else try {
    const result=await run(process.argv.slice(2)); console.log(JSON.stringify(result));
    if (['require','require-each'].includes(process.argv[2]) && !result.met) process.exitCode=2;
  } catch (err) { console.error(err.message); process.exitCode=1; }
}
