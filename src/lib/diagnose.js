import { srmTest, twoProportionZTest } from './stats.js';
import { getArticle } from './kb.js';
import { classifyTicket } from './classify.js';

const HOUR_MS = 60 * 60 * 1000;

/**
 * Runs a generic A/B testing SaaS troubleshooting checklist against an
 * experiment's live telemetry, starting with the cheapest and most common
 * explanations. Returns a single root cause: the first check that explains
 * the symptom wins, mirroring how production support teams often structure
 * traffic-imbalance and missing-analytics runbooks.
 *
 * `classify` is injectable (defaults to the real Claude-backed classifier)
 * so tests can pass the deterministic keyword fallback instead of making a
 * live LLM call per test.
 */
async function diagnose(experiment, ticketText = '', classify = classifyTicket) {
  const now = Date.now();
  const hoursLive = (now - new Date(experiment.launched_at).getTime()) / HOUR_MS;

  // 1. Liquid snippet left over after a theme update — not a data question at
  // all, and the docs are explicit that this is a self-serve fix.
  if (experiment.theme_snippet_status === 'orphaned_reference') {
    const article = getArticle('liquid-asset-error');
    return {
      rootCause: 'orphaned_liquid_snippet',
      summary:
        'Theme still references an ExperimentOps snippet that was removed when the test ended/changed — classic post theme-update Liquid error, not a tracking bug.',
      citedArticle: article,
      customerCanFixThemselves: true,
      escalate: false,
      fixSteps: [
        "Shopify admin > Online Store > Themes > current theme > Actions > Edit code",
        "Search for 'experimentops' in the code search bar",
        "Remove the line like {% render 'experimentops-xxx-test' %}",
        'Save and refresh the storefront to confirm the error is gone',
      ],
    };
  }

  // 2. Script / WebPixel disabled — the #1 cause of "no analytics data" per docs.
  if (experiment.script_status === 'disabled' || experiment.webpixel_status === 'disabled') {
    const article = getArticle('missing-analytics-data');
    return {
      rootCause: 'tracking_disabled',
      summary: `${experiment.script_status === 'disabled' ? 'Script' : 'WebPixel'} is disabled for this experiment, so no events are being captured — this alone explains missing analytics, independent of traffic split.`,
      citedArticle: article,
      customerCanFixThemselves: true,
      escalate: false,
      fixSteps: [
        experiment.script_status === 'disabled'
          ? 'Settings > ExperimentOps Script Status > Configure > enable for this test type'
          : 'Settings > WebPixel Status > enable WebPixel',
        'Allow 15-30 minutes after enabling for visitor data to reappear',
      ],
    };
  }

  // Everything past this point depends on what kind of complaint this is —
  // classify once instead of re-deriving "is this about traffic split?" with
  // a fresh regex per branch (which kept silently missing real phrasing like
  // "dispersion" or "not working").
  const category = await classify(ticketText);

  // 3. Just launched — cache window, not a bug. Docs: analytics cached up to
  // 10 min, recommend waiting 1-2 hours before judging "missing data".
  if (hoursLive < 2 && category === 'no_data') {
    const article = getArticle('missing-analytics-data');
    return {
      rootCause: 'cache_window_false_positive',
      summary: `Experiment has only been live for ${hoursLive.toFixed(1)}h. Analytics are commonly cached for dashboard speed, and the synthetic runbook recommends waiting 1-2 hours before expecting meaningful data — nothing is actually broken.`,
      citedArticle: article,
      customerCanFixThemselves: true,
      escalate: false,
      fixSteps: ['Wait 1-2 hours, then refresh the analytics dashboard.'],
    };
  }

  // 4. Analytics-number-mismatch-with-Shopify complaints — checked before the
  // generic SRM branch so it isn't swallowed by "any experiment with a
  // traffic_split gets SRM-tested" below.
  if (category === 'shopify_mismatch') {
    const article = getArticle('how-data-is-tracked');
    return {
      rootCause: 'attribution_definition_mismatch',
      summary:
        "ExperimentOps and Shopify define visitor/session/order-attribution differently by design (session-based vs deduplicated visitor, different attribution windows) — the numbers are expected to diverge, this is not a tracking bug.",
      citedArticle: article,
      customerCanFixThemselves: true,
      escalate: false,
    };
  }

  // 5. Traffic-split complaint -> run the real math instead of guessing.
  const splitKeys = Object.keys(experiment.traffic_split);
  if (category === 'traffic_split' && splitKeys.length >= 2 && experiment.control_visitors != null) {
    const observed = splitKeys.map((k) => experiment[`${k}_visitors`]);
    const expectedRatio = splitKeys.map((k) => experiment.traffic_split[k]);
    const srm = srmTest(observed, expectedRatio);

    if (experiment.audience_filter_enabled) {
      const article = getArticle('how-traffic-splits');
      return {
        rootCause: 'intentional_filter_skew',
        summary:
          'An audience filter / targeting condition is enabled on this test, so traffic is intentionally NOT a strict random split — the imbalance customers see is expected, not a defect.',
        citedArticle: article,
        customerCanFixThemselves: true,
        escalate: false,
        srm,
        fixSteps: ['Review the audience filter under test Summary if an even split was actually intended.'],
      };
    }

    if (experiment.theme_updated_during_test) {
      const article = getArticle('srm-traffic-imbalance');
      return {
        rootCause: 'mid_test_setting_change',
        summary:
          'Experiment History shows traffic settings were changed mid-test, which reallocates new visitors differently from earlier ones and produces exactly this kind of skew.',
        citedArticle: article,
        customerCanFixThemselves: true,
        escalate: false,
        srm,
      };
    }

    if (!srm.srmDetected) {
      const article = getArticle('srm-traffic-imbalance');
      return {
        rootCause: 'normal_random_variance',
        summary: `Chi-square goodness-of-fit on ${srm.total} visitors gives p=${srm.pValue.toFixed(4)} (not significant). This is the same "flip a coin 100 times, get 60/40" short-term noise the docs describe — no underlying issue.`,
        citedArticle: article,
        customerCanFixThemselves: false,
        escalate: false,
        srm,
      };
    }

    // SRM is real, no configuration explanation found — this is the case
    // that should NOT be auto-resolved with a templated reply.
    const article = getArticle('srm-traffic-imbalance');
    return {
      rootCause: 'unexplained_srm',
      summary: `Chi-square test flags a statistically significant SRM (p=${srm.pValue.toFixed(6)} < 0.001) on ${srm.total} visitors, with no audience filter or mid-test config change to explain it. This matches the docs' "contact support" branch — needs engineering investigation.`,
      citedArticle: article,
      customerCanFixThemselves: false,
      escalate: true,
      srm,
    };
  }

  // 6. "Is the conversion rate / lift even real?" — different question from
  // traffic split, needs a different test: two-proportion z-test on
  // conversions, not chi-square on visitor counts.
  if (category === 'conversion_rate' && experiment.control_conversions != null) {
    const z = twoProportionZTest(
      { visitors: experiment.control_visitors, conversions: experiment.control_conversions },
      { visitors: experiment.variant_visitors, conversions: experiment.variant_conversions }
    );
    const filterCaveat = experiment.audience_filter_enabled
      ? ' Caveat: this experiment has an audience filter enabled, so assignment isn\'t random — whatever attribute the filter is based on (traffic source, device, customer tag, etc.) could itself correlate with purchasing behavior. That makes this a confounding variable: a conversion-rate difference here could reflect who ended up in each group rather than the actual change being tested. Treat this z-test as directional, not conclusive, until you confirm the two groups are otherwise comparable.'
      : '';

    if (z.significant && experiment.audience_filter_enabled) {
      // Statistically real, but we only have aggregate visitor/conversion
      // counts — no segment-level data to test whether the filtered
      // population itself converts differently. Can't rule out confounding
      // with what's in this schema, so this needs a human (with access to
      // richer data) to verify before anyone acts on this lift.
      return {
        rootCause: 'confounded_conversion_lift',
        summary: `Two-proportion z-test: control=${(z.p1 * 100).toFixed(2)}%, variant=${(z.p2 * 100).toFixed(2)}% (z=${z.z.toFixed(2)}, p=${z.pValue.toFixed(4)}) — statistically significant, but this experiment has an audience filter enabled. We can't rule out that the filter's population (not the tested change) is driving this difference, and our data doesn't include segment-level detail to test that directly. Needs verification before this lift is treated as real.`,
        citedArticle: null,
        customerCanFixThemselves: false,
        escalate: true,
        zTest: z,
      };
    }

    if (z.significant) {
      return {
        rootCause: 'confirmed_conversion_lift',
        summary: `Two-proportion z-test: control=${(z.p1 * 100).toFixed(2)}%, variant=${(z.p2 * 100).toFixed(2)}% (z=${z.z.toFixed(2)}, p=${z.pValue.toFixed(4)}) — this difference is statistically significant, not noise.${filterCaveat}`,
        citedArticle: null,
        customerCanFixThemselves: false,
        escalate: false,
        zTest: z,
      };
    }

    return {
      rootCause: 'conversion_rate_inconclusive',
      summary: `Two-proportion z-test: control=${(z.p1 * 100).toFixed(2)}%, variant=${(z.p2 * 100).toFixed(2)}% (z=${z.z.toFixed(2)}, p=${z.pValue.toFixed(4)}) — not statistically significant yet, so we can't confirm a real difference from the data so far.${filterCaveat}`,
      citedArticle: null,
      customerCanFixThemselves: false,
      escalate: false,
      zTest: z,
    };
  }

  return {
    rootCause: 'unclassified',
    summary: 'No structured rule matched this ticket from telemetry alone — needs a human to read the free text.',
    citedArticle: null,
    customerCanFixThemselves: false,
    escalate: true,
  };
}

export { diagnose };
export { twoProportionZTest };
