async function postToWebhook(webhookUrl, text, missingUrlLabel) {
  if (!webhookUrl) {
    console.warn(`${missingUrlLabel} not set — skipping Slack post`);
    return { posted: false, reason: 'no webhook configured' };
  }
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Slack webhook failed: ${res.status} ${body}`);
  }
  return { posted: true };
}

/**
 * Stand-in for "the customer actually receives this" — in production this
 * would be Intercom/Gmail/whatever channel the ticket came in on. For the
 * demo it's a dedicated Slack channel acting as the customer's inbox, so the
 * reply draft is genuinely delivered somewhere instead of just sitting in
 * Postgres.
 */
async function postCustomerReply({ experiment, ticketText, replyDraft, ticketId }) {
  const text = [
    `:speech_balloon: *Reply sent — ticket #${ticketId}* (${experiment.store_name} / ${experiment.id})`,
    `*Customer asked:* "${ticketText}"`,
    '',
    replyDraft,
  ].join('\n');
  return postToWebhook(process.env.SLACK_CUSTOMER_WEBHOOK_URL, text, 'SLACK_CUSTOMER_WEBHOOK_URL');
}

/**
 * Internal escalation channel — separate from the customer-facing reply.
 * Posts a technical summary engineers can act on without re-deriving the
 * diagnosis: what was ruled out, the actual stats, where to look next.
 */
async function postEscalation({ experiment, ticketText, diagnosis, ticketId }) {
  const { srm, zTest } = diagnosis;
  const text = [
    `:rotating_light: *Support escalation — ticket #${ticketId}*`,
    `*Store:* ${experiment.store_name} · *Experiment:* ${experiment.id} (${experiment.test_type})`,
    `*Root cause (unresolved):* ${diagnosis.rootCause}`,
    `*Customer said:* "${ticketText}"`,
    `*Diagnosis:* ${diagnosis.summary}`,
    srm
      ? `*SRM stats:* chi2=${srm.statistic.toFixed(3)}, df=${srm.df}, p=${srm.pValue.toExponential(3)}, n=${srm.total} (control=${srm.expected[0].toFixed(0)} expected vs observed, variant=${srm.expected[1]?.toFixed(0)} expected)`
      : null,
    zTest
      ? `*Z-test stats:* control=${(zTest.p1 * 100).toFixed(2)}%, variant=${(zTest.p2 * 100).toFixed(2)}%, z=${zTest.z.toFixed(2)}, p=${zTest.pValue.toExponential(3)}`
      : null,
    diagnosis.rootCause === 'confounded_conversion_lift'
      ? `*Needs:* segment-level breakdown of the audience filter criteria to test for confounding — current schema only has aggregate counts.`
      : null,
    `*Ruled out already:* audience filter (${experiment.audience_filter_enabled}), mid-test config change (${experiment.theme_updated_during_test}), script/pixel disabled (no)`,
    `*Launched:* ${experiment.launched_at}`,
  ].filter(Boolean).join('\n');

  return postToWebhook(process.env.SLACK_WEBHOOK_URL, text, 'SLACK_WEBHOOK_URL');
}

/**
 * Revenue-signal alert — same internal channel as escalations but a very
 * different message: nothing is broken, a customer just asked for something
 * their plan doesn't include. This is the "support tickets are also a sales
 * channel" half of the pitch made visible.
 */
async function postUpsellAlert({ experiment, ticketText, upsell, ticketId }) {
  const text = [
    `:moneybag: *Expansion signal — ticket #${ticketId}*`,
    `*Store:* ${experiment.store_name} · *Current plan:* ${upsell.fromTier} → *suggests:* ${upsell.toTier}`,
    `*Trigger:* ${upsell.trigger} ("${upsell.evidence}")`,
    `*Potential ARR:* +$${upsell.arrDelta.toLocaleString()}/yr`,
    `*Customer said:* "${ticketText}"`,
    `*Suggested play:* reply already sent answers their question and names the ${upsell.toTier} plan — follow up within 1 business day.`,
  ].join('\n');

  return postToWebhook(process.env.SLACK_WEBHOOK_URL, text, 'SLACK_WEBHOOK_URL');
}

export { postEscalation, postCustomerReply, postUpsellAlert };
