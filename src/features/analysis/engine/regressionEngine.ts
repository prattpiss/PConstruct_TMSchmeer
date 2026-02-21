/* ============================================================
   LINEAR REGRESSION ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   OLS linear regression with full diagnostics.
   Mirrors SPSS: Analyze > Regression > Linear
   ============================================================ */

import * as ss from 'simple-statistics';
import { tPValue, fPValue, tCritical } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface RegressionCoefficient {
  /** Variable name */
  name: string;
  /** Unstandardized coefficient (B) */
  b: number;
  /** Standard error of B */
  se: number;
  /** Standardized coefficient (Beta) */
  beta: number;
  /** t-statistic */
  t: number;
  /** p-value (two-tailed) */
  pValue: number;
  /** 95% CI lower */
  ciLower: number;
  /** 95% CI upper */
  ciUpper: number;
}

export interface ModelSummary {
  /** R (multiple correlation) */
  r: number;
  /** R² */
  rSquared: number;
  /** Adjusted R² */
  adjRSquared: number;
  /** Standard error of estimate */
  stdError: number;
}

export interface ANOVATable {
  /** Regression sum of squares */
  ssRegression: number;
  /** Residual sum of squares */
  ssResidual: number;
  /** Total sum of squares */
  ssTotal: number;
  /** Regression df */
  dfRegression: number;
  /** Residual df */
  dfResidual: number;
  /** Total df */
  dfTotal: number;
  /** Mean square regression */
  msRegression: number;
  /** Mean square residual */
  msResidual: number;
  /** F-statistic */
  f: number;
  /** p-value of F */
  pValue: number;
}

export interface RegressionResult {
  /** Dependent variable label */
  dependentVar: string;
  /** Independent variable labels */
  independentVars: string[];
  /** Number of valid cases used */
  nCases: number;
  /** Model summary */
  modelSummary: ModelSummary;
  /** ANOVA table */
  anova: ANOVATable;
  /** Coefficients table */
  coefficients: RegressionCoefficient[];
  /** Residuals summary */
  residuals: {
    min: number;
    max: number;
    mean: number;
    std: number;
  };
  /** Durbin-Watson statistic */
  durbinWatson: number;
  /** Predicted values */
  predicted: number[];
  /** Residual values */
  residualValues: number[];
}

// ── Matrix Operations ───────────────────────────────────────

/** Transpose matrix */
function transpose(m: number[][]): number[][] {
  const rows = m.length, cols = m[0].length;
  const result: number[][] = Array.from({ length: cols }, () => new Array(rows));
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++)
      result[j][i] = m[i][j];
  return result;
}

/** Matrix multiply */
function matMul(a: number[][], b: number[][]): number[][] {
  const rows = a.length, inner = a[0].length, cols = b[0].length;
  const result: number[][] = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++)
      for (let k = 0; k < inner; k++)
        result[i][j] += a[i][k] * b[k][j];
  return result;
}

/** Invert square matrix (Gauss-Jordan) */
function invert(m: number[][]): number[][] | null {
  const n = m.length;
  const aug: number[][] = m.map((row, i) => {
    const newRow = [...row];
    for (let j = 0; j < n; j++) newRow.push(i === j ? 1 : 0);
    return newRow;
  });

  for (let col = 0; col < n; col++) {
    // Partial pivot
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

    const pivot = aug[col][col];
    if (Math.abs(pivot) < 1e-12) return null; // Singular

    for (let j = 0; j < 2 * n; j++) aug[col][j] /= pivot;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = aug[row][col];
      for (let j = 0; j < 2 * n; j++) aug[row][j] -= factor * aug[col][j];
    }
  }

  return aug.map((row) => row.slice(n));
}

// ── Main Compute ────────────────────────────────────────────

export function computeRegression(
  _depId: string,
  depLabel: string,
  depValues: number[],
  _indepIds: string[],
  indepLabels: string[],
  indepValues: number[][],
): RegressionResult {
  const k = indepLabels.length; // number of predictors
  const nTotal = depValues.length;

  // Build complete cases (listwise deletion)
  const validIndices: number[] = [];
  for (let i = 0; i < nTotal; i++) {
    if (isNaN(depValues[i]) || !isFinite(depValues[i])) continue;
    let allValid = true;
    for (let j = 0; j < k; j++) {
      if (isNaN(indepValues[j][i]) || !isFinite(indepValues[j][i])) { allValid = false; break; }
    }
    if (allValid) validIndices.push(i);
  }

  const n = validIndices.length;
  const dfReg = k;
  const dfRes = n - k - 1;

  // If insufficient data, return empty result
  if (n < k + 2) {
    return emptyResult(depLabel, indepLabels);
  }

  // Build Y vector and X matrix (with intercept column)
  const Y: number[] = validIndices.map((i) => depValues[i]);
  // X = [1, x1, x2, ..., xk]  (n × (k+1))
  const X: number[][] = validIndices.map((i) => {
    const row = [1]; // intercept
    for (let j = 0; j < k; j++) row.push(indepValues[j][i]);
    return row;
  });

  // OLS: β = (X'X)^-1 X'Y
  const Xt = transpose(X);
  const XtX = matMul(Xt, X);
  const XtXInv = invert(XtX);

  if (!XtXInv) return emptyResult(depLabel, indepLabels);

  const XtY = matMul(Xt, Y.map((v) => [v]));
  const betaMatrix = matMul(XtXInv, XtY);
  const beta = betaMatrix.map((r) => r[0]); // (k+1) coefficients

  // Predicted values and residuals
  const predicted: number[] = [];
  const residualValues: number[] = [];
  for (let i = 0; i < n; i++) {
    let yHat = 0;
    for (let j = 0; j <= k; j++) yHat += X[i][j] * beta[j];
    predicted.push(yHat);
    residualValues.push(Y[i] - yHat);
  }

  // Sum of squares
  const yMean = ss.mean(Y);
  let ssTotal = 0, ssResidual = 0;
  for (let i = 0; i < n; i++) {
    ssTotal += (Y[i] - yMean) ** 2;
    ssResidual += residualValues[i] ** 2;
  }
  const ssRegression = ssTotal - ssResidual;

  // Model summary
  const rSquared = ssTotal > 0 ? ssRegression / ssTotal : 0;
  const r = Math.sqrt(rSquared);
  const adjRSquared = dfRes > 0 ? 1 - (1 - rSquared) * (n - 1) / dfRes : 0;
  const mse = dfRes > 0 ? ssResidual / dfRes : 0;
  const stdError = Math.sqrt(mse);

  // F-test
  const msReg = dfReg > 0 ? ssRegression / dfReg : 0;
  const fStat = mse > 0 ? msReg / mse : 0;
  const fP = fPValue(fStat, dfReg, dfRes);

  // Coefficient standard errors: SE(β_j) = sqrt(MSE * (X'X)^-1_jj)
  const coefficients: RegressionCoefficient[] = [];

  // Standardized coefficients: need std devs
  const yStd = n > 1 ? ss.sampleStandardDeviation(Y) : 1;
  const xStds: number[] = [];
  for (let j = 0; j < k; j++) {
    const xj = validIndices.map((i) => indepValues[j][i]);
    xStds.push(n > 1 ? ss.sampleStandardDeviation(xj) : 1);
  }

  // Critical t for 95% CI (proper t-distribution, not z=1.96)
  const tCrit95 = tCritical(dfRes, 0.05);

  // Intercept
  const seIntercept = Math.sqrt(mse * XtXInv[0][0]);
  const tIntercept = seIntercept > 0 ? beta[0] / seIntercept : 0;
  coefficients.push({
    name: '(Constant)',
    b: beta[0],
    se: seIntercept,
    beta: 0, // standardized beta for intercept is always 0
    t: tIntercept,
    pValue: tPValue(tIntercept, dfRes),
    ciLower: beta[0] - tCrit95 * seIntercept,
    ciUpper: beta[0] + tCrit95 * seIntercept,
  });

  // Predictors
  for (let j = 0; j < k; j++) {
    const seJ = Math.sqrt(mse * XtXInv[j + 1][j + 1]);
    const tJ = seJ > 0 ? beta[j + 1] / seJ : 0;
    const stdBeta = yStd > 0 ? beta[j + 1] * (xStds[j] / yStd) : 0;
    coefficients.push({
      name: indepLabels[j],
      b: beta[j + 1],
      se: seJ,
      beta: stdBeta,
      t: tJ,
      pValue: tPValue(tJ, dfRes),
      ciLower: beta[j + 1] - tCrit95 * seJ,
      ciUpper: beta[j + 1] + tCrit95 * seJ,
    });
  }

  // Durbin-Watson
  let dwNum = 0;
  for (let i = 1; i < residualValues.length; i++) {
    dwNum += (residualValues[i] - residualValues[i - 1]) ** 2;
  }
  const durbinWatson = ssResidual > 0 ? dwNum / ssResidual : 0;

  // Residual summary
  const resClean = residualValues.filter((v) => !isNaN(v));

  return {
    dependentVar: depLabel,
    independentVars: indepLabels,
    nCases: n,
    modelSummary: { r, rSquared, adjRSquared, stdError },
    anova: {
      ssRegression, ssResidual, ssTotal,
      dfRegression: dfReg, dfResidual: dfRes, dfTotal: n - 1,
      msRegression: msReg, msResidual: mse,
      f: fStat, pValue: fP,
    },
    coefficients,
    residuals: {
      min: resClean.length > 0 ? Math.min(...resClean) : NaN,
      max: resClean.length > 0 ? Math.max(...resClean) : NaN,
      mean: resClean.length > 0 ? ss.mean(resClean) : NaN,
      std: resClean.length > 1 ? ss.sampleStandardDeviation(resClean) : NaN,
    },
    durbinWatson,
    predicted,
    residualValues,
  };
}

function emptyResult(depLabel: string, indepLabels: string[]): RegressionResult {
  return {
    dependentVar: depLabel, independentVars: indepLabels, nCases: 0,
    modelSummary: { r: NaN, rSquared: NaN, adjRSquared: NaN, stdError: NaN },
    anova: { ssRegression: 0, ssResidual: 0, ssTotal: 0, dfRegression: 0, dfResidual: 0, dfTotal: 0, msRegression: 0, msResidual: 0, f: 0, pValue: NaN },
    coefficients: [],
    residuals: { min: NaN, max: NaN, mean: NaN, std: NaN },
    durbinWatson: NaN,
    predicted: [],
    residualValues: [],
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateRegressionCode(
  depLabel: string,
  indepLabels: string[],
  datasetName: string,
): string {
  const indeps = indepLabels.map((c) => `"${c}"`).join(', ');
  return `import pandas as pd
import numpy as np
import statsmodels.api as sm

df = pd.read_csv("${datasetName}.csv")

# Variables
y = df["${depLabel}"].dropna()
X = df[[${indeps}]]

# Align on common indices
mask = y.index.intersection(X.dropna().index)
y = y[mask]
X = X.loc[mask]

# Add constant (intercept)
X = sm.add_constant(X)

# OLS Regression
model = sm.OLS(y, X).fit()
print(model.summary())

# Durbin-Watson
from statsmodels.stats.stattools import durbin_watson
print(f"\\nDurbin-Watson: {durbin_watson(model.resid):.4f}")
`;
}
