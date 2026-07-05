import pg from 'pg';

const pool = new pg.Pool({
  database: process.env.PGDATABASE ?? 'experimentops_support',
});

async function getExperiment(id) {
  const { rows } = await pool.query('SELECT * FROM experiments WHERE id = $1', [id]);
  return rows[0] ?? null;
}

/**
 * Stand-in for "the support tool already knows which account is asking"
 * (in production this comes from the logged-in session, not the ticket
 * text). We fake that lookup here by matching the store name a customer
 * naturally mentions, falling back to test-type keywords. Returns:
 *   - a single experiment row if exactly one match
 *   - { ambiguous: [...] } if multiple stores match
 *   - null if nothing matches at all
 */
async function findExperimentByHint(text) {
  const { rows } = await pool.query('SELECT * FROM experiments ORDER BY launched_at DESC');
  const lower = text.toLowerCase();

  const byStoreName = rows.filter((r) => lower.includes(r.store_name.toLowerCase()));
  if (byStoreName.length === 1) return byStoreName[0];
  if (byStoreName.length > 1) return { ambiguous: byStoreName };

  const testTypeKeywords = {
    price_test: ['price', 'pricing'],
    shipping_test: ['shipping', 'freight', 'delivery'],
    theme_test: ['theme'],
    template_test: ['template'],
    checkout_test: ['checkout'],
  };
  const matchedTypes = Object.entries(testTypeKeywords)
    .filter(([, keywords]) => keywords.some((kw) => lower.includes(kw)))
    .map(([type]) => type);

  if (matchedTypes.length) {
    const byTestType = rows.filter((r) => matchedTypes.includes(r.test_type));
    if (byTestType.length === 1) return byTestType[0];
    if (byTestType.length > 1) return { ambiguous: byTestType };
  }

  return null;
}

async function logTicket({ experimentId, ticketText, rootCause, escalated, diagnosis, replyDraft, responseMs = null, upsell = null }) {
  const { rows } = await pool.query(
    `INSERT INTO support_tickets (experiment_id, ticket_text, root_cause, escalated, diagnosis, reply_draft, response_ms, upsell)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, created_at`,
    [experimentId, ticketText, rootCause, escalated, diagnosis, replyDraft, responseMs, upsell]
  );
  return rows[0];
}

/** Pattern detection across tickets — "how many times this week" instead of one-off triage. */
async function rootCauseFrequency(sinceDays = 30) {
  const days = Number(sinceDays);
  if (!Number.isFinite(days) || days <= 0) throw new Error('sinceDays must be a positive number');
  const { rows } = await pool.query(
    `SELECT root_cause, count(*)::int AS occurrences
     FROM support_tickets
     WHERE created_at > now() - ($1 || ' days')::interval
     GROUP BY root_cause
     ORDER BY occurrences DESC`,
    [days]
  );
  return rows;
}

/**
 * One-query rollup for the dashboard's headline metrics. Deflection rate is
 * "AI closed it without a human" = not escalated; the 16-hour comparison
 * baseline is what a Taipei-hours-only human would deliver to a US customer.
 */
async function summaryStats(sinceDays = 30) {
  const days = Number(sinceDays);
  if (!Number.isFinite(days) || days <= 0) throw new Error('sinceDays must be a positive number');
  const { rows } = await pool.query(
    `SELECT
       count(*)::int AS total,
       count(*) FILTER (WHERE NOT escalated)::int AS auto_resolved,
       count(*) FILTER (WHERE escalated)::int AS escalated,
       round(avg(response_ms) FILTER (WHERE response_ms IS NOT NULL))::int AS avg_response_ms,
       count(*) FILTER (WHERE upsell IS NOT NULL)::int AS upsell_signals,
       COALESCE(sum((upsell->>'arrDelta')::numeric) FILTER (WHERE upsell IS NOT NULL), 0)::int AS upsell_arr
     FROM support_tickets
     WHERE created_at > now() - ($1 || ' days')::interval`,
    [days]
  );
  const s = rows[0];
  return {
    ...s,
    deflectionRate: s.total > 0 ? Number((s.auto_resolved / s.total).toFixed(3)) : null,
  };
}

/** Newest-first feed rows for the dashboard, store name joined in. */
async function recentTickets(limit = 25) {
  const { rows } = await pool.query(
    `SELECT t.id, t.experiment_id, e.store_name, e.plan_tier, t.ticket_text, t.root_cause,
            t.escalated, t.response_ms, t.upsell, t.created_at
     FROM support_tickets t
     LEFT JOIN experiments e ON e.id = t.experiment_id
     ORDER BY t.created_at DESC
     LIMIT $1`,
    [Math.min(Number(limit) || 25, 100)]
  );
  return rows;
}

export { pool, getExperiment, findExperimentByHint, logTicket, rootCauseFrequency, summaryStats, recentTickets };
