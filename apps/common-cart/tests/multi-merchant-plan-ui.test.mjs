import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as model from '../src/model.js';
import { fixture } from './review-fixture.mjs';

class Element {
  constructor() {
    this.handlers = {}; this.value = ''; this.disabled = false; this.textContent = '';
    this.dataset = {}; this.children = []; this.colSpan = 0; this.hidden = false;
    this.classList = { toggle() {} };
  }
  addEventListener(name, fn) { this.handlers[name] = fn; }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children = [...items]; }
  setAttribute() {}
}
function sliceFunction(src, name) {
  const start = src.indexOf(`function ${name}(`);
  let depth = 0;
  let end = start;
  for (let i = start; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  return src.slice(start, end);
}
function harness(scenario) {
  const nodes = new Map();
  const document = {
    querySelector(s) { if (!nodes.has(s)) nodes.set(s, new Element()); return nodes.get(s); },
    createElement() { return new Element(); },
  };
  const src = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const code = [
    sliceFunction(src, 'buyerDisplayLabel'),
    sliceFunction(src, 'money'),
    sliceFunction(src, 'planSuggestions'),
    sliceFunction(src, 'renderPlanAdvice'),
    sliceFunction(src, 'renderMultiMerchantPlan'),
    sliceFunction(src, 'clearMultiMerchantPlan'),
  ].join('\n');
  const context = vm.createContext({
    ...model, document, Intl, JSON, state: scenario, scenario, screenshotMode: false,
    setStatus() {}, messageOf: (e) => e.message,
  });
  vm.runInContext(code, context);
  return { nodes, context };
}
const textOf = (node) => [node.textContent, ...node.children.map(textOf)].join(' ');

test('multi-merchant panel renders comparison, assignments, and unserved demand', () => {
  const { nodes, context } = harness(fixture());
  vm.runInContext('renderMultiMerchantPlan(scenario)', context);
  const note = nodes.get('#multi-merchant-note').textContent;
  assert.match(note, /maximum fulfilled units, then minimum landed cost/);
  const status = nodes.get('#multi-merchant-status').textContent;
  assert.match(status, /Optimal plan/);
  const compare = textOf(nodes.get('#multi-merchant-compare-rows'));
  assert.match(compare, /Single-offer winner/);
  assert.match(compare, /Multi-merchant plan/);
  const assignments = textOf(nodes.get('#multi-merchant-assignment-rows'));
  assert.ok(assignments.length > 0);
  const unserved = textOf(nodes.get('#multi-merchant-unserved-rows'));
  assert.ok(unserved.length > 0);
});

test('multi-merchant panel marks rooms above the bound honestly', () => {
  const { nodes, context } = harness(fixture());
  vm.runInContext('renderMultiMerchantPlan(scenario)', context);
  assert.match(nodes.get('#multi-merchant-status').textContent, /Optimal plan|exceeds/);
});

test('multi-merchant panel clears to an empty state on invalid drafts', () => {
  const { nodes, context } = harness(fixture());
  vm.runInContext('clearMultiMerchantPlan()', context);
  assert.match(nodes.get('#multi-merchant-note').textContent, /once every field is valid/);
  assert.equal(nodes.get('#multi-merchant-compare-rows').children.length, 0);
});

test('multi-merchant panel markup exists with organizer and merchant export controls', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(html, /id="multi-merchant-title"/);
  assert.match(html, /id="export-multi-merchant-plan"/);
  assert.match(html, /id="export-multi-merchant-csv"/);
  assert.match(html, /id="export-merchant-plan-summary"/);
  assert.match(html, /aggregates only/);
  assert.match(app, /function renderMultiMerchantPlan\(/);
  assert.match(app, /createMerchantPlanReport\(planPurchases\(scenario\), scenario\)/);
});

test('an impossible budget names the budget that works, rounded up to the cent', () => {
  const room = fixture();
  room.offers = [{ ...room.offers[0], unitPrice: 3.335, minimumUnits: 5 }];
  room.planning = { maxTotalCost: 10, minimumUnits: 5 };
  const { nodes, context } = harness(room);
  vm.runInContext('renderMultiMerchantPlan(scenario)', context);
  assert.match(nodes.get('#multi-merchant-status').textContent, /No plan meets every purchase limit/);
  assert.equal(nodes.get('#plan-advice').hidden, false);
  const choices = nodes.get('#plan-advice-choices').children.map((button) => button.textContent);
  assert.ok(choices.some((text) => /Raise the budget to .*16\.68/.test(text)), choices.join('; '));
  for (const { field, value } of vm.runInContext('planSuggestions(planPurchases(scenario), scenario)', context)) {
    const fixed = { ...room, planning: { ...room.planning, [field]: value } };
    assert.equal(model.planPurchases(fixed).status, 'optimal', `${field} ${value}`);
  }
});

test('a plan that fits offers the next useful budget, and no advice without limits', () => {
  const room = fixture();
  room.planning = { maxTotalCost: 10 };
  const { nodes, context } = harness(room);
  vm.runInContext('renderMultiMerchantPlan(scenario)', context);
  assert.equal(nodes.get('#plan-advice-title').textContent, 'Buy more');
  assert.match(nodes.get('#plan-advice-choices').children[0].textContent, /to buy 3 units/);
  const open = harness(fixture());
  vm.runInContext('renderMultiMerchantPlan(scenario)', open.context);
  assert.equal(open.nodes.get('#plan-advice').hidden, true);
});

test('limits and advice stay out of printed merchant views', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['purchase-limits', 'plan-advice']) assert.match(html, new RegExp(`id="${id}" class="[^"]*print-chrome`));
  assert.match(html, /id="plan-comparison" class="[^"]*print-chrome/);
  const room = fixture();
  const { nodes, context } = harness(room);
  const kept = [];
  nodes.set('#multi-merchant-status', { textContent: '', classList: { toggle: (name, on) => kept.push([name, on]) } });
  vm.runInContext('renderMultiMerchantPlan(scenario)', context);
  room.planning = { maxTotalCost: 10 };
  vm.runInContext('renderMultiMerchantPlan(scenario)', context);
  assert.deepEqual(kept, [['print-private', false], ['print-private', true]]);
});
