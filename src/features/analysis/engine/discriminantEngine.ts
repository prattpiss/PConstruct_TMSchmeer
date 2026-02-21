/* ============================================================
   DISCRIMINANT ANALYSIS ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Linear Discriminant Analysis (Fisher's LDA).
   ============================================================ */

import type { DiscriminantResult } from '../components/DiscriminantPanel';

/**
 * Compute Linear Discriminant Analysis.
 * @param data         2D array [observation][predictor]
 * @param groupLabels  Group label per observation
 * @param predictors   Predictor variable names
 * @param groupVar     Name of grouping variable
 */
export function computeDiscriminantAnalysis(
  data: number[][],
  groupLabels: string[],
  predictors: string[],
  groupVar: string,
): DiscriminantResult {
  const n = data.length;
  const p = predictors.length;
  const groups = [...new Set(groupLabels)];
  const g = groups.length;
  const nFunctions = Math.min(p, g - 1);

  // Group data
  const groupData: Record<string, number[][]> = {};
  for (const grp of groups) groupData[grp] = [];
  for (let i = 0; i < n; i++) groupData[groupLabels[i]].push(data[i]);

  // Group means
  const groupMeans: Record<string, number[]> = {};
  for (const grp of groups) {
    const gd = groupData[grp];
    const m = new Array(p).fill(0);
    for (const row of gd) for (let j = 0; j < p; j++) m[j] += row[j];
    for (let j = 0; j < p; j++) m[j] /= gd.length;
    groupMeans[grp] = m;
  }

  // Grand mean
  const grandMean = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) grandMean[j] += data[i][j];
  for (let j = 0; j < p; j++) grandMean[j] /= n;

  // Within-groups scatter W
  const W = zeros(p);
  for (const grp of groups) {
    const gd = groupData[grp];
    const gm = groupMeans[grp];
    for (const row of gd) {
      for (let a = 0; a < p; a++)
        for (let b = 0; b < p; b++)
          W[a][b] += (row[a] - gm[a]) * (row[b] - gm[b]);
    }
  }

  // Between-groups scatter B
  const B = zeros(p);
  for (const grp of groups) {
    const ng = groupData[grp].length;
    const gm = groupMeans[grp];
    for (let a = 0; a < p; a++)
      for (let b = 0; b < p; b++)
        B[a][b] += ng * (gm[a] - grandMean[a]) * (gm[b] - grandMean[b]);
  }

  // Eigenvalues / vectors of W^-1 B
  const Winv = invertMatrix(W);
  const { eigenvalues, eigenvectors } = Winv
    ? eigenDecomposition(matMul(Winv, B), nFunctions)
    : { eigenvalues: new Array(nFunctions).fill(0), eigenvectors: zeros(p) };

  const totalEigen = eigenvalues.reduce((s, v) => s + v, 0);

  // Discriminant functions output
  const functions = eigenvalues.map((ev, i) => {
    const cumulative = eigenvalues.slice(0, i + 1).reduce((s, v) => s + v, 0);
    return {
      functionNo: i + 1,
      eigenvalue: ev,
      variancePercent: totalEigen > 0 ? (ev / totalEigen) * 100 : 0,
      cumulativePercent: totalEigen > 0 ? (cumulative / totalEigen) * 100 : 0,
      canonicalCorrelation: Math.sqrt(ev / (1 + ev)),
    };
  });

  // Wilks' Lambda tests
  const wilksTests = [];
  for (let start = 0; start < nFunctions; start++) {
    let lambda = 1;
    for (let f = start; f < nFunctions; f++) {
      lambda *= 1 / (1 + eigenvalues[f]);
    }
    const label = start === 0 && nFunctions > 1
      ? `1 through ${nFunctions}`
      : `${start + 1}`;
    const df = (p - start) * (g - 1 - start);
    // Bartlett approximation
    const chiSquare = -(n - 1 - (p + g) / 2) * Math.log(lambda);
    const sig = chiSquarePValue(chiSquare, df);
    wilksTests.push({ testOfFunctions: label, wilksLambda: lambda, chiSquare, df, sig });
  }

  // Structure matrix: correlations of predictors with discriminant scores
  const structureMatrix: number[][] = Array.from({ length: p }, () => new Array(nFunctions).fill(0));
  // Compute discriminant scores for structure correlations
  for (let f = 0; f < nFunctions; f++) {
    const ev = eigenvectors.map(row => row[f]);
    // Scores
    const scores = data.map(row => dot(row, ev));
    const sMean = scores.reduce((s, v) => s + v, 0) / n;
    const sStd = Math.sqrt(scores.reduce((s, v) => s + (v - sMean) ** 2, 0) / n) || 1;

    for (let j = 0; j < p; j++) {
      const xCol = data.map(row => row[j]);
      const xMean = xCol.reduce((s, v) => s + v, 0) / n;
      const xStd = Math.sqrt(xCol.reduce((s, v) => s + (v - xMean) ** 2, 0) / n) || 1;
      let r = 0;
      for (let i = 0; i < n; i++) {
        r += ((xCol[i] - xMean) / xStd) * ((scores[i] - sMean) / sStd);
      }
      structureMatrix[j][f] = r / n;
    }
  }

  // Standardized coefficients
  const pooledStd = new Array(p).fill(0);
  for (let j = 0; j < p; j++) {
    pooledStd[j] = Math.sqrt(W[j][j] / (n - g)) || 1;
  }
  const standardizedCoefficients: number[][] = Array.from({ length: p }, (_, j) =>
    Array.from({ length: nFunctions }, (__, f) => eigenvectors[j][f] * pooledStd[j])
  );

  // Classification
  const classificationResults = groups.map(grp => {
    const gd = groupData[grp];
    const predicted: Record<string, number> = {};
    for (const g2 of groups) predicted[g2] = 0;
    let correct = 0;

    for (const obs of gd) {
      // Classify to nearest group centroid in discriminant space
      let minDist = Infinity, bestGroup = grp;
      for (const g2 of groups) {
        const gm = groupMeans[g2];
        let dist = 0;
        for (let f = 0; f < nFunctions; f++) {
          const ev = eigenvectors.map(row => row[f]);
          const scoreObs = dot(obs, ev);
          const scoreMean = dot(gm, ev);
          dist += (scoreObs - scoreMean) ** 2;
        }
        if (dist < minDist) { minDist = dist; bestGroup = g2; }
      }
      predicted[bestGroup]++;
      if (bestGroup === grp) correct++;
    }

    return {
      group: grp,
      nActual: gd.length,
      predicted,
      accuracy: gd.length > 0 ? correct / gd.length : 0,
    };
  });

  const overallCorrect = classificationResults.reduce((s, cr) => s + cr.predicted[cr.group], 0);
  const overallAccuracy = n > 0 ? overallCorrect / n : 0;

  const generated_code = `# Linear Discriminant Analysis
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis

# X: predictors, y: group labels
lda = LinearDiscriminantAnalysis()
lda.fit(X, y)
scores = lda.transform(X)
predicted = lda.predict(X)
accuracy = (predicted == y).mean()
print(f"Classification Accuracy: {accuracy:.1%}")`;

  return {
    predictors,
    groupVar,
    groups,
    n,
    functions,
    wilksTests,
    structureMatrix,
    standardizedCoefficients,
    classificationResults,
    overallAccuracy,
    generated_code,
  };
}

// ── Matrix helpers ──────────────────────────────────────────

function zeros(p: number): number[][] {
  return Array.from({ length: p }, () => new Array(p).fill(0));
}

function dot(a: number[], b: number[]): number {
  let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s;
}

function matMul(A: number[][], B: number[][]): number[][] {
  const m = A.length, n = B[0].length, p = B.length;
  const C = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (let k = 0; k < p; k++) C[i][j] += A[i][k] * B[k][j];
  return C;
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

/**
 * Simplified eigen-decomposition via power iteration with deflation.
 */
function eigenDecomposition(M: number[][], k: number): { eigenvalues: number[]; eigenvectors: number[][] } {
  const n = M.length;
  const eigenvalues: number[] = [];
  const eigenvectors: number[][] = Array.from({ length: n }, () => []);
  const deflated = M.map(row => [...row]);

  for (let iter = 0; iter < k; iter++) {
    let v = new Array(n).fill(0).map(() => Math.random() - 0.5);
    let norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    v = v.map(x => x / norm);
    let eigenvalue = 0;

    for (let step = 0; step < 200; step++) {
      const Mv = deflated.map(row => row.reduce((s, val, j) => s + val * v[j], 0));
      norm = Math.sqrt(Mv.reduce((s, x) => s + x * x, 0));
      if (norm < 1e-15) break;
      v = Mv.map(x => x / norm);
      eigenvalue = v.reduce((s, vi, i) => s + vi * deflated[i].reduce((ss, val, j) => ss + val * v[j], 0), 0);
    }

    eigenvalues.push(Math.max(0, eigenvalue));
    for (let i = 0; i < n; i++) eigenvectors[i].push(v[i]);

    // Deflate
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        deflated[i][j] -= eigenvalue * v[i] * v[j];
  }

  return { eigenvalues, eigenvectors };
}

function chiSquarePValue(x: number, df: number): number {
  if (x <= 0) return 1;
  return 1 - regularizedGammaP(df / 2, x / 2);
}

function regularizedGammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  let sum = 1 / a, term = 1 / a;
  for (let n = 1; n < 200; n++) {
    term *= x / (a + n); sum += term;
    if (Math.abs(term) < 1e-15 * Math.abs(sum)) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941678, 24.01409824083091,
    -1.231739572450155, 1.208650973866179e-3, -5.395239384953e-6];
  let y = x, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log(Math.sqrt(2 * Math.PI) * ser / x);
}
