import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const CATEGORIES = ['traffic_split', 'no_data', 'shopify_mismatch', 'liquid_error', 'conversion_rate', 'other'];

/**
 * Deterministic backstop for when the Claude call fails/times out, and the
 * fast path for unit tests that shouldn't depend on a live LLM call.
 * Deliberately broad/synonym-tolerant — this is what kept silently missing
 * real customer phrasing ("dispersion", "not working") before classification
 * was split out into its own testable unit.
 */
function keywordFallback(ticketText) {
  const lower = (ticketText ?? '').toLowerCase();
  if (/conversion rate|conversion number|cr (is|looks|seems)/.test(lower)) {
    return 'conversion_rate';
  }
  if (/split|imbalance|skew|distribut|dispersion|allocation|ratio|uneven|balance|50\s*\/\s*50/.test(lower)) {
    return 'traffic_split';
  }
  if (/no data|missing|nothing.*show|not (showing|tracking|working)|isn'?t working|broken/.test(lower)) {
    return 'no_data';
  }
  if (/shopify/.test(lower) && /differ|mismatch|doesn'?t match|don'?t match|wrong|discrepan/.test(lower)) {
    return 'shopify_mismatch';
  }
  if (/liquid error|missing asset|snippet/.test(lower)) {
    return 'liquid_error';
  }
  return 'other';
}

async function classifyTicket(ticketText) {
  const prompt = `Classify this customer support ticket into EXACTLY ONE of these categories. Respond with ONLY the category word, nothing else, no punctuation.

Categories:
- traffic_split: complaints about A/B test traffic split/allocation/distribution looking uneven, wrong ratio, not matching the configured percentages
- no_data: complaints about missing analytics, no data showing, empty dashboard, or the tool/tracking generally "not working"
- shopify_mismatch: complaints that ExperimentOps's numbers don't match Shopify's own reports/orders
- liquid_error: complaints about a Liquid/theme code error, or a missing snippet/asset error message
- conversion_rate: doubts about whether the conversion rate / conversion numbers themselves are correct or whether a lift is real (NOT about traffic split/allocation)
- other: anything else, including vague complaints with no specific symptom

Ticket: "${ticketText}"

Category:`;

  try {
    const { stdout } = await execFileAsync('claude', ['-p', prompt], {
      timeout: 20_000,
      maxBuffer: 65536,
    });
    const label = stdout.trim().toLowerCase().split(/\s+/)[0]?.replace(/[^a-z_]/g, '');
    if (CATEGORIES.includes(label)) return label;
    return keywordFallback(ticketText);
  } catch {
    return keywordFallback(ticketText);
  }
}

export { classifyTicket, keywordFallback, CATEGORIES };
