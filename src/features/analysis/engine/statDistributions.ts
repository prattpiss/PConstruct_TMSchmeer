/* ============================================================
   STATISTICAL DISTRIBUTION UTILITIES
   ============================================================
   Shared p-value and distribution functions used by:
     - regressionEngine (t, F distributions)
     - tTestEngine (t distribution)
     - anovaEngine (F distribution)
     - crosstabsEngine (Chi-squared distribution)
   ============================================================ */

// ── Normal Distribution ─────────────────────────────────────

/** Standard normal CDF — Φ(x) */
export function normalCDF(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1.0 + sign * y);
}

// ── t Distribution ──────────────────────────────────────────

/** Two-tailed p-value from t-distribution */
export function tPValue(t: number, df: number): number {
  if (df <= 0 || isNaN(t)) return NaN;
  if (df > 30) {
    return 2 * (1 - normalCDF(Math.abs(t)));
  }
  const x = df / (df + t * t);
  const p = 0.5 * betaIncomplete(df / 2, 0.5, x);
  return p;
}

/** Critical t-value for two-tailed test at given alpha */
export function tCritical(df: number, alpha: number = 0.05): number {
  // Newton's method approximation
  // Start with normal approximation
  let t = normalQuantile(1 - alpha / 2);
  // Refine for small df
  if (df <= 30) {
    for (let iter = 0; iter < 20; iter++) {
      const p = tPValue(t, df);
      const target = alpha;
      const deriv = 0.01;
      const pUp = tPValue(t + deriv, df);
      const slope = (pUp - p) / deriv;
      if (Math.abs(slope) < 1e-15) break;
      t -= (p - target) / slope;
      if (Math.abs(p - target) < 1e-8) break;
    }
  }
  return Math.abs(t);
}

// ── F Distribution ──────────────────────────────────────────

/** Upper-tail p-value from F-distribution */
export function fPValue(f: number, df1: number, df2: number): number {
  if (f <= 0 || df1 <= 0 || df2 <= 0) return NaN;
  const x = df2 / (df2 + df1 * f);
  return betaIncomplete(df2 / 2, df1 / 2, x);
}

// ── Chi-Squared Distribution ────────────────────────────────

/** Upper-tail p-value from chi-squared distribution */
export function chiSquaredPValue(chi2: number, df: number): number {
  if (chi2 <= 0 || df <= 0) return 1;
  // χ² with df is equivalent to Gamma(df/2, 2)
  // P(X > chi2) = 1 - regularized lower incomplete gamma
  return 1 - gammaCDF(chi2, df / 2, 2);
}

/** Regularized lower incomplete gamma function CDF: P(X ≤ x) for Gamma(shape, scale) */
function gammaCDF(x: number, shape: number, scale: number): number {
  const z = x / scale;
  if (z <= 0) return 0;
  return regularizedGammaP(shape, z);
}

/** Regularized lower incomplete gamma P(a, x) via series expansion */
function regularizedGammaP(a: number, x: number): number {
  if (x === 0) return 0;
  if (x < a + 1) {
    // Series expansion
    let sum = 1 / a;
    let term = 1 / a;
    for (let n = 1; n < 200; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < 1e-12 * Math.abs(sum)) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  } else {
    // Use complementary: P = 1 - Q, where Q uses continued fraction
    return 1 - regularizedGammaQ(a, x);
  }
}

/** Upper regularized incomplete gamma Q(a, x) via continued fraction */
function regularizedGammaQ(a: number, x: number): number {
  let c = 1e-30;
  let d = 1 / (x + 1 - a);
  let h = d;
  for (let i = 1; i < 200; i++) {
    const an = -i * (i - a);
    const bn = x + 2 * i + 1 - a;
    d = bn + an * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = bn + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-10) break;
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

// ── Beta Function ───────────────────────────────────────────

/** Regularized incomplete beta function I_x(a,b) */
export function betaIncomplete(a: number, b: number, x: number): number {
  if (x === 0) return 0;
  if (x === 1) return 1;

  const lnBeta = lnGamma(a) + lnGamma(b) - lnGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lnBeta) / a;

  let f = 1, c = 1;
  let d = 1 - (a + b) * x / (a + 1);
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d;
  f = d;

  for (let i = 1; i <= 200; i++) {
    let num = i * (b - i) * x / ((a + 2 * i - 1) * (a + 2 * i));
    d = 1 + num * d; if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + num / c; if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d; f *= d * c;

    num = -(a + i) * (a + b + i) * x / ((a + 2 * i) * (a + 2 * i + 1));
    d = 1 + num * d; if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + num / c; if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = d * c;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-10) break;
  }

  return front * f;
}

// ── Gamma Function ──────────────────────────────────────────

/** Log-gamma function (Lanczos approximation) */
export function lnGamma(z: number): number {
  if (z <= 0) return Infinity;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  z -= 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// ── Normal Quantile ─────────────────────────────────────────

/** Inverse normal CDF (Beasley-Springer-Moro approximation) */
export function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;

  const a = [
    -3.969683028665376e1, 2.209460984245205e2,
    -2.759285104469687e2, 1.383577518672690e2,
    -3.066479806614716e1, 2.506628277459239e0,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2,
    -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1,
    -2.400758277161838e0, -2.549732539343734e0,
    4.374664141464968e0, 2.938163982698783e0,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1,
    2.445134137142996e0, 3.754408661907416e0,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q: number, r: number;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
}
