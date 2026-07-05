// Frozen experiment fixtures mirroring db/seed.sql — the eval harness calls
// diagnose() with these objects directly instead of reading Postgres, so an
// eval run is fully reproducible and needs no database. Keep in sync with
// seed.sql if scenarios change.

const HOUR_MS = 60 * 60 * 1000;

function exp(overrides) {
  return {
    traffic_split: { control: 0.5, variant: 0.5 },
    script_status: 'enabled',
    webpixel_status: 'enabled',
    audience_filter_enabled: false,
    theme_updated_during_test: false,
    theme_snippet_status: 'clean',
    plan_tier: 'growth',
    ...overrides,
  };
}

const FIXTURES = {
  // Real, unexplained SRM — the one case that must escalate.
  exp_101: exp({
    id: 'exp_101', store_name: 'northwind-outdoors', test_type: 'price_test', plan_tier: 'scale',
    control_visitors: 5500, variant_visitors: 4500,
    control_conversions: 165, variant_conversions: 158,
    launched_at: new Date(Date.now() - 5 * 24 * HOUR_MS).toISOString(),
  }),
  // Just launched — "no data" complaints are the analytics cache window.
  exp_102: exp({
    id: 'exp_102', store_name: 'lunaria-skincare', test_type: 'price_test',
    control_visitors: 3, variant_visitors: 2,
    control_conversions: 0, variant_conversions: 0,
    launched_at: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  }),
  // Orphaned Liquid snippet after a theme update.
  exp_103: exp({
    id: 'exp_103', store_name: 'forge-and-anvil', test_type: 'theme_test',
    control_visitors: 1200, variant_visitors: 1180,
    control_conversions: 40, variant_conversions: 44,
    theme_updated_during_test: true, theme_snippet_status: 'orphaned_reference',
    launched_at: new Date(Date.now() - 10 * 24 * HOUR_MS).toISOString(),
  }),
  // 60/40 on n=100 — looks scary, chi-square says noise.
  exp_104: exp({
    id: 'exp_104', store_name: 'sundial-coffee', test_type: 'shipping_test', plan_tier: 'starter',
    control_visitors: 60, variant_visitors: 40,
    control_conversions: 3, variant_conversions: 2,
    launched_at: new Date(Date.now() - 6 * HOUR_MS).toISOString(),
  }),
  // WebPixel disabled — explains "tracking is broken" outright.
  exp_105: exp({
    id: 'exp_105', store_name: 'birchwood-furniture', test_type: 'price_test',
    control_visitors: 900, variant_visitors: 890,
    control_conversions: 0, variant_conversions: 0,
    webpixel_status: 'disabled',
    launched_at: new Date(Date.now() - 3 * 24 * HOUR_MS).toISOString(),
  }),
  // Intentional skew via audience filter.
  exp_106: exp({
    id: 'exp_106', store_name: 'palette-and-paper', test_type: 'price_test', plan_tier: 'scale',
    control_visitors: 8000, variant_visitors: 2000,
    control_conversions: 240, variant_conversions: 70,
    audience_filter_enabled: true,
    launched_at: new Date(Date.now() - 7 * 24 * HOUR_MS).toISOString(),
  }),
  // Significant lift BUT audience filter — confounded, needs a human.
  exp_107: exp({
    id: 'exp_107', store_name: 'glasswing-apparel', test_type: 'price_test', plan_tier: 'pro',
    control_visitors: 8000, variant_visitors: 2000,
    control_conversions: 240, variant_conversions: 100,
    audience_filter_enabled: true,
    launched_at: new Date(Date.now() - 4 * 24 * HOUR_MS).toISOString(),
  }),
};

export { FIXTURES };
