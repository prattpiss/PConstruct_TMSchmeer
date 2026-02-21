/* ============================================================
   MULTIDIMENSIONAL SCALING (MDS) ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Classical (metric) MDS via eigendecomposition of the
   double-centered distance matrix (Torgerson scaling).
   ============================================================ */

import type { MdsResult } from '../components/MdsPanel';

/**
 * Compute metric Multidimensional Scaling.
 * @param data      2D array [observation][variable]
 * @param labels    Observation labels
 * @param dims      Number of dimensions (2 or 3)
 * @param metric    Distance metric
 */
export function computeMds(
  data: number[][],
  labels: string[],
  dims: number = 2,
  metric: 'euclidean' | 'correlation' | 'manhattan' = 'euclidean',
): MdsResult {
  const n = data.length;
  const p = data[0]?.length ?? 0;

  if (n < 3 || p === 0) {
    return emptyResult(labels, dims, metric, n);
  }

  // Compute distance matrix
  const D = computeDistanceMatrix(data, metric);

  // Double-center: B = -0.5 * H * D² * H, where H = I - (1/n)*11'
  const D2: number[][] = D.map(row => row.map(v => v * v));

  // Row means, column means, grand mean
  const rowMeans = D2.map(row => row.reduce((s, v) => s + v, 0) / n);
  const colMeans = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) colMeans[j] += D2[i][j];
    colMeans[j] /= n;
  }
  const grandMean = rowMeans.reduce((s, v) => s + v, 0) / n;

  // B matrix (double-centered)
  const B: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) =>
      -0.5 * (D2[i][j] - rowMeans[i] - colMeans[j] + grandMean)
    )
  );

  // Eigendecomposition of B — extract top `dims` eigenvectors
  const { eigenvalues, eigenvectors } = eigenDecomposition(B, dims);

  // Coordinates: X_k = sqrt(λ_k) * v_k
  const coordinates: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: dims }, (__, d) =>
      eigenvalues[d] > 0 ? eigenvectors[i][d] * Math.sqrt(eigenvalues[d]) : 0
    )
  );

  // Compute stress (Kruskal's stress-1)
  const stress = computeStress(D, coordinates);

  const generated_code = `# Metric Multidimensional Scaling
from sklearn.manifold import MDS
import numpy as np

# data: (n, p) array
mds = MDS(n_components=${dims}, metric=True, dissimilarity='euclidean', random_state=42)
coords = mds.fit_transform(data)
print(f"Stress: {mds.stress_:.4f}")`;

  return {
    labels,
    dimensions: dims,
    coordinates,
    stress,
    distanceMetric: metric,
    type: 'metric',
    n,
    generated_code,
  };
}

// ── Distance computation ────────────────────────────────────

function computeDistanceMatrix(
  data: number[][],
  metric: string,
): number[][] {
  const n = data.length;
  const D: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let d: number;
      if (metric === 'manhattan') {
        d = data[i].reduce((s, v, k) => s + Math.abs(v - data[j][k]), 0);
      } else if (metric === 'correlation') {
        d = 1 - pearsonCorrelation(data[i], data[j]);
      } else {
        // Euclidean
        d = Math.sqrt(data[i].reduce((s, v, k) => s + (v - data[j][k]) ** 2, 0));
      }
      D[i][j] = d;
      D[j][i] = d;
    }
  }

  return D;
}

function pearsonCorrelation(a: number[], b: number[]): number {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) {
    const ai = a[i] - ma, bi = b[i] - mb;
    num += ai * bi;
    da += ai * ai;
    db += bi * bi;
  }
  const denom = Math.sqrt(da * db);
  return denom > 0 ? num / denom : 0;
}

// ── Kruskal's Stress-1 ─────────────────────────────────────

function computeStress(D: number[][], coords: number[][]): number {
  const n = D.length;
  let num = 0, denom = 0;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dij = D[i][j];
      const dHat = Math.sqrt(
        coords[i].reduce((s, v, k) => s + (v - coords[j][k]) ** 2, 0)
      );
      num += (dij - dHat) ** 2;
      denom += dij ** 2;
    }
  }

  return denom > 0 ? Math.sqrt(num / denom) : 0;
}

// ── Eigendecomposition (power iteration + deflation) ────────

function eigenDecomposition(
  M: number[][],
  k: number,
): { eigenvalues: number[]; eigenvectors: number[][] } {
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
      eigenvalue = vNew.reduce(
        (s, vi, i) => s + vi * deflated[i].reduce((ss, val, j) => ss + val * vNew[j], 0),
        0,
      );

      // Check convergence
      const diff = v.reduce((s, old, i) => s + (old - vNew[i]) ** 2, 0);
      v = vNew;
      if (diff < 1e-20) break;
    }

    eigenvalues.push(eigenvalue);
    for (let i = 0; i < n; i++) eigenvectors[i].push(v[i]);

    // Deflate
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        deflated[i][j] -= eigenvalue * v[i] * v[j];
  }

  return { eigenvalues, eigenvectors };
}

// ── Fallback ────────────────────────────────────────────────

function emptyResult(labels: string[], dims: number, metric: string, n: number): MdsResult {
  return {
    labels, dimensions: dims, coordinates: [], stress: NaN,
    distanceMetric: metric, type: 'metric', n,
    generated_code: '# Insufficient data for MDS',
  };
}
