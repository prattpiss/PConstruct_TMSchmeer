/* ============================================================
   LOGISTIC REGRESSION ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Binary logistic regression via iteratively reweighted least
   squares (IRLS / Newton-Raphson).
   
   Portfolio use cases:
     - Predict market regime (bull/bear)
     - Model default probability
     - Binary outcome prediction from fundamentals
   ============================================================ */

import type { LogisticRegressionResult } from '../components/LogisticRegressionPanel';

/**
 * Sigmoid / logistic function
 */
function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/**
 * Compute binary logistic regression via IRLS
 * @param depValues  Binary dependent variable (0/1)
 * @param predMatrix  2D array [observation][predictor]
 * @param depLabel   Label for dependent variable
 * @param predLabels Labels for predictor variables
 * @returns LogisticRegressionResult
 */
export function computeLogisticRegression(
  depValues: number[],
  predMatrix: number[][],
  depLabel: string,
  predLabels: string[],
): LogisticRegressionResult {
  const n = depValues.length;
  const k = predLabels.length;
  const nEvents = depValues.filter(v => v === 1).length;
  
  // Add intercept column
  const X: number[][] = depValues.map((_, i) => [1, ...predMatrix[i]]);
  const y = depValues;
  const p = k + 1; // including intercept
  
  // Initialize coefficients to zero
  let beta = new Array(p).fill(0);
  
  const MAX_ITER = 25;
  const TOL = 1e-8;
  
  // IRLS iterations
  for (let iter = 0; iter < MAX_ITER; iter++) {
    // Compute predicted probabilities
    const pi = X.map(xi => sigmoid(dotProduct(xi, beta)));
    
    // Diagonal weight matrix W = pi*(1-pi)
    const W = pi.map(pp => pp * (1 - pp));
    
    // Score vector: X'(y - pi)
    const residuals = y.map((yi, i) => yi - pi[i]);
    
    // Hessian: X'WX
    const H = matMul(transpose(weightedX(X, W)), X);
    const score = matVecMul(transpose(X), residuals);
    
    // Newton step: beta_new = beta + inv(H) * score
    const delta = solveLinear(H, score);
    if (!delta) break;
    
    const maxDelta = Math.max(...delta.map(Math.abs));
    beta = beta.map((b, i) => b + delta[i]);
    
    if (maxDelta < TOL) break;
  }
  
  // Final probabilities
  const piHat = X.map(xi => sigmoid(dotProduct(xi, beta)));
  
  // Log-likelihood
  const logLik = y.reduce((s, yi, i) => {
    const pp = Math.max(1e-15, Math.min(1 - 1e-15, piHat[i]));
    return s + yi * Math.log(pp) + (1 - yi) * Math.log(1 - pp);
  }, 0);
  
  // Null model log-likelihood (intercept only)
  const pBar = nEvents / n;
  const logLikNull = n * (pBar * Math.log(pBar) + (1 - pBar) * Math.log(1 - pBar));
  
  // Pseudo R²
  const mcFaddenR2 = 1 - logLik / logLikNull;
  const coxSnellR2 = 1 - Math.exp(-2 * (logLik - logLikNull) / n);
  const maxCoxSnell = 1 - Math.exp(2 * logLikNull / n);
  const nagelkerkeR2 = coxSnellR2 / maxCoxSnell;
  
  // Model chi-square
  const chiSquare = -2 * (logLikNull - logLik);
  const chiSquareDf = k;
  const chiSquareSig = 1 - chiSquareCDF(chiSquare, chiSquareDf);
  
  // Standard errors from Fisher information (inverse Hessian)
  const W2 = piHat.map(pp => pp * (1 - pp));
  const info = matMul(transpose(weightedX(X, W2)), X);
  const invInfo = invertMatrix(info);
  const se = invInfo ? invInfo.map((row, i) => Math.sqrt(Math.max(0, row[i]))) : new Array(p).fill(NaN);
  
  // Coefficients table
  const names = ['(Constant)', ...predLabels];
  const coefficients = names.map((name, i) => {
    const b = beta[i];
    const seVal = se[i];
    const wald = seVal > 0 ? (b / seVal) ** 2 : 0;
    const sig = 1 - chiSquareCDF(wald, 1);
    const expB = Math.exp(b);
    const z196 = 1.96;
    return {
      name,
      b,
      se: seVal,
      wald,
      df: 1,
      sig,
      expB,
      expBLower: Math.exp(b - z196 * seVal),
      expBUpper: Math.exp(b + z196 * seVal),
    };
  });
  
  // Classification (threshold = 0.5)
  let predicted00 = 0, predicted01 = 0, predicted10 = 0, predicted11 = 0;
  for (let i = 0; i < n; i++) {
    const predClass = piHat[i] >= 0.5 ? 1 : 0;
    if (y[i] === 0 && predClass === 0) predicted00++;
    if (y[i] === 0 && predClass === 1) predicted01++;
    if (y[i] === 1 && predClass === 0) predicted10++;
    if (y[i] === 1 && predClass === 1) predicted11++;
  }
  
  const sensitivity = predicted11 / Math.max(1, predicted10 + predicted11);
  const specificity = predicted00 / Math.max(1, predicted00 + predicted01);
  const accuracy = (predicted00 + predicted11) / n;
  
  // Generated code
  const generated_code = `# Logistic Regression
import numpy as np
from sklearn.linear_model import LogisticRegression

# y = ${depLabel} (binary), X = [${predLabels.join(', ')}]
model = LogisticRegression(fit_intercept=True, max_iter=100)
model.fit(X, y)
print("Coefficients:", model.coef_)
print("Intercept:", model.intercept_)
print("Accuracy:", model.score(X, y))`;

  return {
    depVar: depLabel,
    predictors: predLabels,
    n,
    nEvents,
    coefficients,
    modelFit: {
      logLikelihood: -2 * logLik,
      logLikelihoodNull: -2 * logLikNull,
      chiSquare,
      chiSquareDf,
      chiSquareSig,
      mcFaddenR2,
      nagelkerkeR2,
      coxSnellR2,
    },
    classification: {
      observed0: n - nEvents,
      observed1: nEvents,
      predicted00,
      predicted01,
      predicted10,
      predicted11,
      sensitivity,
      specificity,
      accuracy,
    },
    generated_code,
  };
}

// ── Matrix helpers ──────────────────────────────────────────

function dotProduct(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function transpose(M: number[][]): number[][] {
  const rows = M.length, cols = M[0].length;
  const T: number[][] = Array.from({ length: cols }, () => new Array(rows));
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) T[j][i] = M[i][j];
  return T;
}

function weightedX(X: number[][], W: number[]): number[][] {
  return X.map((row, i) => row.map(v => v * W[i]));
}

function matMul(A: number[][], B: number[][]): number[][] {
  const m = A.length, n = B[0].length, p = B.length;
  const C: number[][] = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < p; k++) C[i][j] += A[i][k] * B[k][j];
  return C;
}

function matVecMul(M: number[][], v: number[]): number[] {
  return M.map(row => dotProduct(row, v));
}

function solveLinear(A: number[][], b: number[]): number[] | null {
  const inv = invertMatrix(A);
  if (!inv) return null;
  return matVecMul(inv, b);
}

function invertMatrix(A: number[][]): number[][] | null {
  const n = A.length;
  const aug: number[][] = A.map((row, i) => {
    const r = [...row];
    for (let j = 0; j < n; j++) r.push(i === j ? 1 : 0);
    return r;
  });
  
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[maxRow][col])) maxRow = row;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];
    
    const pivot = aug[col][col];
    if (Math.abs(pivot) < 1e-12) return null;
    
    for (let j = 0; j < 2 * n; j++) aug[col][j] /= pivot;
    
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = aug[row][col];
      for (let j = 0; j < 2 * n; j++) aug[row][j] -= factor * aug[col][j];
    }
  }
  
  return aug.map(row => row.slice(n));
}

function chiSquareCDF(x: number, df: number): number {
  if (x <= 0) return 0;
  // Regularized incomplete gamma function approximation
  return regularizedGammaP(df / 2, x / 2);
}

function regularizedGammaP(a: number, x: number): number {
  if (x < 0) return 0;
  if (x === 0) return 0;
  if (x < a + 1) {
    // Series expansion
    let sum = 1 / a;
    let term = 1 / a;
    for (let n = 1; n < 200; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < 1e-15 * Math.abs(sum)) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  } else {
    // Continued fraction
    return 1 - regularizedGammaQ(a, x);
  }
}

function regularizedGammaQ(a: number, x: number): number {
  let c = 1e30;
  let d = 1 / (x + 1 - a);
  let h = d;
  for (let i = 1; i < 200; i++) {
    const an = -i * (i - a);
    const bn = x + 2 * i + 1 - a;
    d = bn + an * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = bn + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = c * d;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return h * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

function lnGamma(x: number): number {
  // Lanczos approximation (Numerical Recipes)
  const c = [76.18009172947146, -86.50532032941678, 24.01409824083091,
    -1.231739572450155, 1.208650973866179e-3, -5.395239384953e-6];
  let y = x;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log(Math.sqrt(2 * Math.PI) * ser / x);
}
