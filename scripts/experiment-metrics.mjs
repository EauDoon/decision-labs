// Measured values always come from native replay. Display labels identify a
// row only inside its own packet; scenario IDs identify actors across packets.
import { replayPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';
import { replayCartReviewPacket } from '../apps/common-cart/src/model.js';
import { replayAgreementReviewPacket } from '../apps/smallest-agreement/src/model.js';
import { replayWeekendReviewPacket } from '../apps/weekend-gap/src/model.js';

const weekdays = new Set(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
const contracts = new Map([
  ['partnership-review', {
    app: 'partnership-breakpoint', tool: 'slack', replay: replayPartnershipReviewPacket,
    actors: 'participants', labelKey: 'name', rowColumn: 'Participant',
    metrics: [
      ['profit-slack', 'Profit above floor', currency => currency + '/month'],
      ['volume-slack', 'Volume above commitment', 'transactions/month'],
      ['capacity-slack', 'Capacity remaining', 'transactions/month'],
    ],
  }],
  ['common-cart-review', {
    app: 'common-cart', tool: 'coverage', replay: replayCartReviewPacket,
    actors: 'buyers', labelKey: 'label', rowColumn: 'Private buyer',
    metrics: [
      ['requested-units', 'Requested units', 'units'],
      ['offer-count', 'Offers including this buyer', 'offers'],
    ],
  }],
  ['agreement-review', {
    app: 'smallest-agreement', tool: 'margin', replay: replayAgreementReviewPacket, rowColumn: 'Package',
    metrics: [
      ['approval', 'Approval %', '%'], ['threshold', 'Threshold %', '%'],
      ['margin', 'Margin points', 'percentage points'], ['change-cost', 'Change cost', 'declared cost units'],
    ],
  }],
  ['weekend-review', {
    app: 'weekend-gap', tool: 'days', replay: replayWeekendReviewPacket, rowColumn: 'Day',
    metrics: [
      ['hours', 'Modeled hours', 'hours'], ['demand', 'Demand arrived AUD', 'AUD'],
      ['settled', 'Settled AUD', 'AUD'], ['queue-exposure', 'Queue AUD-hours', 'AUD-hours'],
      ['peak-queue', 'Peak end-hour queue AUD', 'AUD'],
    ],
  }],
]);

function identifyRows(contract, packet) {
  const labelIndex = packet.review.columns.indexOf(contract.rowColumn);
  if (labelIndex < 0) throw Error('Missing native identity column.');
  const labels = new Map();
  if (contract.actors) {
    for (const actor of packet.scenario[contract.actors]) {
      const label = actor[contract.labelKey];
      if (labels.has(label)) throw Error('Ambiguous native actor label. Choose distinct labels before authoring an experiment.');
      labels.set(label, actor.id);
    }
    if (labels.size !== packet.review.rows.length) throw Error('Native actor and measurement row sets differ.');
  } else if (contract.tool === 'margin' && packet.review.rows.length !== 1) {
    throw Error('Expected one native package outcome.');
  }
  const rows = new Map();
  for (const cells of packet.review.rows) {
    const label = cells[labelIndex];
    let id;
    if (contract.actors) id = labels.get(label);
    else if (contract.tool === 'margin') id = 'package';
    else if (weekdays.has(label)) id = label.toLowerCase();
    if (typeof id !== 'string' || !id || rows.has(id)) throw Error('Missing or ambiguous native row identity.');
    rows.set(id, {id, label, cells});
  }
  return rows;
}

function projection(candidate) {
  const contract = contracts.get(candidate?.format);
  if (!contract || contract.tool !== candidate.tool) throw Error('Unsupported native measurement contract.');
  const packet = contract.replay(candidate);
  const {currency, columns} = packet.review;
  const metrics = contract.metrics.map(([id, label, units]) => {
    const index = columns.indexOf(label);
    if (index < 0 || columns.lastIndexOf(label) !== index) throw Error('Missing or ambiguous native metric column.');
    return {id, label, unit: typeof units === 'function' ? units(currency) : units, index};
  });
  const rows = identifyRows(contract, packet);
  return {app: contract.app, tool: contract.tool, currency, metrics, rows};
}

export function discoverMetrics(packet) {
  const {app, tool, metrics, rows} = projection(packet);
  return {app, tool, metrics: metrics.map(({id, label, unit}) => ({id, label, unit})),
    rows: [...rows.keys()].sort().map(id => ({id, label: rows.get(id).label}))};
}

function reading(row, index) {
  const cell = row.cells[index];
  if (cell === null || Number.isFinite(cell)) return cell;
  throw Error('Invalid numeric native measurement.');
}

export function nativeMeasurement(packet, rowId, metricId) {
  const view = projection(packet);
  const row = view.rows.get(rowId);
  const metric = view.metrics.find(item=>item.id === metricId);
  if (!row || !metric) throw Error('Unknown native row or metric for the sweep.');
  return {app:view.app, tool:view.tool, row:rowId, metric:metricId, label:row.label,
    unit:metric.unit, value:reading(row,metric.index)};
}

export function compareMetrics(before, after) {
  const a = projection(before);
  const b = projection(after);
  if (a.app !== b.app || a.tool !== b.tool || a.currency !== b.currency) {
    throw Error('Native measurements must share a workbench, tool and currency.');
  }
  const ids = [...a.rows.keys()].sort();
  if (a.rows.size !== b.rows.size || ids.some(id => !b.rows.has(id))) {
    throw Error('Native row IDs differ between baseline and variant.');
  }
  const result = [];
  for (const id of ids) {
    const left = a.rows.get(id), right = b.rows.get(id);
    const label = left.label === right.label ? right.label : left.label + ' -> ' + right.label;
    a.metrics.forEach((metric, i) => {
      const initial = reading(left, metric.index), changed = reading(right, b.metrics[i].index);
      const difference = initial === null || changed === null ? null : changed - initial;
      result.push({metric: metric.id, row: id, before: initial, after: changed,
        delta: Number.isFinite(difference) ? difference : null, unit: metric.unit,
        ...(metric.unit === '%' ? {deltaUnit:'percentage points'} : {}), label});
    });
  }
  return result;
}
