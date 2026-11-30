// Two independent synthetic cases for the worked decision in docs/WORKSHOP.md.
import { clonePreset as cart, createCartReviewPacket } from '../apps/common-cart/src/model.js';
import { clonePreset as deal, createPartnershipReviewPacket } from '../apps/partnership-breakpoint/src/model.js';

const entries = [
  {id: 'coffee', packet: createCartReviewPacket(cart('neighbourhood'), 'coverage')},
  {id: 'split', packet: createPartnershipReviewPacket(deal('balanced'), 'slack')},
];
process.stdout.write(JSON.stringify({format: 'decision-labs-casebook/v1', entries}) + '\n');
