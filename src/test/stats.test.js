import { test } from 'node:test';
import assert from 'node:assert/strict';
import { srmTest, twoProportionZTest, chiSquarePValue } from '../lib/stats.js';

test('chiSquarePValue matches known table value (stat=3.841, df=1 -> p~0.05)', () => {
  const p = chiSquarePValue(3.841, 1);
  assert.ok(Math.abs(p - 0.05) < 0.001, `expected ~0.05, got ${p}`);
});

test('srmTest: small-sample 60/40 from 100 flips is NOT flagged (ExperimentOps docs: short-term noise is normal)', () => {
  const result = srmTest([60, 40], [0.5, 0.5]);
  assert.equal(result.srmDetected, false);
});

test('srmTest: balanced 50/50 split is never flagged regardless of volume', () => {
  const result = srmTest([5000, 5000], [0.5, 0.5]);
  assert.equal(result.srmDetected, false);
  assert.ok(result.pValue > 0.9);
});

test('srmTest: persistent 55/45 skew at large volume (the ExperimentOps docs example) IS flagged', () => {
  // docs: "a split that's significantly different—like 55% vs. 45%—signals an issue"
  // at meaningful volume, not at 10 visitors.
  const result = srmTest([5500, 4500], [0.5, 0.5]);
  assert.equal(result.srmDetected, true);
  assert.ok(result.pValue < 0.001);
});

test('srmTest: 55/45 at tiny volume is NOT flagged (same ratio, but no statistical power)', () => {
  const result = srmTest([11, 9], [0.5, 0.5]);
  assert.equal(result.srmDetected, false);
});

test('srmTest: throws if expectedRatio does not sum to 1', () => {
  assert.throws(() => srmTest([50, 50], [0.5, 0.6]));
});

test('srmTest: handles 70/30 intentional split correctly (no false SRM)', () => {
  const result = srmTest([7020, 2980], [0.7, 0.3]);
  assert.equal(result.srmDetected, false);
});

test('twoProportionZTest: detects a real conversion lift', () => {
  const control = { visitors: 5000, conversions: 150 }; // 3.0%
  const variant = { visitors: 5000, conversions: 200 }; // 4.0%
  const result = twoProportionZTest(control, variant);
  assert.equal(result.significant, true);
  assert.ok(result.lift > 0);
});

test('twoProportionZTest: does not call noise significant', () => {
  const control = { visitors: 200, conversions: 10 };
  const variant = { visitors: 200, conversions: 11 };
  const result = twoProportionZTest(control, variant);
  assert.equal(result.significant, false);
});
