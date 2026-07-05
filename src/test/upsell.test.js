import test from 'node:test';
import assert from 'node:assert/strict';
import { detectUpsellSignal } from '../lib/upsell.js';

const starterStore = { plan_tier: 'starter' };
const growthStore = { plan_tier: 'growth' };
const scaleStore = { plan_tier: 'scale' };
const proStore = { plan_tier: 'pro' };

test('starter asking about price testing fires a growth upsell worth $1,200/yr', () => {
  const signal = detectUpsellSignal('Hey, can we also test different prices on our store?', starterStore);
  assert.ok(signal);
  assert.equal(signal.fromTier, 'starter');
  assert.equal(signal.toTier, 'growth');
  assert.equal(signal.trigger, 'feature_request:price_testing');
  assert.equal(signal.arrDelta, (199 - 99) * 12);
});

test('growth customer asking about price testing is NOT an upsell (already unlocked)', () => {
  assert.equal(detectUpsellSignal('how do I set up a price test?', growthStore), null);
});

test('growth asking for priority support fires a scale upsell', () => {
  const signal = detectUpsellSignal('Do you offer priority support? We need faster answers.', growthStore);
  assert.ok(signal);
  assert.equal(signal.toTier, 'scale');
  assert.equal(signal.arrDelta, (399 - 199) * 12);
});

test('scale asking for a dedicated slack channel fires a pro upsell', () => {
  const signal = detectUpsellSignal('Could we get a dedicated Slack channel with your team?', scaleStore);
  assert.ok(signal);
  assert.equal(signal.toTier, 'pro');
  assert.equal(signal.arrDelta, (599 - 399) * 12);
});

test('order limit complaint suggests the next tier up', () => {
  const signal = detectUpsellSignal('We hit our monthly order limit and checkouts are erroring', growthStore);
  assert.ok(signal);
  assert.equal(signal.fromTier, 'growth');
  assert.equal(signal.toTier, 'scale');
  assert.equal(signal.trigger, 'plan_limit');
});

test('pro customer never generates an upsell signal', () => {
  assert.equal(detectUpsellSignal('we exceeded our order limit again', proStore), null);
  assert.equal(detectUpsellSignal('can we do price testing?', proStore), null);
});

test('ordinary bug reports carry no upsell signal', () => {
  assert.equal(detectUpsellSignal('traffic split looks uneven on our test', starterStore), null);
  assert.equal(detectUpsellSignal('no data showing in analytics', growthStore), null);
});

test('missing plan_tier defaults to starter (most upsell-sensitive)', () => {
  const signal = detectUpsellSignal('can I run a pricing test?', {});
  assert.ok(signal);
  assert.equal(signal.fromTier, 'starter');
});
