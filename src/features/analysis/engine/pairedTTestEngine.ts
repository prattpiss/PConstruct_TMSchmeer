/* ============================================================
   PAIRED-SAMPLES T-TEST ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Tests whether the mean difference between two paired
   measurements differs from zero.
   Mirrors SPSS: Analyze > Compare Means > Paired-Samples T Test

   Portfolio use cases:
     - "Did returns change significantly pre vs. post event?"
     - "Is there a significant difference between two models' α?"
     - "Are adjusted vs. unadjusted returns different?"
   ============================================================ */

import * as ss from 'simple-statistics';
import { tPValue, tCritical } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface PairedTDescriptive {
  /** Label */
  label: string;
  /** Number of valid pairs */
  n: number;
  /** Mean */
  mean: number;
  /** Std. deviation */
  std: number;
  /** Std. error mean */
  sem: number;
}

export interface PairedTCorrelation {
  /** Correlation between pairs */
  r: number;
  /** p-value for correlation */
  pValue: number;
}

export interface PairedTTestRow {
  /** Mean of differences */
  meanDiff: number;
  /** Std. deviation of differences */
  stdDiff: number;
  /** Std. error of mean difference */
  semDiff: number;
  /** t-statistic */
  t: number;
  /** Degrees of freedom */
  df: number;
  /** Two-tailed p-value */
  pValue: number;
  /** CI lower bound of mean difference */
  ciLower: number;
  /** CI upper bound of mean difference */
  ciUpper: number;
  /** Cohen's d (effect size) */
  cohensD: number;
  /** Significant at α */
  significant: boolean;
}

export interface PairedTResult {
  /** Pair label (e.g. "Close - Open") */
  pairLabel: string;
  /** Variable 1 label */
  var1Label: string;
  /** Variable 2 label */
  var2Label: string;
  /** Descriptive stats per variable */
  descriptives: [PairedTDescriptive, PairedTDescriptive];
  /** Paired samples correlation */
  correlation: PairedTCorrelation;
  /** Paired-samples test */
  test: PairedTTestRow;
}

export interface PairedTSummary {
  /** Confidence level (e.g. 0.95) */
  confidenceLevel: number;
  /** All pair results */
  results: PairedTResult[];
}

// ── Main Compute ────────────────────────────────────────────

/**
 * Compute paired-samples t-test.
 * Variables are paired in order: (v1, v2), (v3, v4), etc.
 * If odd number of variables, last is ignored.
 */
export function computePairedT(
  variableIds: string[],
  variableLabels: string[],
  variableValues: number[][],
  confidenceLevel: number = 0.95,
): PairedTSummary {
  const alpha = 1 - confidenceLevel;
  const results: PairedTResult[] = [];

  // Pair variables sequentially: (0,1), (2,3), ...
  const numPairs = Math.floor(variableIds.length / 2);

  for (let p = 0; p < numPairs; p++) {
    const idx1 = p * 2;
    const idx2 = p * 2 + 1;
    const v1 = variableValues[idx1];
    const v2 = variableValues[idx2];
    const label1 = variableLabels[idx1];
    const label2 = variableLabels[idx2];

    // Keep only matched pairs where both are valid
    const pairs: [number, number][] = [];
    const len = Math.min(v1.length, v2.length);
    for (let i = 0; i < len; i++) {
      if (!isNaN(v1[i]) && isFinite(v1[i]) && !isNaN(v2[i]) && isFinite(v2[i])) {
        pairs.push([v1[i], v2[i]]);
      }
    }

    const n = pairs.length;

    if (n < 2) {
      results.push(emptyPairedResult(label1, label2));
      continue;
    }

    const vals1 = pairs.map((p) => p[0]);
    const vals2 = pairs.map((p) => p[1]);
    const diffs = pairs.map((p) => p[0] - p[1]);

    // Descriptives
    const mean1 = ss.mean(vals1), std1 = ss.sampleStandardDeviation(vals1);
    const mean2 = ss.mean(vals2), std2 = ss.sampleStandardDeviation(vals2);

    // Paired correlation
    const r = ss.sampleCorrelation(vals1, vals2);
    const tCorr = Math.abs(r) < 1 ? r * Math.sqrt((n - 2) / (1 - r * r)) : Infinity;
    const corrP = n > 2 ? tPValue(tCorr, n - 2) : NaN;

    // Paired test
    const meanDiff = ss.mean(diffs);
    const stdDiff = ss.sampleStandardDeviation(diffs);
    const semDiff = stdDiff / Math.sqrt(n);
    const df = n - 1;
    const t = semDiff > 0 ? meanDiff / semDiff : 0;
    const pVal = tPValue(t, df);
    const tCrit = tCritical(df, alpha);
    const ciLower = meanDiff - tCrit * semDiff;
    const ciUpper = meanDiff + tCrit * semDiff;
    const cohensD = stdDiff > 0 ? Math.abs(meanDiff) / stdDiff : 0;

    results.push({
      pairLabel: `${label1} − ${label2}`,
      var1Label: label1,
      var2Label: label2,
      descriptives: [
        { label: label1, n, mean: mean1, std: std1, sem: std1 / Math.sqrt(n) },
        { label: label2, n, mean: mean2, std: std2, sem: std2 / Math.sqrt(n) },
      ],
      correlation: { r, pValue: corrP },
      test: {
        meanDiff, stdDiff, semDiff, t, df, pValue: pVal,
        ciLower, ciUpper, cohensD,
        significant: pVal < alpha,
      },
    });
  }

  return { confidenceLevel, results };
}

// ── Helpers ─────────────────────────────────────────────────

function emptyPairedResult(label1: string, label2: string): PairedTResult {
  return {
    pairLabel: `${label1} − ${label2}`,
    var1Label: label1,
    var2Label: label2,
    descriptives: [
      { label: label1, n: 0, mean: NaN, std: NaN, sem: NaN },
      { label: label2, n: 0, mean: NaN, std: NaN, sem: NaN },
    ],
    correlation: { r: NaN, pValue: NaN },
    test: {
      meanDiff: NaN, stdDiff: NaN, semDiff: NaN,
      t: NaN, df: NaN, pValue: NaN,
      ciLower: NaN, ciUpper: NaN, cohensD: NaN,
      significant: false,
    },
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generatePairedTCode(
  variableLabels: string[],
  datasetName: string,
): string {
  const pairs: string[] = [];
  for (let i = 0; i + 1 < variableLabels.length; i += 2) {
    pairs.push(`("${variableLabels[i]}", "${variableLabels[i + 1]}")`);
  }
  return `import pandas as pd
from scipy import stats
import numpy as np

df = pd.read_csv("${datasetName}.csv")

# Paired-Samples T-Test
pairs = [${pairs.join(', ')}]

for var1, var2 in pairs:
    mask = df[[var1, var2]].dropna().index
    x1 = df.loc[mask, var1].values
    x2 = df.loc[mask, var2].values
    diffs = x1 - x2
    n = len(diffs)

    # Paired Samples Statistics
    print(f"\\nPair: {var1} - {var2}")
    print(f"  {var1}: N={n}, M={x1.mean():.4f}, SD={x1.std(ddof=1):.4f}")
    print(f"  {var2}: N={n}, M={x2.mean():.4f}, SD={x2.std(ddof=1):.4f}")

    # Paired Samples Correlations
    r, p_corr = stats.pearsonr(x1, x2)
    print(f"  Correlation: r={r:.4f}, p={p_corr:.4f}")

    # Paired Samples Test
    t_stat, p_value = stats.ttest_rel(x1, x2)
    mean_diff = diffs.mean()
    se_diff = diffs.std(ddof=1) / np.sqrt(n)
    ci = stats.t.interval(0.95, df=n-1, loc=mean_diff, scale=se_diff)
    cohens_d = abs(mean_diff) / diffs.std(ddof=1)
    
    print(f"  t({n-1}) = {t_stat:.4f}, p = {p_value:.4f}")
    print(f"  Mean Diff = {mean_diff:.4f}, 95% CI [{ci[0]:.4f}, {ci[1]:.4f}]")
    print(f"  Cohen's d = {cohens_d:.4f}")
`;
}
