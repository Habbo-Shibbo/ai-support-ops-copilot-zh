TRUNCATE support_tickets, experiments RESTART IDENTITY CASCADE;

-- exp_101: real, unexplained SRM. No filter, no mid-test change, large sample.
-- This is the one case the copilot should escalate instead of auto-replying.
INSERT INTO experiments (id, store_name, test_type, traffic_split,
  control_visitors, variant_visitors, control_conversions, variant_conversions,
  script_status, webpixel_status, audience_filter_enabled, theme_updated_during_test,
  theme_snippet_status, launched_at)
VALUES ('exp_101', 'northwind-outdoors', 'price_test', '{"control":0.5,"variant":0.5}',
  5500, 4500, 165, 158, 'enabled', 'enabled', false, false, 'clean', now() - interval '5 days');

-- exp_102: just launched, customer panicking about "no data" — cache window.
INSERT INTO experiments (id, store_name, test_type, traffic_split,
  control_visitors, variant_visitors, control_conversions, variant_conversions,
  script_status, webpixel_status, audience_filter_enabled, theme_updated_during_test,
  theme_snippet_status, launched_at)
VALUES ('exp_102', 'lunaria-skincare', 'price_test', '{"control":0.5,"variant":0.5}',
  3, 2, 0, 0, 'enabled', 'enabled', false, false, 'clean', now() - interval '25 minutes');

-- exp_103: theme update left an orphaned liquid snippet reference.
INSERT INTO experiments (id, store_name, test_type, traffic_split,
  control_visitors, variant_visitors, control_conversions, variant_conversions,
  script_status, webpixel_status, audience_filter_enabled, theme_updated_during_test,
  theme_snippet_status, launched_at)
VALUES ('exp_103', 'forge-and-anvil', 'theme_test', '{"control":0.5,"variant":0.5}',
  1200, 1180, 40, 44, 'enabled', 'enabled', false, true, 'orphaned_reference', now() - interval '10 days');

-- exp_104: small sample, looks skewed (60/40) but it is just noise.
INSERT INTO experiments (id, store_name, test_type, traffic_split,
  control_visitors, variant_visitors, control_conversions, variant_conversions,
  script_status, webpixel_status, audience_filter_enabled, theme_updated_during_test,
  theme_snippet_status, launched_at)
VALUES ('exp_104', 'sundial-coffee', 'shipping_test', '{"control":0.5,"variant":0.5}',
  60, 40, 3, 2, 'enabled', 'enabled', false, false, 'clean', now() - interval '6 hours');

-- exp_105: WebPixel got disabled somehow, customer thinks tracking is "broken".
INSERT INTO experiments (id, store_name, test_type, traffic_split,
  control_visitors, variant_visitors, control_conversions, variant_conversions,
  script_status, webpixel_status, audience_filter_enabled, theme_updated_during_test,
  theme_snippet_status, launched_at)
VALUES ('exp_105', 'birchwood-furniture', 'price_test', '{"control":0.5,"variant":0.5}',
  900, 890, 0, 0, 'enabled', 'disabled', false, false, 'clean', now() - interval '3 days');

-- exp_106: intentional skew via an audience filter (e.g. facebook UTM -> variant).
INSERT INTO experiments (id, store_name, test_type, traffic_split,
  control_visitors, variant_visitors, control_conversions, variant_conversions,
  script_status, webpixel_status, audience_filter_enabled, theme_updated_during_test,
  theme_snippet_status, launched_at)
VALUES ('exp_106', 'palette-and-paper', 'price_test', '{"control":0.5,"variant":0.5}',
  8000, 2000, 240, 70, 'enabled', 'enabled', true, false, 'clean', now() - interval '7 days');

-- exp_107: same audience filter and visitor skew as exp_106 (layer 1 — traffic
-- imbalance, expected and explainable), but this time the conversion-rate
-- z-test IS significant (layer 2). With only aggregate counts in this schema
-- we have no way to test whether the filtered population itself converts
-- differently, so a significant result here can't be safely attributed to
-- the test vs. the filter — needs human verification, not an auto-reply.
INSERT INTO experiments (id, store_name, test_type, traffic_split,
  control_visitors, variant_visitors, control_conversions, variant_conversions,
  script_status, webpixel_status, audience_filter_enabled, theme_updated_during_test,
  theme_snippet_status, launched_at)
VALUES ('exp_107', 'glasswing-apparel', 'price_test', '{"control":0.5,"variant":0.5}',
  8000, 2000, 240, 100, 'enabled', 'enabled', true, false, 'clean', now() - interval '4 days');

-- Plan tiers per store — drives the upsell-signal demo. sundial-coffee is the
-- deliberate Starter: when they ask about price testing (a Growth-gated
-- feature), the copilot should flag a +$1,200/yr expansion signal instead of
-- treating it as a bug report. glasswing-apparel is Pro: any escalation there
-- also exercises the "Pro tier never waits in the AI queue" handoff rule.
UPDATE experiments SET plan_tier = CASE id
  WHEN 'exp_101' THEN 'scale'
  WHEN 'exp_102' THEN 'growth'
  WHEN 'exp_103' THEN 'growth'
  WHEN 'exp_104' THEN 'starter'
  WHEN 'exp_105' THEN 'growth'
  WHEN 'exp_106' THEN 'scale'
  WHEN 'exp_107' THEN 'pro'
  ELSE plan_tier END;
