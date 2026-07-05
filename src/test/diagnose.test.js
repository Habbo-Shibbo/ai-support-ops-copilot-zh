import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose } from '../lib/diagnose.js';
import { keywordFallback } from '../lib/classify.js';

// Use the deterministic keyword classifier in tests — fast, free, no live
// Claude call per test. Production defaults to the real classifyTicket.
const classify = (text) => keywordFallback(text);

const base = {
  traffic_split: { control: 0.5, variant: 0.5 },
  script_status: 'enabled',
  webpixel_status: 'enabled',
  audience_filter_enabled: false,
  theme_updated_during_test: false,
  theme_snippet_status: 'clean',
  launched_at: new Date(Date.now() - 5 * 86400000).toISOString(),
  control_visitors: 5000,
  variant_visitors: 5000,
};

test('orphaned liquid snippet wins regardless of other fields', async () => {
  const exp = { ...base, theme_snippet_status: 'orphaned_reference' };
  const result = await diagnose(exp, 'I see a liquid error on my storefront', classify);
  assert.equal(result.rootCause, 'orphaned_liquid_snippet');
  assert.equal(result.escalate, false);
});

test('disabled script explains missing data even with a perfectly balanced split', async () => {
  const exp = { ...base, script_status: 'disabled' };
  const result = await diagnose(exp, 'no data showing up in analytics', classify);
  assert.equal(result.rootCause, 'tracking_disabled');
});

test('freshly launched experiment with "no data" complaint is a cache false positive', async () => {
  const exp = { ...base, launched_at: new Date(Date.now() - 30 * 60000).toISOString() };
  const result = await diagnose(exp, 'nothing is showing in my analytics dashboard', classify);
  assert.equal(result.rootCause, 'cache_window_false_positive');
});

test('shopify order mismatch complaint is attribution, not a tracking bug', async () => {
  const result = await diagnose(base, "the order count in ExperimentOps doesn't match Shopify, why?", classify);
  assert.equal(result.rootCause, 'attribution_definition_mismatch');
});

test('small-sample skew complaint resolves to normal random variance, not escalated', async () => {
  const exp = { ...base, control_visitors: 60, variant_visitors: 40 };
  const result = await diagnose(exp, 'my 50/50 split looks like 60/40, is this broken?', classify);
  assert.equal(result.rootCause, 'normal_random_variance');
  assert.equal(result.escalate, false);
});

test('audience filter explains an intentional skew', async () => {
  const exp = { ...base, audience_filter_enabled: true, control_visitors: 8000, variant_visitors: 2000 };
  const result = await diagnose(exp, 'why is my traffic split so imbalanced?', classify);
  assert.equal(result.rootCause, 'intentional_filter_skew');
});

test('freshly launched experiment with vague "not working" complaint is still a cache false positive, not unclassified', async () => {
  // regression: a real customer said "I just installed your tool and it's
  // not working" — the original regex only matched "no data"/"missing" and
  // missed this, silently falling through to the unclassified/escalate path.
  const exp = { ...base, launched_at: new Date(Date.now() - 25 * 60000).toISOString() };
  const result = await diagnose(exp, "I just installed your tool and it's not working", classify);
  assert.equal(result.rootCause, 'cache_window_false_positive');
  assert.equal(result.escalate, false);
});

test('large-sample unexplained skew escalates to engineering', async () => {
  const exp = { ...base, control_visitors: 5500, variant_visitors: 4500 };
  const result = await diagnose(exp, 'traffic distribution is way off from my 50/50 setting', classify);
  assert.equal(result.rootCause, 'unexplained_srm');
  assert.equal(result.escalate, true);
});

test('regression: "traffic dispersion is following my set up" classifies as traffic_split, not unclassified', async () => {
  // the actual real-world phrasing that slipped through before classify.js existed
  const exp = { ...base, control_visitors: 5500, variant_visitors: 4500 };
  const result = await diagnose(exp, "I don't think your traffic dispersion is following my set up", classify);
  assert.equal(result.rootCause, 'unexplained_srm');
});

test('vague ticket with no real symptom stays unclassified (honest "needs a human" path)', async () => {
  const result = await diagnose(base, 'something seems off', classify);
  assert.equal(result.rootCause, 'unclassified');
  assert.equal(result.escalate, true);
});

test('regression: "conversion rate is correct" doubts get a real two-proportion z-test, not unclassified', async () => {
  // a complaint that's neither traffic_split, no_data, shopify_mismatch, nor
  // liquid_error — used to fall through to unclassified/escalate. This is
  // exactly what twoProportionZTest (lib/stats.js) was built for.
  const exp = { ...base, control_conversions: 150, variant_conversions: 200 };
  const result = await diagnose(exp, "I don't think your conversion rate is correct", classify);
  assert.equal(result.rootCause, 'confirmed_conversion_lift');
  assert.equal(result.escalate, false);
  assert.ok(result.zTest.significant);
});

test('conversion rate doubt with insufficient sample stays inconclusive, not escalated', async () => {
  const exp = { ...base, control_visitors: 8000, variant_visitors: 2000, control_conversions: 240, variant_conversions: 70 };
  const result = await diagnose(exp, 'conversion rate looks off to me', classify);
  assert.equal(result.rootCause, 'conversion_rate_inconclusive');
  assert.equal(result.escalate, false);
});

test('conversion rate doubt on a filtered experiment includes the selection-bias caveat', async () => {
  const exp = { ...base, audience_filter_enabled: true, control_visitors: 8000, variant_visitors: 2000, control_conversions: 240, variant_conversions: 70 };
  const result = await diagnose(exp, 'conversion rate looks off to me', classify);
  assert.match(result.summary, /audience filter enabled/);
});

test('exp_107 case: significant lift on a filtered experiment escalates instead of confirming the lift', async () => {
  // same visitor skew as exp_106, but conversions chosen so the z-test IS
  // significant — this is the confounding case that needs human
  // verification, since our schema has no segment-level data to test it.
  const exp = { ...base, audience_filter_enabled: true, control_visitors: 8000, variant_visitors: 2000, control_conversions: 240, variant_conversions: 100 };
  const result = await diagnose(exp, 'conversion rate looks off to me', classify);
  assert.equal(result.rootCause, 'confounded_conversion_lift');
  assert.equal(result.escalate, true);
  assert.ok(result.zTest.significant);
});
