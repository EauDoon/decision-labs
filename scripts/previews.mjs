import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { calculatePartnership, clonePreset as partnershipPreset } from '../apps/partnership-breakpoint/src/model.js';
import { clonePreset as cartPreset, evaluateMarket } from '../apps/common-cart/src/model.js';
import { findSmallestAgreement } from '../apps/smallest-agreement/src/model.js';
import { PRESETS as GAP_PRESETS, runSimulation } from '../apps/weekend-gap/src/model.js';

// The catalog shows what each workbench answers. Every bar and curve on it is
// calculated here from the same model and preset the workbench opens with, so
// a model change that moves a number fails the check until the page is rebuilt.
//   node scripts/previews.mjs write   rebuild the previews in index.html
//   node scripts/previews.mjs check   fail when index.html is out of date
const page = new URL('../index.html', import.meta.url);

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const whole = value => Math.round(value).toLocaleString('en-US');
const percent = value => `${value.toFixed(1)}%`;
const share = (value, scale) => `${Number(Math.max(0, Math.min(100, value / scale * 100)).toFixed(2))}%`;

function bar({ name, value, mark, scale, text, state }) {
  const marker = mark === undefined ? '' : `<b style="left:${share(mark, scale)}"></b>`;
  return `<li${state ? ` class="${state}"` : ''}><span class="name">${escape(name)}</span><span class="value">${escape(text)}</span>`
    + `<span class="track" aria-hidden="true"><i style="width:${share(value, scale)}"></i>${marker}</span></li>`;
}

const title = text => `<p class="figure-title">${escape(text)}</p>`;
const bars = rows => `<ul class="bars">${rows.map(bar).join('')}</ul>`;

function feeCut() {
  const config = partnershipPreset('balanced');
  config.deal.feePerTransaction *= 0.95;
  const { participants, totalProfit } = calculatePartnership(config);
  const failing = participants.filter(item => !item.viable);
  if (failing.length !== 1 || totalProfit <= 0) throw new Error('The worked case no longer shows one failing partner in a profitable deal.');
  const scale = Math.max(...participants.map(item => item.monthlyProfit)) * 1.1;
  return title(`Cut the fee by 5% and the deal still earns ${whole(totalProfit)} a month. ${failing[0].name} drops below its profit floor.`)
    + bars(participants.map(item => ({
      name: item.name, value: item.monthlyProfit, mark: item.minimumAcceptableProfit, scale,
      text: `${whole(item.monthlyProfit)}, floor ${whole(item.minimumAcceptableProfit)}`, state: item.viable ? '' : 'fails',
    })));
}

function firstExit() {
  const { participants } = calculatePartnership(partnershipPreset('balanced'));
  const rows = participants.map(item => ({ name: item.name, value: item.shocks.fee.changePct })).sort((a, b) => a.value - b.value);
  const scale = Math.max(...rows.map(row => row.value)) * 1.05;
  return title('Fee cut each partner can absorb before it leaves')
    + bars(rows.map((row, index) => ({ ...row, scale, text: percent(row.value), state: index ? '' : 'fails' })));
}

function offers() {
  const { results } = evaluateMarket(cartPreset('neighbourhood'));
  const scale = Math.max(...results.map(item => Math.max(item.compatibleUnits, item.offer.minimumUnits))) * 1.1;
  return title('Units the group can place against each offer minimum')
    + bars(results.map(({ offer, compatibleUnits }) => {
      const unlocked = compatibleUnits >= offer.minimumUnits;
      return {
        name: offer.merchant, value: compatibleUnits, mark: offer.minimumUnits, scale,
        text: `${compatibleUnits}, needs ${offer.minimumUnits}: ${unlocked ? 'unlocked' : 'locked'}`, state: unlocked ? 'holds' : '',
      };
    }));
}

// The Smallest Agreement keeps its presets in the page script, which needs a
// browser to run, so read the one literal it opens with.
function neighbourhoodPlan() {
  const source = readFileSync(new URL('../apps/smallest-agreement/src/app.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const opening = 'const presets = ';
  const start = source.indexOf(`${opening}{\n`);
  const end = source.indexOf('\n};', start);
  if (start < 0 || end < 0) throw new Error('The Smallest Agreement presets were not found.');
  return Function(`return (${source.slice(start + opening.length, end + 2)});`)().neighbourhood;
}

function approval() {
  const proposal = { ...neighbourhoodPlan(), threshold: 75 };
  const { baseline, agreement: best } = findSmallestAgreement(proposal);
  const row = (name, item, state) => ({ name, value: item.approval, mark: proposal.threshold, scale: 100, text: percent(item.approval), state });
  return title(`Weighted approval against a ${proposal.threshold}% threshold`)
    + bars([row('Original wording', baseline, 'fails'), row(`Cheapest passing package, change cost ${best.changeCost}`, best, 'holds')]);
}

function queue() {
  const { timeline } = runSimulation(GAP_PRESETS.normal);
  const peak = timeline.reduce((best, item) => item.queuedAud > best.queuedAud ? item : best);
  const last = timeline.at(-1);
  const x = hour => Number((hour / last.hour * 480).toFixed(1));
  const y = value => Number((108 - value / peak.queuedAud * 96).toFixed(1));
  const line = timeline.map(item => `${x(item.hour)} ${y(item.queuedAud)}`).join('L');
  const closed = [];
  for (const { hour, payoutOpen, bankOpen } of timeline) {
    if (payoutOpen && bankOpen) continue;
    if (closed.at(-1)?.to === hour) closed.at(-1).to = hour + 1;
    else closed.push({ from: hour, to: hour + 1 });
  }
  const shade = closed.map(({ from, to }) => `<rect x="${x(from)}" width="${Number((x(Math.min(to, last.hour)) - x(from)).toFixed(1))}" height="108"/>`).join('');
  return title(`Queue peaks at A$${(peak.queuedAud / 1e6).toFixed(2)}m, ${peak.timeLabel}`)
    + `<svg viewBox="0 0 480 110" preserveAspectRatio="none" aria-hidden="true"><g class="closed">${shade}</g><path class="area" d="M0 108L${line}L480 108Z"/><path class="line" d="M${line}"/></svg>`
    + `<p class="axis"><span>${escape(timeline[0].timeLabel)}</span><span>Shaded: bank or payout gate closed</span><span>${escape(last.timeLabel)}</span></p>`;
}

export const PREVIEWS = { hero: feeCut, 'partnership-breakpoint': firstExit, 'common-cart': offers, 'smallest-agreement': approval, 'weekend-gap': queue };

export function renderPage(html) {
  let next = html;
  for (const [id, render] of Object.entries(PREVIEWS)) {
    const open = `<!-- preview:${id} -->`;
    const start = next.indexOf(open);
    const end = next.indexOf(`<!-- /preview:${id} -->`);
    if (start < 0 || end < start) throw new Error(`index.html is missing the ${id} preview markers.`);
    next = next.slice(0, start + open.length) + render() + next.slice(end);
  }
  return next;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = readFileSync(page, 'utf8');
  const next = renderPage(html);
  if (process.argv[2] === 'write') writeFileSync(page, next);
  else if (next !== html) {
    console.error('index.html previews are out of date. Run: npm run previews');
    process.exitCode = 1;
  }
}
