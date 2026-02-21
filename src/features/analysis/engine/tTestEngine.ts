/* ============================================================
   ONE-SAMPLE T-TEST ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Tests whether a sample mean differs from a hypothesized value.
   Mirrors SPSS: Analyze > Compare Means > One-Sample T Test
   
   Portfolio use cases:
     - "Is mean return significantly ≠ 0?" (Jensen's Alpha test)
     - "Is average volatility significantly different from benchmark?"
     - "Does portfolio beta differ from 1?"
   ============================================================ */

import * as ss from 'simple-statistics';
import { tPValue, tCritical } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface OneSampleTResult {
  /** Variable label */
  variable: string;
  /** Variable id */
  variableId: string;
  /** Hypothesized test value */
  testValue: number;
  /** Number of valid cases */
  n: number;
  /** Sample mean */
  mean: number;
  /** Sample standard deviation */
  std: number;
  /** Standard error of the mean */
  sem: number;
  /** t-statistic */
  t: number;
  /** Degrees of freedom */
  df: number;
  /** Two-tailed p-value */
  pValue: number;
  /** Mean difference (mean − testValue) */
  meanDifference: number;
  /** 95% CI lower bound of mean difference */
  ciLower: number;
  /** 95% CI upper bound of mean difference */
  ciUpper: number;
  /** Effect size: Cohen's d */
  cohensD: number;
  /** Whether significant at α = 0.05 */
  significant: boolean;
}

export interface OneSampleTSummary {
  /** The test value used */
  testValue: number;
  /** Confidence level (e.g. 0.95) */
  confidenceLevel: number;
  /** All variable results */
  results: OneSampleTResult[];
}

// ── Main Compute ────────────────────────────────────────────

export function computeOneSampleT(
  variableIds: string[],
  variableLabels: string[],
  variableValues: number[][],
  testValue: number = 0,
  confidenceLevel: number = 0.95,
): OneSampleTSummary {
  const alpha = 1 - confidenceLevel;
  const results: OneSampleTResult[] = [];

  for (let v = 0; v < variableIds.length; v++) {
    const raw = variableValues[v];
    const valid = raw.filter((x) => !isNaN(x) && isFinite(x));
    const n = valid.length;

    if (n < 2) {
      results.push({
        variable: variableLabels[v],
        variableId: variableIds[v],
        testValue, n: valid.length,
        mean: n > 0 ? valid[0] : NaN,
        std: NaN, sem: NaN, t: NaN, df: NaN,
        pValue: NaN, meanDifference: NaN,
        ciLower: NaN, ciUpper: NaN, cohensD: NaN,
        significant: false,
      });
      continue;
    }

    const mean = ss.mean(valid);
    const std = ss.sampleStandardDeviation(valid);
    const sem = std / Math.sqrt(n);
    const df = n - 1;
    const meanDiff = mean - testValue;
    const t = sem > 0 ? meanDiff / sem : 0;
    const p = tPValue(t, df);

    // CI for mean difference
    const tCrit = tCritical(df, alpha);
    const ciLower = meanDiff - tCrit * sem;
    const ciUpper = meanDiff + tCrit * sem;

    // Effect size: Cohen's d
    const cohensD = std > 0 ? Math.abs(meanDiff) / std : 0;

    results.push({
      variable: variableLabels[v],
      variableId: variableIds[v],
      testValue, n, mean, std, sem, t, df,
      pValue: p,
      meanDifference: meanDiff,
      ciLower, ciUpper, cohensD,
      significant: p < alpha,
    });
  }

  return { testValue, confidenceLevel, results };
}

// ── Code Generation ─────────────────────────────────────────

export function generateOneSampleTCode(
  variableLabels: string[],
  testValue: number,
  datasetName: string,
): string {
  const vars = variableLabels.map((v) => `"${v}"`).join(', ');
  return `import pandas as pd
from scipy import stats

df = pd.read_csv("${datasetName}.csv")

# One-Sample T-Test
# H₀: μ = ${testValue}  vs  H₁: μ ≠ ${testValue}
variables = [${vars}]
test_value = ${testValue}

for var in variables:
    data = df[var].dropna()
    t_stat, p_value = stats.ttest_1samp(data, test_value)
    mean_diff = data.mean() - test_value
    se = data.std(ddof=1) / (len(data) ** 0.5)
    ci = stats.t.interval(0.95, df=len(data)-1, loc=mean_diff, scale=se)
    cohens_d = abs(mean_diff) / data.std(ddof=1)
    
    print(f"\\n{var}:")
    print(f"  N = {len(data)}, Mean = {data.mean():.4f}, Std = {data.std(ddof=1):.4f}")
    print(f"  t({len(data)-1}) = {t_stat:.4f}, p = {p_value:.4f}")
    print(f"  Mean Difference = {mean_diff:.4f}")
    print(f"  95% CI: [{ci[0]:.4f}, {ci[1]:.4f}]")
    print(f"  Cohen's d = {cohens_d:.4f}")
`;
}
