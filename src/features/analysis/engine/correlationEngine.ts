/* ============================================================
   CORRELATION ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Computes bivariate correlation matrices:
     - Pearson product-moment
     - Spearman rank-order
     - Kendall tau-b
   Mirrors SPSS: Analyze > Correlate > Bivariate
   ============================================================ */

import * as ss from 'simple-statistics';
import { normalCDF, tPValue as tPValueDist } from './statDistributions';

// ── Types ───────────────────────────────────────────────────

export interface CorrelationEntry {
  /** Row variable label */
  rowLabel: string;
  /** Column variable label */
  colLabel: string;
  /** Correlation coefficient */
  r: number;
  /** p-value (two-tailed) */
  pValue: number;
  /** Number of valid pairs */
  n: number;
  /** Whether significant at 0.05 level */
  sig05: boolean;
  /** Whether significant at 0.01 level */
  sig01: boolean;
}

export interface CorrelationResult {
  /** Method used */
  method: 'pearson' | 'spearman' | 'kendall';
  /** Variable labels (in order) */
  labels: string[];
  /** Variable IDs (in order) */
  ids: string[];
  /** Number of variables */
  k: number;
  /** Correlation matrix (k × k) as flat entries */
  matrix: CorrelationEntry[][];
  /** Pairwise sample sizes */
  sampleSizes: number[][];
}

// ── Helpers ─────────────────────────────────────────────────

/** Get pairwise-complete indices for two arrays */
function pairwiseComplete(a: number[], b: number[]): { aClean: number[]; bClean: number[] } {
  const aClean: number[] = [];
  const bClean: number[] = [];
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (!isNaN(a[i]) && isFinite(a[i]) && !isNaN(b[i]) && isFinite(b[i])) {
      aClean.push(a[i]);
      bClean.push(b[i]);
    }
  }
  return { aClean, bClean };
}

/** Assign ranks (average rank for ties) */
function rank(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i }));
  indexed.sort((a, b) => a.v - b.v);

  const ranks = new Array<number>(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    // Find ties
    while (j < indexed.length && indexed[j].v === indexed[i].v) j++;
    // Average rank for ties
    const avgRank = (i + j + 1) / 2; // 1-based
    for (let k = i; k < j; k++) {
      ranks[indexed[k].i] = avgRank;
    }
    i = j;
  }
  return ranks;
}

/** Pearson correlation */
function pearsonR(a: number[], b: number[]): number {
  if (a.length < 2) return NaN;
  return ss.sampleCorrelation(a, b);
}

/** Spearman correlation (Pearson on ranks) */
function spearmanR(a: number[], b: number[]): number {
  if (a.length < 2) return NaN;
  const ranksA = rank(a);
  const ranksB = rank(b);
  return ss.sampleCorrelation(ranksA, ranksB);
}

/** Kendall tau-b */
function kendallTau(a: number[], b: number[]): number {
  const n = a.length;
  if (n < 2) return NaN;

  let concordant = 0;
  let discordant = 0;
  let tiedA = 0;
  let tiedB = 0;

  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const da = a[i] - a[j];
      const db = b[i] - b[j];
      if (da === 0 && db === 0) {
        tiedA++;
        tiedB++;
      } else if (da === 0) {
        tiedA++;
      } else if (db === 0) {
        tiedB++;
      } else if (da * db > 0) {
        concordant++;
      } else {
        discordant++;
      }
    }
  }

  const n0 = (n * (n - 1)) / 2;
  const denom = Math.sqrt((n0 - tiedA) * (n0 - tiedB));
  if (denom === 0) return 0;
  return (concordant - discordant) / denom;
}

/** Approximate p-value for Pearson r (two-tailed t-test) */
function pearsonPValue(r: number, n: number): number {
  if (n < 3 || isNaN(r)) return NaN;
  if (Math.abs(r) >= 1) return 0;
  const t = r * Math.sqrt((n - 2) / (1 - r * r));
  return tPValueDist(t, n - 2);
}

/** Approximate p-value for Spearman (same as Pearson for large n) */
function spearmanPValue(r: number, n: number): number {
  return pearsonPValue(r, n);
}

/** Approximate p-value for Kendall tau */
function kendallPValue(tau: number, n: number): number {
  if (n < 4 || isNaN(tau)) return NaN;
  const variance = (2 * (2 * n + 5)) / (9 * n * (n - 1));
  const z = tau / Math.sqrt(variance);
  return 2 * (1 - normalCDF(Math.abs(z)));
}

// ── Main Compute ────────────────────────────────────────────

export type CorrelationMethod = 'pearson' | 'spearman' | 'kendall';

export function computeCorrelation(
  ids: string[],
  labels: string[],
  valueArrays: number[][],
  method: CorrelationMethod = 'pearson',
): CorrelationResult {
  const k = labels.length;
  const matrix: CorrelationEntry[][] = [];
  const sampleSizes: number[][] = [];

  const corrFn = method === 'pearson' ? pearsonR : method === 'spearman' ? spearmanR : kendallTau;
  const pFn = method === 'pearson' ? pearsonPValue : method === 'spearman' ? spearmanPValue : kendallPValue;

  for (let i = 0; i < k; i++) {
    matrix[i] = [];
    sampleSizes[i] = [];
    for (let j = 0; j < k; j++) {
      if (i === j) {
        matrix[i][j] = {
          rowLabel: labels[i], colLabel: labels[j],
          r: 1, pValue: 0, n: valueArrays[i].filter((v) => !isNaN(v)).length,
          sig05: false, sig01: false,
        };
        sampleSizes[i][j] = matrix[i][j].n;
      } else {
        const { aClean, bClean } = pairwiseComplete(valueArrays[i], valueArrays[j]);
        const r = corrFn(aClean, bClean);
        const p = pFn(r, aClean.length);
        matrix[i][j] = {
          rowLabel: labels[i], colLabel: labels[j],
          r, pValue: p, n: aClean.length,
          sig05: p < 0.05,
          sig01: p < 0.01,
        };
        sampleSizes[i][j] = aClean.length;
      }
    }
  }

  return { method, labels, ids, k, matrix, sampleSizes };
}

// ── Code Generation ─────────────────────────────────────────

export function generateCorrelationCode(
  columnLabels: string[],
  datasetName: string,
  method: CorrelationMethod,
): string {
  const cols = columnLabels.map((c) => `"${c}"`).join(', ');
  const pyMethod = method === 'pearson' ? 'pearson' : method === 'spearman' ? 'spearman' : 'kendall';
  return `import pandas as pd
import numpy as np
from scipy import stats

df = pd.read_csv("${datasetName}.csv")
columns = [${cols}]

# Correlation matrix (${method})
corr_matrix = df[columns].corr(method='${pyMethod}')
print("Correlation Matrix:")
print(corr_matrix.round(4))

# Pairwise p-values
print("\\nP-values (two-tailed):")
n = len(columns)
for i in range(n):
    for j in range(i + 1, n):
        x = df[columns[i]].dropna()
        y = df[columns[j]].dropna()
        # Align on common indices
        mask = x.index.intersection(y.index)
        x, y = x[mask], y[mask]
        ${method === 'pearson' ? 'r, p = stats.pearsonr(x, y)' : method === 'spearman' ? 'r, p = stats.spearmanr(x, y)' : 'r, p = stats.kendalltau(x, y)'}
        sig = '**' if p < 0.01 else '*' if p < 0.05 else ''
        print(f"  {columns[i]} × {columns[j]}: r={r:.4f}, p={p:.4f} {sig}")
`;
}
