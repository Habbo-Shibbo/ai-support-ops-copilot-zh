// Eval harness: runs the frozen corpus through the same diagnose + upsell
// pipeline server.js uses, scores it against ground truth, and writes a
// reproducible report. No database, no Slack, no Redis — pure pipeline.
//
//   node eval/run.js                    # keyword classifier (deterministic, fast)
//   node eval/run.js --classifier=claude  # LLM classifier (slower, needs claude CLI)
//   node eval/run.js --compare            # z-test keyword vs claude from saved reports
//
// The meta-joke is intentional: the comparison between classifier variants
// uses lib/stats.js's own two-proportion z-test — the support bot is A/B
// tested with the same statistics ExperimentOps sells.

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diagnose } from '../lib/diagnose.js';
import { classifyTicket, keywordFallback } from '../lib/classify.js';
import { detectUpsellSignal } from '../lib/upsell.js';
import { twoProportionZTest } from '../lib/stats.js';
import { FIXTURES } from './fixtures.js';
import { CORPUS } from './corpus.js';
import { summarize, pct, ciStr } from './metrics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, 'reports');
mkdirSync(OUT_DIR, { recursive: true });

const args = process.argv.slice(2);
const classifierName = (args.find((a) => a.startsWith('--classifier='))?.split('=')[1]) ?? 'keyword';
const compareMode = args.includes('--compare');

async function runCase(c, classifyFn) {
  const experiment = FIXTURES[c.exp];
  const upsell = detectUpsellSignal(c.text, experiment);
  // Mirror server.js exactly: classify once, feed into diagnose, and let a
  // pure feature question (category 'other' + upsell signal) take the upsell
  // path even when a telemetry branch would otherwise have answered a
  // question the customer never asked.
  const category = await classifyFn(c.text);
  let diagnosis = await diagnose(experiment, c.text, async () => category);
  if (upsell && (diagnosis.rootCause === 'unclassified' || category === 'other')) {
    diagnosis = { rootCause: 'upsell_opportunity', escalate: false };
  }
  return {
    case: c,
    expected: c.expect,
    actual: { rootCause: diagnosis.rootCause, escalate: diagnosis.escalate, upsell: Boolean(upsell) },
  };
}

function renderReport(name, summary) {
  const lines = [];
  lines.push(`# Eval report — classifier: ${name}`);
  lines.push('');
  lines.push(`Corpus: ${summary.n} frozen tickets · ${new Date().toISOString()}`);
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('|--------|-------|');
  lines.push(`| Root cause accuracy | ${summary.rootCauseAccuracy.hits}/${summary.rootCauseAccuracy.n} = ${pct(summary.rootCauseAccuracy.rate)}${ciStr(summary.rootCauseAccuracy.ci)} |`);
  lines.push(`| Deflection rate (auto-resolved) | ${summary.deflectionRate.hits}/${summary.deflectionRate.n} = ${pct(summary.deflectionRate.rate)}${ciStr(summary.deflectionRate.ci)} |`);
  lines.push(`| False-resolution rate (auto-replied but WRONG) | ${summary.falseResolutionRate.hits}/${summary.falseResolutionRate.n} = ${pct(summary.falseResolutionRate.rate)}${ciStr(summary.falseResolutionRate.ci)} |`);
  lines.push(`| Escalation recall (caught what needed a human) | ${summary.escalationRecall.hits}/${summary.escalationRecall.n} = ${pct(summary.escalationRecall.rate)} |`);
  lines.push(`| Escalation precision | ${summary.escalationPrecision.hits}/${summary.escalationPrecision.n} = ${pct(summary.escalationPrecision.rate)} |`);
  lines.push(`| Upsell recall | ${summary.upsellRecall.hits}/${summary.upsellRecall.n} = ${pct(summary.upsellRecall.rate)} |`);
  lines.push(`| Upsell false positives | ${summary.upsellFalsePositives} |`);
  lines.push('');
  if (summary.failures.length) {
    lines.push(`## Failures (${summary.failures.length})`);
    lines.push('');
    lines.push('| Case | Style | Expected | Actual | Dangerous? |');
    lines.push('|------|-------|----------|--------|------------|');
    for (const f of summary.failures) {
      lines.push(`| ${f.id} | ${f.style} | ${f.expected.rootCause}${f.expected.escalate ? ' (esc)' : ''} | ${f.actual.rootCause}${f.actual.escalate ? ' (esc)' : ''} | ${f.dangerous ? '**YES — false resolution**' : 'no (safe failure)'} |`);
    }
    lines.push('');
    lines.push('"Dangerous" = the AI auto-replied with a wrong diagnosis. Safe failure = it escalated to a human instead of guessing.');
  } else {
    lines.push('## Failures: none');
  }
  return lines.join('\n');
}

async function main() {
  if (compareMode) {
    const a = JSON.parse(readFileSync(path.join(OUT_DIR, 'keyword.json'), 'utf8'));
    const b = JSON.parse(readFileSync(path.join(OUT_DIR, 'claude.json'), 'utf8'));
    console.log('A/B comparison: keyword vs claude classifier (two-proportion z-test)\n');
    for (const metric of ['rootCauseAccuracy', 'deflectionRate']) {
      const z = twoProportionZTest(
        { visitors: a[metric].n, conversions: a[metric].hits },
        { visitors: b[metric].n, conversions: b[metric].hits }
      );
      console.log(`${metric}: keyword=${pct(z.p1)} vs claude=${pct(z.p2)} · z=${z.z.toFixed(2)}, p=${z.pValue.toFixed(4)} → ${z.significant ? 'SIGNIFICANT difference' : 'not significant at n=' + a[metric].n}`);
    }
    return;
  }

  const classifyFn = classifierName === 'claude' ? classifyTicket : keywordFallback;
  console.log(`Running ${CORPUS.length} cases with classifier=${classifierName} ...`);

  const results = [];
  for (const c of CORPUS) {
    const r = await runCase(c, classifyFn);
    results.push(r);
    const ok = r.actual.rootCause === r.expected.rootCause && r.actual.escalate === r.expected.escalate && r.actual.upsell === r.expected.upsell;
    process.stdout.write(ok ? '.' : 'F');
  }
  console.log('\n');

  const summary = summarize(results);
  const report = renderReport(classifierName, summary);
  writeFileSync(path.join(OUT_DIR, `${classifierName}.md`), report);
  writeFileSync(path.join(OUT_DIR, `${classifierName}.json`), JSON.stringify(summary, null, 2));
  console.log(report);
  console.log(`\nSaved: eval/reports/${classifierName}.{md,json}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
