/* ============================================================
   CANONICAL CORRELATION ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Canonical Correlation Analysis (CCA) between two sets of
   variables.
   ============================================================ */

import type { CanonicalCorrelationResult } from '../components/CanonicalCorrelationPanel';

/**
 * Compute Canonical Correlation Analysis.
 * @param set1Data   2D array [observation][variable] for set 1
 * @param set2Data   2D array [observation][variable] for set 2
 * @param set1Labels Variable names for set 1
 * @param set2Labels Variable names for set 2
 */
export function computeCanonicalCorrelation(
  set1Data: number[][],
  set2Data: number[][],
  set1Labels: string[],
  set2Labels: string[],
): CanonicalCorrelationResult {
  const n = set1Data.length;
  const p = set1Labels.length;
  const q = set2Labels.length;
  const d = Math.min(p, q); // number of canonical pairs

  if (n < p + q + 2) {
    return emptyResult(set1Labels, set2Labels, n);
  }

  // Center data
  const X = centerMatrix(set1Data, p);
  const Y = centerMatrix(set2Data, q);

  // Cross-product matrices
  const S11 = crossProd(X, X, n);
  const S22 = crossProd(Y, Y, n);
  const S12 = crossProd(X, Y, n);
  const S21 = crossProd(Y, X, n);

  // Canonical correlations via eigenvalues of S11^-1 S12 S22^-1 S21
  const S11inv = invertMatrix(S11);
  const S22inv = invertMatrix(S22);
  if (!S11inv || !S22inv) {
    return emptyResult(set1Labels, set2Labels, n);
  }

  const R = matMul(matMul(S11inv, S12), matMul(S22inv, S21));
  const { eigenvalues, eigenvectors } = eigenDecomposition(R, d);

  const canonicalCorrelations = eigenvalues.map(ev => Math.sqrt(Math.max(0, Math.min(1, ev))));

  // Set 1 weights (raw canonical coefficients)
  const set1Weights: number[][] = Array.from({ length: d }, (_, k) =>
    eigenvectors.map(row => row[k]).slice(0, p)
  );

  // Set 2 weights: from eigenvalues of S22^-1 S21 S11^-1 S12
  const R2 = matMul(matMul(S22inv, S21), matMul(S11inv, S12));
  const { eigenvectors: ev2 } = eigenDecomposition(R2, d);
  const set2Weights: number[][] = Array.from({ length: d }, (_, k) =>
    ev2.map(row => row[k]).slice(0, q)
  );

  // Wilks' Lambda for each successive pair
  const wilksLambdas: number[] = [];
  const fValues: number[] = [];
  const dfHyp: number[] = [];
  const dfErr: number[] = [];
  const sigValues: number[] = [];

  for (let i = 0; i < d; i++) {
    let lambda = 1;
    for (let j = i; j < d; j++) {
      lambda *= (1 - canonicalCorrelations[j] ** 2);
    }
    wilksLambdas.push(lambda);

    // Rao's F approximation
    const pi = p - i;
    const qi = q - i;
    const s2 = pi * pi * qi * qi <= 4 ? 1 : Math.sqrt((pi * pi * qi * qi - 4) / (pi * pi + qi * qi - 5));
    const df1 = pi * qi;
    const df2 = Math.max(1, (n - 1 - (p + q + 1) / 2) * s2 - df1 / 2 + 1);
    const L1s = lambda > 0 ? Math.pow(lambda, 1 / s2) : 0;
    const f = df2 > 0 && L1s < 1 ? ((1 - L1s) / L1s) * (df2 / df1) : 0;
    const sig = fPValue(f, df1, df2);

    fValues.push(f);
    dfHyp.push(df1);
    dfErr.push(Math.round(df2));
    sigValues.push(sig);
  }

  // Redundancy indices
  const redundancySet1 = canonicalCorrelations.map((rc, k) => {
    // Proportion of variance in Set 1 explained by canonical variate k
    const weights1 = set1Weights[k];
    const varExplained = weights1.reduce((s, w) => s + w * w, 0) / p;
    return varExplained * rc * rc;
  });

  const redundancySet2 = canonicalCorrelations.map((rc, k) => {
    const weights2 = set2Weights[k];
    const varExplained = weights2.reduce((s, w) => s + w * w, 0) / q;
    return varExplained * rc * rc;
  });

  const generated_code = `# Canonical Correlation Analysis
from sklearn.cross_decomposition import CCA

# X: Set 1 variables, Y: Set 2 variables
cca = CCA(n_components=${d})
X_c, Y_c = cca.fit_transform(X, Y)

# Canonical correlations
for i in range(${d}):
    r = np.corrcoef(X_c[:, i], Y_c[:, i])[0, 1]
    print(f"Rc{i+1} = {r:.4f}")`;

  return {
    set1Labels,
    set2Labels,
    n,
    canonicalCorrelations,
    eigenvalues,
    wilksLambdas,
    fValues,
    dfHyp,
    dfErr,
    sigValues,
    set1Weights,
    set2Weights,
    redundancySet1,
    redundancySet2,
    generated_code,
  };
}

// ── Helpers ─────────────────────────────────────────────────

function centerMatrix(data: number[][], p: number): number[][] {
  const n = data.length;
  const means = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) means[j] += data[i][j];
  for (let j = 0; j < p; j++) means[j] /= n;
  return data.map(row => row.map((v, j) => v - means[j]));
}

function crossProd(A: number[][], B: number[][], n: number): number[][] {
  const p = A[0].length, q = B[0].length;
  const C = Array.from({ length: p }, () => new Array(q).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      for (let b = 0; b < q; b++) {
        C[a][b] += A[i][a] * B[i][b];
      }
    }
  }
  // Divide by n-1
  for (let a = 0; a < p; a++) for (let b = 0; b < q; b++) C[a][b] /= (n - 1);
  return C;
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

    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        deflated[i][j] -= eigenvalue * v[i] * v[j];
  }

  return { eigenvalues, eigenvectors };
}

function fPValue(f: number, df1: number, df2: number): number {
  if (f <= 0 || df1 <= 0 || df2 <= 0) return 1;
  const x = df2 / (df2 + df1 * f);
  return regularizedBeta(x, df2 / 2, df1 / 2);
}

function regularizedBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const lnB = lnGamma(a) + lnGamma(b) - lnGamma(a + b);
  const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - lnB);
  if (x < (a + 1) / (a + b + 2)) return front * betaCF(x, a, b) / a;
  return 1 - front * betaCF(1 - x, b, a) / b;
}

function betaCF(x: number, a: number, b: number): number {
  let c = 1, d = 1 / Math.max(1e-30, 1 - (a + b) * x / (a + 1)), h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 / Math.max(1e-30, 1 + aa * d); c = Math.max(1e-30, 1 + aa / c); h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 / Math.max(1e-30, 1 + aa * d); c = Math.max(1e-30, 1 + aa / c); h *= d * c;
    if (Math.abs(d * c - 1) < 1e-15) break;
  }
  return h;
}

function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941678, 24.01409824083091,
    -1.231739572450155, 1.208650973866179e-3, -5.395239384953e-6];
  let y = x, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log(Math.sqrt(2 * Math.PI) * ser / x);
}

function emptyResult(s1: string[], s2: string[], n: number): CanonicalCorrelationResult {
  return {
    set1Labels: s1, set2Labels: s2, n,
    canonicalCorrelations: [], eigenvalues: [],
    wilksLambdas: [], fValues: [], dfHyp: [], dfErr: [], sigValues: [],
    set1Weights: [], set2Weights: [],
    redundancySet1: [], redundancySet2: [],
    generated_code: '# Insufficient data for CCA',
  };
}
