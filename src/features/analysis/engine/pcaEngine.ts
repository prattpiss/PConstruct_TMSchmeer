/* ============================================================
   PCA ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Principal Component Analysis via eigendecomposition of the
   correlation matrix (standardized PCA).
   ============================================================ */

export interface PcaResult {
  variables: string[];
  n: number;
  nComponents: number;
  eigenvalues: number[];
  varianceExplained: number[];   // percent per component
  cumulativeVariance: number[];  // cumulative percent
  loadings: number[][];          // [variable][component]
  communalities: number[];       // sum of squared loadings per variable
  kmo: number;                   // Kaiser-Meyer-Olkin measure
  generated_code?: string;
}

/**
 * Compute PCA on standardized data.
 * @param data      2D array [observation][variable]
 * @param labels    Variable labels
 * @param nComp     Number of components to extract (default: all)
 */
export function computePca(
  data: number[][],
  labels: string[],
  nComp?: number,
): PcaResult {
  const n = data.length;
  const p = labels.length;
  const nComponents = nComp ?? p;

  if (n < 3 || p < 2) {
    return emptyResult(labels, n);
  }

  // Standardize data
  const means = new Array(p).fill(0);
  const stds = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) means[j] += data[i][j];
  for (let j = 0; j < p; j++) means[j] /= n;
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) stds[j] += (data[i][j] - means[j]) ** 2;
  for (let j = 0; j < p; j++) stds[j] = Math.sqrt(stds[j] / (n - 1)) || 1;

  const Z = data.map(row => row.map((v, j) => (v - means[j]) / stds[j]));

  // Correlation matrix R
  const R: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) {
        R[a][b] += Z[i][a] * Z[i][b];
      }
    }
  }
  for (let a = 0; a < p; a++) {
    for (let b = a; b < p; b++) {
      R[a][b] /= (n - 1);
      R[b][a] = R[a][b];
    }
  }

  // Eigendecomposition
  const { eigenvalues, eigenvectors } = eigenDecomposition(R, nComponents);

  const totalVariance = eigenvalues.reduce((s, v) => s + v, 0);
  const varianceExplained = eigenvalues.map(ev => (ev / totalVariance) * 100);
  const cumulativeVariance: number[] = [];
  let cum = 0;
  for (const ve of varianceExplained) {
    cum += ve;
    cumulativeVariance.push(cum);
  }

  // Loadings = eigenvector * sqrt(eigenvalue)
  const loadings: number[][] = Array.from({ length: p }, (_, j) =>
    Array.from({ length: nComponents }, (__, k) =>
      eigenvectors[j][k] * Math.sqrt(Math.max(0, eigenvalues[k]))
    )
  );

  // Communalities
  const communalities = loadings.map(row =>
    row.reduce((s, l) => s + l * l, 0)
  );

  // KMO measure
  const kmo = computeKMO(R, p);

  const generated_code = `# Principal Component Analysis
import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

scaler = StandardScaler()
Z = scaler.fit_transform(data)  # data shape: (n, p)

pca = PCA(n_components=${nComponents})
scores = pca.fit_transform(Z)

print("Eigenvalues:", pca.explained_variance_)
print("Variance %:", pca.explained_variance_ratio_ * 100)
print("Loadings:\\n", pca.components_.T * np.sqrt(pca.explained_variance_))`;

  return {
    variables: labels,
    n,
    nComponents,
    eigenvalues,
    varianceExplained,
    cumulativeVariance,
    loadings,
    communalities,
    kmo,
    generated_code,
  };
}

// ── KMO ─────────────────────────────────────────────────────

function computeKMO(R: number[][], p: number): number {
  const Rinv = invertMatrix(R);
  if (!Rinv) return 0;

  // Anti-image correlation = -Rinv[i][j] / sqrt(Rinv[i][i]*Rinv[j][j])
  let sumR2 = 0, sumA2 = 0;
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      if (i === j) continue;
      sumR2 += R[i][j] ** 2;
      const aij = -Rinv[i][j] / Math.sqrt(Rinv[i][i] * Rinv[j][j]);
      sumA2 += aij ** 2;
    }
  }
  return (sumR2 + sumA2) > 0 ? sumR2 / (sumR2 + sumA2) : 0;
}

// ── Matrix helpers ──────────────────────────────────────────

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

    for (let step = 0; step < 300; step++) {
      const Mv = deflated.map(row => row.reduce((s, val, j) => s + val * v[j], 0));
      norm = Math.sqrt(Mv.reduce((s, x) => s + x * x, 0));
      if (norm < 1e-15) break;
      const vNew = Mv.map(x => x / norm);
      eigenvalue = vNew.reduce((s, vi, i) => s + vi * deflated[i].reduce((ss, val, j) => ss + val * vNew[j], 0), 0);
      const diff = v.reduce((s, old, i) => s + (old - vNew[i]) ** 2, 0);
      v = vNew;
      if (diff < 1e-20) break;
    }

    eigenvalues.push(Math.max(0, eigenvalue));
    for (let i = 0; i < n; i++) eigenvectors[i].push(v[i]);

    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        deflated[i][j] -= eigenvalue * v[i] * v[j];
  }

  return { eigenvalues, eigenvectors };
}

function emptyResult(labels: string[], n: number): PcaResult {
  return {
    variables: labels, n, nComponents: 0,
    eigenvalues: [], varianceExplained: [], cumulativeVariance: [],
    loadings: [], communalities: [], kmo: 0,
    generated_code: '# Insufficient data for PCA',
  };
}
