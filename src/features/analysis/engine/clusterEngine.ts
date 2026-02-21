/* ============================================================
   CLUSTER ANALYSIS ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   K-Means clustering with K-Means++ initialization,
   silhouette score computation, and automatic K detection
   via Elbow (WCSS) + Silhouette evaluation.
   ============================================================ */

import type { ClusterAnalysisResult, KEvaluationEntry } from '../components/ClusterAnalysisPanel';

// ── Internal helper: run K-Means for a specific K on pre-standardized data ──

interface KMeansInternalResult {
  assignments: number[];
  centroids: number[][];
  clusterSizes: number[];
  withinSS: number[];
  totalWithinSS: number;
  betweenSS: number;
  avgSilhouette: number;
  silhouettePerCluster: number[];
  silhouettes: number[];
}

function runKMeans(Z: number[][], k: number, maxIter: number): KMeansInternalResult {
  const n = Z.length;
  const p = Z[0]?.length ?? 0;

  // K-Means++ initialization
  let centroids = kMeansPPInit(Z, k);
  let assignments = new Array(n).fill(0);

  for (let iter = 0; iter < maxIter; iter++) {
    const newAssignments = Z.map(point => {
      let minDist = Infinity, minIdx = 0;
      for (let c = 0; c < k; c++) {
        const d = euclideanDist(point, centroids[c]);
        if (d < minDist) { minDist = d; minIdx = c; }
      }
      return minIdx;
    });

    const changed = newAssignments.some((a, i) => a !== assignments[i]);
    assignments = newAssignments;
    if (!changed) break;

    centroids = new Array(k).fill(null).map(() => new Array(p).fill(0));
    const counts = new Array(k).fill(0);
    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      counts[c]++;
      for (let j = 0; j < p; j++) centroids[c][j] += Z[i][j];
    }
    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        for (let j = 0; j < p; j++) centroids[c][j] /= counts[c];
      }
    }
  }

  // Cluster sizes
  const clusterSizes = new Array(k).fill(0);
  for (const a of assignments) clusterSizes[a]++;

  // Within-cluster SS
  const withinSS = new Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    const c = assignments[i];
    withinSS[c] += euclideanDist(Z[i], centroids[c]) ** 2;
  }
  const totalWithinSS = withinSS.reduce((s, v) => s + v, 0);

  // Between-cluster SS
  const grandMean = new Array(p).fill(0);
  for (let j = 0; j < p; j++) {
    for (let c = 0; c < k; c++) grandMean[j] += centroids[c][j] * clusterSizes[c] / n;
  }
  let betweenSS = 0;
  for (let c = 0; c < k; c++) {
    betweenSS += clusterSizes[c] * euclideanDist(centroids[c], grandMean) ** 2;
  }

  // Silhouette scores
  const silhouettes = computeSilhouettes(Z, assignments, k);
  const avgSilhouette = silhouettes.reduce((s, v) => s + v, 0) / n;

  const silhouettePerCluster = new Array(k).fill(0);
  const silhouetteCounts = new Array(k).fill(0);
  for (let i = 0; i < n; i++) {
    silhouettePerCluster[assignments[i]] += silhouettes[i];
    silhouetteCounts[assignments[i]]++;
  }
  for (let c = 0; c < k; c++) {
    silhouettePerCluster[c] = silhouetteCounts[c] > 0
      ? silhouettePerCluster[c] / silhouetteCounts[c]
      : 0;
  }

  return { assignments, centroids, clusterSizes, withinSS, totalWithinSS, betweenSS, avgSilhouette, silhouettePerCluster, silhouettes };
}

/**
 * Compute K-Means cluster analysis.
 * @param data      2D array [observation][variable]
 * @param labels    Variable labels
 * @param k         Number of clusters (used in manual mode)
 * @param method    Clustering method
 * @param maxIter   Maximum iterations for K-Means
 * @param mode      'manual' = use specified K, 'auto' = evaluate K=2..maxK and pick best
 * @param maxK      Maximum K to evaluate in auto mode (default: 10)
 */
export function computeClusterAnalysis(
  data: number[][],
  labels: string[],
  k: number = 3,
  method: 'k-means' | 'hierarchical' = 'k-means',
  maxIter: number = 100,
  mode: 'manual' | 'auto' = 'manual',
  maxK: number = 10,
): ClusterAnalysisResult {
  const n = data.length;
  const p = labels.length;

  if (n < k || p === 0) {
    return emptyResult(labels, k, method, n);
  }

  // Standardize data
  const means = new Array(p).fill(0);
  const stds = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) means[j] += data[i][j];
  for (let j = 0; j < p; j++) means[j] /= n;
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) stds[j] += (data[i][j] - means[j]) ** 2;
  for (let j = 0; j < p; j++) stds[j] = Math.sqrt(stds[j] / n) || 1;

  const Z = data.map(row => row.map((v, j) => (v - means[j]) / stds[j]));

  // ── Auto mode: evaluate K=2..maxK, pick best Silhouette ──
  let kEvaluation: KEvaluationEntry[] | undefined;
  let chosenK = k;

  if (mode === 'auto') {
    const upperK = Math.min(maxK, Math.floor(n / 2), n - 1); // Sensible upper bound
    kEvaluation = [];
    let bestSil = -Infinity;
    let bestK = 2;

    for (let kk = 2; kk <= upperK; kk++) {
      const res = runKMeans(Z, kk, maxIter);
      kEvaluation.push({
        k: kk,
        wcss: res.totalWithinSS,
        silhouette: res.avgSilhouette,
      });
      if (res.avgSilhouette > bestSil) {
        bestSil = res.avgSilhouette;
        bestK = kk;
      }
    }

    chosenK = bestK;
  }

  // ── Run final clustering with chosen K ──
  const res = runKMeans(Z, chosenK, maxIter);

  // Convert centroids back to original scale
  const originalCentroids = res.centroids.map(c =>
    c.map((v, j) => v * stds[j] + means[j])
  );

  const modeLabel = mode === 'auto' ? 'Auto' : 'Manual';
  const generated_code = `# K-Means Cluster Analysis (${modeLabel}, K=${chosenK})
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

scaler = StandardScaler()
Z = scaler.fit_transform(data)
${mode === 'auto' ? `
# Automatic K selection via Silhouette Score
from sklearn.metrics import silhouette_score
scores = {}
for k in range(2, ${(kEvaluation?.length ?? 0) + 2 + 1}):
    km = KMeans(n_clusters=k, init='k-means++', n_init=10, random_state=42)
    labels = km.fit_predict(Z)
    scores[k] = silhouette_score(Z, labels)
best_k = max(scores, key=scores.get)
print(f"Best K = {best_k} (Silhouette = {scores[best_k]:.3f}")
` : ''}kmeans = KMeans(n_clusters=${chosenK}, init='k-means++', n_init=10, random_state=42)
labels = kmeans.fit_predict(Z)
sil = silhouette_score(Z, labels)
print(f"Silhouette Score: {sil:.3f}")`;

  // ── Project data to 2D via simple PCA for scatter visualization ──
  const projected2D = projectTo2D(Z);
  const centroidsZ = res.centroids;
  const projectedCentroids = projectTo2D_withBasis(centroidsZ, Z);

  return {
    method,
    mode,
    variables: labels,
    k: chosenK,
    n,
    clusterSizes: res.clusterSizes,
    centroids: originalCentroids,
    withinSS: res.withinSS,
    totalWithinSS: res.totalWithinSS,
    betweenSS: res.betweenSS,
    avgSilhouette: res.avgSilhouette,
    silhouettePerCluster: res.silhouettePerCluster,
    assignments: res.assignments,
    projected2D,
    projectedCentroids,
    kEvaluation,
    generated_code,
  };
}

// ── K-Means++ initialization ────────────────────────────────

function kMeansPPInit(data: number[][], k: number): number[][] {
  const n = data.length;
  const centroids: number[][] = [];

  // First centroid: random
  centroids.push([...data[Math.floor(Math.random() * n)]]);

  for (let c = 1; c < k; c++) {
    // Compute dist² to nearest centroid
    const dists = data.map(point => {
      let minD = Infinity;
      for (const cent of centroids) {
        const d = euclideanDist(point, cent) ** 2;
        if (d < minD) minD = d;
      }
      return minD;
    });
    const totalDist = dists.reduce((s, d) => s + d, 0);
    // Weighted random selection
    let r = Math.random() * totalDist;
    for (let i = 0; i < n; i++) {
      r -= dists[i];
      if (r <= 0) {
        centroids.push([...data[i]]);
        break;
      }
    }
    if (centroids.length <= c) centroids.push([...data[Math.floor(Math.random() * n)]]);
  }

  return centroids;
}

// ── Silhouette computation ──────────────────────────────────

function computeSilhouettes(data: number[][], assignments: number[], k: number): number[] {
  const n = data.length;
  const silhouettes = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    const ci = assignments[i];

    // a(i) = avg distance to same-cluster points
    let ai = 0, countA = 0;
    for (let j = 0; j < n; j++) {
      if (j !== i && assignments[j] === ci) {
        ai += euclideanDist(data[i], data[j]);
        countA++;
      }
    }
    ai = countA > 0 ? ai / countA : 0;

    // b(i) = min avg distance to other clusters
    let bi = Infinity;
    for (let c = 0; c < k; c++) {
      if (c === ci) continue;
      let avgDist = 0, count = 0;
      for (let j = 0; j < n; j++) {
        if (assignments[j] === c) {
          avgDist += euclideanDist(data[i], data[j]);
          count++;
        }
      }
      if (count > 0) {
        avgDist /= count;
        if (avgDist < bi) bi = avgDist;
      }
    }

    if (bi === Infinity) bi = 0;
    const maxAB = Math.max(ai, bi);
    silhouettes[i] = maxAB > 0 ? (bi - ai) / maxAB : 0;
  }

  return silhouettes;
}

// ── Helpers ─────────────────────────────────────────────────

function euclideanDist(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}

function emptyResult(labels: string[], k: number, method: 'k-means' | 'hierarchical', n: number): ClusterAnalysisResult {
  return {
    method, mode: 'manual', variables: labels, k, n,
    clusterSizes: [], centroids: [], withinSS: [],
    totalWithinSS: 0, betweenSS: 0,
    avgSilhouette: 0, silhouettePerCluster: [], assignments: [],
    projected2D: [], projectedCentroids: [],
    generated_code: '# Insufficient data for clustering',
  };
}

// ── Simple 2D PCA projection ───────────────────────────────

function projectTo2D(Z: number[][]): [number, number][] {
  const n = Z.length;
  const p = Z[0]?.length ?? 0;
  if (n === 0 || p === 0) return [];

  // If already <=2D, just return first 2 cols
  if (p <= 2) {
    return Z.map(row => [row[0] ?? 0, row[1] ?? 0]);
  }

  // Mean center (Z is already standardized, but be safe)
  const mean = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) mean[j] += Z[i][j];
  for (let j = 0; j < p; j++) mean[j] /= n;
  const centered = Z.map(row => row.map((v, j) => v - mean[j]));

  // Covariance matrix
  const cov: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) {
        const v = centered[i][a] * centered[i][b];
        cov[a][b] += v;
        if (a !== b) cov[b][a] += v;
      }
    }
  }
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) cov[a][b] /= (n - 1);

  // Power iteration for top-2 eigenvectors
  const pc1 = powerIteration(cov, p);
  // Deflate
  const deflated: number[][] = cov.map((row, i) =>
    row.map((v, j) => v - dot2(pc1, cov.map(r => r[j])) * pc1[i])
  );
  const pc2 = powerIteration(deflated, p);

  // Project
  return centered.map(row => [
    row.reduce((s, v, j) => s + v * pc1[j], 0),
    row.reduce((s, v, j) => s + v * pc2[j], 0),
  ]);
}

/** Project a set of points using same PCA basis derived from reference data */
function projectTo2D_withBasis(points: number[][], refZ: number[][]): [number, number][] {
  const n = refZ.length;
  const p = refZ[0]?.length ?? 0;
  if (n === 0 || p === 0 || points.length === 0) return [];
  if (p <= 2) return points.map(row => [row[0] ?? 0, row[1] ?? 0]);

  const mean = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) mean[j] += refZ[i][j];
  for (let j = 0; j < p; j++) mean[j] /= n;
  const centered = refZ.map(row => row.map((v, j) => v - mean[j]));

  const cov: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) {
        const v = centered[i][a] * centered[i][b];
        cov[a][b] += v;
        if (a !== b) cov[b][a] += v;
      }
    }
  }
  for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) cov[a][b] /= (n - 1);

  const pc1 = powerIteration(cov, p);
  const deflated: number[][] = cov.map((row, i) =>
    row.map((v, j) => v - dot2(pc1, cov.map(r => r[j])) * pc1[i])
  );
  const pc2 = powerIteration(deflated, p);

  return points.map(row => {
    const c = row.map((v, j) => v - mean[j]);
    return [
      c.reduce((s, v, j) => s + v * pc1[j], 0),
      c.reduce((s, v, j) => s + v * pc2[j], 0),
    ];
  });
}

function powerIteration(A: number[][], dim: number, maxIter = 200): number[] {
  let v = new Array(dim).fill(0).map(() => Math.random() - 0.5);
  let norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  v = v.map(x => x / (norm || 1));

  for (let iter = 0; iter < maxIter; iter++) {
    const Av = new Array(dim).fill(0);
    for (let i = 0; i < dim; i++) {
      for (let j = 0; j < dim; j++) Av[i] += A[i][j] * v[j];
    }
    norm = Math.sqrt(Av.reduce((s, x) => s + x * x, 0));
    if (norm < 1e-14) break;
    const vNew = Av.map(x => x / norm);
    // Check convergence
    const diff = vNew.reduce((s, x, i) => s + (x - v[i]) ** 2, 0);
    v = vNew;
    if (diff < 1e-12) break;
  }
  return v;
}

function dot2(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
