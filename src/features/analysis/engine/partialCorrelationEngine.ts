/* ============================================================
   PARTIAL CORRELATION ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Computes partial correlations controlling for one or more vars.
   Mirrors SPSS: Analyze > Correlate > Partial
   
   Portfolio use cases:
     - "Correlation of Stock A ↔ Stock B controlling for Market"
     - "Alpha after controlling for Fama-French factors"
     - "Pure correlation without common factor influence"
   ============================================================ */

import * as ss from 'simple-statistics';
import { tPValue } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface PartialCorrelationEntry {
  /** Row variable label */
  rowLabel: string;
  /** Column variable label */
  colLabel: string;
  /** Partial correlation coefficient */
  r: number;
  /** Degrees of freedom (n - 2 - k, where k = number of control vars) */
  df: number;
  /** Two-tailed p-value */
  pValue: number;
  /** Whether significant at 0.05 */
  sig05: boolean;
  /** Whether significant at 0.01 */
  sig01: boolean;
}

export interface PartialCorrelationResult {
  /** Variable labels (correlating) */
  labels: string[];
  /** Variable IDs */
  ids: string[];
  /** Control variable labels */
  controlLabels: string[];
  /** Control variable IDs */
  controlIds: string[];
  /** Number of variables being correlated */
  k: number;
  /** Number of control variables */
  nControls: number;
  /** Number of valid cases (listwise) */
  nCases: number;
  /** Partial correlation matrix */
  matrix: PartialCorrelationEntry[][];
  /** Zero-order (bivariate) correlation matrix for comparison */
  zeroOrderMatrix: PartialCorrelationEntry[][];
}

// ── Main Compute ────────────────────────────────────────────

export function computePartialCorrelation(
  varIds: string[],
  varLabels: string[],
  varValues: number[][],
  controlIds: string[],
  controlLabels: string[],
  controlValues: number[][],
): PartialCorrelationResult {
  const nVars = varIds.length;
  const nControls = controlIds.length;
  
  // Listwise deletion: find indices where all vars and controls are valid
  const nTotal = varValues[0].length;
  const validIndices: number[] = [];
  
  for (let i = 0; i < nTotal; i++) {
    let allValid = true;
    for (let v = 0; v < nVars; v++) {
      if (isNaN(varValues[v][i]) || !isFinite(varValues[v][i])) { allValid = false; break; }
    }
    if (!allValid) continue;
    for (let c = 0; c < nControls; c++) {
      if (isNaN(controlValues[c][i]) || !isFinite(controlValues[c][i])) { allValid = false; break; }
    }
    if (allValid) validIndices.push(i);
  }
  
  const n = validIndices.length;
  
  if (n < nVars + nControls + 2) {
    return emptyResult(varIds, varLabels, controlIds, controlLabels);
  }

  // Extract valid data
  const X: number[][] = varValues.map((vals) => validIndices.map((i) => vals[i]));
  const Z: number[][] = controlValues.map((vals) => validIndices.map((i) => vals[i]));

  // Compute zero-order (bivariate) correlations for comparison
  const zeroOrderMatrix = computeZeroOrder(X, varLabels, n);

  // Compute partial correlations
  const partialMatrix: PartialCorrelationEntry[][] = [];

  if (nControls === 0) {
    // No controls — partial = zero-order
    return {
      labels: varLabels, ids: varIds,
      controlLabels, controlIds,
      k: nVars, nControls, nCases: n,
      matrix: zeroOrderMatrix, zeroOrderMatrix,
    };
  }

  // Method: Residualize each variable against control variables, then correlate residuals
  // This is equivalent to the recursive formula but more numerically stable for multiple controls
  
  const residuals: number[][] = X.map((xVals) => residualize(xVals, Z, n));

  for (let i = 0; i < nVars; i++) {
    const row: PartialCorrelationEntry[] = [];
    for (let j = 0; j < nVars; j++) {
      if (i === j) {
        row.push({
          rowLabel: varLabels[i], colLabel: varLabels[j],
          r: 1, df: n - 2 - nControls, pValue: 0, sig05: false, sig01: false,
        });
        continue;
      }

      const r = pearsonR(residuals[i], residuals[j]);
      const dfPartial = n - 2 - nControls;
      const tStat = dfPartial > 0 ? r * Math.sqrt(dfPartial / (1 - r * r + 1e-15)) : 0;
      const p = tPValue(tStat, dfPartial);

      row.push({
        rowLabel: varLabels[i], colLabel: varLabels[j],
        r, df: dfPartial, pValue: p,
        sig05: p < 0.05, sig01: p < 0.01,
      });
    }
    partialMatrix.push(row);
  }

  return {
    labels: varLabels, ids: varIds,
    controlLabels, controlIds,
    k: nVars, nControls, nCases: n,
    matrix: partialMatrix, zeroOrderMatrix,
  };
}

// ── Helpers ─────────────────────────────────────────────────

/** Residualize x against control variables z using OLS */
function residualize(x: number[], z: number[][], n: number): number[] {
  if (z.length === 0) return x;
  
  // Build design matrix [1, z1, z2, ...]
  const k = z.length;
  const X: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row = [1];
    for (let j = 0; j < k; j++) row.push(z[j][i]);
    X.push(row);
  }

  // OLS: β = (X'X)^-1 X'y
  const p = k + 1;
  const XtX: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));
  const Xty: number[] = new Array(p).fill(0);
  
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      Xty[a] += X[i][a] * x[i];
      for (let b = 0; b < p; b++) {
        XtX[a][b] += X[i][a] * X[i][b];
      }
    }
  }

  // Solve via Gauss-Jordan
  const aug = XtX.map((row, i) => [...row, Xty[i]]);
  for (let col = 0; col < p; col++) {
    let maxRow = col;
    for (let row = col + 1; row < p; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];
    const pivot = aug[col][col];
    if (Math.abs(pivot) < 1e-12) continue;
    for (let j = 0; j <= p; j++) aug[col][j] /= pivot;
    for (let row = 0; row < p; row++) {
      if (row === col) continue;
      const factor = aug[row][col];
      for (let j = 0; j <= p; j++) aug[row][j] -= factor * aug[col][j];
    }
  }
  const beta = aug.map((row) => row[p]);

  // Compute residuals
  const residuals: number[] = [];
  for (let i = 0; i < n; i++) {
    let predicted = 0;
    for (let j = 0; j < p; j++) predicted += X[i][j] * beta[j];
    residuals.push(x[i] - predicted);
  }
  
  return residuals;
}

/** Pearson correlation of two arrays (same length, no NaN check needed) */
function pearsonR(x: number[], y: number[]): number {
  const n = x.length;
  const mx = ss.mean(x), my = ss.mean(y);
  let ssXY = 0, ssX = 0, ssY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx, dy = y[i] - my;
    ssXY += dx * dy;
    ssX += dx * dx;
    ssY += dy * dy;
  }
  return (ssX > 0 && ssY > 0) ? ssXY / Math.sqrt(ssX * ssY) : 0;
}

function computeZeroOrder(X: number[][], labels: string[], n: number): PartialCorrelationEntry[][] {
  const nVars = X.length;
  const matrix: PartialCorrelationEntry[][] = [];
  
  for (let i = 0; i < nVars; i++) {
    const row: PartialCorrelationEntry[] = [];
    for (let j = 0; j < nVars; j++) {
      if (i === j) {
        row.push({ rowLabel: labels[i], colLabel: labels[j], r: 1, df: n - 2, pValue: 0, sig05: false, sig01: false });
        continue;
      }
      const r = pearsonR(X[i], X[j]);
      const df = n - 2;
      const tStat = df > 0 ? r * Math.sqrt(df / (1 - r * r + 1e-15)) : 0;
      const p = tPValue(tStat, df);
      row.push({ rowLabel: labels[i], colLabel: labels[j], r, df, pValue: p, sig05: p < 0.05, sig01: p < 0.01 });
    }
    matrix.push(row);
  }
  
  return matrix;
}

function emptyResult(
  varIds: string[], varLabels: string[], controlIds: string[], controlLabels: string[],
): PartialCorrelationResult {
  return {
    labels: varLabels, ids: varIds,
    controlLabels, controlIds,
    k: varIds.length, nControls: controlIds.length, nCases: 0,
    matrix: [], zeroOrderMatrix: [],
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generatePartialCorrelationCode(
  varLabels: string[],
  controlLabels: string[],
  datasetName: string,
): string {
  const vars = varLabels.map((v) => `"${v}"`).join(', ');
  const controls = controlLabels.map((v) => `"${v}"`).join(', ');
  return `import pandas as pd
import numpy as np
from scipy import stats

df = pd.read_csv("${datasetName}.csv")

# Partial Correlation
# Variables: [${vars}]
# Controlling for: [${controls}]

variables = [${vars}]
controls = [${controls}]

# Method: Residualize each variable against controls, then correlate residuals
from sklearn.linear_model import LinearRegression

data = df[variables + controls].dropna()
residuals = {}

for var in variables:
    if controls:
        X = data[controls].values
        y = data[var].values
        model = LinearRegression().fit(X, y)
        residuals[var] = y - model.predict(X)
    else:
        residuals[var] = data[var].values

# Partial correlation matrix
res_df = pd.DataFrame(residuals)
print("Partial Correlations (controlling for: ${controlLabels.join(', ')}):")
print(res_df.corr().round(4))

# Zero-order (bivariate) for comparison
print("\\nZero-order Correlations:")
print(data[variables].corr().round(4))

# Test significance
n = len(data)
k = len(controls)
for i, v1 in enumerate(variables):
    for j, v2 in enumerate(variables):
        if i >= j: continue
        r = res_df[v1].corr(res_df[v2])
        df_partial = n - 2 - k
        t_stat = r * np.sqrt(df_partial / (1 - r**2))
        p_val = 2 * stats.t.sf(abs(t_stat), df_partial)
        sig = "**" if p_val < 0.01 else "*" if p_val < 0.05 else ""
        print(f"  {v1} ↔ {v2}: r={r:.4f}, df={df_partial}, p={p_val:.4f} {sig}")
`;
}
