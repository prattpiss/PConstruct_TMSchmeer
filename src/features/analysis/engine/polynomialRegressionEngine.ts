/* ============================================================
   POLYNOMIAL REGRESSION ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Polynomial regression via OLS on Vandermonde matrix.
   ============================================================ */

import * as ss from 'simple-statistics';
import { tPValue } from './statDistributions';
import type { PolynomialRegressionResult } from '../components/PolynomialRegressionPanel';

/**
 * Compute polynomial regression of given degree.
 * @param depValues   Dependent variable values
 * @param indepValues Independent variable values
 * @param depLabel    Name of dependent variable
 * @param indepLabel  Name of independent variable
 * @param degree      Polynomial degree (1=linear, 2=quadratic, etc.)
 */
export function computePolynomialRegression(
  depValues: number[],
  indepValues: number[],
  depLabel: string,
  indepLabel: string,
  degree: number = 2,
): PolynomialRegressionResult {
  const n = depValues.length;
  const p = degree + 1; // number of parameters including intercept

  // Build Vandermonde matrix X: [1, x, x², ..., x^degree]
  const X: number[][] = indepValues.map(x => {
    const row = new Array(p);
    row[0] = 1;
    for (let d = 1; d <= degree; d++) row[d] = Math.pow(x, d);
    return row;
  });
  const y = depValues;

  // OLS: beta = (X'X)^-1 X'y
  const Xt = transpose(X);
  const XtX = matMul(Xt, X);
  const XtY = matVec(Xt, y);
  const XtXinv = invertMatrix(XtX);
  if (!XtXinv) {
    return emptyResult(depLabel, indepLabel, degree, n);
  }
  const beta = matVec(XtXinv, XtY);

  // Predicted & residuals
  const yHat = X.map(row => dot(row, beta));
  const residuals = y.map((yi, i) => yi - yHat[i]);
  const yBar = ss.mean(y);

  // Sums of squares
  const SSR = yHat.reduce((s, yh) => s + (yh - yBar) ** 2, 0);
  const SSE = residuals.reduce((s, e) => s + e * e, 0);
  const SST = y.reduce((s, yi) => s + (yi - yBar) ** 2, 0);

  const dfReg = degree;
  const dfRes = n - p;
  const MSR = SSR / dfReg;
  const MSE = dfRes > 0 ? SSE / dfRes : 0;

  const rSquared = SST > 0 ? SSR / SST : 0;
  const adjRSquared = SST > 0 && dfRes > 0
    ? 1 - ((1 - rSquared) * (n - 1)) / dfRes
    : 0;
  const r = Math.sqrt(rSquared);
  const stdError = Math.sqrt(MSE);

  const fStatistic = MSE > 0 ? MSR / MSE : 0;
  const fDf1 = dfReg;
  const fDf2 = dfRes;
  // F-test p-value approximation
  const fSig = fPValue(fStatistic, fDf1, fDf2);

  // AIC / BIC
  const logLik = -n / 2 * (Math.log(2 * Math.PI * SSE / n) + 1);
  const aic = -2 * logLik + 2 * p;
  const bic = -2 * logLik + Math.log(n) * p;

  // Coefficient standard errors
  const seBeta = XtXinv.map((row, i) => Math.sqrt(Math.max(0, row[i] * MSE)));

  const termLabels = ['(Constant)', indepLabel, ...Array.from({ length: degree - 1 }, (_, d) => {
    const exp = d + 2;
    const superscripts = '²³⁴⁵⁶⁷⁸⁹';
    return `${indepLabel}${superscripts[exp - 2] || `^${exp}`}`;
  })];

  const coefficients = termLabels.map((term, i) => {
    const b = beta[i];
    const se = seBeta[i];
    const t = se > 0 ? b / se : 0;
    const sig = dfRes > 0 ? tPValue(Math.abs(t), dfRes) : 1;
    return { term, b, se, t, sig };
  });

  const generated_code = `# Polynomial Regression (degree=${degree})
import numpy as np
from numpy.polynomial import polynomial as P

x = np.array([${indepLabel}])
y = np.array([${depLabel}])
coeffs = np.polyfit(x, y, ${degree})
poly = np.poly1d(coeffs)
y_hat = poly(x)
SS_res = np.sum((y - y_hat)**2)
SS_tot = np.sum((y - np.mean(y))**2)
R2 = 1 - SS_res / SS_tot
print("R² =", R2)`;

  return {
    depVar: depLabel,
    indepVar: indepLabel,
    degree,
    n,
    coefficients,
    r,
    rSquared,
    adjRSquared,
    stdError,
    fStatistic,
    fDf1,
    fDf2,
    fSig,
    aic,
    bic,
    generated_code,
  };
}

// ── Fallback for singular matrices ──────────────────────────

function emptyResult(dep: string, indep: string, degree: number, n: number): PolynomialRegressionResult {
  return {
    depVar: dep, indepVar: indep, degree, n,
    coefficients: [], r: 0, rSquared: 0, adjRSquared: 0,
    stdError: 0, fStatistic: 0, fDf1: degree, fDf2: n - degree - 1,
    fSig: 1, aic: NaN, bic: NaN,
    generated_code: '# Unable to compute — singular matrix',
  };
}

// ── Matrix helpers ──────────────────────────────────────────

function dot(a: number[], b: number[]): number {
  let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s;
}
function transpose(M: number[][]): number[][] {
  const r = M.length, c = M[0].length;
  const T: number[][] = Array.from({ length: c }, () => new Array(r));
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) T[j][i] = M[i][j];
  return T;
}
function matMul(A: number[][], B: number[][]): number[][] {
  const m = A.length, n = B[0].length, p = B.length;
  const C: number[][] = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (let k = 0; k < p; k++) C[i][j] += A[i][k] * B[k][j];
  return C;
}
function matVec(M: number[][], v: number[]): number[] {
  return M.map(row => dot(row, v));
}
function invertMatrix(A: number[][]): number[][] | null {
  const n = A.length;
  const aug: number[][] = A.map((row, i) => {
    const r = [...row]; for (let j = 0; j < n; j++) r.push(i === j ? 1 : 0); return r;
  });
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++)
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];
    const pivot = aug[col][col];
    if (Math.abs(pivot) < 1e-12) return null;
    for (let j = 0; j < 2 * n; j++) aug[col][j] /= pivot;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const f = aug[row][col];
      for (let j = 0; j < 2 * n; j++) aug[row][j] -= f * aug[col][j];
    }
  }
  return aug.map(row => row.slice(n));
}

function fPValue(f: number, df1: number, df2: number): number {
  if (f <= 0 || df1 <= 0 || df2 <= 0) return 1;
  const x = df2 / (df2 + df1 * f);
  return regularizedBeta(x, df2 / 2, df1 / 2);
}

function regularizedBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lnBeta = lnGamma(a) + lnGamma(b) - lnGamma(a + b);
  const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - lnBeta);
  if (x < (a + 1) / (a + b + 2)) {
    return front * betaCF(x, a, b) / a;
  }
  return 1 - front * betaCF(1 - x, b, a) / b;
}

function betaCF(x: number, a: number, b: number): number {
  let c = 1, d = 1 / Math.max(1e-30, 1 - (a + b) * x / (a + 1));
  let h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 / Math.max(1e-30, 1 + aa * d); c = Math.max(1e-30, 1 + aa / c);
    h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 / Math.max(1e-30, 1 + aa * d); c = Math.max(1e-30, 1 + aa / c);
    h *= d * c;
    if (Math.abs(d * c - 1) < 1e-15) break;
  }
  return h;
}

function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941678, 24.01409824083091,
    -1.231739572450155, 1.208650973866179e-3, -5.395239384953e-6];
  let y = x, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log(Math.sqrt(2 * Math.PI) * ser / x);
}
