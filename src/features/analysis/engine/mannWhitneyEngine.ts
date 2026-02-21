/* ============================================================
   MANN-WHITNEY U TEST ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Nonparametric test comparing two independent groups.
   Mirrors SPSS: Analyze > Nonparametric Tests > 2 Independent >
                 Mann-Whitney U
   
   Portfolio use cases:
     - "Do Growth vs. Value stocks have different return distributions?"
     - "Are returns of two sectors drawn from the same distribution?"
     - Non-normal data where independent t-test is inappropriate
   ============================================================ */

import { normalCDF } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface MannWhitneyRankInfo {
  /** Group label */
  group: string;
  /** Group code value */
  groupValue: number;
  /** N in this group */
  n: number;
  /** Mean rank */
  meanRank: number;
  /** Sum of ranks */
  sumRanks: number;
}

export interface MannWhitneyResult {
  /** Test variable label */
  variable: string;
  /** Grouping variable label */
  groupVariable: string;
  /** Rank statistics per group */
  group1: MannWhitneyRankInfo;
  group2: MannWhitneyRankInfo;
  /** Mann-Whitney U statistic */
  u: number;
  /** Wilcoxon W (sum of ranks for smaller group) */
  w: number;
  /** Z-approximation (with continuity correction) */
  z: number;
  /** Asymptotic two-tailed p-value */
  pValue: number;
  /** Effect size: r = Z / sqrt(N) */
  effectR: number;
  /** Whether significant at α = 0.05 */
  significant: boolean;
}

// ── Main Compute ────────────────────────────────────────────

export function computeMannWhitney(
  _testVarId: string,
  testVarLabel: string,
  testValues: number[],
  _groupVarId: string,
  groupVarLabel: string,
  groupValues: number[],
  groupValue1: number,
  groupValue2: number,
): MannWhitneyResult {
  // Split into two groups
  const g1: number[] = [];
  const g2: number[] = [];

  for (let i = 0; i < testValues.length; i++) {
    const tv = testValues[i];
    const gv = groupValues[i];
    if (isNaN(tv) || !isFinite(tv) || isNaN(gv)) continue;
    if (gv === groupValue1) g1.push(tv);
    else if (gv === groupValue2) g2.push(tv);
  }

  const n1 = g1.length;
  const n2 = g2.length;

  if (n1 < 1 || n2 < 1) {
    return emptyResult(testVarLabel, groupVarLabel, groupValue1, groupValue2);
  }

  // Combine and rank
  const combined: { value: number; group: 1 | 2 }[] = [
    ...g1.map((v) => ({ value: v, group: 1 as const })),
    ...g2.map((v) => ({ value: v, group: 2 as const })),
  ];
  combined.sort((a, b) => a.value - b.value);

  // Assign ranks with tie correction (average ranks for ties)
  const N = combined.length;
  const ranks = new Array<number>(N);
  let i = 0;
  while (i < N) {
    let j = i;
    while (j < N && combined[j].value === combined[i].value) j++;
    const avgRank = (i + 1 + j) / 2; // 1-based average rank
    for (let k = i; k < j; k++) ranks[k] = avgRank;
    i = j;
  }

  // Sum of ranks per group
  let r1 = 0, r2 = 0;
  for (let k = 0; k < N; k++) {
    if (combined[k].group === 1) r1 += ranks[k];
    else r2 += ranks[k];
  }

  // U statistics
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const u2 = r2 - (n2 * (n2 + 1)) / 2;
  const u = Math.min(u1, u2);
  const w = n1 <= n2 ? r1 : r2;

  // Normal approximation with tie correction
  const muU = (n1 * n2) / 2;

  // Tie correction factor
  let tieCorr = 0;
  i = 0;
  while (i < N) {
    let j = i;
    while (j < N && combined[j].value === combined[i].value) j++;
    const tieSize = j - i;
    if (tieSize > 1) {
      tieCorr += tieSize ** 3 - tieSize;
    }
    i = j;
  }

  const sigmaU = Math.sqrt(
    (n1 * n2 / 12) * ((N + 1) - tieCorr / (N * (N - 1)))
  );

  // Z with continuity correction
  const z = sigmaU > 0 ? (Math.abs(u - muU) - 0.5) / sigmaU : 0;
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));
  const effectR = N > 0 ? Math.abs(z) / Math.sqrt(N) : 0;

  return {
    variable: testVarLabel,
    groupVariable: groupVarLabel,
    group1: {
      group: `${groupVarLabel} = ${groupValue1}`,
      groupValue: groupValue1,
      n: n1,
      meanRank: n1 > 0 ? r1 / n1 : NaN,
      sumRanks: r1,
    },
    group2: {
      group: `${groupVarLabel} = ${groupValue2}`,
      groupValue: groupValue2,
      n: n2,
      meanRank: n2 > 0 ? r2 / n2 : NaN,
      sumRanks: r2,
    },
    u, w, z,
    pValue,
    effectR,
    significant: pValue < 0.05,
  };
}

// ── Helpers ─────────────────────────────────────────────────

function emptyResult(
  testLabel: string, groupLabel: string, gv1: number, gv2: number,
): MannWhitneyResult {
  const emptyGroup = (gv: number): MannWhitneyRankInfo => ({
    group: `${groupLabel} = ${gv}`, groupValue: gv, n: 0, meanRank: NaN, sumRanks: NaN,
  });
  return {
    variable: testLabel, groupVariable: groupLabel,
    group1: emptyGroup(gv1), group2: emptyGroup(gv2),
    u: NaN, w: NaN, z: NaN, pValue: NaN, effectR: NaN, significant: false,
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateMannWhitneyCode(
  testVarLabel: string,
  groupVarLabel: string,
  groupValue1: number,
  groupValue2: number,
  datasetName: string,
): string {
  return `import pandas as pd
from scipy import stats

df = pd.read_csv("${datasetName}.csv")

# Mann-Whitney U Test (nonparametric)
test_var = "${testVarLabel}"
group_var = "${groupVarLabel}"

group1 = df.loc[df[group_var] == ${groupValue1}, test_var].dropna()
group2 = df.loc[df[group_var] == ${groupValue2}, test_var].dropna()

print(f"Group 1 (${groupVarLabel}=${groupValue1}): N={len(group1)}, Median={group1.median():.4f}")
print(f"Group 2 (${groupVarLabel}=${groupValue2}): N={len(group2)}, Median={group2.median():.4f}")

# Mann-Whitney U test
u_stat, p_value = stats.mannwhitneyu(group1, group2, alternative='two-sided')
n = len(group1) + len(group2)
z = (u_stat - len(group1)*len(group2)/2) / ((len(group1)*len(group2)*(n+1)/12)**0.5)
r_effect = abs(z) / (n ** 0.5)

print(f"\\nMann-Whitney U = {u_stat:.1f}")
print(f"Z = {z:.4f}")
print(f"p = {p_value:.4f}")
print(f"Effect size r = {r_effect:.4f}")
`;
}
