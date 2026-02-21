/* ============================================================
   ONE-WAY ANOVA ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Analysis of variance for comparing means across groups.
   Mirrors SPSS: Analyze > Compare Means > One-Way ANOVA
   
   Portfolio use cases:
     - "Do mean returns differ significantly across sectors?"
     - "Are risk levels different across market-cap groups?"
     - "Do factor exposures vary by investment style?"
   ============================================================ */

import * as ss from 'simple-statistics';
import { fPValue, tPValue, tCritical } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface AnovaGroupStats {
  /** Group label (factor level) */
  group: string;
  /** Group numeric value */
  groupValue: number;
  /** Number of cases */
  n: number;
  /** Mean */
  mean: number;
  /** Standard deviation */
  std: number;
  /** Standard error */
  sem: number;
  /** 95% CI lower */
  ciLower: number;
  /** 95% CI upper */
  ciUpper: number;
  /** Minimum value */
  min: number;
  /** Maximum value */
  max: number;
}

export interface AnovaTable {
  /** Between-groups SS */
  ssBetween: number;
  /** Within-groups SS */
  ssWithin: number;
  /** Total SS */
  ssTotal: number;
  /** Between-groups df */
  dfBetween: number;
  /** Within-groups df */
  dfWithin: number;
  /** Total df */
  dfTotal: number;
  /** Mean square between */
  msBetween: number;
  /** Mean square within */
  msWithin: number;
  /** F-statistic */
  f: number;
  /** p-value */
  pValue: number;
}

export interface PostHocComparison {
  /** Group A label */
  groupA: string;
  /** Group B label */
  groupB: string;
  /** Mean difference (A - B) */
  meanDifference: number;
  /** Standard error of difference */
  seDifference: number;
  /** p-value (Bonferroni-corrected) */
  pValue: number;
  /** 95% CI lower */
  ciLower: number;
  /** 95% CI upper */
  ciUpper: number;
  /** Whether significant at α = 0.05 */
  significant: boolean;
}

export interface HomogeneityTest {
  /** Levene F-statistic */
  f: number;
  /** df1 */
  df1: number;
  /** df2 */
  df2: number;
  /** p-value */
  pValue: number;
  /** Whether variances are homogeneous */
  homogeneous: boolean;
}

export interface AnovaResult {
  /** Dependent variable label */
  dependentVar: string;
  /** Factor (grouping) variable label */
  factorVar: string;
  /** Number of groups */
  nGroups: number;
  /** Total N */
  nTotal: number;
  /** Descriptives per group */
  groups: AnovaGroupStats[];
  /** ANOVA table */
  anova: AnovaTable;
  /** Levene's test for homogeneity of variances */
  homogeneity: HomogeneityTest;
  /** Post-hoc pairwise comparisons (Bonferroni) */
  postHoc: PostHocComparison[];
  /** Effect size: Eta-squared */
  etaSquared: number;
  /** Effect size: Omega-squared (less biased) */
  omegaSquared: number;
  /** Grand mean */
  grandMean: number;
}

// ── Main Compute ────────────────────────────────────────────

export function computeOneWayAnova(
  _depVarId: string,
  depVarLabel: string,
  depValues: number[],
  _factorVarId: string,
  factorVarLabel: string,
  factorValues: number[],
): AnovaResult {
  // Group data by factor levels
  const groupMap = new Map<number, number[]>();
  
  for (let i = 0; i < depValues.length; i++) {
    const dv = depValues[i];
    const fv = factorValues[i];
    if (isNaN(dv) || !isFinite(dv) || isNaN(fv)) continue;
    if (!groupMap.has(fv)) groupMap.set(fv, []);
    groupMap.get(fv)!.push(dv);
  }

  // Sort groups by factor value
  const sortedKeys = [...groupMap.keys()].sort((a, b) => a - b);
  const nGroups = sortedKeys.length;
  
  if (nGroups < 2) {
    return emptyAnovaResult(depVarLabel, factorVarLabel);
  }

  // Compute per-group descriptives
  const allValid: number[] = [];
  const groups: AnovaGroupStats[] = [];
  
  for (const gv of sortedKeys) {
    const vals = groupMap.get(gv)!;
    allValid.push(...vals);
    const n = vals.length;
    const mean = ss.mean(vals);
    const std = n > 1 ? ss.sampleStandardDeviation(vals) : 0;
    const sem = n > 1 ? std / Math.sqrt(n) : 0;
    const tCrit = n > 1 ? tCritical(n - 1, 0.05) : 1.96;
    
    groups.push({
      group: `${factorVarLabel} = ${gv}`,
      groupValue: gv,
      n, mean, std, sem,
      ciLower: mean - tCrit * sem,
      ciUpper: mean + tCrit * sem,
      min: Math.min(...vals),
      max: Math.max(...vals),
    });
  }

  const nTotal = allValid.length;
  const grandMean = ss.mean(allValid);

  // ── ANOVA table ──
  let ssBetween = 0;
  let ssWithin = 0;
  
  for (const g of groups) {
    ssBetween += g.n * (g.mean - grandMean) ** 2;
    const vals = groupMap.get(g.groupValue)!;
    for (const v of vals) {
      ssWithin += (v - g.mean) ** 2;
    }
  }
  
  const ssTotal = ssBetween + ssWithin;
  const dfBetween = nGroups - 1;
  const dfWithin = nTotal - nGroups;
  const dfTotal = nTotal - 1;
  const msBetween = dfBetween > 0 ? ssBetween / dfBetween : 0;
  const msWithin = dfWithin > 0 ? ssWithin / dfWithin : 0;
  const f = msWithin > 0 ? msBetween / msWithin : 0;
  const p = fPValue(f, dfBetween, dfWithin);

  const anova: AnovaTable = {
    ssBetween, ssWithin, ssTotal,
    dfBetween, dfWithin, dfTotal,
    msBetween, msWithin, f, pValue: p,
  };

  // ── Levene's test ──
  const homogeneity = computeLeveneMulti(sortedKeys, groupMap);

  // ── Post-hoc: Bonferroni pairwise ──
  const nComparisons = (nGroups * (nGroups - 1)) / 2;
  const postHoc: PostHocComparison[] = [];
  
  for (let i = 0; i < nGroups; i++) {
    for (let j = i + 1; j < nGroups; j++) {
      const gi = groups[i], gj = groups[j];
      const meanDiff = gi.mean - gj.mean;
      const se = Math.sqrt(msWithin * (1 / gi.n + 1 / gj.n));
      const tStat = se > 0 ? meanDiff / se : 0;
      const rawP = tPValue(tStat, dfWithin);
      const bonP = Math.min(rawP * nComparisons, 1);
      const tCrit = tCritical(dfWithin, 0.05 / nComparisons);
      
      postHoc.push({
        groupA: gi.group,
        groupB: gj.group,
        meanDifference: meanDiff,
        seDifference: se,
        pValue: bonP,
        ciLower: meanDiff - tCrit * se,
        ciUpper: meanDiff + tCrit * se,
        significant: bonP < 0.05,
      });
    }
  }

  // ── Effect sizes ──
  const etaSquared = ssTotal > 0 ? ssBetween / ssTotal : 0;
  const omegaSquared = ssTotal > 0 
    ? (ssBetween - dfBetween * msWithin) / (ssTotal + msWithin)
    : 0;

  return {
    dependentVar: depVarLabel,
    factorVar: factorVarLabel,
    nGroups, nTotal, groups, anova,
    homogeneity, postHoc,
    etaSquared, omegaSquared: Math.max(0, omegaSquared),
    grandMean,
  };
}

// ── Levene for multiple groups ──────────────────────────────

function computeLeveneMulti(
  keys: number[],
  groupMap: Map<number, number[]>,
): HomogeneityTest {
  // Brown-Forsythe (median-based) Levene's test
  const medians = new Map<number, number>();
  for (const k of keys) medians.set(k, ss.median(groupMap.get(k)!));
  
  const allZ: number[] = [];
  const groupZ = new Map<number, number[]>();
  
  for (const k of keys) {
    const vals = groupMap.get(k)!;
    const med = medians.get(k)!;
    const z = vals.map((v) => Math.abs(v - med));
    groupZ.set(k, z);
    allZ.push(...z);
  }
  
  const grandMeanZ = ss.mean(allZ);
  const N = allZ.length;
  const K = keys.length;
  
  let ssBetween = 0;
  let ssWithin = 0;
  
  for (const k of keys) {
    const z = groupZ.get(k)!;
    const meanZ = ss.mean(z);
    ssBetween += z.length * (meanZ - grandMeanZ) ** 2;
    for (const v of z) ssWithin += (v - meanZ) ** 2;
  }
  
  const df1 = K - 1;
  const df2 = N - K;
  const f = (df2 > 0 && ssWithin > 0) ? (ssBetween / df1) / (ssWithin / df2) : 0;
  const p = fPValue(f, df1, df2);
  
  return { f, df1, df2, pValue: p, homogeneous: p > 0.05 };
}

function emptyAnovaResult(depLabel: string, factorLabel: string): AnovaResult {
  return {
    dependentVar: depLabel, factorVar: factorLabel,
    nGroups: 0, nTotal: 0, groups: [],
    anova: { ssBetween: 0, ssWithin: 0, ssTotal: 0, dfBetween: 0, dfWithin: 0, dfTotal: 0, msBetween: 0, msWithin: 0, f: NaN, pValue: NaN },
    homogeneity: { f: NaN, df1: 0, df2: 0, pValue: NaN, homogeneous: true },
    postHoc: [], etaSquared: NaN, omegaSquared: NaN, grandMean: NaN,
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateOneWayAnovaCode(
  depVarLabel: string,
  factorVarLabel: string,
  datasetName: string,
): string {
  return `import pandas as pd
from scipy import stats
from itertools import combinations

df = pd.read_csv("${datasetName}.csv")

# One-Way ANOVA
dep_var = "${depVarLabel}"
factor_var = "${factorVarLabel}"

# Group data
groups = [group[dep_var].dropna().values for name, group in df.groupby(factor_var)]
group_labels = sorted(df[factor_var].dropna().unique())

# Descriptives per group
for label, data in zip(group_labels, groups):
    print(f"{factor_var}={label}: N={len(data)}, M={data.mean():.4f}, SD={data.std(ddof=1):.4f}")

# Levene's test
lev_stat, lev_p = stats.levene(*groups, center='median')
print(f"\\nLevene's Test: F={lev_stat:.4f}, p={lev_p:.4f}")

# One-Way ANOVA
f_stat, p_value = stats.f_oneway(*groups)
print(f"\\nANOVA: F={f_stat:.4f}, p={p_value:.4f}")

# Effect size (eta-squared)
all_data = pd.concat([pd.Series(g) for g in groups])
grand_mean = all_data.mean()
ss_between = sum(len(g) * (g.mean() - grand_mean)**2 for g in groups)
ss_total = sum((all_data - grand_mean)**2)
print(f"η² = {ss_between / ss_total:.4f}")

# Post-hoc: Bonferroni
n_comp = len(list(combinations(range(len(groups)), 2)))
print(f"\\nPost-hoc (Bonferroni, {n_comp} comparisons):")
for (i, j) in combinations(range(len(groups)), 2):
    t_stat, p_raw = stats.ttest_ind(groups[i], groups[j])
    p_adj = min(p_raw * n_comp, 1.0)
    sig = "*" if p_adj < 0.05 else ""
    print(f"  {group_labels[i]} vs {group_labels[j]}: MD={groups[i].mean()-groups[j].mean():.4f}, p={p_adj:.4f} {sig}")
`;
}
