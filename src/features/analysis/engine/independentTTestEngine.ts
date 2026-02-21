/* ============================================================
   INDEPENDENT SAMPLES T-TEST ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Compares means of two groups defined by a grouping variable.
   Mirrors SPSS: Analyze > Compare Means > Independent-Samples T Test
   
   Portfolio use cases:
     - "Do Growth vs. Value stocks have different mean returns?"
     - "Is volatility different in bull vs. bear markets?"
     - "Do ESG vs. non-ESG funds perform differently?"
   ============================================================ */

import * as ss from 'simple-statistics';
import { tPValue, tCritical, fPValue } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface LeveneResult {
  /** F-statistic for Levene's test */
  f: number;
  /** p-value of Levene's test */
  pValue: number;
  /** Whether equal variances can be assumed (p > 0.05) */
  equalVariances: boolean;
}

export interface IndependentTGroupStats {
  /** Group label */
  group: string;
  /** Group numeric value (the code used to define groups) */
  groupValue: number;
  /** N in this group */
  n: number;
  /** Mean of this group */
  mean: number;
  /** Standard deviation */
  std: number;
  /** Standard error of the mean */
  sem: number;
}

export interface IndependentTResult {
  /** Test variable label */
  variable: string;
  /** Grouping variable label */
  groupVariable: string;
  /** Group 1 stats */
  group1: IndependentTGroupStats;
  /** Group 2 stats */
  group2: IndependentTGroupStats;
  /** Levene's test for equality of variances */
  levene: LeveneResult;
  /** Equal variances assumed */
  equalVar: {
    t: number;
    df: number;
    pValue: number;
    meanDifference: number;
    seDifference: number;
    ciLower: number;
    ciUpper: number;
  };
  /** Equal variances NOT assumed (Welch's t-test) */
  unequalVar: {
    t: number;
    df: number;
    pValue: number;
    meanDifference: number;
    seDifference: number;
    ciLower: number;
    ciUpper: number;
  };
  /** Cohen's d effect size */
  cohensD: number;
}

// ── Levene's Test ───────────────────────────────────────────

// Levene's test is implemented in computeLeveneInternal below

// ── Main Compute ────────────────────────────────────────────

export function computeIndependentT(
  _testVarId: string,
  testVarLabel: string,
  testValues: number[],
  _groupVarId: string,
  groupVarLabel: string,
  groupValues: number[],
  groupValue1: number,
  groupValue2: number,
  confidenceLevel: number = 0.95,
): IndependentTResult {
  const alpha = 1 - confidenceLevel;

  // Split into two groups based on grouping variable
  const g1Vals: number[] = [];
  const g2Vals: number[] = [];
  
  for (let i = 0; i < testValues.length; i++) {
    const tv = testValues[i];
    const gv = groupValues[i];
    if (isNaN(tv) || !isFinite(tv) || isNaN(gv)) continue;
    if (gv === groupValue1) g1Vals.push(tv);
    else if (gv === groupValue2) g2Vals.push(tv);
  }

  const n1 = g1Vals.length, n2 = g2Vals.length;
  
  if (n1 < 2 || n2 < 2) {
    return emptyIndependentTResult(testVarLabel, groupVarLabel, groupValue1, groupValue2);
  }

  const mean1 = ss.mean(g1Vals), mean2 = ss.mean(g2Vals);
  const std1 = ss.sampleStandardDeviation(g1Vals);
  const std2 = ss.sampleStandardDeviation(g2Vals);
  const sem1 = std1 / Math.sqrt(n1), sem2 = std2 / Math.sqrt(n2);
  const meanDiff = mean1 - mean2;

  // Levene's test
  const levene = computeLevene(g1Vals, g2Vals);

  // Equal variances assumed (pooled)
  const spPooled = Math.sqrt(((n1 - 1) * std1 ** 2 + (n2 - 1) * std2 ** 2) / (n1 + n2 - 2));
  const sePooled = spPooled * Math.sqrt(1 / n1 + 1 / n2);
  const tPooled = sePooled > 0 ? meanDiff / sePooled : 0;
  const dfPooled = n1 + n2 - 2;
  const pPooled = tPValue(tPooled, dfPooled);
  const tCritPooled = tCritical(dfPooled, alpha);

  // Equal variances NOT assumed (Welch's)
  const seWelch = Math.sqrt(std1 ** 2 / n1 + std2 ** 2 / n2);
  const tWelch = seWelch > 0 ? meanDiff / seWelch : 0;
  const dfWelch = welchDF(std1, n1, std2, n2);
  const pWelch = tPValue(tWelch, dfWelch);
  const tCritWelch = tCritical(Math.floor(dfWelch), alpha);

  // Cohen's d (pooled SD)
  const cohensD = spPooled > 0 ? Math.abs(meanDiff) / spPooled : 0;

  return {
    variable: testVarLabel,
    groupVariable: groupVarLabel,
    group1: { group: `${groupVarLabel} = ${groupValue1}`, groupValue: groupValue1, n: n1, mean: mean1, std: std1, sem: sem1 },
    group2: { group: `${groupVarLabel} = ${groupValue2}`, groupValue: groupValue2, n: n2, mean: mean2, std: std2, sem: sem2 },
    levene,
    equalVar: {
      t: tPooled, df: dfPooled, pValue: pPooled,
      meanDifference: meanDiff, seDifference: sePooled,
      ciLower: meanDiff - tCritPooled * sePooled,
      ciUpper: meanDiff + tCritPooled * sePooled,
    },
    unequalVar: {
      t: tWelch, df: dfWelch, pValue: pWelch,
      meanDifference: meanDiff, seDifference: seWelch,
      ciLower: meanDiff - tCritWelch * seWelch,
      ciUpper: meanDiff + tCritWelch * seWelch,
    },
    cohensD,
  };
}

// ── Helpers ─────────────────────────────────────────────────

function computeLevene(g1: number[], g2: number[]): LeveneResult {
  const med1 = ss.median(g1);
  const med2 = ss.median(g2);
  const z1 = g1.map((v) => Math.abs(v - med1));
  const z2 = g2.map((v) => Math.abs(v - med2));
  const n1 = z1.length, n2 = z2.length, N = n1 + n2;
  const m1 = ss.mean(z1), m2 = ss.mean(z2);
  const gm = (n1 * m1 + n2 * m2) / N;
  const ssBetween = n1 * (m1 - gm) ** 2 + n2 * (m2 - gm) ** 2;
  let ssWithin = 0;
  for (const v of z1) ssWithin += (v - m1) ** 2;
  for (const v of z2) ssWithin += (v - m2) ** 2;
  const f = ssWithin > 0 ? (ssBetween) / (ssWithin / (N - 2)) : 0;
  const p = fPValue(f, 1, N - 2);
  return { f, pValue: p, equalVariances: p > 0.05 };
}

/** Welch-Satterthwaite degrees of freedom */
function welchDF(s1: number, n1: number, s2: number, n2: number): number {
  const v1 = s1 ** 2 / n1;
  const v2 = s2 ** 2 / n2;
  const num = (v1 + v2) ** 2;
  const denom = v1 ** 2 / (n1 - 1) + v2 ** 2 / (n2 - 1);
  return denom > 0 ? num / denom : 1;
}



function emptyIndependentTResult(
  testLabel: string, groupLabel: string, gv1: number, gv2: number,
): IndependentTResult {
  const emptyGroup = (gv: number): IndependentTGroupStats => ({
    group: `${groupLabel} = ${gv}`, groupValue: gv, n: 0, mean: NaN, std: NaN, sem: NaN,
  });
  const emptyTest = { t: NaN, df: NaN, pValue: NaN, meanDifference: NaN, seDifference: NaN, ciLower: NaN, ciUpper: NaN };
  return {
    variable: testLabel, groupVariable: groupLabel,
    group1: emptyGroup(gv1), group2: emptyGroup(gv2),
    levene: { f: NaN, pValue: NaN, equalVariances: true },
    equalVar: emptyTest, unequalVar: emptyTest, cohensD: NaN,
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateIndependentTCode(
  testVarLabel: string,
  groupVarLabel: string,
  groupValue1: number,
  groupValue2: number,
  datasetName: string,
): string {
  return `import pandas as pd
from scipy import stats

df = pd.read_csv("${datasetName}.csv")

# Independent Samples T-Test
test_var = "${testVarLabel}"
group_var = "${groupVarLabel}"

group1 = df.loc[df[group_var] == ${groupValue1}, test_var].dropna()
group2 = df.loc[df[group_var] == ${groupValue2}, test_var].dropna()

print(f"Group 1 (${groupVarLabel}=${groupValue1}): N={len(group1)}, M={group1.mean():.4f}, SD={group1.std(ddof=1):.4f}")
print(f"Group 2 (${groupVarLabel}=${groupValue2}): N={len(group2)}, M={group2.mean():.4f}, SD={group2.std(ddof=1):.4f}")

# Levene's test for equality of variances
lev_stat, lev_p = stats.levene(group1, group2, center='median')
print(f"\\nLevene's Test: F={lev_stat:.4f}, p={lev_p:.4f}")

# Equal variances assumed
t_eq, p_eq = stats.ttest_ind(group1, group2, equal_var=True)
print(f"\\nEqual Var: t={t_eq:.4f}, p={p_eq:.4f}")

# Welch's t-test (unequal variances)
t_welch, p_welch = stats.ttest_ind(group1, group2, equal_var=False)
print(f"Welch's:   t={t_welch:.4f}, p={p_welch:.4f}")

# Cohen's d
pooled_std = ((group1.var(ddof=1) * (len(group1)-1) + group2.var(ddof=1) * (len(group2)-1)) / (len(group1)+len(group2)-2)) ** 0.5
print(f"\\nCohen's d = {abs(group1.mean()-group2.mean()) / pooled_std:.4f}")
`;
}
