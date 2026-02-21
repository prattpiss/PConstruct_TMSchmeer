/* ============================================================
   FACTOR ANALYSIS ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Exploratory Factor Analysis (EFA) via Principal Axis
   Factoring with Varimax rotation.
   ============================================================ */

export interface FactorAnalysisResult {
  variables: string[];
  n: number;
  nFactors: number;
  eigenvalues: number[];          // initial eigenvalues
  rotatedLoadings: number[][];    // [variable][factor] after Varimax
  communalities: number[];        // communality per variable
  uniqueness: number[];           // 1 - communality
  varianceExplained: number[];    // % variance per rotated factor
  cumulativeVariance: number[];
  kmo: number;
  bartlettChi: number;
  bartlettDf: number;
  bartlettSig: number;
  generated_code?: string;
}

/**
 * Compute Exploratory Factor Analysis.
 * @param data      2D array [observation][variable]
 * @param labels    Variable labels
 * @param nFactors  Number of factors to extract (default: eigenvalue > 1 rule)
 */
export function computeFactorAnalysis(
  data: number[][],
  labels: string[],
  nFactors?: number,
): FactorAnalysisResult {
  const n = data.length;
  const p = labels.length;

  if (n < 5 || p < 2) {
    return emptyResult(labels, n);
  }

  // Standardize
  const means = new Array(p).fill(0);
  const stds = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) means[j] += data[i][j];
  for (let j = 0; j < p; j++) means[j] /= n;
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) stds[j] += (data[i][j] - means[j]) ** 2;
  for (let j = 0; j < p; j++) stds[j] = Math.sqrt(stds[j] / (n - 1)) || 1;

  const Z = data.map(row => row.map((v, j) => (v - means[j]) / stds[j]));

  // Correlation matrix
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

  // Initial eigenvalues
  const allEigen = eigenDecomposition(R, p);

  // Determine number of factors (Kaiser criterion: eigenvalue > 1)
  const k = nFactors ?? (allEigen.eigenvalues.filter(ev => ev > 1).length || 1);

  // Extract initial loadings (principal axis)
  const eigenvalues = allEigen.eigenvalues.slice(0, k);
  const eigenvectors = allEigen.eigenvectors.map(row => row.slice(0, k));

  // Unrotated loadings
  let loadings: number[][] = Array.from({ length: p }, (_, j) =>
    Array.from({ length: k }, (__, f) =>
      eigenvectors[j][f] * Math.sqrt(Math.max(0, eigenvalues[f]))
    )
  );

  // Varimax rotation
  loadings = varimaxRotation(loadings, k);

  // Communalities
  const communalities = loadings.map(row =>
    row.reduce((s, l) => s + l * l, 0)
  );
  const uniqueness = communalities.map(c => 1 - c);

  // Variance explained by rotated factors
  const totalVariance = p; // since correlation matrix, total variance = p
  const varianceExplained = Array.from({ length: k }, (_, f) => {
    let ss = 0;
    for (let j = 0; j < p; j++) ss += loadings[j][f] ** 2;
    return (ss / totalVariance) * 100;
  });
  const cumulativeVariance: number[] = [];
  let cum = 0;
  for (const ve of varianceExplained) {
    cum += ve;
    cumulativeVariance.push(cum);
  }

  // KMO
  const kmo = computeKMO(R, p);

  // Bartlett's test of sphericity
  const detR = determinant(R);
  const bartlettChi = -(n - 1 - (2 * p + 5) / 6) * Math.log(Math.max(1e-300, detR));
  const bartlettDf = p * (p - 1) / 2;
  const bartlettSig = chiSquarePValue(bartlettChi, bartlettDf);

  const generated_code = `# Exploratory Factor Analysis
from factor_analyzer import FactorAnalyzer

fa = FactorAnalyzer(n_factors=${k}, rotation='varimax')
fa.fit(data)  # data shape: (n, p)

print("Loadings:\\n", fa.loadings_)
print("Communalities:", fa.get_communalities())
print("Variance explained:", fa.get_factor_variance())`;

  return {
    variables: labels,
    n,
    nFactors: k,
    eigenvalues: allEigen.eigenvalues,
    rotatedLoadings: loadings,
    communalities,
    uniqueness,
    varianceExplained,
    cumulativeVariance,
    kmo,
    bartlettChi,
    bartlettDf,
    bartlettSig,
    generated_code,
  };
}

// ── Varimax rotation ────────────────────────────────────────

function varimaxRotation(L: number[][], k: number, maxIter: number = 100): number[][] {
  const p = L.length;
  const A = L.map(row => [...row]);

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (let i = 0; i < k - 1; i++) {
      for (let j = i + 1; j < k; j++) {
        // Rotation angle for pair (i, j)
        let u = 0, v = 0, a_val = 0, b_val = 0;
        for (let r = 0; r < p; r++) {
          const xi = A[r][i] * A[r][i] - A[r][j] * A[r][j];
          const yi = 2 * A[r][i] * A[r][j];
          u += xi;
          v += yi;
          a_val += xi * xi - yi * yi;
          b_val += 2 * xi * yi;
        }
        const num = 2 * (p * b_val - 2 * u * v);
        const den = p * a_val - (u * u - v * v);
        const angle = Math.atan2(num, den) / 4;

        if (Math.abs(angle) < 1e-10) continue;
        changed = true;

        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        for (let r = 0; r < p; r++) {
          const ai = A[r][i];
          const aj = A[r][j];
          A[r][i] = ai * cosA + aj * sinA;
          A[r][j] = -ai * sinA + aj * cosA;
        }
      }
    }
    if (!changed) break;
  }

  return A;
}

// ── KMO ─────────────────────────────────────────────────────

function computeKMO(R: number[][], p: number): number {
  const Rinv = invertMatrix(R);
  if (!Rinv) return 0;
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

function determinant(M: number[][]): number {
  const n = M.length;
  const A = M.map(row => [...row]);
  let det = 1;
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++)
      if (Math.abs(A[row][col]) > Math.abs(A[maxRow][col])) maxRow = row;
    if (maxRow !== col) { [A[col], A[maxRow]] = [A[maxRow], A[col]]; det *= -1; }
    if (Math.abs(A[col][col]) < 1e-12) return 0;
    det *= A[col][col];
    for (let row = col + 1; row < n; row++) {
      const f = A[row][col] / A[col][col];
      for (let j = col; j < n; j++) A[row][j] -= f * A[col][j];
    }
  }
  return det;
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

function emptyResult(labels: string[], n: number): FactorAnalysisResult {
  return {
    variables: labels, n, nFactors: 0,
    eigenvalues: [], rotatedLoadings: [], communalities: [],
    uniqueness: [], varianceExplained: [], cumulativeVariance: [],
    kmo: 0, bartlettChi: 0, bartlettDf: 0, bartlettSig: 1,
    generated_code: '# Insufficient data for Factor Analysis',
  };
}
