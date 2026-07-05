import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function upsellFeatureLabel(upsell) {
  return upsell.trigger === 'plan_limit'
    ? 'higher order volume'
    : upsell.trigger.replace('feature_request:', '').replace(/_/g, ' ');
}

// When a technical symptom and a plan-gated feature question arrive in the
// same message, the diagnosis prompt alone leaves the second question to
// chance: the model sometimes ignores it, and sometimes answers it without
// knowing the feature is plan-gated — implying a starter customer can just
// switch it on. This addendum makes the reply address both, honestly.
function upsellAddendum(upsell) {
  if (!upsell) return '';
  return `

The customer ALSO asked about ${upsellFeatureLabel(upsell)} in the same message. That capability exists, \
but it requires the ${upsell.toTier} plan — the customer is currently on the ${upsell.fromTier} plan. \
After addressing the main issue above, add 1-2 sentences that answer this second question directly and \
honestly: yes, it's supported, name the plan that unlocks it, and offer to help them get set up — no \
pressure, no hard sell. Do NOT imply they can use it on their current plan. Do NOT invent discounts or pricing.`;
}

function buildPrompt({ experiment, ticketText, diagnosis, upsell }) {
  const article = diagnosis.citedArticle;
  const addendum = upsellAddendum(upsell);

  if (diagnosis.rootCause === 'upsell_opportunity') {
    // Not a bug — the customer asked for something their plan doesn't
    // include. Answer the actual question honestly (yes, the product does
    // this, here's the plan that unlocks it) without sounding like a sales
    // pitch. The internal revenue alert is handled separately.
    const u = diagnosis.upsell;
    return `You are a Customer Support Engineer at ExperimentOps, a Shopify A/B testing app. \
The customer is asking about a capability that exists but requires a higher plan than theirs. \
Draft a short, warm, honest reply (2-3 sentences) that: answers their question directly (yes, this is supported), \
names the plan that includes it, and offers to help them set it up or answer questions — no pressure, no hard sell. \
Do NOT apologize. Do NOT invent discounts or pricing beyond what's given.

Store: ${experiment.store_name}
Customer's current plan: ${u.fromTier}
What they asked about: ${u.trigger.replace('feature_request:', '').replace('_', ' ')}
Plan that unlocks it: ${u.toTier}
Customer ticket: "${ticketText}"

Reply (plain text, no markdown headers):`;
  }

  if (diagnosis.rootCause === 'unexplained_srm') {
    // We DID run the math here and it DID confirm a real anomaly — this is
    // the only escalate case allowed to claim that.
    return `You are a Customer Support Engineer at ExperimentOps, a Shopify A/B testing app. \
This ticket has been escalated to engineering — we don't have a confirmed root cause yet, \
but we DID run a chi-square test on the traffic data and confirmed it's a real statistical \
anomaly, not normal variance. Draft a short, honest reply (2-3 sentences) that: acknowledges \
the issue, states you've confirmed it's a real anomaly using the traffic data (not just normal \
variance), and that it's been escalated to engineering with a rough timeline expectation \
("we'll follow up within 1 business day"). Do NOT guess at or state a root cause. Do NOT say it's fixed.

Store: ${experiment.store_name}
Test type: ${experiment.test_type}
Customer ticket: "${ticketText}"
${addendum}
Reply (plain text, no markdown headers):`;
  }

  if (diagnosis.rootCause === 'confounded_conversion_lift') {
    // We DID find a statistically significant difference — saying otherwise
    // would be dishonest. But we can't confirm the test itself caused it,
    // because the audience filter is a plausible confound our data can't
    // rule out. The customer should hear both halves, not just "it's real".
    return `You are a Customer Support Engineer at ExperimentOps, a Shopify A/B testing app. \
A two-proportion z-test on this experiment's conversion data found a statistically significant \
difference between control and variant — that part is real, not noise. However, this experiment \
has an audience filter enabled, meaning visitors weren't randomly assigned, so the difference \
could be driven by who ended up in each group rather than the change being tested. Draft a short, \
honest reply (3-4 sentences) that: confirms the numeric difference is statistically real, explains \
in plain language that the audience filter makes it unclear whether the test itself caused it, and \
says the team is verifying this before it should be treated as a confirmed result, with a rough \
timeline ("within 1 business day"). Do NOT claim the lift is definitely caused by the test. Do NOT \
say it's fixed or resolved.

Store: ${experiment.store_name}
Test type: ${experiment.test_type}
Customer ticket: "${ticketText}"
${addendum}
Reply (plain text, no markdown headers):`;
  }

  if (diagnosis.escalate) {
    // Generic "we genuinely don't know" case (e.g. unclassified) — do NOT
    // claim any analysis was run or any anomaly was confirmed. That would be
    // fabricating a diagnosis we don't have.
    return `You are a Customer Support Engineer at ExperimentOps, a Shopify A/B testing app. \
This ticket couldn't be automatically diagnosed from the available data — we have NOT run any \
analysis and have NOT confirmed any anomaly. Draft a short, honest reply (2-3 sentences) that: \
acknowledges the message, says a member of the team will personally review the details, and \
gives a rough timeline ("within 1 business day"). Do NOT claim any analysis was performed. Do NOT \
state or imply a root cause. Do NOT say it's fixed.

Store: ${experiment.store_name}
Test type: ${experiment.test_type}
Customer ticket: "${ticketText}"
${addendum}
Reply (plain text, no markdown headers):`;
  }

  return `You are a Customer Support Engineer at ExperimentOps, a Shopify A/B testing app. \
Draft a short, friendly, technically precise reply to this customer ticket. \
Do not invent facts beyond what's given below. Cite the reasoning in plain English, no jargon dump.

Store: ${experiment.store_name}
Test type: ${experiment.test_type}
Customer ticket: "${ticketText}"

Diagnosis:
- root cause: ${diagnosis.rootCause}
- explanation: ${diagnosis.summary}
- customer can self-fix: ${diagnosis.customerCanFixThemselves}
${diagnosis.fixSteps ? `- fix steps: ${diagnosis.fixSteps.join('; ')}` : ''}
${article ? `- cite this help doc: "${article.title}"` : ''}
${addendum}
Reply (plain text, no markdown headers, 4-6 sentences):`;
}

async function draftReply({ experiment, ticketText, diagnosis, upsell = null }) {
  // The upsell_opportunity branch already answers the feature question as the
  // whole reply — the addendum is only for mixed messages (bug + upsell).
  const sideUpsell = diagnosis.rootCause === 'upsell_opportunity' ? null : upsell;
  const prompt = buildPrompt({ experiment, ticketText, diagnosis, upsell: sideUpsell });
  try {
    const { stdout } = await execFileAsync('claude', ['-p', prompt], {
      timeout: 60_000,
      maxBuffer: 1024 * 1024,
    });
    return stdout.trim();
  } catch (err) {
    // Fallback so the pipeline never hard-fails a demo on a missing CLI / auth issue.
    return templateFallback({ experiment, diagnosis, upsell: sideUpsell });
  }
}

function upsellFallbackSentence(upsell) {
  if (!upsell) return '';
  const tierLabel = upsell.toTier.charAt(0).toUpperCase() + upsell.toTier.slice(1);
  return ` Also, on your question about ${upsellFeatureLabel(upsell)} — yes, that's fully supported on our ${tierLabel} plan, and we'd be happy to help you get set up if you'd like to explore it.`;
}

function templateFallback({ experiment, diagnosis, upsell = null }) {
  if (diagnosis.rootCause === 'upsell_opportunity') {
    const u = diagnosis.upsell;
    const featureLabel = u.trigger === 'plan_limit'
      ? 'higher order volume'
      : u.trigger.replace('feature_request:', '').replace(/_/g, ' ');
    return `Hi there — great question! Yes, ${featureLabel} is fully supported on our ${u.toTier.charAt(0).toUpperCase() + u.toTier.slice(1)} plan. Happy to walk you through how it works or help you get set up — just let me know.`;
  }
  if (diagnosis.rootCause === 'unexplained_srm') {
    return `Hi there — thanks for flagging this on your "${experiment.test_type}" experiment. We ran the numbers and confirmed this is a real statistical anomaly, not normal variance. We don't have a root cause yet, so we've escalated this to our engineering team and will follow up within 1 business day.${upsellFallbackSentence(upsell)}`;
  }
  if (diagnosis.rootCause === 'confounded_conversion_lift') {
    return `Hi there — thanks for flagging this on your "${experiment.test_type}" experiment. The conversion-rate difference you're seeing is statistically real, not noise. But this test has an audience filter enabled, so we can't yet confirm whether the test itself caused it or whether it's an effect of who ended up in each group. We're verifying this and will follow up within 1 business day before treating it as a confirmed result.${upsellFallbackSentence(upsell)}`;
  }
  if (diagnosis.escalate) {
    return `Hi there — thanks for reaching out about your "${experiment.test_type}" experiment. This needs a closer look than we can automate, so a member of our team will personally review it and follow up within 1 business day.${upsellFallbackSentence(upsell)}`;
  }
  const lines = [
    `Hi there — thanks for flagging this on your "${experiment.test_type}" experiment.`,
    diagnosis.summary,
  ];
  if (diagnosis.fixSteps?.length) {
    lines.push('Steps to resolve: ' + diagnosis.fixSteps.join(' / '));
  }
  return lines.join(' ') + upsellFallbackSentence(upsell);
}

export { draftReply, buildPrompt };
