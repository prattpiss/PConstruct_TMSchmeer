/* ============================================================
   COVARIANCE MATRIX ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Computes the variance-covariance matrix (sample covariance).
   ============================================================ */

import type { CovarianceResult } from '../components/CovariancePanel';

/**
 * Compute sample covariance matrix.
 * @param data     2D array [observation][variable]
 * @param labels   Variable labels
 * @returns CovarianceResult
 */
export function computeCovarianceMatrix(
  data: number[][],
  labels: string[],
): CovarianceResult {
  const p = labels.length;
  const n = data.length;

  if (n < 2 || p === 0) {
    return { labels, matrix: [], n, generated_code: '# Insufficient data' };
  }

  // Column means
  const means = new Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      means[j] += data[i][j];
    }
  }
  for (let j = 0; j < p; j++) means[j] /= n;

  // Sample covariance matrix  Σ = (1/(n-1)) * Σ (x_i - μ)(x_j - μ)
  const matrix: number[][] = Array.from({ length: p }, () => new Array(p).fill(0));

  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) {
      const da = data[i][a] - means[a];
      for (let b = a; b < p; b++) {
        const db = data[i][b] - means[b];
        matrix[a][b] += da * db;
      }
    }
  }

  // Divide by (n-1) for sample covariance and mirror
  for (let a = 0; a < p; a++) {
    for (let b = a; b < p; b++) {
      matrix[a][b] /= (n - 1);
      matrix[b][a] = matrix[a][b];
    }
  }

  const generated_code = `# Covariance Matrix
import numpy as np
import pandas as pd

# data: DataFrame with columns [${labels.join(', ')}]
cov_matrix = data.cov()  # Sample covariance (ddof=1)
print(cov_matrix)

# Portfolio variance:
# w = np.array([...])  # weights
# port_var = w @ cov_matrix.values @ w`;

  return { labels, matrix, n, generated_code };
}
