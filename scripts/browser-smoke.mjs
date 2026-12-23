import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { APP_ROUTES } from './apps.mjs';
import { createLauncher, notFoundPage } from './serve.mjs';

// Optional developer tooling only. The applications remain dependency-free.
// PLAYWRIGHT_MODULE is a package directory read from the working directory,
// like AXE_MODULE; require alone would read a relative path from scripts/.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ? resolve(process.env.PLAYWRIGHT_MODULE) : 'playwright');
// AXE_MODULE optionally points at an axe-core package directory; when set,
// every shipped page must report zero axe violations.
const axeSource = process.env.AXE_MODULE ? readFileSync(resolve(process.env.AXE_MODULE, 'axe.min.js'), 'utf8') : null;
const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE || undefined });
const server = createLauncher();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const AXE_PAGES = ['index.html', '404.html', 'architecture.html', ...APP_ROUTES];
const cases = [
  { id: 'common-cart', field: 'input[data-field="quantity"]', value: '3', alternate: '4', metric: '#metric-units', result: /^15$/, tour: '#show-coach', dismiss: '#coach-dismiss', export: '#export-button', import: '#import-file', status: '#status', counted: ['#hide-zero-remaining-capacity-offers', '#restore-zero-remaining-capacity-offers'], share: '#share-button' },
  { id: 'partnership-breakpoint', field: '[data-path="deal.feePerTransaction"]', value: '0.19', alternate: '0.18', metric: '.status-line', result: /exit|fail|not|break/i, rows: [['[data-action="duplicate-participant"]', 1], ['[data-action="export-csv"]', 1]], jump: { key: '#', target: '[data-action="hide-last-over-capacity-participant"]' }, tour: '[data-action="show-coach"]', dismiss: '[data-action="dismiss-coach"]', export: '[data-action="export"]', import: '[data-action="import"]', status: '#notice' },
  { id: 'smallest-agreement', field: '#threshold-number', value: '75', alternate: '76', metric: '#result-summary', result: /recommended approval\s+76\.4%/i, tour: '#coach-again', dismiss: '#coach-skip', export: '#export-button', import: '#import-file', status: '#autosave-status', share: '#share-button' },
  { id: 'weekend-gap', field: '#reserveCashAud', value: '0', alternate: '100', metric: '#settled-total-value', result: /^A\$0$/, tour: '#coach-replay-method', dismiss: '#coach-dismiss', export: '#export-button', import: '#import-file', status: '#input-message', share: '#share-button' },
];

async function exportJson(page, selector) {
  const pending = page.waitForEvent('download');
  await page.locator(selector).first().click();
  const download = await pending;
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

// Filters and copy tools start inside closed panels. Open them the way a
// reader who needs them would, and leave the exclusive menus alone.
async function openPanels(page) {
  await page.evaluate(() => {
    for (const panel of document.querySelectorAll('details.disclosure')) panel.open = true;
  });
}

// Some commands live in a menu: open it by its visible label, then choose.
async function choose(page, selector) {
  const target = page.locator(selector).first();
  if (!await target.isVisible()) await page.locator('details.menu', { has: page.locator(selector) }).locator('summary').first().click();
  await target.click();
}

// The same trip without a pointer: Space opens a menu, Enter chooses, and
// closing what opened returns focus to something the reader can see.
async function keyboardTour(page, item) {
  const visibleFocus = () => page.evaluate(() => {
    const node = document.activeElement;
    return node !== document.body && node.checkVisibility();
  });
  const summary = page.locator('details.menu', { has: page.locator(item.tour) }).locator('summary').first();
  await summary.press('Space');
  await page.locator(item.tour).first().press('Enter');
  const dismiss = page.locator(item.dismiss).first();
  // The shortcut list stays shut while the tour is open: one dialog at a time.
  await page.keyboard.press('?');
  assert.equal(await page.locator('[role="dialog"]:visible, dialog[open]').count(), 1, `${item.id}: one dialog at a time`);
  await dismiss.press('Enter');
  assert.ok(await dismiss.isHidden(), `${item.id}: tour closes`);
  await page.waitForFunction(() => document.activeElement !== document.body, null, { timeout: 2000 }).catch(() => {});
  assert.ok(await visibleFocus(), `${item.id}: focus is lost after the tour`);
  assert.equal(await page.locator('details.menu[open]').count(), 0, `${item.id}: the menu closes after use`);
  // The shortcut list opened from inside an open menu, then closed by button.
  await summary.press('Space');
  await page.locator(item.tour).first().focus();
  await page.keyboard.press('?');
  await page.locator('[role="dialog"]:visible, dialog[open]').getByRole('button').last().press('Enter');
  await page.waitForFunction(() => document.activeElement !== document.body, null, { timeout: 2000 }).catch(() => {});
  assert.ok(await visibleFocus(), `${item.id}: focus is lost after the shortcut list`);
  for (const [selector, index] of item.rows ?? []) {
    const row = page.locator(selector).nth(index);
    await row.evaluate(node => { for (let panel = node.closest('details'); panel; panel = panel.parentElement.closest('details')) panel.open = true; });
    await row.focus();
    await page.keyboard.press('?');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator(selector).nth(index).evaluate(node => node === document.activeElement), `${item.id}: closing help returns to the same control`);
  }
  if (item.jump) {
    await page.keyboard.press(item.jump.key);
    assert.ok(await page.locator(item.jump.target).evaluate(node => node === document.activeElement && node.checkVisibility()), `${item.id}: ${item.jump.key} reaches a control in a closed panel`);
  }
}

// A closed filter panel says how many of its filters are in use.
// An impossible budget names one that works, one click applies it, and the
// comparison lists who changed. The room is left as it was found.
async function purchaseLimits(page, item, saved) {
  const budget = page.locator('[data-limit="maxTotalCost"]');
  const status = page.locator('#multi-merchant-status');
  await page.locator('#keep-plan').click();
  await page.locator('[data-limit="minimumUnits"]').fill('6');
  await budget.fill('60');
  assert.match(await status.innerText(), /No plan meets every purchase limit/);
  await page.waitForFunction(() => document.querySelectorAll('#plan-comparison-rows tr').length > 1);
  await page.locator('#plan-advice-choices button', { hasText: 'Raise the budget' }).click();
  assert.match(await status.innerText(), /Optimal plan within your limits/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'multi-merchant-title', 'focus stays in the plan');
  assert.equal((await exportJson(page, item.export)).planning.maxTotalCost, Number(await budget.inputValue()));
  await budget.fill('-1');
  assert.equal(await budget.getAttribute('aria-invalid'), 'true');
  assert.match(await page.locator(item.status).innerText(), /Group budget/);
  await budget.fill('');
  await page.locator('#must-include-buyers input').first().evaluate(box => box.click());
  assert.equal((await exportJson(page, item.export)).planning.requiredBuyerIds.length, 1);
  await page.locator('#clear-limits').click();
  await page.locator('#stop-plan-comparison').click();
  assert.deepEqual(await exportJson(page, item.export), saved, 'cleared limits leave no trace in the room');
}

async function activeCount(page, item) {
  const [filter, restore] = item.counted;
  const label = page.locator('details[data-count-active]', { has: page.locator(filter) }).locator('summary').first();
  // These controls can sit on a tab that is not showing.
  await page.locator(filter).evaluate(node => node.click());
  assert.match(await label.textContent(), /1 active/, `${item.id}: a filter in use is counted`);
  await page.locator(restore).evaluate(node => node.click());
  assert.doesNotMatch(await label.textContent(), /active/, `${item.id}: a restored filter leaves the count`);
}

async function edit(page, item, value) {
  await page.locator(item.field).first().fill(value);
  await page.locator(item.field).first().press('Tab');
}

function watch(page) {
  const errors = [], remoteRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url()) && !request.url().startsWith(origin + '/')) remoteRequests.push(request.url()); });
  return { errors, remoteRequests };
}

// Every visible menu opens inside the window at desktop, phone and 320px width.
async function menuBounds(page, id) {
  for (const width of [1280, 900, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const menu of await page.locator('details.menu').all()) {
      const summary = menu.locator('summary').first();
      if (!await summary.isVisible()) continue;
      await summary.click();
      const body = await menu.locator(':scope > :not(summary)').first().elementHandle();
      const fits = await page.waitForFunction(node => {
        const { left, right } = node.getBoundingClientRect();
        return right > left && left >= 0 && right <= innerWidth + 1;
      }, body, { timeout: 2000 }).then(() => true, () => false);
      const label = (await summary.innerText()).trim();
      assert.ok(fits, `${id}: menu "${label}" leaves the ${width}px window`);
      await summary.click();
    }
    const measured = await pageWidth(page);
    assert.ok(measured.width <= width + 1, `${id}: page is ${measured.width}px wide in a ${width}px window`);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

async function pageWidth(page) {
  return page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth }));
}

// Each shipped page in file mode at 1280x900 on first load, before any edit.
async function axePass() {
  for (const path of AXE_PAGES) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto(new URL(`../${path}`, import.meta.url).href);
    await page.addScriptTag({ content: axeSource });
    const result = await page.evaluate(() => globalThis.axe.run(document, { resultTypes: ['violations'] }));
    const found = result.violations.flatMap(violation => violation.nodes.map(node => `${violation.id} (${violation.impact}): ${node.target.join(' ')}`));
    assert.deepEqual(found, [], `${path}: axe violations`);
    // Again on a phone with every panel open, where wide tables must scroll.
    await page.setViewportSize({ width: 390, height: 844 });
    const opened = await page.evaluate(() => {
      for (const panel of document.querySelectorAll('details:not(.menu)')) panel.open = true;
      for (const panel of document.querySelectorAll('[role="tabpanel"][hidden]')) panel.hidden = false;
      return globalThis.axe.run(document, { resultTypes: ['violations'] });
    });
    const foundOpen = opened.violations.flatMap(violation => violation.nodes.map(node => `${violation.id} (${violation.impact}): ${node.target.join(' ')}`));
    assert.deepEqual(foundOpen, [], `${path}: axe violations at 390px with panels open`);
    console.log(`PASS axe ${path}: 0 violations at 1280px, and at 390px with panels open (axe-core ${result.testEngine.version})`);
    await context.close();
  }
}

// The catalog through the loopback launcher: every Open workbench link serves
// its standalone page, the skip link moves focus, the page fits 390px, and an
// unknown path serves the 404 page.
async function catalogJourney() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const { errors, remoteRequests } = watch(page);
  const response = await page.goto(`${origin}/`);
  assert.equal(response.status(), 200, 'catalog status');
  const links = await page.locator('a.open').evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')));
  assert.deepEqual(links, [...APP_ROUTES], 'catalog: Open workbench links');
  for (const href of links) {
    const opened = await page.request.get(new URL(href, `${origin}/`).href);
    assert.equal(opened.status(), 200, `catalog: ${href}`);
    assert.match(await opened.text(), /<!doctype html>/i, `catalog: ${href} is a page`);
  }
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.closest('.skip-links') !== null), true, 'catalog: first Tab reaches the skip links');
  const target = await page.evaluate(() => document.activeElement.getAttribute('href'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(id => document.activeElement?.id === id, target.slice(1));
  await page.setViewportSize({ width: 390, height: 844 });
  const width = await pageWidth(page);
  assert.ok(width.width <= width.viewport + 1, `catalog: 390px page overflow ${JSON.stringify(width)}`);
  const missing = await page.goto(`${origin}/missing`);
  assert.equal(missing.status(), 404, 'catalog: unknown path status');
  assert.equal(await missing.text(), notFoundPage(), 'catalog: unknown path serves 404.html');
  assert.match(await page.locator('h1').innerText(), /not in the catalog/);
  assert.ok((await pageWidth(page)).width <= 391, 'catalog: 404 fits 390px');
  assert.deepEqual(errors, [], 'catalog: browser errors');
  assert.deepEqual(remoteRequests, [], 'catalog: external requests');
  console.log('PASS catalog: four workbench links, skip link focus, 390px, 404 page, no external requests');
  await context.close();
}

async function architectureJourney() {
  for (const url of [new URL('../index.html', import.meta.url).href, origin + '/']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });
    const page = await context.newPage();
    const { errors, remoteRequests } = watch(page);
    await page.goto(url);
    await page.getByRole('link', { name: 'Workbench architecture' }).click();
    await page.locator('#bench').selectOption('common-cart');
    await page.locator('#part').selectOption('builder');
    const location = await page.locator('#permalink').getAttribute('href');
    await page.goto(new URL(location, page.url()).href);
    await page.reload();
    assert.equal(await page.locator('#bench').inputValue(), 'common-cart');
    assert.equal(await page.locator('#part').inputValue(), 'builder');
    await page.getByRole('button', { name: 'Uses Model' }).tap();
    assert.equal(await page.locator('#part').inputValue(), 'model');
    const shape = page.locator('#scene polygon').first();
    const initial = await shape.getAttribute('points');
    await page.getByRole('button', { name: 'Rotate left' }).press('Enter');
    assert.notEqual(await shape.getAttribute('points'), initial);
    await page.getByRole('button', { name: 'Reset view' }).tap();
    assert.equal(await shape.getAttribute('points'), initial);
    assert.equal(await page.locator('#open').getAttribute('href'), APP_ROUTES[1]);
    const graph = JSON.parse(await page.locator('#query-result').textContent()).data.workbench;
    assert.equal(graph.id, 'common-cart');
    assert.equal(graph.nodes.length, 5);
    assert.equal(graph.edges.length, 5);
    assert.ok((await pageWidth(page)).width <= 391);
    assert.deepEqual(errors, []);
    assert.deepEqual(remoteRequests, []);
    await context.close();
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(origin + '/architecture.html');
  assert.equal(await page.locator('#components li:visible').count(), 5);
  assert.deepEqual(await page.getByRole('link', { name: 'Open workbench' }).evaluateAll(items => items.map(item => item.getAttribute('href'))), [...APP_ROUTES]);
  await context.close();
  console.log('PASS architecture: file and launcher entry, touch, keyboard, restored deep link, 390px, static fallback, no external requests');
}

try {
  if (axeSource) await axePass();
  await catalogJourney();
  await architectureJourney();
  for (const item of cases) {
    const storageKeys = item.id === 'partnership-breakpoint'
      ? ['partnership-breakpoint.v1', 'partnership-breakpoint.cases.v1']
      : item.id === 'smallest-agreement' ? ['smallest-agreement:proposal:v1'] : [];
    let initialScenario;
    for (const mode of ['file', 'server', 'storage-unavailable', ...(storageKeys.length ? ['corrupt-storage', 'empty-storage', 'corrupt-storage-share'] : [])]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
      const preserveStorage = mode === 'corrupt-storage' || mode === 'empty-storage' || mode === 'corrupt-storage-share';
      const preserved = mode === 'empty-storage' ? '' : mode === 'corrupt-storage-share' ? '{}' : '{unreadable';
      if (preserveStorage) await context.addInitScript(({ keys, raw }) => {
        for (const key of keys) localStorage.setItem(key, raw);
      }, { keys: storageKeys, raw: preserved });
      if (mode === 'storage-unavailable') await context.addInitScript(() => {
        for (const method of ['getItem', 'setItem', 'removeItem']) {
          Storage.prototype[method] = () => { throw new DOMException('Storage unavailable', 'SecurityError'); };
        }
      });
      const page = await context.newPage();
      const { errors, remoteRequests } = watch(page);
      page.on('dialog', dialog => dialog.accept());
      let url = mode === 'file'
        ? new URL(`../apps/${item.id}/standalone.html`, import.meta.url).href
        : `${origin}/apps/${item.id}/standalone.html`;
      if (mode === 'corrupt-storage-share') url += `#${item.id === 'partnership-breakpoint' ? 'deal' : 'agreement'}=${Buffer.from(JSON.stringify(initialScenario)).toString('base64url')}`;
      await page.goto(url);
      // The answer comes first: no tour covers it, every menu starts closed,
      // and the tour still opens from its own button and closes again.
      const dismiss = page.locator(item.dismiss).first();
      assert.ok(await dismiss.isHidden(), `${item.id}: no tour on first load`);
      assert.equal(await page.locator('details.menu[open]').count(), 0, `${item.id}: menus start closed`);
      await keyboardTour(page, item);
      if (mode === 'file') await menuBounds(page, item.id);
      await openPanels(page);
      if (item.counted) await activeCount(page, item);
      if (mode === 'file') initialScenario = await exportJson(page, item.export);
      const before = await page.locator(item.metric).first().innerText();
      await edit(page, item, item.value);
      await page.waitForFunction(({ selector, before }) => document.querySelector(selector)?.textContent.trim() !== before.trim(), { selector: item.metric, before });
      assert.match(await page.locator(item.metric).first().innerText(), item.result);
      const saved = await exportJson(page, item.export);
      await edit(page, item, item.alternate);
      await page.locator(item.import).setInputFiles({ name: 'synthetic-roundtrip.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
      await page.waitForFunction(({ field, value }) => document.querySelector(field)?.value === value, { field: item.field, value: item.value });
      assert.deepEqual(await exportJson(page, item.export), saved, `${item.id}: JSON round trip`);
      await page.locator(item.import).setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{') });
      await page.waitForFunction(selector => /invalid|failed|reject|not valid|could not/i.test(document.querySelector(selector)?.textContent || ''), item.status);
      assert.deepEqual(await exportJson(page, item.export), saved, `${item.id}: rejected import preserves draft`);
      if (mode === 'file') {
        if (item.share) {
          const share = page.locator(item.share);
          if (await share.isDisabled()) assert.match(await share.getAttribute('title') || '', /export|local file|portable/i);
          else {
            await choose(page, item.share);
            await page.waitForFunction(selector => /export|local file|portable/i.test(document.querySelector(selector)?.textContent || ''), item.status);
          }
        } else assert.equal(await page.locator('[data-action="copy-share-url"]').count(), 0);
      }
      if (item.id === 'common-cart') await purchaseLimits(page, item, saved);
      if (item.id === 'common-cart' && mode !== 'storage-unavailable') {
        const compound = structuredClone(saved);
        compound.buyers[0].allowedVariants = ['Large, blue', 'Back\\slash', 'End\\', 'Line\nbreak'];
        compound.buyers[0].allowedVariants.push('all');
        await page.locator(item.import).setInputFiles({ name: 'compound.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(compound)) });
        const variants = page.locator('[data-field="allowedVariants"]').first();
        await page.waitForFunction(() => document.querySelector('[data-field="allowedVariants"]').value.startsWith('Large'));
        const filter = page.locator('#buyer-variant-filter');
        await filter.selectOption('all');
        assert.deepEqual(await page.locator('#buyer-rows tr[data-id]:visible').evaluateAll(rows => rows.map(row => row.dataset.id)), [compound.buyers[0].id]);
        assert.deepEqual(await exportJson(page, item.export), compound);
        const originalVariants = await variants.inputValue();
        await variants.focus();
        await variants.selectText();
        await page.keyboard.type('Mint');
        assert.equal(await variants.inputValue(), 'Mint');
        assert.ok(await variants.evaluate(input => document.activeElement === input));
        await variants.press('Tab');
        assert.equal(await filter.inputValue(), '');
        await filter.selectOption('Mint');
        assert.equal(await page.locator('#buyer-rows tr[data-id]:visible').count(), 1);
        await variants.fill(originalVariants);
        await variants.press('Tab');
        assert.deepEqual(await exportJson(page, item.export), compound);
        await filter.selectOption('');
        assert.equal(await page.locator('#buyer-rows tr[data-id]:visible').count(), compound.buyers.length);
        await variants.fill((await variants.inputValue()) + ', Green');
        compound.buyers[0].allowedVariants.push('Green');
        assert.deepEqual(await exportJson(page, item.export), compound, 'edit preserves imported variant names');
        const demand = page.locator('#demand-groups .demand-card').first();
        for (const [text, names] of [['Large\\, blue', ['Large, blue']], ['Large, blue', ['Large', 'blue']]]) {
          await variants.fill(text);
          await page.locator('#merchant-tab').click();
          const labels = await demand.locator('li').allTextContents();
          assert.ok(names.every(name => labels.includes(name)), 'merchant sees whole variant names');
          assert.equal(labels.includes('Large, blue'), names.length === 1);
          assert.equal(await demand.locator('p').innerText(), 'Accepted variants (' + labels.length + ')');
          assert.ok(!(await demand.innerText()).includes(compound.buyers[0].label));
          await page.locator('#buyer-tab').click();
        }
        await variants.fill('');
        assert.match(await page.locator('#save-state').innerText(), /invalid draft/i);
        await variants.fill('Light, Dark');
        compound.buyers[0].allowedVariants = ['Light', 'Dark'];
        assert.deepEqual(await exportJson(page, item.export), compound, 'ordinary lists remain editable');

        const single = structuredClone(saved);
        single.buyers = single.buyers.slice(0, 1);
        single.offers = single.offers.slice(0, 1);
        single.offers[0].minimumUnits = 2;
        await page.locator(item.import).setInputFiles({ name: 'single.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(single)) });
        await page.waitForFunction(() => document.querySelectorAll('#buyer-rows tr[data-id]').length === 1);
        const hideUnserved = page.locator('#hide-unserved-buyers');
        await hideUnserved.check();
        const quantity = page.locator('#buyer-rows [data-field="quantity"]');
        await quantity.focus();
        await quantity.selectText();
        await page.keyboard.type('12');
        assert.equal(await quantity.inputValue(), '12');
        assert.ok(await quantity.evaluate(input => document.activeElement === input));
        await quantity.press('Tab');
        single.buyers[0].quantity = 12;
        assert.deepEqual(await exportJson(page, item.export), single);
        await quantity.fill('1');
        assert.ok(await quantity.isVisible());
        await quantity.press('Tab');
        assert.ok(await quantity.isHidden());
        await hideUnserved.uncheck();
        assert.equal(await quantity.inputValue(), '1');

        await quantity.fill('2');
        single.buyers[0].quantity = 2;
        await page.locator('#merchant-tab').click();
        const hideLocked = page.locator('#hide-unwinnable-offers');
        await hideLocked.check();
        const variant = page.locator('#offer-rows [data-field="variant"]');
        await variant.focus();
        await variant.selectText();
        await page.keyboard.type('Dark roast');
        assert.equal(await variant.inputValue(), 'Dark roast');
        assert.ok(await variant.evaluate(input => document.activeElement === input));
        await variant.press('Tab');
        single.offers[0].variant = 'Dark roast';
        assert.deepEqual(await exportJson(page, item.export), single);
        const tiers = page.locator('#tier-editors .tier-input-row');
        const addTier = page.locator('#tier-editors').getByRole('button', { name: /Add price tier/ });
        for (let i = 0; i < 3; i++) await addTier.press('Enter');
        await tiers.nth(1).getByRole('button').press('Enter');
        assert.equal(await tiers.locator('input:focus').inputValue(), '5');
        await tiers.last().getByRole('button').press('Enter');
        assert.equal(await tiers.locator('input:focus').inputValue(), '3');
        await tiers.first().getByRole('button').press('Enter');
        assert.ok(await addTier.evaluate(button => button === document.activeElement));
        single.offers[0].tiers = [];
        assert.deepEqual(await exportJson(page, item.export), single);
        await variant.fill('Mint');
        assert.ok(await variant.isVisible());
        await variant.press('Tab');
        assert.ok(await variant.isHidden());
        await hideLocked.uncheck();
        assert.equal(await variant.inputValue(), 'Mint');

        // The discount fills capacity, then removing it makes the offer ineligible.
        const capped = structuredClone(single);
        capped.buyers[0].maxUnitPrice = 20;
        Object.assign(capped.offers[0], { minimumUnits: 1, capacity: 2, unitPrice: 26, shippingPerBuyer: 0 });
        await page.locator(item.import).setInputFiles({ name: 'tiers.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(capped)) });
        await page.waitForFunction(() => document.querySelector('#offer-rows [data-field="capacity"]').value === '2');
        await page.locator('#merchant-tab').click();
        const hideFull = page.locator('#hide-zero-remaining-capacity-offers');
        await hideFull.check();
        await addTier.press('Enter');
        assert.equal(await tiers.locator('input:focus').inputValue(), '2');
        await page.keyboard.press('Tab');
        assert.equal(await tiers.locator('input:focus').inputValue(), '13');
        await hideFull.focus();
        assert.ok(await tiers.isHidden());
        await hideFull.uncheck();
        await hideLocked.check();
        await tiers.getByRole('button').press('Enter');
        assert.ok(await page.locator('#offer-fulfillment-filter:focus').count());
        await hideLocked.uncheck();
        assert.deepEqual(await exportJson(page, item.export), capped);
        await page.locator('#buyer-tab').click();

        // Removing the final buyer exposes the example restore control.
        const hideFilled = page.locator('#hide-fully-filled-buyers');
        await hideFilled.check();
        await page.locator('#buyer-rows .remove-row').press('Enter');
        assert.ok(await page.locator('#restore-neighbourhood:focus').count());
        await page.keyboard.press('Enter');
        assert.ok(await page.locator('#buyer-rows [data-id="B04"] input:focus').count());
        assert.ok(await hideFilled.isChecked());
        await hideFilled.uncheck();

        const filtered = structuredClone(saved);
        filtered.buyers = filtered.buyers.slice(0, 3);
        filtered.offers = filtered.offers.slice(0, 3);
        filtered.offers[1].fulfillment = 'pickup';
        await page.locator(item.import).setInputFiles({ name: 'filtered.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(filtered)) });
        await page.waitForFunction(() => document.querySelectorAll('#buyer-rows tr[data-id]').length === 3);
        await filter.selectOption('Dark roast');
        await page.locator('#add-buyer').press('Enter');
        const added = page.locator('#buyer-rows [data-id="B04"]');
        assert.ok(await added.locator('input:focus').count());
        await filter.focus();
        assert.ok(await added.isHidden());
        assert.equal(await filter.inputValue(), 'Dark roast');
        await page.locator('#undo-button').click();
        assert.deepEqual(await exportJson(page, item.export), filtered);
        await page.locator('#preview-buyer-sort').click();
        await page.locator('#buyer-rows [data-id="B01"] .remove-row').press('Enter');
        assert.ok(await page.locator('#buyer-rows [data-id="B03"] input:focus').count());
        filtered.buyers.shift();
        await page.locator('#merchant-tab').click();
        const fulfillment = page.locator('#offer-fulfillment-filter');
        await fulfillment.selectOption('shipping');
        await page.locator('#preview-offer-sort').click();
        await page.locator('#offer-rows [data-id="O01"]').getByRole('button', { name: /as a pickup offer/ }).press('Enter');
        const pickup = page.locator('#offer-rows [data-id="O04"]');
        const merchant = pickup.locator('[data-field="merchant"]');
        assert.ok(await merchant.evaluate(input => input === document.activeElement));
        await merchant.fill('Pickup draft');
        await merchant.press('Tab');
        assert.ok(await pickup.locator(':focus').count());
        await fulfillment.focus();
        assert.equal(await fulfillment.inputValue(), 'shipping');
        assert.ok(await pickup.isHidden());
        await fulfillment.selectOption('pickup');
        assert.equal(await merchant.inputValue(), 'Pickup draft');
        await pickup.locator('.remove-row').press('Enter');
        assert.deepEqual(await exportJson(page, item.export), filtered);
        await fulfillment.selectOption('shipping');
        await page.locator('#preview-offer-sort').click();
        await page.locator('#offer-rows [data-id="O01"] .remove-row').press('Enter');
        assert.ok(await page.locator('#offer-rows [data-id="O03"] input:focus').count());
        await page.locator('#offer-rows [data-id="O03"] .remove-row').press('Enter');
        assert.ok(await fulfillment.evaluate(input => input === document.activeElement));
        await fulfillment.selectOption('all');
        filtered.offers = [filtered.offers[1]];
        assert.deepEqual(await exportJson(page, item.export), filtered);
        await fulfillment.selectOption('pickup');
        await page.locator('#offer-rows .remove-row').press('Enter');
        assert.ok(await page.locator('#restore-example-offers:focus').count());
        await page.keyboard.press('Enter');
        assert.ok(await fulfillment.evaluate(input => input === document.activeElement));
        assert.equal(await fulfillment.inputValue(), 'pickup');
        assert.equal(await page.locator('#offer-rows tr[data-id]:visible').count(), 0);
        const restored = await exportJson(page, item.export);
        assert.equal(restored.offers.length, 3);
        assert.deepEqual(restored.buyers, filtered.buyers);
        await page.locator('#undo-button').click();
        assert.deepEqual(await exportJson(page, item.export), { ...filtered, offers: [] });
        await page.locator('#redo-button').click();
        assert.deepEqual(await exportJson(page, item.export), restored);
        await fulfillment.selectOption('all');
        await page.locator('#buyer-tab').click();
        await filter.selectOption('');
        if (mode === 'file') {
          // Room IDs repeat. A preview belongs only to the room it came from.
          await page.locator('[data-preset="neighbourhood"]').click();
          const example = await exportJson(page, item.export);
          await page.locator('#save-room').click();
          const order = kind => page.locator('#' + kind + '-rows tr[data-id]').evaluateAll(rows => rows.map(row => row.dataset.id));
          const buyerMode = page.locator('#buyer-sort-mode');
          const offerMode = page.locator('#offer-sort-mode');
          await buyerMode.press('End');
          assert.deepEqual(await order('buyer'), example.buyers.map(row => row.id));
          await buyerMode.press('Home');
          await page.locator('#preview-buyer-sort').click();
          await buyerMode.press('End');
          assert.deepEqual(await order('buyer'), ['B03', 'B02', 'B05', 'B01', 'B04']);
          await page.locator('#merchant-tab').click();
          await page.locator('#preview-offer-sort').click();
          await offerMode.press('End');
          assert.deepEqual(await order('offer'), ['O03', 'O01', 'O02']);
          assert.equal(await offerMode.evaluate(el => document.activeElement === el), true);
          assert.notDeepEqual(await order('buyer'), example.buyers.map(row => row.id));
          assert.notDeepEqual(await order('offer'), example.offers.map(row => row.id));
          assert.deepEqual(await exportJson(page, item.export), example);
          await page.locator('#load-room').click();
          assert.deepEqual(await order('offer'), example.offers.map(row => row.id));
          await page.locator('#buyer-tab').click();
          assert.deepEqual(await order('buyer'), example.buyers.map(row => row.id));
          assert.deepEqual(await exportJson(page, item.export), example);

          // Renaming a previewed row must also rename its actions without moving focus.
          const buyer = page.locator('#buyer-rows [data-id="B01"]');
          const offer = page.locator('#offer-rows [data-id="O01"]');
          const card = page.locator('#tier-editors fieldset').first();
          const checkActions = async (scope, names) => {
            for (const name of names) {
              assert.equal(await scope.getByRole('button', { name, exact: true }).count(), 1, name);
            }
          };
          await page.locator('#preview-buyer-sort').click();
          await buyer.locator('[data-field="label"]').fill('Maple row');
          await checkActions(buyer, ['Remove Maple row (B01)', 'Duplicate Maple row']);
          await page.locator('#merchant-tab').click();
          await page.locator('#preview-offer-sort').click();
          await card.getByRole('button', { name: /Add price tier/ }).press('Enter');
          const merchant = offer.locator('[data-field="merchant"]');
          await merchant.fill('Harbour Mill');
          assert.equal(await merchant.evaluate(el => document.activeElement === el), true);
          await checkActions(offer, ['Remove Harbour Mill (O01)', 'Duplicate Harbour Mill',
            'Copy Harbour Mill as a new price-tier set', 'Copy Harbour Mill as a pickup offer']);
          await checkActions(card, ['Remove tier 1 for Harbour Mill', 'Add price tier for Harbour Mill']);
          await page.locator('#buyer-tab').click();

          // A repeated sort keeps the current review. Only a real change creates an undo step.
          await page.locator('#cart-review summary').click();
          for (const kind of ['buyer', 'offer']) {
            const tab = page.locator(kind === 'buyer' ? '#buyer-tab' : '#merchant-tab');
            const apply = page.locator('#apply-' + kind + '-sort');
            const previous = await exportJson(page, item.export);
            await tab.click();
            await apply.press('Enter');
            const sorted = await exportJson(page, item.export);
            assert.notDeepEqual(sorted, previous);
            await page.locator('#buyer-tab').click();
            await page.locator('#cart-review-run').click();
            const packet = await exportJson(page, '#cart-review-export');
            await tab.click();
            await page.locator('#preview-' + kind + '-sort').click();
            await apply.press('Enter');
            assert.match(await page.locator('#status').textContent(), /already/);
            await page.locator('#buyer-tab').click();
            assert.deepEqual(await exportJson(page, '#cart-review-export'), packet);
            assert.deepEqual(await exportJson(page, item.export), sorted);
            await page.locator('#undo-button').click();
            assert.deepEqual(await exportJson(page, item.export), previous);
            assert.ok(await page.locator('#cart-review-export').isDisabled());
          }

          // A file selection invalidates both a displayed comparison and a pending read.
          const openRoom = await exportJson(page, item.export);
          await page.locator('#merchant-tab').click();
          const choose = (side, room) => page.locator('#compare-offer-json-' + side).setInputFiles({
            name: side + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(room)),
          });
          const compare = page.locator('#compare-offer-identity');
          const report = page.locator('#offer-identity-compare');
          await choose('left', example);
          await choose('right', { ...example, currency: example.currency === 'USD' ? 'EUR' : 'USD' });
          await compare.press('Enter');
          await report.waitFor();
          assert.match(await report.textContent(), /different currencies/);
          await choose('left', openRoom);
          assert.ok(await report.isHidden());
          assert.equal(await report.textContent(), '');

          await page.locator('#compare-offer-json-right').evaluate(input => {
            const file = input.files[0];
            const original = file.text();
            file.text = () => new Promise(resolve => { window.finishPreviousRoom = () => resolve(original); });
          });
          await compare.press('Enter');
          await page.waitForFunction(() => window.finishPreviousRoom);
          await choose('right', openRoom);
          await compare.press('Enter');
          await report.waitFor();
          await page.evaluate(async () => {
            window.finishPreviousRoom();
            delete window.finishPreviousRoom;
            await new Promise(requestAnimationFrame);
          });
          assert.doesNotMatch(await report.textContent(), /different currencies/);
          assert.deepEqual(await exportJson(page, item.export), openRoom);
          await page.locator('#buyer-tab').click();

          // Resetting one selector leaves the other filters active.
          await page.locator('[data-preset="neighbourhood"]').click();
          const checkCount = async (kind, shown) => {
            const rows = page.locator('#' + kind + '-rows tr[data-id]:not([hidden])');
            assert.equal(await rows.count(), shown);
            const total = example[kind + 's'].length;
            const message = await page.locator('#status').textContent();
            assert.ok(message.startsWith(`Showing ${shown} of ${total} ${kind}s.`), message);
          };
          await filter.selectOption('Dark roast');
          const edge = page.locator('#edge-winner-allocated');
          await edge.selectOption('hide-first');
          await edge.selectOption('all');
          await checkCount('buyer', 3);
          await filter.selectOption('');
          await checkCount('buyer', 5);
          await page.locator('#merchant-tab').click();
          const hideRoom = page.locator('#hide-offers-with-remaining-capacity');
          await hideRoom.check();
          await fulfillment.selectOption('shipping');
          await checkCount('offer', 0);
          await fulfillment.selectOption('all');
          await checkCount('offer', 0);
          await hideRoom.uncheck();
          await hideLocked.check();
          await fulfillment.selectOption('shipping');
          await checkCount('offer', 2);
          await hideLocked.uncheck();
          await fulfillment.selectOption('all');
          await checkCount('offer', 3);
          assert.deepEqual(await exportJson(page, item.export), example);
          await page.locator('#offer-rows [data-id="O01"] [data-field="capacity"]').fill('0');
          await fulfillment.selectOption('shipping');
          assert.match(await page.locator('#status').textContent(), /capacity must be/);
          await fulfillment.selectOption('all');

          // Arrow keys can change fulfillment without ending the keyboard visit to a filtered row.
          await page.locator('[data-preset="neighbourhood"]').click();
          await page.locator('#merchant-tab').click();
          await fulfillment.selectOption('shipping');
          await page.locator('#preview-offer-sort').press('Enter');
          const offerOrder = await order('offer');
          const offerRow = page.locator('#offer-rows [data-id="O02"]');
          const picker = offerRow.locator('[data-field="fulfillment"]');
          await picker.focus();
          await page.keyboard.press('ArrowDown');
          assert.equal(await picker.inputValue(), 'pickup');
          assert.ok(await picker.evaluate(el => el === document.activeElement));
          await page.keyboard.press('ArrowUp');
          assert.equal(await picker.inputValue(), 'shipping');
          await page.keyboard.press('ArrowDown');
          await page.keyboard.press('Tab');
          assert.ok(await offerRow.locator(':focus').count());
          await fulfillment.focus();
          assert.ok(await offerRow.isHidden());
          const changed = structuredClone(example);
          changed.offers[1].fulfillment = 'pickup';
          assert.deepEqual(await exportJson(page, item.export), changed);
          await fulfillment.selectOption('pickup');
          await picker.press('ArrowUp');
          assert.ok(await picker.evaluate(el => el === document.activeElement));
          await fulfillment.focus();
          assert.ok(await offerRow.isHidden());
          await fulfillment.selectOption('all');
          assert.deepEqual(await order('offer'), offerOrder);
          assert.deepEqual(await exportJson(page, item.export), example);
          await page.locator('#undo-button').click();
          assert.deepEqual(await exportJson(page, item.export), changed);

          // Reordering an active preview waits for a committed edit and leaves saved order alone.
          for (const [kind, field, id, value, expectedOrder, blockedBy] of [
            ['buyer', 'label', 'B01', 'ZZZ', ['B02', 'B03', 'B04', 'B05', 'B01']],
            ['buyer', 'quantity', 'B01', '7', ['B01', 'B03', 'B02', 'B05', 'B04']],
            ['offer', 'unitPrice', 'O01', '10', ['O01', 'O03', 'O02']],
            ['offer', 'capacity', 'O02', '40', ['O02', 'O03', 'O01']],
            ['buyer', 'label', 'B01', 'ZZZ', ['B02', 'B03', 'B04', 'B05', 'B01'], 'buyer'],
            ['offer', 'unitPrice', 'O01', '10', ['O01', 'O03', 'O02'], 'buyer'],
            ['buyer', 'quantity', 'B01', '7', ['B01', 'B03', 'B02', 'B05', 'B04'], 'offer'],
            ['offer', 'capacity', 'O02', '40', ['O02', 'O03', 'O01'], 'offer'],
          ]) {
            await page.locator('[data-preset="neighbourhood"]').click();
            await page.locator(kind === 'buyer' ? '#buyer-tab' : '#merchant-tab').click();
            await page.locator('#' + kind + '-sort-mode').selectOption(field);
            await page.locator('#preview-' + kind + '-sort').press('Enter');
            const initialOrder = await order(kind);
            const tab = table => page.locator(table === 'buyer' ? '#buyer-tab' : '#merchant-tab').click();
            let category;
            let previousCategory;
            if (blockedBy) {
              await tab(blockedBy);
              category = page.locator('#' + blockedBy + '-rows [data-field="category"]').first();
              previousCategory = await category.inputValue();
              await category.fill('');
              await category.press('Tab');
              await tab(kind);
            }
            const input = page.locator('#' + kind + '-rows [data-id="' + id + '"] [data-field="' + field + '"]');
            await input.fill(value);
            assert.equal(await input.evaluate(el => document.activeElement === el), true);
            assert.deepEqual(await order(kind), initialOrder);
            await input.press('Tab');
            if (blockedBy) {
              assert.match(await page.locator('#save-state').textContent(), /Invalid/);
              assert.deepEqual(await order(kind), initialOrder);
              await tab(blockedBy);
              await category.fill(previousCategory);
              if (blockedBy === kind) assert.deepEqual(await order(kind), initialOrder);
              await category.press('Tab');
              await tab(kind);
            }
            assert.deepEqual(await order(kind), expectedOrder);
            const edited = await exportJson(page, item.export);
            assert.deepEqual(edited[kind + 's'].map(row => row.id), example[kind + 's'].map(row => row.id));
            await page.locator('#apply-' + kind + '-sort').press('Enter');
            assert.deepEqual(await order(kind), expectedOrder);
            await page.locator('#undo-button').click();
            assert.deepEqual(await exportJson(page, item.export), edited);
          }
          await page.locator('#buyer-tab').click();

          // Filters must leave the chosen load, delete and comparison targets alone.
          await page.locator('[data-preset="neighbourhood"]').click();
          const roomTitle = page.locator('#scenario-title');
          const snapshots = page.locator('#saved-rooms');
          for (const name of ['Birch', 'Cedar']) {
            await roomTitle.fill(name);
            await page.locator('#save-room').click();
          }
          await roomTitle.fill('Working');
          await snapshots.selectOption('2');
          await page.locator('#compare-room-a').selectOption('2');
          await page.locator('#compare-room-b').selectOption('1');
          await hideFilled.check();
          await page.locator('#merchant-tab').click();
          await fulfillment.selectOption('shipping');
          await page.locator('#buyer-tab').click();
          await page.locator('#compare-three').click();
          const names = await page.locator('#three-room-summary tbody tr:first-child td').allTextContents();
          assert.deepEqual(names.slice(-3), ['Working', 'Cedar', 'Birch']);
          await page.locator('#load-room').click();
          assert.equal(await roomTitle.inputValue(), 'Cedar');
          await page.locator('#delete-room').click();
          assert.equal(await snapshots.locator('option').count(), 2);
          await page.reload();
          await openPanels(page);
          assert.ok(await hideFilled.isChecked());
          assert.equal(await fulfillment.inputValue(), 'shipping');
          assert.ok(await page.locator('#save-room').isEnabled());
          assert.deepEqual(await snapshots.locator('option').allTextContents(), ['1. ' + example.title, '2. Birch']);
          await hideFilled.uncheck();
          await snapshots.selectOption('1');
          await page.locator('#load-room').click();
          assert.deepEqual(await exportJson(page, item.export), { ...example, title: 'Birch' });
        }
      }
      if (mode === 'storage-unavailable') {
        await edit(page, item, item.value);
        const storageStatus = item.id === 'common-cart' ? '#save-state' : item.id === 'weekend-gap' ? '#storage-status' : item.status;
        await page.waitForFunction(selector => /unavailable|could not|preserved/i.test(document.querySelector(selector)?.textContent || ''), storageStatus);
        assert.deepEqual(await exportJson(page, item.export), saved, `${item.id}: export without storage`);
      }
      if (preserveStorage) {
        await edit(page, item, item.alternate);
        await page.waitForFunction(selector => /preserved/i.test(document.querySelector(selector)?.textContent || ''), item.status);
        if (item.id === 'partnership-breakpoint') {
          await page.locator('[data-action="case-name"]').fill('Synthetic recovery case');
          await page.locator('[data-action="save-case"]').click();
          assert.match(await page.locator(item.status).innerText(), /library.*preserved/i);
        }
        assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), storageKeys), storageKeys.map(() => preserved), `${item.id}: unreadable bytes preserved`);
        await edit(page, item, item.value);
        assert.deepEqual(await exportJson(page, item.export), saved, `${item.id}: export remains available with unreadable storage`);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator(item.field).first().focus();
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.activeElement !== document.body), `${item.id}: keyboard focus`);
      await page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      if (process.env.BROWSER_EVIDENCE_DIR && mode === 'file') {
        await mkdir(process.env.BROWSER_EVIDENCE_DIR, { recursive: true });
        await page.screenshot({ path: resolve(process.env.BROWSER_EVIDENCE_DIR, `${item.id}-390px.png`) });
      }
      const overflow = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth,
        elements: [...document.querySelectorAll('body *')].filter(node => node.scrollWidth > node.clientWidth + 3).slice(0, 25).map(node => ({ node: `${node.tagName}#${node.id}.${node.className}`, client: node.clientWidth, scroll: node.scrollWidth, overflow: getComputedStyle(node).overflowX, left: node.getBoundingClientRect().left, right: node.getBoundingClientRect().right })) }));
      assert.ok(overflow.width <= overflow.viewport + 1, `${item.id}: 390px page overflow ${JSON.stringify(overflow)}`);
      assert.deepEqual(errors, [], `${item.id}: browser errors`);
      assert.deepEqual(remoteRequests, [], `${item.id}: external requests`);
      console.log(`PASS ${item.id} ${mode}: edit, visible result, JSON round trip, rejected import, focus, 390px, no external requests`);
      await context.close();
    }
  }
  console.log(`Browser: Chromium ${browser.version()}; platform: ${process.platform}`);
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
