-- Seeds ~7 days of realistic ticket history so the dashboard opens with
-- charts and a believable deflection rate instead of an empty screen.
-- Distribution mirrors what the diagnostic taxonomy predicts for an A/B
-- testing product: mostly self-serve statistical confusion, a thin tail of
-- real escalations. Run AFTER seed.sql (needs the experiments rows).

-- Wipe only history rows (negative-looking trick not needed: seed.sql already
-- truncates; this file is safe to re-run standalone too).
DELETE FROM support_tickets;

-- Auto-resolved buckets ------------------------------------------------------
INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_102', '[history] launched an hour ago, analytics still empty — is it broken?',
       'cache_window_false_positive', false, '{"seeded":true}'::jsonb, 'seeded reply',
       4000 + (random() * 8000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 9);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_105', '[history] tracking seems dead, no visitor data at all',
       'tracking_disabled', false, '{"seeded":true}'::jsonb, 'seeded reply',
       4000 + (random() * 8000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 8);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_104', '[history] split looks like 60/40 instead of 50/50',
       'normal_random_variance', false, '{"seeded":true}'::jsonb, 'seeded reply',
       5000 + (random() * 9000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 7);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_101', '[history] your numbers do not match my Shopify orders report',
       'attribution_definition_mismatch', false, '{"seeded":true}'::jsonb, 'seeded reply',
       4000 + (random() * 8000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 6);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_103', '[history] liquid error on storefront after theme update',
       'orphaned_liquid_snippet', false, '{"seeded":true}'::jsonb, 'seeded reply',
       4000 + (random() * 7000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 5);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_106', '[history] traffic split is way off on our filtered campaign test',
       'intentional_filter_skew', false, '{"seeded":true}'::jsonb, 'seeded reply',
       5000 + (random() * 8000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 4);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_101', '[history] is this conversion lift actually significant?',
       'conversion_rate_inconclusive', false, '{"seeded":true}'::jsonb, 'seeded reply',
       6000 + (random() * 9000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 3);

-- Escalated tail --------------------------------------------------------------
INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_101', '[history] persistent traffic imbalance, no filters configured',
       'unexplained_srm', true, '{"seeded":true}'::jsonb, 'seeded reply',
       7000 + (random() * 9000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 3);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_107', '[history] big conversion lift but we run an audience filter',
       'confounded_conversion_lift', true, '{"seeded":true}'::jsonb, 'seeded reply',
       7000 + (random() * 9000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 2);

INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, created_at)
SELECT 'exp_104', '[history] something feels wrong but I cannot describe it',
       'unclassified', true, '{"seeded":true}'::jsonb, 'seeded reply',
       6000 + (random() * 8000)::int,
       now() - (random() * interval '7 days')
FROM generate_series(1, 3);

-- One historical upsell signal so the ARR counter is non-zero before the live
-- demo adds another on stage.
INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, upsell, created_at)
VALUES ('exp_104', '[history] can we test different prices like the big stores do?',
        'upsell_opportunity', false, '{"seeded":true}'::jsonb, 'seeded reply',
        5200,
        '{"fromTier":"starter","toTier":"growth","trigger":"feature_request:price_testing","evidence":"test different prices","arrDelta":1200}'::jsonb,
        now() - interval '2 days');
