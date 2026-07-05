// Metric layer for the eval harness. Deliberately more granular than a single
// "accuracy" number — a support AI has asymmetric failure modes:
//   - false resolution (auto-replied with the WRONG diagnosis) burns trust
//   - missed deflection (escalated something it could have solved) burns time
// The first is much worse than the second, so they're never averaged together.

/**
 * Wilson score 95% confidence interval for a proportion — behaves sanely at
 * small n, unlike the normal approximation. This is why the report can say
 * "deflection 81% (CI 70-89%)" instead of pretending a point estimate on 67
 * tickets is exact.
 */
function wilsonInterval(successes, n, z = 1.96) {
  if (n === 0) return { low: null, high: null };
  const p = successes / n;
  const denom = 1 + z ** 2 / n;
  const centre = p + z ** 2 / (2 * n);
  const spread = z * Math.sqrt((p * (1 - p)) / n + z ** 2 / (4 * n ** 2));
  return { low: (centre - spread) / denom, high: (centre + spread) / denom };
}

/**
 * results: [{ case, actual: {rootCause, escalate, upsell}, expected: {...} }]
 */
function summarize(results) {
  const n = results.length;

  const rootCauseCorrect = results.filter((r) => r.actual.rootCause === r.expected.rootCause);
  const autoResolved = results.filter((r) => !r.actual.escalate);
  const falseResolutions = autoResolved.filter((r) => r.actual.rootCause !== r.expected.rootCause);

  const shouldEscalate = results.filter((r) => r.expected.escalate);
  const didEscalate = results.filter((r) => r.actual.escalate);
  const escalationHits = shouldEscalate.filter((r) => r.actual.escalate);

  const shouldUpsell = results.filter((r) => r.expected.upsell);
  const upsellHits = shouldUpsell.filter((r) => r.actual.upsell);
  const upsellFalsePositives = results.filter((r) => r.actual.upsell && !r.expected.upsell);

  const deflected = autoResolved.length;

  return {
    n,
    rootCauseAccuracy: { hits: rootCauseCorrect.length, n, rate: rootCauseCorrect.length / n, ci: wilsonInterval(rootCauseCorrect.length, n) },
    deflectionRate: { hits: deflected, n, rate: deflected / n, ci: wilsonInterval(deflected, n) },
    falseResolutionRate: {
      hits: falseResolutions.length,
      n: autoResolved.length,
      rate: autoResolved.length ? falseResolutions.length / autoResolved.length : 0,
      ci: wilsonInterval(falseResolutions.length, autoResolved.length),
    },
    escalationRecall: { hits: escalationHits.length, n: shouldEscalate.length, rate: shouldEscalate.length ? escalationHits.length / shouldEscalate.length : null },
    escalationPrecision: { hits: escalationHits.length, n: didEscalate.length, rate: didEscalate.length ? escalationHits.length / didEscalate.length : null },
    upsellRecall: { hits: upsellHits.length, n: shouldUpsell.length, rate: shouldUpsell.length ? upsellHits.length / shouldUpsell.length : null },
    upsellFalsePositives: upsellFalsePositives.length,
    failures: results
      .filter((r) => r.actual.rootCause !== r.expected.rootCause || r.actual.escalate !== r.expected.escalate || r.actual.upsell !== r.expected.upsell)
      .map((r) => ({
        id: r.case.id,
        style: r.case.style,
        text: r.case.text,
        expected: r.expected,
        actual: r.actual,
        dangerous: !r.actual.escalate && r.actual.rootCause !== r.expected.rootCause,
      })),
  };
}

function pct(x) {
  return x == null ? '–' : (x * 100).toFixed(1) + '%';
}

function ciStr(ci) {
  return ci.low == null ? '' : ` (95% CI ${pct(ci.low)}–${pct(ci.high)})`;
}

export { wilsonInterval, summarize, pct, ciStr };
