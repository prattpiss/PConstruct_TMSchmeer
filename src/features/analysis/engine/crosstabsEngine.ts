/* ============================================================
   CROSSTABS ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Cross-tabulation with Chi-square test of independence.
   Mirrors SPSS: Analyze > Descriptive Statistics > Crosstabs
   
   Portfolio use cases:
     - "Is sector membership related to performance quintile?"
     - "Are high-beta stocks more likely in growth sectors?"
     - "Chi-square: Is allocation × rating category independent?"
   ============================================================ */

import { chiSquaredPValue } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface CrosstabCell {
  /** Observed count */
  count: number;
  /** Expected count under independence */
  expected: number;
  /** Row percentage */
  rowPct: number;
  /** Column percentage */
  colPct: number;
  /** Total percentage */
  totalPct: number;
  /** Standardized residual: (O - E) / √E */
  stdResidual: number;
  /** Adjusted standardized residual */
  adjResidual: number;
}

export interface CrosstabRow {
  /** Row label (factor level) */
  label: string;
  /** Row value */
  value: number;
  /** Cells for each column */
  cells: CrosstabCell[];
  /** Row total */
  total: number;
}

export interface ChiSquareTest {
  /** Pearson Chi-squared value */
  chiSquared: number;
  /** Degrees of freedom */
  df: number;
  /** Asymptotic p-value */
  pValue: number;
  /** Whether significant at 0.05 */
  significant: boolean;
  /** Likelihood ratio chi-squared */
  likelihoodRatio: number;
  /** Likelihood ratio p-value */
  lrPValue: number;
  /** Linear-by-linear association */
  linearByLinear: number;
  /** Linear-by-linear p-value */
  linearByLinearP: number;
  /** Number of valid cases */
  nCases: number;
}

export interface SymmetricMeasures {
  /** Cramér's V (effect size for chi-squared) */
  cramersV: number;
  /** Phi coefficient (for 2×2 tables) */
  phi: number;
  /** Contingency coefficient C */
  contingencyC: number;
}

export interface CrosstabResult {
  /** Row variable label */
  rowVar: string;
  /** Column variable label */
  colVar: string;
  /** Column labels */
  colLabels: string[];
  /** Column values */
  colValues: number[];
  /** All rows */
  rows: CrosstabRow[];
  /** Column totals */
  colTotals: number[];
  /** Grand total N */
  grandTotal: number;
  /** Chi-square tests */
  chiSquare: ChiSquareTest;
  /** Symmetric measures (effect sizes) */
  measures: SymmetricMeasures;
}

// ── Main Compute ────────────────────────────────────────────

export function computeCrosstabs(
  _rowVarId: string,
  rowVarLabel: string,
  rowValues: number[],
  _colVarId: string,
  colVarLabel: string,
  colValues: number[],
): CrosstabResult {
  // Collect unique row & column values
  const rowSet = new Set<number>();
  const colSet = new Set<number>();
  const validPairs: [number, number][] = [];
  
  for (let i = 0; i < rowValues.length; i++) {
    const rv = rowValues[i], cv = colValues[i];
    if (isNaN(rv) || isNaN(cv)) continue;
    rowSet.add(rv);
    colSet.add(cv);
    validPairs.push([rv, cv]);
  }

  const sortedRows = [...rowSet].sort((a, b) => a - b);
  const sortedCols = [...colSet].sort((a, b) => a - b);
  const nRows = sortedRows.length;
  const nCols = sortedCols.length;
  const N = validPairs.length;
  
  if (nRows < 2 || nCols < 2 || N < 4) {
    return emptyCrosstabResult(rowVarLabel, colVarLabel);
  }

  // Build count matrix
  const rowIdx = new Map<number, number>();
  const colIdx = new Map<number, number>();
  sortedRows.forEach((v, i) => rowIdx.set(v, i));
  sortedCols.forEach((v, i) => colIdx.set(v, i));
  
  const observed: number[][] = Array.from({ length: nRows }, () => new Array(nCols).fill(0));
  for (const [rv, cv] of validPairs) {
    observed[rowIdx.get(rv)!][colIdx.get(cv)!]++;
  }

  // Row totals, col totals
  const rowTotals = observed.map((row) => row.reduce((a, b) => a + b, 0));
  const colTotals = new Array(nCols).fill(0);
  for (let c = 0; c < nCols; c++) {
    for (let r = 0; r < nRows; r++) colTotals[c] += observed[r][c];
  }

  // Expected counts
  const expected: number[][] = Array.from({ length: nRows }, (_, r) =>
    Array.from({ length: nCols }, (_, c) => (rowTotals[r] * colTotals[c]) / N)
  );

  // Build row objects with cell stats
  const rows: CrosstabRow[] = sortedRows.map((rv, r) => ({
    label: `${rv}`,
    value: rv,
    total: rowTotals[r],
    cells: sortedCols.map((_, c) => {
      const o = observed[r][c];
      const e = expected[r][c];
      const stdRes = e > 0 ? (o - e) / Math.sqrt(e) : 0;
      // Adjusted residual
      const adjRes = e > 0
        ? (o - e) / Math.sqrt(e * (1 - rowTotals[r] / N) * (1 - colTotals[c] / N))
        : 0;
      return {
        count: o,
        expected: e,
        rowPct: rowTotals[r] > 0 ? (o / rowTotals[r]) * 100 : 0,
        colPct: colTotals[c] > 0 ? (o / colTotals[c]) * 100 : 0,
        totalPct: N > 0 ? (o / N) * 100 : 0,
        stdResidual: stdRes,
        adjResidual: adjRes,
      };
    }),
  }));

  // ── Chi-Square Tests ──
  
  // Pearson chi-squared
  let chiSq = 0;
  for (let r = 0; r < nRows; r++) {
    for (let c = 0; c < nCols; c++) {
      const e = expected[r][c];
      if (e > 0) chiSq += (observed[r][c] - e) ** 2 / e;
    }
  }
  const df = (nRows - 1) * (nCols - 1);
  const chiP = chiSquaredPValue(chiSq, df);

  // Likelihood ratio
  let lr = 0;
  for (let r = 0; r < nRows; r++) {
    for (let c = 0; c < nCols; c++) {
      const o = observed[r][c];
      const e = expected[r][c];
      if (o > 0 && e > 0) lr += 2 * o * Math.log(o / e);
    }
  }
  const lrP = chiSquaredPValue(lr, df);

  // Linear-by-linear association (Mantel-Haenszel)
  // Uses numeric row/col values as scores
  let meanR = 0, meanC = 0;
  for (const [rv, cv] of validPairs) { meanR += rv; meanC += cv; }
  meanR /= N; meanC /= N;
  let ssR = 0, ssC = 0, sRC = 0;
  for (const [rv, cv] of validPairs) {
    ssR += (rv - meanR) ** 2;
    ssC += (cv - meanC) ** 2;
    sRC += (rv - meanR) * (cv - meanC);
  }
  const rPearson = (ssR > 0 && ssC > 0) ? sRC / Math.sqrt(ssR * ssC) : 0;
  const linByLin = (N - 1) * rPearson ** 2;
  const linByLinP = chiSquaredPValue(linByLin, 1);

  const chiSquare: ChiSquareTest = {
    chiSquared: chiSq, df, pValue: chiP, significant: chiP < 0.05,
    likelihoodRatio: lr, lrPValue: lrP,
    linearByLinear: linByLin, linearByLinearP: linByLinP,
    nCases: N,
  };

  // ── Symmetric Measures ──
  const k = Math.min(nRows, nCols);
  const phi = Math.sqrt(chiSq / N);
  const cramersV = k > 1 ? Math.sqrt(chiSq / (N * (k - 1))) : 0;
  const contingencyC = Math.sqrt(chiSq / (chiSq + N));

  const measures: SymmetricMeasures = { cramersV, phi, contingencyC };

  return {
    rowVar: rowVarLabel, colVar: colVarLabel,
    colLabels: sortedCols.map((v) => `${v}`),
    colValues: sortedCols,
    rows, colTotals, grandTotal: N,
    chiSquare, measures,
  };
}

function emptyCrosstabResult(rowLabel: string, colLabel: string): CrosstabResult {
  return {
    rowVar: rowLabel, colVar: colLabel,
    colLabels: [], colValues: [],
    rows: [], colTotals: [], grandTotal: 0,
    chiSquare: { chiSquared: NaN, df: 0, pValue: NaN, significant: false, likelihoodRatio: NaN, lrPValue: NaN, linearByLinear: NaN, linearByLinearP: NaN, nCases: 0 },
    measures: { cramersV: NaN, phi: NaN, contingencyC: NaN },
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateCrosstabsCode(
  rowVarLabel: string,
  colVarLabel: string,
  datasetName: string,
): string {
  return `import pandas as pd
from scipy import stats
import numpy as np

df = pd.read_csv("${datasetName}.csv")

# Crosstabulation
row_var = "${rowVarLabel}"
col_var = "${colVarLabel}"

# Observed frequencies
ct = pd.crosstab(df[row_var], df[col_var], margins=True, margins_name="Total")
print("Crosstabulation:")
print(ct)
print()

# Expected frequencies
ct_no_margins = pd.crosstab(df[row_var], df[col_var])
chi2, p, dof, expected = stats.chi2_contingency(ct_no_margins)

print(f"Pearson Chi-Square: χ²={chi2:.4f}, df={dof}, p={p:.4f}")
print(f"Significant at α=0.05: {'Yes' if p < 0.05 else 'No'}")

# Effect sizes
n = ct_no_margins.values.sum()
k = min(ct_no_margins.shape)
phi = np.sqrt(chi2 / n)
cramers_v = np.sqrt(chi2 / (n * (k - 1)))
print(f"\\nPhi = {phi:.4f}")
print(f"Cramér's V = {cramers_v:.4f}")

# Standardized residuals
std_residuals = (ct_no_margins.values - expected) / np.sqrt(expected)
print(f"\\nStandardized Residuals:")
print(pd.DataFrame(std_residuals, index=ct_no_margins.index, columns=ct_no_margins.columns).round(2))
`;
}
