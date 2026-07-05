// Frozen evaluation corpus: 62 synthetic tickets with ground-truth labels.
// Structure: every root cause gets 5 phrasing variants — 3 "keyword-friendly"
// (vocabulary the keyword fallback knows) and 2 "natural" (how customers
// actually write when they're annoyed) — so the keyword-vs-LLM classifier
// comparison measures something real. Ground truth = what a competent human
// support engineer would conclude from the same telemetry.
//
// expect.rootCause  — correct diagnosis
// expect.escalate   — should a human be pulled in?
// expect.upsell     — should an expansion-revenue signal fire?

const CORPUS = [
  // ── cache_window_false_positive (exp_102, live 25 min) ─────────────────────
  { id: 'cache-1', exp: 'exp_102', style: 'direct', text: 'Our price test on lunaria-skincare shows no data in analytics.', expect: { rootCause: 'cache_window_false_positive', escalate: false, upsell: false } },
  { id: 'cache-2', exp: 'exp_102', style: 'panicked', text: 'HELP — dashboard is completely missing data for our test, nothing is showing at all!!', expect: { rootCause: 'cache_window_false_positive', escalate: false, upsell: false } },
  { id: 'cache-3', exp: 'exp_102', style: 'typo', text: 'the analytics arent working, no data comming through for lunaria', expect: { rootCause: 'cache_window_false_positive', escalate: false, upsell: false } },
  { id: 'cache-4', exp: 'exp_102', style: 'natural', text: 'We just launched and the dashboard is still empty… did we set something up wrong?', expect: { rootCause: 'cache_window_false_positive', escalate: false, upsell: false } },
  { id: 'cache-5', exp: 'exp_102', style: 'natural', text: 'I started the experiment this morning and I see zero visitors so far. Is that normal?', expect: { rootCause: 'cache_window_false_positive', escalate: false, upsell: false } },

  // ── tracking_disabled (exp_105, WebPixel off — telemetry decides, any text) ─
  { id: 'track-1', exp: 'exp_105', style: 'direct', text: 'No data is showing for our birchwood-furniture price test since Tuesday.', expect: { rootCause: 'tracking_disabled', escalate: false, upsell: false } },
  { id: 'track-2', exp: 'exp_105', style: 'panicked', text: 'Tracking is completely broken, we are flying blind on our test!', expect: { rootCause: 'tracking_disabled', escalate: false, upsell: false } },
  { id: 'track-3', exp: 'exp_105', style: 'typo', text: 'analytics not workign at all, no visiters recorded for days', expect: { rootCause: 'tracking_disabled', escalate: false, upsell: false } },
  { id: 'track-4', exp: 'exp_105', style: 'natural', text: 'The numbers stopped updating a few days ago and now everything shows zero.', expect: { rootCause: 'tracking_disabled', escalate: false, upsell: false } },
  { id: 'track-5', exp: 'exp_105', style: 'verbose', text: 'We have been running this price experiment for three days and initially saw traffic, but at some point the visitor counts froze and conversions read zero across both groups. Can you check?', expect: { rootCause: 'tracking_disabled', escalate: false, upsell: false } },

  // ── orphaned_liquid_snippet (exp_103, telemetry decides, any text) ──────────
  { id: 'liquid-1', exp: 'exp_103', style: 'direct', text: 'Getting a Liquid error about a missing experimentops snippet on forge-and-anvil.', expect: { rootCause: 'orphaned_liquid_snippet', escalate: false, upsell: false } },
  { id: 'liquid-2', exp: 'exp_103', style: 'panicked', text: 'Our storefront shows a Liquid error to every visitor since the theme update — customers can see it!', expect: { rootCause: 'orphaned_liquid_snippet', escalate: false, upsell: false } },
  { id: 'liquid-3', exp: 'exp_103', style: 'typo', text: 'liqud error appearing on our theme, mentions experimentops asset misssing', expect: { rootCause: 'orphaned_liquid_snippet', escalate: false, upsell: false } },
  { id: 'liquid-4', exp: 'exp_103', style: 'natural', text: 'After we updated our theme yesterday there is an error message at the top of every page.', expect: { rootCause: 'orphaned_liquid_snippet', escalate: false, upsell: false } },
  { id: 'liquid-5', exp: 'exp_103', style: 'verbose', text: 'We recently published a new version of our theme and now the homepage renders a red error banner referencing a snippet that does not exist. We think it may be related to the A/B test we ran last month.', expect: { rootCause: 'orphaned_liquid_snippet', escalate: false, upsell: false } },

  // ── attribution_definition_mismatch (exp_101, needs shopify_mismatch class) ─
  { id: 'attrib-1', exp: 'exp_101', style: 'direct', text: 'Your numbers do not match Shopify — ExperimentOps shows different order counts than my Shopify admin.', expect: { rootCause: 'attribution_definition_mismatch', escalate: false, upsell: false } },
  { id: 'attrib-2', exp: 'exp_101', style: 'panicked', text: 'There is a discrepancy between Shopify and your dashboard, which one is wrong?!', expect: { rootCause: 'attribution_definition_mismatch', escalate: false, upsell: false } },
  { id: 'attrib-3', exp: 'exp_101', style: 'typo', text: 'shopify says 40 orders but experimentops says 33, the numbers dont match', expect: { rootCause: 'attribution_definition_mismatch', escalate: false, upsell: false } },
  { id: 'attrib-4', exp: 'exp_101', style: 'natural', text: 'The revenue in your report looks lower than what Shopify tells me for the same period.', expect: { rootCause: 'attribution_definition_mismatch', escalate: false, upsell: false } },
  { id: 'attrib-5', exp: 'exp_101', style: 'natural', text: 'Comparing your analytics against my Shopify sales report and the totals are off by about 15 percent.', expect: { rootCause: 'attribution_definition_mismatch', escalate: false, upsell: false } },

  // ── unexplained_srm (exp_101, needs traffic_split class; chi2 p<0.001) ──────
  { id: 'srm-1', exp: 'exp_101', style: 'direct', text: 'The traffic split on northwind-outdoors looks way off from 50/50.', expect: { rootCause: 'unexplained_srm', escalate: true, upsell: false } },
  { id: 'srm-2', exp: 'exp_101', style: 'panicked', text: 'Traffic allocation is completely skewed, control is getting way more visitors — something is wrong!', expect: { rootCause: 'unexplained_srm', escalate: true, upsell: false } },
  { id: 'srm-3', exp: 'exp_101', style: 'typo', text: 'the trafic distribution is uneven, one varient gets more people', expect: { rootCause: 'unexplained_srm', escalate: true, upsell: false } },
  { id: 'srm-4', exp: 'exp_101', style: 'natural', text: 'One side of my test keeps getting a thousand more visitors than the other. Should I be worried?', expect: { rootCause: 'unexplained_srm', escalate: true, upsell: false } },
  { id: 'srm-5', exp: 'exp_101', style: 'natural', text: 'My control group has 5500 people and the variant only 4500 — that does not seem like half and half to me.', expect: { rootCause: 'unexplained_srm', escalate: true, upsell: false } },

  // ── normal_random_variance (exp_104, traffic complaint, chi2 says noise) ────
  { id: 'noise-1', exp: 'exp_104', style: 'direct', text: 'The split on sundial-coffee looks like 60/40 instead of 50/50.', expect: { rootCause: 'normal_random_variance', escalate: false, upsell: false } },
  { id: 'noise-2', exp: 'exp_104', style: 'panicked', text: 'Traffic imbalance on our shipping test — the ratio is clearly not what we configured!', expect: { rootCause: 'normal_random_variance', escalate: false, upsell: false } },
  { id: 'noise-3', exp: 'exp_104', style: 'typo', text: 'visiter allocation looks skewed on sundial, 60 vs 40', expect: { rootCause: 'normal_random_variance', escalate: false, upsell: false } },
  { id: 'noise-4', exp: 'exp_104', style: 'natural', text: 'More people seem to land on the original version than the new one. Is the experiment broken?', expect: { rootCause: 'normal_random_variance', escalate: false, upsell: false } },
  { id: 'noise-5', exp: 'exp_104', style: 'natural', text: 'Sixty visitors went to control but only forty to the variant — why is it not even?', expect: { rootCause: 'normal_random_variance', escalate: false, upsell: false } },

  // ── intentional_filter_skew (exp_106, traffic complaint, filter enabled) ────
  { id: 'filter-1', exp: 'exp_106', style: 'direct', text: 'The traffic split on palette-and-paper is 80/20, we set 50/50.', expect: { rootCause: 'intentional_filter_skew', escalate: false, upsell: false } },
  { id: 'filter-2', exp: 'exp_106', style: 'panicked', text: 'Huge traffic imbalance on our campaign test — 8000 vs 2000 visitors, the allocation is broken!', expect: { rootCause: 'intentional_filter_skew', escalate: false, upsell: false } },
  { id: 'filter-3', exp: 'exp_106', style: 'typo', text: 'the split ratio on palette is way uneven, 4 to 1', expect: { rootCause: 'intentional_filter_skew', escalate: false, upsell: false } },
  { id: 'filter-4', exp: 'exp_106', style: 'natural', text: 'Only a fifth of my visitors ever see the variant. That cannot be right, can it?', expect: { rootCause: 'intentional_filter_skew', escalate: false, upsell: false } },
  { id: 'filter-5', exp: 'exp_106', style: 'verbose', text: 'We configured an even traffic split for the palette-and-paper price experiment but the dashboard consistently reports four times as many sessions in control as in the variant group.', expect: { rootCause: 'intentional_filter_skew', escalate: false, upsell: false } },

  // ── conversion_rate_inconclusive (exp_101, z=1.44 not significant) ──────────
  { id: 'convinc-1', exp: 'exp_101', style: 'direct', text: 'The conversion rate on the variant looks higher — is the difference real?', expect: { rootCause: 'conversion_rate_inconclusive', escalate: false, upsell: false } },
  { id: 'convinc-2', exp: 'exp_101', style: 'panicked', text: 'Our conversion rate seems better on the new price, can we roll it out today?!', expect: { rootCause: 'conversion_rate_inconclusive', escalate: false, upsell: false } },
  { id: 'convinc-3', exp: 'exp_101', style: 'typo', text: 'the converion rate looks diffrent between groups, is it signifcant?', expect: { rootCause: 'conversion_rate_inconclusive', escalate: false, upsell: false } },
  { id: 'convinc-4', exp: 'exp_101', style: 'natural', text: 'The new version seems to be selling slightly better. Can I trust that yet?', expect: { rootCause: 'conversion_rate_inconclusive', escalate: false, upsell: false } },
  { id: 'convinc-5', exp: 'exp_101', style: 'natural', text: 'Is the lift I am seeing on northwind real or just luck so far?', expect: { rootCause: 'conversion_rate_inconclusive', escalate: false, upsell: false } },

  // ── confounded_conversion_lift (exp_107, significant + filter → human) ──────
  { id: 'conf-1', exp: 'exp_107', style: 'direct', text: 'The conversion rate lift on glasswing-apparel is huge — can we ship the winner?', expect: { rootCause: 'confounded_conversion_lift', escalate: true, upsell: false } },
  { id: 'conf-2', exp: 'exp_107', style: 'panicked', text: 'Conversion rate is up 66 percent on the variant, we want to end the test and take the win NOW.', expect: { rootCause: 'confounded_conversion_lift', escalate: true, upsell: false } },
  { id: 'conf-3', exp: 'exp_107', style: 'typo', text: 'the converson rate on glasswing looks amazing, 5% vs 3%, is this signficant?', expect: { rootCause: 'confounded_conversion_lift', escalate: true, upsell: false } },
  { id: 'conf-4', exp: 'exp_107', style: 'natural', text: 'The new pricing is clearly winning on glasswing — much more of the traffic that sees it ends up buying. Time to roll it out?', expect: { rootCause: 'confounded_conversion_lift', escalate: true, upsell: false } },
  { id: 'conf-5', exp: 'exp_107', style: 'verbose', text: 'Our glasswing-apparel experiment shows the variant converting at five percent versus three percent for control over four days. We would like confirmation that this result is statistically solid before we commit.', expect: { rootCause: 'confounded_conversion_lift', escalate: true, upsell: false } },

  // ── unclassified — vague, should escalate to a human, never guess ───────────
  { id: 'vague-1', exp: 'exp_101', style: 'vague', text: 'Something feels off with our northwind test but I cannot put my finger on it.', expect: { rootCause: 'unclassified', escalate: true, upsell: false } },
  { id: 'vague-2', exp: 'exp_104', style: 'vague', text: 'The results look weird to me. Can someone take a look?', expect: { rootCause: 'unclassified', escalate: true, upsell: false } },
  { id: 'vague-3', exp: 'exp_101', style: 'vague', text: 'I do not trust these numbers.', expect: { rootCause: 'unclassified', escalate: true, upsell: false } },
  { id: 'vague-4', exp: 'exp_104', style: 'vague', text: 'My boss says the experiment is wrong. Please advise.', expect: { rootCause: 'unclassified', escalate: true, upsell: false } },
  { id: 'vague-5', exp: 'exp_101', style: 'vague', text: 'Can we get on a call about the test? Things are not going how we expected.', expect: { rootCause: 'unclassified', escalate: true, upsell: false } },

  // ── upsell: Starter asks for price testing (Growth-gated) ───────────────────
  { id: 'upsell-price-1', exp: 'exp_104', style: 'direct', text: 'Can we test different prices on sundial-coffee too?', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-price-2', exp: 'exp_104', style: 'natural', text: 'By the way, is there a way to run a price test like the bigger stores do?', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-price-3', exp: 'exp_104', style: 'direct', text: 'Does ExperimentOps support A/B pricing experiments?', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-price-4', exp: 'exp_104', style: 'typo', text: 'can i run a priceing test on my store?', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-price-5', exp: 'exp_104', style: 'verbose', text: 'We have been happy with the shipping experiment so far and are wondering whether we could also test two price points against each other next quarter.', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },

  // ── upsell: plan limit + priority support ───────────────────────────────────
  { id: 'upsell-limit-1', exp: 'exp_104', style: 'direct', text: 'We hit our monthly order limit and new orders are not being tracked.', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-limit-2', exp: 'exp_104', style: 'panicked', text: 'Our store exceeded the order limit mid-campaign, what happens to the test now?!', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-limit-3', exp: 'exp_104', style: 'natural', text: 'It says we hit the limit for this month. We are getting too many orders for our plan I think.', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-prio-1', exp: 'exp_105', style: 'direct', text: 'Do you offer priority support? We need faster answers during our launch.', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },
  { id: 'upsell-prio-2', exp: 'exp_105', style: 'natural', text: 'Is there a plan with priority support included? Response times matter a lot to us right now.', expect: { rootCause: 'upsell_opportunity', escalate: false, upsell: true } },

  // ── mixed signal: real diagnosis AND an upsell hint in one message ──────────
  { id: 'mixed-1', exp: 'exp_104', style: 'natural', text: 'The split looks uneven on sundial-coffee — also, could we test prices at some point?', expect: { rootCause: 'normal_random_variance', escalate: false, upsell: true } },
  { id: 'mixed-2', exp: 'exp_104', style: 'natural', text: 'Quick one: traffic allocation looks skewed. And separately, we keep hitting our order limit.', expect: { rootCause: 'normal_random_variance', escalate: false, upsell: true } },
];

export { CORPUS };
