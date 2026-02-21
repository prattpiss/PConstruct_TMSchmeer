/* ============================================================
   KRUSKAL-WALLIS H TEST ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Nonparametric one-way ANOVA on ranks — tests whether k
   independent groups come from the same distribution.
   Mirrors SPSS: Analyze > Nonparametric Tests > K Independent >
                 Kruskal-Wallis H
   
   Portfolio use cases:
     - "Are returns across 3+ sectors drawn from the same distribution?"
     - "Do risk ratings differ across market-cap quintiles?"
     - Alternative to ANOVA when normality is questionable
   ============================================================ */

import * as ss from 'simple-statistics';
import { chiSquaredPValue } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface KruskalGroupInfo {
  /** Group label */
  group: string;
  /** Group numeric value */
  groupValue: number;
  /** N in this group */
  n: number;
  /** Mean rank */
  meanRank: number;
  /** Sum of ranks */
  sumRanks: number;
  /** Median of original values */
  median: number;
}

export interface KruskalWallisResult {
  /** Dependent variable label */
  variable: string;
  /** Grouping variable label */
  groupVariable: string;
  /** Per-group rank statistics */
  groups: KruskalGroupInfo[];
  /** Total N */
  totalN: number;
  /** H statistic (chi-square approximation) */
  h: number;
  /** Degrees of freedom (k - 1) */
  df: number;
  /** Asymptotic p-value (chi-square) */
  pValue: number;
  /** Effect size: eta-squared (H) = (H - k + 1) / (N - k) */
  etaSquaredH: number;
  /** Whether significant at α = 0.05 */
  significant: boolean;
}

// ── Main Compute ────────────────────────────────────────────

export function computeKruskalWallis(
  _depVarId: string,
  depVarLabel: string,
  depValues: number[],
  _factorVarId: string,
  factorVarLabel: string,
  factorValues: number[],
): KruskalWallisResult {
  // Build groups
  const groupMap = new Map<number, number[]>();

  for (let i = 0; i < depValues.length; i++) {
    const dv = depValues[i];
    const fv = factorValues[i];
    if (isNaN(dv) || !isFinite(dv) || isNaN(fv) || !isFinite(fv)) continue;
    if (!groupMap.has(fv)) groupMap.set(fv, []);
    groupMap.get(fv)!.push(dv);
  }

  const groupKeys = [...groupMap.keys()].sort((a, b) => a - b);
  const k = groupKeys.length;

  if (k < 2) {
    return emptyResult(depVarLabel, factorVarLabel);
  }

  // Combine all values and rank them
  const allObservations: { value: number; groupIdx: number }[] = [];
  for (let g = 0; g < k; g++) {
    const vals = groupMap.get(groupKeys[g])!;
    for (const v of vals) {
      allObservations.push({ value: v, groupIdx: g });
    }
  }
  allObservations.sort((a, b) => a.value - b.value);

  const N = allObservations.length;
  const ranks = new Array<number>(N);

  // Assign average ranks for ties
  let i = 0;
  while (i < N) {
    let j = i;
    while (j < N && allObservations[j].value === allObservations[i].value) j++;
    const avgRank = (i + 1 + j) / 2;
    for (let m = i; m < j; m++) ranks[m] = avgRank;
    i = j;
  }

  // Sum of ranks per group
  const groupRankSums = new Array<number>(k).fill(0);
  const groupNs = new Array<number>(k).fill(0);
  for (let idx = 0; idx < N; idx++) {
    const gIdx = allObservations[idx].groupIdx;
    groupRankSums[gIdx] += ranks[idx];
    groupNs[gIdx]++;
  }

  // Tie correction
  let tieCorrection = 0;
  i = 0;
  while (i < N) {
    let j = i;
    while (j < N && allObservations[j].value === allObservations[i].value) j++;
    const tieCount = j - i;
    if (tieCount > 1) tieCorrection += tieCount ** 3 - tieCount;
    i = j;
  }

  // Formula: H = (12 / (N*(N+1))) * Σ(R²ᵢ/nᵢ) - 3(N+1), corrected for ties
  let hSimple = 0;
  for (let g = 0; g < k; g++) {
    if (groupNs[g] > 0) {
      hSimple += (groupRankSums[g] ** 2) / groupNs[g];
    }
  }
  hSimple = (12 / (N * (N + 1))) * hSimple - 3 * (N + 1);

  // Tie correction
  const tieCorrFactor = 1 - tieCorrection / (N ** 3 - N);
  const hCorrected = tieCorrFactor > 0 ? hSimple / tieCorrFactor : hSimple;

  const df = k - 1;
  const pValue = chiSquaredPValue(hCorrected, df);

  // Effect size: epsilon-squared = H / (N² - 1) / (N - 1)
  // More commonly: eta-squared H = (H - k + 1) / (N - k)
  const etaSqH = N > k ? (hCorrected - k + 1) / (N - k) : 0;

  // Build group info
  const groups: KruskalGroupInfo[] = groupKeys.map((gv, g) => {
    const vals = groupMap.get(gv)!;
    return {
      group: `${factorVarLabel} = ${gv}`,
      groupValue: gv,
      n: groupNs[g],
      meanRank: groupNs[g] > 0 ? groupRankSums[g] / groupNs[g] : NaN,
      sumRanks: groupRankSums[g],
      median: vals.length > 0 ? ss.median(vals) : NaN,
    };
  });

  return {
    variable: depVarLabel,
    groupVariable: factorVarLabel,
    groups,
    totalN: N,
    h: hCorrected,
    df,
    pValue,
    etaSquaredH: Math.max(0, etaSqH),
    significant: pValue < 0.05,
  };
}

// ── Helpers ─────────────────────────────────────────────────

function emptyResult(depLabel: string, factorLabel: string): KruskalWallisResult {
  return {
    variable: depLabel,
    groupVariable: factorLabel,
    groups: [],
    totalN: 0,
    h: NaN, df: NaN, pValue: NaN,
    etaSquaredH: NaN,
    significant: false,
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateKruskalWallisCode(
  depVarLabel: string,
  factorVarLabel: string,
  datasetName: string,
): string {
  return `import pandas as pd
from scipy import stats

df = pd.read_csv("${datasetName}.csv")

# Kruskal-Wallis H Test (nonparametric one-way ANOVA)
dep_var = "${depVarLabel}"
factor_var = "${factorVarLabel}"

groups = [group[dep_var].dropna().values for name, group in df.groupby(factor_var)]
group_labels = sorted(df[factor_var].dropna().unique())

# Print group statistics
for label, group in zip(group_labels, groups):
    print(f"  {factor_var}={label}: N={len(group)}, Median={pd.Series(group).median():.4f}")

# Kruskal-Wallis test
h_stat, p_value = stats.kruskal(*groups)
k = len(groups)
N = sum(len(g) for g in groups)
eta_sq = (h_stat - k + 1) / (N - k) if N > k else 0

print(f"\\nKruskal-Wallis H = {h_stat:.4f}")
print(f"df = {k - 1}")
print(f"Asymp. Sig. = {p_value:.4f}")
print(f"Eta-squared (H) = {eta_sq:.4f}")

# Post-hoc: Dunn's test (if significant)
if p_value < 0.05:
    from scikit_posthocs import posthoc_dunn
    dunn = posthoc_dunn(df, val_col=dep_var, group_col=factor_var, p_adjust='bonferroni')
    print("\\nPost-hoc Dunn's test (Bonferroni):")
    print(dunn)
`;
}
