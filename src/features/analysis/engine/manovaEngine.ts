/* ============================================================
   MANOVA ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   One-way multivariate analysis of variance (MANOVA).
   Computes Pillai, Wilks, Hotelling-Lawley, and Roy test
   statistics plus univariate ANOVA per DV.
   ============================================================ */

import type { ManovaResult } from '../components/ManovaPanel';

/**
 * Compute one-way MANOVA.
 * @param data        2D array [observation][variable]
 * @param groupLabels Group labels per observation
 * @param dvLabels    Dependent variable names
 * @param factorName  Name of the grouping factor
 */
export function computeManova(
  data: number[][],
  groupLabels: string[],
  dvLabels: string[],
  factorName: string,
): ManovaResult {
  const n = data.length;
  const p = dvLabels.length; // number of DVs
  const uniqueGroups = [...new Set(groupLabels)];
  const g = uniqueGroups.length;

  // Build group map
  const groupData: Record<string, number[][]> = {};
  for (const grp of uniqueGroups) groupData[grp] = [];
  for (let i = 0; i < n; i++) {
    groupData[groupLabels[i]].push(data[i]);
  }

  // Grand mean
  const grandMean = new Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) grandMean[j] += data[i][j];
  }
  for (let j = 0; j < p; j++) grandMean[j] /= n;

  // Group means
  const groupMeansMap: Record<string, number[]> = {};
  const groupSDs: Record<string, number[]> = {};
  for (const grp of uniqueGroups) {
    const gd = groupData[grp];
    const ng = gd.length;
    const gm = new Array(p).fill(0);
    for (let i = 0; i < ng; i++) {
      for (let j = 0; j < p; j++) gm[j] += gd[i][j];
    }
    for (let j = 0; j < p; j++) gm[j] /= ng;
    groupMeansMap[grp] = gm;

    const sd = new Array(p).fill(0);
    for (let i = 0; i < ng; i++) {
      for (let j = 0; j < p; j++) sd[j] += (gd[i][j] - gm[j]) ** 2;
    }
    for (let j = 0; j < p; j++) sd[j] = ng > 1 ? Math.sqrt(sd[j] / (ng - 1)) : 0;
    groupSDs[grp] = sd;
  }

  // Between-groups SSCP matrix B
  const B: number[][] = zeros(p);
  for (const grp of uniqueGroups) {
    const ng = groupData[grp].length;
    const gm = groupMeansMap[grp];
    for (let a = 0; a < p; a++) {
      for (let b = 0; b < p; b++) {
        B[a][b] += ng * (gm[a] - grandMean[a]) * (gm[b] - grandMean[b]);
      }
    }
  }

  // Within-groups SSCP matrix W
  const W: number[][] = zeros(p);
  for (const grp of uniqueGroups) {
    const gd = groupData[grp];
    const gm = groupMeansMap[grp];
    for (let i = 0; i < gd.length; i++) {
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) {
          W[a][b] += (gd[i][a] - gm[a]) * (gd[i][b] - gm[b]);
        }
      }
    }
  }

  // Eigenvalues of W^-1 B
  const Winv = invertMatrix(W);
  const eigenvalues = Winv ? eigenvaluesOfProduct(Winv, B, Math.min(p, g - 1)) : [];

  const dfE = n - g;       // error df

  // ── Multivariate test statistics ──────────────────────────
  // Pillai's Trace
  const pillai = eigenvalues.reduce((s, λ) => s + λ / (1 + λ), 0);
  // Wilks' Lambda
  const wilks = eigenvalues.reduce((s, λ) => s * (1 / (1 + λ)), 1);
  // Hotelling-Lawley Trace
  const hotelling = eigenvalues.reduce((s, λ) => s + λ, 0);
  // Roy's Largest Root
  const roy = eigenvalues.length > 0 ? Math.max(...eigenvalues) : 0;

  // Approximate F (using Rao's approximation for Wilks)
  const multivariateTests = [
    makeMultiTest('Pillai\'s Trace', pillai, p, g - 1, dfE, 'pillai'),
    makeMultiTest('Wilks\' Lambda', wilks, p, g - 1, dfE, 'wilks'),
    makeMultiTest('Hotelling-Lawley', hotelling, p, g - 1, dfE, 'hotelling'),
    makeMultiTest('Roy\'s Largest Root', roy, p, g - 1, dfE, 'roy'),
  ];

  // ── Univariate ANOVAs per DV ──────────────────────────────
  const univariateTests = dvLabels.map((dv, j) => {
    const ssBetween = B[j][j];
    const ssWithin = W[j][j];
    const dfBetween = g - 1;
    const dfWithin = n - g;
    const msBetween = ssBetween / dfBetween;
    const msWithin = dfWithin > 0 ? ssWithin / dfWithin : 0;
    const f = msWithin > 0 ? msBetween / msWithin : 0;
    const sig = fPValue(f, dfBetween, dfWithin);
    const etaSquared = (ssBetween + ssWithin) > 0 ? ssBetween / (ssBetween + ssWithin) : 0;
    return { dv, ssBetween, ssWithin, dfBetween, dfWithin, msBetween, msWithin, f, sig, etaSquared };
  });

  // ── Group means output ────────────────────────────────────
  const groupMeans = uniqueGroups.map(grp => ({
    group: grp,
    means: groupMeansMap[grp],
    sds: groupSDs[grp],
    n: groupData[grp].length,
  }));

  const generated_code = `# One-Way MANOVA
import pandas as pd
from statsmodels.multivariate.manova import MANOVA

# data: DataFrame with columns [${dvLabels.join(', ')}, ${factorName}]
formula = '${dvLabels.join(' + ')} ~ ${factorName}'
manova = MANOVA.from_formula(formula, data=data)
print(manova.mv_test())`;

  return {
    dvLabels,
    factor: factorName,
    groups: uniqueGroups,
    n,
    multivariateTests,
    univariateTests,
    groupMeans,
    generated_code,
  };
}

// ── Test statistic → approximate F ──────────────────────────

function makeMultiTest(
  name: string,
  value: number,
  p: number,
  dfH: number,
  dfE: number,
  type: string,
): ManovaResult['multivariateTests'][0] {
  let f = 0, hypDf = 0, errDf = 0;
  const s = Math.min(p, dfH);

  if (type === 'pillai') {
    hypDf = p * dfH;
    errDf = s * (dfE - p + s);
    f = errDf > 0 ? (value / s) / ((1 - value / s)) * (errDf / hypDf) : 0;
  } else if (type === 'wilks') {
    const r = dfE - (p - dfH + 1) / 2;
    const _u = (p * dfH - 2) / 4; // Rao's u parameter (reserved for extended approximation)
    void _u;
    const t2 = (p * dfH) <= 2 ? 1 : Math.sqrt((p * p * dfH * dfH - 4) / (p * p + dfH * dfH - 5));
    hypDf = p * dfH;
    errDf = Math.max(1, r * t2 - hypDf / 2 + 1);
    const L1t = value > 0 ? Math.pow(value, 1 / t2) : 0;
    f = errDf > 0 && L1t < 1 ? ((1 - L1t) / L1t) * (errDf / hypDf) : 0;
  } else if (type === 'hotelling') {
    hypDf = p * dfH;
    errDf = s * (dfE - p - 1) + 2;
    const _b = (dfE + dfH - p - 1) * (dfE - 1) / (dfE * (dfE - 2)); // correction factor (reserved)
    void _b;
    f = errDf > 0 ? (value / s) * ((errDf) / hypDf) : 0;
  } else { // roy
    hypDf = Math.max(p, dfH);
    errDf = dfE - hypDf + dfH;
    f = errDf > 0 ? value * errDf / hypDf : 0;
  }

  const sig = fPValue(Math.max(0, f), Math.max(1, Math.round(hypDf)), Math.max(1, Math.round(errDf)));
  const etaSquared = type === 'pillai' ? value / s :
    type === 'wilks' ? 1 - Math.pow(value, 1 / s) :
      type === 'roy' ? value / (1 + value) : value / (s + value);

  return { name, value, f, hypDf: Math.round(hypDf), errDf: Math.round(errDf), sig, etaSquared };
}

// ── Matrix helpers ──────────────────────────────────────────

function zeros(p: number): number[][] {
  return Array.from({ length: p }, () => new Array(p).fill(0));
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

function matMul(A: number[][], B: number[][]): number[][] {
  const m = A.length, n = B[0].length, p = B.length;
  const C: number[][] = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (let k = 0; k < p; k++) C[i][j] += A[i][k] * B[k][j];
  return C;
}

/**
 * Approximate eigenvalues via power iteration on product AB
 * Returns top `k` eigenvalues sorted descending.
 */
function eigenvaluesOfProduct(A: number[][], B: number[][], k: number): number[] {
  const n = A.length;
  const M = matMul(A, B);
  const eigenvalues: number[] = [];
  const deflated = M.map(row => [...row]);

  for (let iter = 0; iter < k; iter++) {
    // Power iteration
    let v = new Array(n).fill(0).map(() => Math.random());
    let eigenvalue = 0;
    for (let step = 0; step < 100; step++) {
      const Mv = deflated.map(row => row.reduce((s, val, j) => s + val * v[j], 0));
      const norm = Math.sqrt(Mv.reduce((s, x) => s + x * x, 0));
      if (norm < 1e-15) break;
      v = Mv.map(x => x / norm);
      eigenvalue = v.reduce((s, vi, i) => s + vi * deflated[i].reduce((ss, val, j) => ss + val * v[j], 0), 0);
    }
    eigenvalues.push(Math.max(0, eigenvalue));
    // Deflate
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        deflated[i][j] -= eigenvalue * v[i] * v[j];
      }
    }
  }

  return eigenvalues.sort((a, b) => b - a);
}

// ── F distribution p-value ──────────────────────────────────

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
  // Lanczos approximation (Numerical Recipes)
  const c = [76.18009172947146, -86.50532032941678, 24.01409824083091,
    -1.231739572450155, 1.208650973866179e-3, -5.395239384953e-6];
  let y = x, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const cj of c) ser += cj / ++y;
  return -tmp + Math.log(Math.sqrt(2 * Math.PI) * ser / x);
}
