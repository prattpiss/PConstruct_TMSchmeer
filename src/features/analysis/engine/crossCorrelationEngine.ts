/* ============================================================
   CROSS-CORRELATION ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Time-lagged cross-correlation function (CCF) between two series.
   ============================================================ */

import type { CrossCorrelationResult } from '../components/CrossCorrelationPanel';

/**
 * Compute the cross-correlation function between two time series.
 * @param xValues  First time series
 * @param yValues  Second time series (same length)
 * @param xLabel   Name of first series
 * @param yLabel   Name of second series
 * @param maxLag   Maximum lag to compute (default: floor(n/4) or 40)
 */
export function computeCrossCorrelation(
  xValues: number[],
  yValues: number[],
  xLabel: string,
  yLabel: string,
  maxLag?: number,
): CrossCorrelationResult {
  const n = xValues.length;
  if (n < 10) {
    return emptyResult(xLabel, yLabel, n);
  }

  const effectiveMaxLag = maxLag ?? Math.min(Math.floor(n / 4), 40);

  // Means
  const xMean = mean(xValues);
  const yMean = mean(yValues);

  // Standard deviations
  const xStd = std(xValues, xMean);
  const yStd = std(yValues, yMean);

  if (xStd === 0 || yStd === 0) {
    return emptyResult(xLabel, yLabel, n);
  }

  // CCF: r_xy(k) = (1/n) * Σ (x_t - μ_x)(y_{t+k} - μ_y) / (σ_x · σ_y)
  const lags: number[] = [];
  const ccfValues: number[] = [];

  for (let k = -effectiveMaxLag; k <= effectiveMaxLag; k++) {
    let sum = 0;
    let count = 0;
    for (let t = 0; t < n; t++) {
      const tk = t + k;
      if (tk >= 0 && tk < n) {
        sum += (xValues[t] - xMean) * (yValues[tk] - yMean);
        count++;
      }
    }
    lags.push(k);
    ccfValues.push(count > 0 ? sum / (count * xStd * yStd) : 0);
  }

  // Confidence bound: ±1.96/√n
  const confBound = 1.96 / Math.sqrt(n);

  // Significant lags
  const significantLags = lags
    .map((lag, i) => ({ lag, ccf: ccfValues[i] }))
    .filter(({ ccf }) => Math.abs(ccf) > confBound)
    .sort((a, b) => Math.abs(b.ccf) - Math.abs(a.ccf));

  const generated_code = `# Cross-Correlation Function
import numpy as np
from statsmodels.tsa.stattools import ccf

x = np.array([${xLabel}])
y = np.array([${yLabel}])

# Compute CCF
cc = ccf(x, y, adjusted=False, fft=True)
max_lag = ${effectiveMaxLag}
lags = np.arange(-max_lag, max_lag + 1)

# Significance bound
conf = 1.96 / np.sqrt(len(x))
significant = [(k, cc[k]) for k in range(-max_lag, max_lag+1) if abs(cc[k]) > conf]`;

  return {
    seriesX: xLabel,
    seriesY: yLabel,
    n,
    maxLag: effectiveMaxLag,
    lags,
    ccfValues,
    confBound,
    significantLags,
    generated_code,
  };
}

// ── Helpers ─────────────────────────────────────────────────

function mean(arr: number[]): number {
  let s = 0; for (const v of arr) s += v; return s / arr.length;
}

function std(arr: number[], m: number): number {
  let s = 0; for (const v of arr) s += (v - m) ** 2;
  return Math.sqrt(s / arr.length);
}

function emptyResult(x: string, y: string, n: number): CrossCorrelationResult {
  return {
    seriesX: x, seriesY: y, n, maxLag: 0,
    lags: [], ccfValues: [], confBound: 0, significantLags: [],
    generated_code: '# Insufficient data for CCF',
  };
}
