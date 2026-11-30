import test from 'node:test';
import assert from 'node:assert/strict';
import { compareMetrics, discoverMetrics } from '../scripts/experiment-metrics.mjs';
import { clonePreset as deal, createPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { clonePreset as cart, createCartReviewPacket } from '../apps/common-cart/src/model.js';
import { createAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { fixture } from '../apps/smallest-agreement/tests/review-fixture.mjs';
import { createWeekendReviewPacket, DEFAULT_SCENARIO } from '../apps/weekend-gap/src/model.js';

const slack = config => createPartnershipReviewPacket(config, 'slack');
const coverage = config => createCartReviewPacket(config, 'coverage');
const margin = proposal => createAgreementReviewPacket(proposal, 'margin');
const days = scenario => createWeekendReviewPacket(scenario, 'days');
const cell = (rows, row, metric) => rows.find(value => value.row === row && value.metric === metric);

test('partnership discovery and comparison use participant IDs across reorder and rename, retain null and report currency', () => {
  const config = deal('balanced');
  config.deal.currency = 'AUD';
  const before = slack(config);
  assert.deepEqual(discoverMetrics(before).rows.map(r => r.id), ['distributor', 'liquidity-partner', 'platform']);
  const oldSlack = before.review.rows[0][1];
  config.participants[0].fixedMonthlyCost += 10;
  config.participants[0].name = 'New platform name';
  delete config.participants[0].capacity;
  config.participants.reverse();
  const differences = compareMetrics(before, slack(config));
  assert.equal(differences.length, 9);
  assert.deepEqual(cell(differences, 'platform', 'profit-slack'), {metric: 'profit-slack', row: 'platform',
    before: oldSlack, after: oldSlack - 10, delta: -10, unit: 'AUD/month', label: 'Platform -> New platform name'});
  const capacity = cell(differences, 'platform', 'capacity-slack');
  assert.deepEqual([capacity.before, capacity.after, capacity.delta, capacity.unit], [30000, null, null, 'transactions/month']);
  assert.equal(cell(differences, 'distributor', 'volume-slack').delta, 0);
});

test('cart distinguishes zero coverage from missing identity and refuses ambiguous display matches', () => {
  const config = cart('neighbourhood');
  const before = coverage(config);
  assert.deepEqual(discoverMetrics(before).metrics.map(m => m.id), ['requested-units', 'offer-count']);
  config.buyers[3].quantity += 2;
  config.buyers.reverse();
  const changed = compareMetrics(before, coverage(config));
  assert.equal(cell(changed, 'B04', 'requested-units').delta, 2);
  assert.equal(cell(changed, 'B04', 'offer-count').before, 0);
  config.buyers[0].id = 'replacement';
  assert.throws(() => compareMetrics(before, coverage(config)), /row IDs differ/);
  config.buyers[0].label = config.buyers[1].label;
  assert.throws(() => discoverMetrics(coverage(config)), /Ambiguous native actor/);
});

test('package outcome retains both contexts when the variant falls back to the original proposal', () => {
  const proposal = fixture();
  const before = margin(proposal);
  proposal.threshold = 100;
  const after = margin(proposal);
  const diff = compareMetrics(before, after);
  assert.equal(diff.length, 4);
  const measured = cell(diff, 'package', 'margin');
  assert.ok(measured.label.includes('Recommended package -> Original package'));
  assert.equal(measured.before, before.review.rows[0][3]);
  assert.equal(measured.after, after.review.rows[0][3]);
  assert.equal(measured.delta, measured.after - measured.before);
  assert.equal(measured.unit, 'percentage points');
  assert.equal(cell(diff, 'package', 'threshold').delta, 40);
});

test('weekend measurements join by modeled weekday, retaining distinct AUD versus AUD-hour units', () => {
  const baseline = days(DEFAULT_SCENARIO);
  const variant = days({...DEFAULT_SCENARIO, redemptionDemandAud: 0});
  const diff = compareMetrics(baseline, variant);
  assert.deepEqual(discoverMetrics(baseline).rows.map(r => r.id), ['friday', 'monday', 'saturday', 'sunday']);
  const friday = baseline.review.rows.find(r => r[0] === 'Friday');
  assert.deepEqual(cell(diff, 'friday', 'demand'), {metric: 'demand', row: 'friday', before: friday[2],
    after: 0, delta: -friday[2], unit: 'AUD', label: 'Friday'});
  assert.equal(cell(diff, 'sunday', 'queue-exposure').unit, 'AUD-hours');
  assert.equal(cell(diff, 'saturday', 'peak-queue').unit, 'AUD');
  assert.equal(cell(diff, 'monday', 'hours').delta, 0);
});

test('cross-currency, cross-contract, unsupported tool and edited native results are rejected', () => {
  const config = deal('balanced');
  const packet = slack(config);
  config.deal.currency = 'USD';
  assert.throws(() => compareMetrics(packet, slack(config)), /currency/);
  assert.throws(() => compareMetrics(packet, coverage(cart())), /workbench/);
  assert.throws(() => discoverMetrics(createPartnershipReviewPacket(config, 'fees')), /Unsupported/);
  packet.review.rows[0][1] += 1;
  assert.throws(() => discoverMetrics(packet), /does not match/);
});
