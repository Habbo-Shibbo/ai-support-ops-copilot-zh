-- Mirrors what a real ExperimentOps support engineer would pull from the
-- product's own Postgres to investigate a ticket: experiment config +
-- live telemetry. The copilot reads this instead of trusting ticket text.
CREATE TABLE IF NOT EXISTS experiments (
  id TEXT PRIMARY KEY,
  store_name TEXT NOT NULL,
  test_type TEXT NOT NULL,
  traffic_split JSONB NOT NULL,           -- e.g. {"control": 0.5, "variant": 0.5}
  control_visitors INTEGER,
  variant_visitors INTEGER,
  control_conversions INTEGER,
  variant_conversions INTEGER,
  script_status TEXT NOT NULL DEFAULT 'enabled',     -- enabled | disabled
  webpixel_status TEXT NOT NULL DEFAULT 'enabled',   -- enabled | disabled
  audience_filter_enabled BOOLEAN NOT NULL DEFAULT false,
  theme_updated_during_test BOOLEAN NOT NULL DEFAULT false,
  theme_snippet_status TEXT NOT NULL DEFAULT 'clean', -- clean | orphaned_reference
  plan_tier TEXT NOT NULL DEFAULT 'growth',           -- starter | growth | scale | pro
  launched_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id SERIAL PRIMARY KEY,
  experiment_id TEXT REFERENCES experiments(id),
  ticket_text TEXT NOT NULL,
  root_cause TEXT NOT NULL,
  escalated BOOLEAN NOT NULL,
  diagnosis JSONB NOT NULL,
  reply_draft TEXT,
  response_ms INTEGER,        -- wall-clock time from ticket receipt to reply, the "vs 16-hour timezone gap" number
  upsell JSONB,               -- expansion-revenue signal detected in the ticket, null when none
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Lets the portfolio demo show "we've seen this 3 times this week" pattern
-- detection across tickets, instead of treating every ticket in isolation.
CREATE INDEX IF NOT EXISTS idx_tickets_root_cause ON support_tickets(root_cause);

-- Idempotent upgrades for databases created before these columns existed —
-- CREATE TABLE IF NOT EXISTS above won't touch an existing table.
ALTER TABLE experiments ADD COLUMN IF NOT EXISTS plan_tier TEXT NOT NULL DEFAULT 'growth';
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS response_ms INTEGER;
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS upsell JSONB;
