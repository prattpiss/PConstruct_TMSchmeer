/* ============================================================
   EXPLORE ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   SPSS: Analyze > Descriptive Statistics > Explore
   Provides: detailed descriptives, boxplots, normality tests,
   percentile table, extreme values, stem-and-leaf info.
   ============================================================ */

import * as ss from 'simple-statistics';

// ── Types ───────────────────────────────────────────────────

export interface NormalityTest {
  /** Test name */
  name: string;
  /** Test statistic */
  statistic: number;
  /** Degrees of freedom or sample size */
  df: number;
  /** p-value */
  pValue: number;
  /** Whether we reject H0 (normality) at 0.05 */
  rejectNormality: boolean;
}

export interface ExtremeValue {
  /** Case number (1-based) */
  caseNumber: number;
  /** Value */
  value: number;
}

export interface ExploreResult {
  columnId: string;
  label: string;
  /** Descriptive statistics (expanded) */
  descriptives: {
    mean: number;
    /** 95% CI for mean */
    meanCILower: number;
    meanCIUpper: number;
    trimmedMean5: number; // 5% trimmed mean
    median: number;
    variance: number;
    std: number;
    min: number;
    max: number;
    range: number;
    iqr: number;
    skewness: number;
    skewnessSE: number;
    kurtosis: number;
    kurtosisSE: number;
  };
  /** Valid N */
  validN: number;
  /** Missing count */
  missing: number;
  /** Percentiles (weighted average) */
  percentiles: {
    p5: number; p10: number; p25: number;
    p50: number; p75: number; p90: number; p95: number;
  };
  /** Extreme values: 5 highest and 5 lowest */
  extremes: {
    highest: ExtremeValue[];
    lowest: ExtremeValue[];
  };
  /** Normality tests */
  normalityTests: NormalityTest[];
  /** Boxplot data */
  boxplot: {
    min: number; q1: number; median: number; q3: number; max: number;
    iqr: number; whiskerLow: number; whiskerHigh: number;
    outliers: number[];
  };
  /** Histogram bins */
  histogram: { x0: number; x1: number; count: number; frequency: number }[];
}

// ── Helpers ─────────────────────────────────────────────────

function clean(values: number[]): number[] {
  return values.filter((v) => !isNaN(v) && isFinite(v));
}

/** Standard error of skewness */
function seSk(n: number): number {
  if (n < 3) return NaN;
  return Math.sqrt((6 * n * (n - 1)) / ((n - 2) * (n + 1) * (n + 3)));
}

/** Standard error of kurtosis */
function seKu(n: number): number {
  if (n < 4) return NaN;
  const seS = seSk(n);
  return 2 * seS * Math.sqrt((n * n - 1) / ((n - 3) * (n + 5)));
}

/** Compute skewness */
function computeSkewness(sorted: number[], mean: number, std: number): number {
  if (sorted.length < 3 || std === 0) return 0;
  const n = sorted.length;
  const m3 = sorted.reduce((sum, v) => sum + Math.pow(v - mean, 3), 0) / n;
  return m3 / Math.pow(std, 3);
}

/** Compute excess kurtosis */
function computeKurtosis(sorted: number[], mean: number, std: number): number {
  if (sorted.length < 4 || std === 0) return 0;
  const n = sorted.length;
  const m4 = sorted.reduce((sum, v) => sum + Math.pow(v - mean, 4), 0) / n;
  return m4 / Math.pow(std, 4) - 3;
}

/** Jarque-Bera normality test */
function jarqueBera(skewness: number, kurtosis: number, n: number): NormalityTest {
  if (n < 8) {
    return { name: 'Jarque-Bera', statistic: NaN, df: 2, pValue: NaN, rejectNormality: false };
  }
  const jb = (n / 6) * (skewness * skewness + (kurtosis * kurtosis) / 4);
  // Chi-square distribution with df=2 → p-value
  const p = 1 - chi2CDF(jb, 2);
  return { name: 'Jarque-Bera', statistic: +jb.toFixed(4), df: 2, pValue: +p.toFixed(4), rejectNormality: p < 0.05 };
}

/** D'Agostino-Pearson omnibus test (simplified) */
function dagostinoPearson(skewness: number, kurtosis: number, n: number): NormalityTest {
  if (n < 20) {
    return { name: "D'Agostino-Pearson", statistic: NaN, df: 2, pValue: NaN, rejectNormality: false };
  }
  // z-score for skewness
  const seS = seSk(n);
  const seK = seKu(n);
  const zS = skewness / seS;
  const zK = kurtosis / seK;
  const k2 = zS * zS + zK * zK;
  const p = 1 - chi2CDF(k2, 2);
  return { name: "D'Agostino-Pearson", statistic: +k2.toFixed(4), df: 2, pValue: +p.toFixed(4), rejectNormality: p < 0.05 };
}

/** Kolmogorov-Smirnov test for normality (Lilliefors approximation) */
function kolmogorovSmirnovTest(sorted: number[], mean: number, std: number): NormalityTest {
  const n = sorted.length;
  if (n < 4 || std === 0) {
    return { name: 'Kolmogorov-Smirnov', statistic: NaN, df: n, pValue: NaN, rejectNormality: false };
  }

  let maxD = 0;
  for (let i = 0; i < n; i++) {
    const z = (sorted[i] - mean) / std;
    const cdf = normalCDF(z);
    const d1 = Math.abs((i + 1) / n - cdf);
    const d2 = Math.abs(i / n - cdf);
    maxD = Math.max(maxD, d1, d2);
  }

  // Lilliefors critical value approximation for p-value
  const sqrtN = Math.sqrt(n);
  const stat = maxD;
  // Approximate p-value using asymptotic formula
  const lambda = (sqrtN + 0.12 + 0.11 / sqrtN) * stat;
  let p = 0;
  for (let k = 1; k <= 100; k++) {
    p += 2 * Math.pow(-1, k + 1) * Math.exp(-2 * k * k * lambda * lambda);
  }
  p = Math.max(0, Math.min(1, p));

  return { name: 'Kolmogorov-Smirnov', statistic: +stat.toFixed(4), df: n, pValue: +p.toFixed(4), rejectNormality: p < 0.05 };
}

/** Normal CDF approximation */
function normalCDF(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1.0 + sign * y);
}

/** Chi-square CDF via regularized incomplete gamma function (series approximation) */
function chi2CDF(x: number, k: number): number {
  if (x <= 0) return 0;
  return lowerGammaReg(k / 2, x / 2);
}

/** Lower regularized incomplete gamma function P(a, x) */
function lowerGammaReg(a: number, x: number): number {
  if (x === 0) return 0;
  if (x < a + 1) {
    // Series representation
    let sum = 1 / a;
    let term = 1 / a;
    for (let n = 1; n <= 200; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < 1e-10 * Math.abs(sum)) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  } else {
    // Continued fraction (complementary)
    return 1 - upperGammaRegCF(a, x);
  }
}

function upperGammaRegCF(a: number, x: number): number {
  let f = 1;
  let c = 1;
  let d = x + 1 - a;
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d;
  f = d;

  for (let i = 1; i <= 200; i++) {
    const an = -i * (i - a);
    const bn = x + 2 * i + 1 - a;
    d = bn + an * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = bn + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = d * c;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-10) break;
  }

  return f * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

function lnGamma(z: number): number {
  if (z <= 0) return Infinity;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  }
  z -= 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// ── Histogram ───────────────────────────────────────────────

function buildHistogram(sorted: number[]): { x0: number; x1: number; count: number; frequency: number }[] {
  if (sorted.length === 0) return [];
  const n = sorted.length;
  const numBins = Math.max(1, Math.ceil(Math.sqrt(n)));
  const minVal = sorted[0];
  const maxVal = sorted[n - 1];
  if (minVal === maxVal) {
    return [{ x0: minVal - 0.5, x1: maxVal + 0.5, count: n, frequency: 1 }];
  }
  const binWidth = (maxVal - minVal) / numBins;
  const bins = Array.from({ length: numBins }, (_, i) => ({
    x0: minVal + i * binWidth,
    x1: minVal + (i + 1) * binWidth,
    count: 0,
    frequency: 0,
  }));
  for (const v of sorted) {
    let idx = Math.floor((v - minVal) / binWidth);
    if (idx >= numBins) idx = numBins - 1;
    bins[idx].count++;
  }
  for (const b of bins) b.frequency = b.count / n;
  return bins;
}

// ── Main Compute ────────────────────────────────────────────

export function computeExplore(
  columnId: string,
  label: string,
  rawValues: number[],
): ExploreResult {
  const valid = clean(rawValues);
  const sorted = [...valid].sort((a, b) => a - b);
  const n = sorted.length;
  const missing = rawValues.length - n;

  const emptyResult: ExploreResult = {
    columnId, label, validN: 0, missing,
    descriptives: {
      mean: NaN, meanCILower: NaN, meanCIUpper: NaN, trimmedMean5: NaN,
      median: NaN, variance: NaN, std: NaN, min: NaN, max: NaN,
      range: NaN, iqr: NaN, skewness: NaN, skewnessSE: NaN,
      kurtosis: NaN, kurtosisSE: NaN,
    },
    percentiles: { p5: NaN, p10: NaN, p25: NaN, p50: NaN, p75: NaN, p90: NaN, p95: NaN },
    extremes: { highest: [], lowest: [] },
    normalityTests: [],
    boxplot: { min: 0, q1: 0, median: 0, q3: 0, max: 0, iqr: 0, whiskerLow: 0, whiskerHigh: 0, outliers: [] },
    histogram: [],
  };

  if (n === 0) return emptyResult;

  const mean = ss.mean(sorted);
  const med = ss.median(sorted);
  const variance = n > 1 ? ss.sampleVariance(sorted) : 0;
  const std = Math.sqrt(variance);
  const sem = std / Math.sqrt(n);

  // 95% CI for mean (t-distribution approximation → use z for large n)
  const tCrit = n > 30 ? 1.96 : 2.0; // simplified
  const ciLow = mean - tCrit * sem;
  const ciHigh = mean + tCrit * sem;

  // 5% trimmed mean
  const trimN = Math.floor(n * 0.05);
  const trimmedSlice = sorted.slice(trimN, n - trimN);
  const trimmedMean5 = trimmedSlice.length > 0 ? ss.mean(trimmedSlice) : mean;

  const q1 = ss.quantile(sorted, 0.25);
  const q3 = ss.quantile(sorted, 0.75);
  const iqr = q3 - q1;

  const skewness = computeSkewness(sorted, mean, std);
  const kurtosis = computeKurtosis(sorted, mean, std);

  // Percentiles
  const percentiles = {
    p5: ss.quantile(sorted, 0.05),
    p10: ss.quantile(sorted, 0.10),
    p25: q1,
    p50: med,
    p75: q3,
    p90: ss.quantile(sorted, 0.90),
    p95: ss.quantile(sorted, 0.95),
  };

  // Extreme values (5 highest, 5 lowest) with original case numbers
  const indexedValues = rawValues.map((v, i) => ({ caseNumber: i + 1, value: v }))
    .filter((e) => !isNaN(e.value) && isFinite(e.value));
  indexedValues.sort((a, b) => a.value - b.value);
  const lowest = indexedValues.slice(0, 5);
  const highest = [...indexedValues].reverse().slice(0, 5);

  // Normality tests
  const normalityTests: NormalityTest[] = [
    kolmogorovSmirnovTest(sorted, mean, std),
    jarqueBera(skewness, kurtosis, n),
    dagostinoPearson(skewness, kurtosis, n),
  ];

  // Boxplot
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const whiskerLow = sorted.find((v) => v >= lowerFence) ?? sorted[0];
  const whiskerHigh = [...sorted].reverse().find((v) => v <= upperFence) ?? sorted[n - 1];
  const outliers = sorted.filter((v) => v < lowerFence || v > upperFence);

  return {
    columnId, label, validN: n, missing,
    descriptives: {
      mean, meanCILower: ciLow, meanCIUpper: ciHigh,
      trimmedMean5, median: med, variance, std,
      min: sorted[0], max: sorted[n - 1],
      range: sorted[n - 1] - sorted[0], iqr,
      skewness, skewnessSE: seSk(n),
      kurtosis, kurtosisSE: seKu(n),
    },
    percentiles,
    extremes: { highest, lowest },
    normalityTests,
    boxplot: { min: sorted[0], q1, median: med, q3, max: sorted[n - 1], iqr, whiskerLow, whiskerHigh, outliers },
    histogram: buildHistogram(sorted),
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateExploreCode(columnLabels: string[], datasetName: string): string {
  const cols = columnLabels.map((c) => `"${c}"`).join(', ');
  return `import pandas as pd
import numpy as np
from scipy import stats
import matplotlib.pyplot as plt

df = pd.read_csv("${datasetName}.csv")
columns = [${cols}]

for col in columns:
    data = df[col].dropna()
    print(f"\\n{'='*50}")
    print(f"Explore: {col}")
    print(f"{'='*50}")
    
    # Descriptives
    n = len(data)
    mean = data.mean()
    sem = stats.sem(data)
    ci = stats.t.interval(0.95, n-1, loc=mean, scale=sem)
    print(f"  Mean:              {mean:.4f}")
    print(f"  95% CI:            [{ci[0]:.4f}, {ci[1]:.4f}]")
    print(f"  5% Trimmed Mean:   {stats.trim_mean(data, 0.05):.4f}")
    print(f"  Median:            {data.median():.4f}")
    print(f"  Variance:          {data.var():.4f}")
    print(f"  Std. Deviation:    {data.std():.4f}")
    print(f"  Range:             {data.max() - data.min():.4f}")
    print(f"  IQR:               {np.percentile(data, 75) - np.percentile(data, 25):.4f}")
    print(f"  Skewness:          {stats.skew(data):.4f}")
    print(f"  Kurtosis:          {stats.kurtosis(data):.4f}")
    
    # Normality tests
    print("\\n  Normality Tests:")
    if n >= 8:
        jb_stat, jb_p = stats.jarque_bera(data)
        print(f"    Jarque-Bera:     stat={jb_stat:.4f}, p={jb_p:.4f}")
    ks_stat, ks_p = stats.kstest(data, 'norm', args=(mean, data.std()))
    print(f"    K-S Test:        stat={ks_stat:.4f}, p={ks_p:.4f}")
    
    # Boxplot
    fig, axes = plt.subplots(1, 2, figsize=(12, 4))
    axes[0].boxplot(data)
    axes[0].set_title(f'Boxplot: {col}')
    axes[1].hist(data, bins='auto', edgecolor='black')
    axes[1].set_title(f'Histogram: {col}')
    plt.tight_layout()
    plt.show()
`;
}
