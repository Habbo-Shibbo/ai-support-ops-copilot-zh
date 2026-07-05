// Expansion-revenue signal detection. A support ticket is also a sales
// channel: "can I test prices?" from a Starter customer isn't a bug report,
// it's a hand raised for a Growth-gated feature. Deterministic keyword rules
// (not an LLM call) so the demo never flakes and the same message always
// produces the same signal.

const TIER_ORDER = ['starter', 'growth', 'scale', 'pro'];

// Demo pricing assumptions, monthly USD.
const MONTHLY_PRICE = { starter: 99, growth: 199, scale: 399, pro: 599 };

// Demo feature gates: which tier first unlocks what.
const FEATURE_GATES = [
  {
    feature: 'price_testing',
    requiredTier: 'growth',
    pattern: /pric(e|ing)[^.?!]{0,30}test|test[^.?!]{0,30}pric(e|ing)|a\/b[^.?!]{0,15}pric/i,
  },
  {
    feature: 'priority_support',
    requiredTier: 'scale',
    pattern: /priority support|faster support|support sla/i,
  },
  {
    feature: 'dedicated_slack',
    requiredTier: 'pro',
    pattern: /dedicated slack|private slack|slack channel with (you|your team)/i,
  },
];

// "we hit our order limit" style complaints — plan limits are order-based,
// so this is a direct signal the customer has outgrown their tier.
const ORDER_LIMIT_PATTERN =
  /order limit|monthly order|too many orders|exceed[^.?!]{0,20}limit|limit[^.?!]{0,20}(reached|exceeded|hit)|hit[^.?!]{0,15}limit/i;

function tierIndex(tier) {
  const i = TIER_ORDER.indexOf(tier);
  return i === -1 ? 0 : i;
}

function buildSignal({ fromTier, toTier, trigger, evidence }) {
  const arrDelta = (MONTHLY_PRICE[toTier] - MONTHLY_PRICE[fromTier]) * 12;
  return { fromTier, toTier, trigger, evidence, arrDelta };
}

/**
 * Returns an upsell signal object or null. Signals fire only when the
 * customer's current tier actually lacks the thing they're asking about —
 * a Pro customer asking about price testing is a usage question, not revenue.
 */
function detectUpsellSignal(ticketText, experiment) {
  const text = ticketText ?? '';
  const currentTier = experiment?.plan_tier ?? 'starter';
  const current = tierIndex(currentTier);

  for (const gate of FEATURE_GATES) {
    if (current < tierIndex(gate.requiredTier) && gate.pattern.test(text)) {
      return buildSignal({
        fromTier: currentTier,
        toTier: gate.requiredTier,
        trigger: `feature_request:${gate.feature}`,
        evidence: text.match(gate.pattern)[0],
      });
    }
  }

  if (currentTier !== 'pro' && ORDER_LIMIT_PATTERN.test(text)) {
    const nextTier = TIER_ORDER[current + 1];
    return buildSignal({
      fromTier: currentTier,
      toTier: nextTier,
      trigger: 'plan_limit',
      evidence: text.match(ORDER_LIMIT_PATTERN)[0],
    });
  }

  return null;
}

export { detectUpsellSignal, MONTHLY_PRICE, TIER_ORDER };
