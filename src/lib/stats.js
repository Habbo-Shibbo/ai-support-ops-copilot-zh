// Statistical primitives used by the diagnosis engine.
// No external deps on purpose — these are the two tests support actually needs:
//   1. chi-square goodness-of-fit -> SRM (Sample Ratio Mismatch) detection
//   2. two-proportion z-test -> "is the conversion lift real or noise" sanity check

function logGamma(x) {
  // Lanczos approximation
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  }
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

// Regularized lower incomplete gamma function P(a, x), via series (x < a+1) or
// continued fraction (x >= a+1). Standard Numerical Recipes approach.
function lowerRegularizedGamma(a, x) {
  if (x < 0 || a <= 0) throw new RangeError('invalid gammainc args');
  if (x === 0) return 0;

  if (x < a + 1) {
    // series expansion
    let sum = 1 / a;
    let term = sum;
    let n = a;
    for (let i = 0; i < 200; i++) {
      n += 1;
      term *= x / n;
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
  }

  // continued fraction for the upper incomplete gamma, then 1 - that
  let b = x + 1 - a;
  let c = 1e300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 200; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  const upper = Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
  return 1 - upper;
}

/** Upper-tail p-value of a chi-square statistic with `df` degrees of freedom. */
function chiSquarePValue(stat, df) {
  if (stat <= 0) return 1;
  return 1 - lowerRegularizedGamma(df / 2, stat / 2);
}

/**
 * Chi-square goodness-of-fit test for Sample Ratio Mismatch (SRM).
 * @param {number[]} observed - actual visitor counts per group, e.g. [520, 480]
 * @param {number[]} expectedRatio - intended traffic split, e.g. [0.5, 0.5]
 * @returns {{statistic:number, df:number, pValue:number, srmDetected:boolean, expected:number[]}}
 */
function srmTest(observed, expectedRatio) {
  if (observed.length !== expectedRatio.length) {
    throw new Error('observed and expectedRatio must have the same length');
  }
  const ratioSum = expectedRatio.reduce((a, b) => a + b, 0);
  if (Math.abs(ratioSum - 1) > 1e-6) {
    throw new Error(`expectedRatio must sum to 1, got ${ratioSum}`);
  }
  const total = observed.reduce((a, b) => a + b, 0);
  const expected = expectedRatio.map((r) => r * total);
  const statistic = observed.reduce(
    (sum, o, i) => sum + (o - expected[i]) ** 2 / expected[i],
    0
  );
  const df = observed.length - 1;
  const pValue = chiSquarePValue(statistic, df);
  // Standard SRM convention (Microsoft/Kohavi et al.): p < 0.001 flags a real
  // imbalance, not random noise. ExperimentOps's own docs say "imbalance is normal
  // short-term" — this threshold encodes exactly that caution.
  return { statistic, df, pValue, srmDetected: pValue < 0.001, expected, total };
}

/**
 * Two-proportion z-test, used to sanity check "is conversion rate actually
 * different between groups" before a customer is told their lift is real.
 * @param {{visitors:number, conversions:number}} a
 * @param {{visitors:number, conversions:number}} b
 */
function twoProportionZTest(a, b) {
  const p1 = a.conversions / a.visitors;
  const p2 = b.conversions / b.visitors;
  const pPooled = (a.conversions + b.conversions) / (a.visitors + b.visitors);
  const se = Math.sqrt(pPooled * (1 - pPooled) * (1 / a.visitors + 1 / b.visitors));
  const z = se === 0 ? 0 : (p1 - p2) / se;
  // two-sided p-value from standard normal via erf approximation
  const pValue = 2 * (1 - normalCdf(Math.abs(z)));
  return { p1, p2, lift: p2 - p1, relativeLift: p1 === 0 ? null : (p2 - p1) / p1, z, pValue, significant: pValue < 0.05 };
}

function normalCdf(x) {
  // Abramowitz-Stegun approximation of the standard normal CDF
  const t = 1 / (1 + 0.2316419 * x);
  const d = 0.3989422804014327 * Math.exp((-x * x) / 2);
  const prob =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x >= 0 ? 1 - prob : prob;
}

export { srmTest, twoProportionZTest, chiSquarePValue };
