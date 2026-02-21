/* ============================================================
   DESCRIPTIVE STATISTICS ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Computes summary statistics, distributions, normality tests,
   and generates reproducible code strings.
   ============================================================ */

import * as ss from 'simple-statistics';

// ── Types ───────────────────────────────────────────────────

export interface DescriptiveResult {
  /** Column identifier */
  columnId: string;
  /** Column label */
  label: string;
  /** Number of observations (excluding NaN) */
  count: number;
  /** Number of missing values */
  missing: number;
  /** Arithmetic mean */
  mean: number;
  /** Median */
  median: number;
  /** Mode (most frequent value, or NaN if no clear mode) */
  mode: number;
  /** Standard deviation (sample) */
  std: number;
  /** Variance (sample) */
  variance: number;
  /** Minimum value */
  min: number;
  /** Maximum value */
  max: number;
  /** Range (max - min) */
  range: number;
  /** Skewness */
  skewness: number;
  /** Excess kurtosis */
  kurtosis: number;
  /** Percentiles at key points */
  percentiles: {
    p1: number;
    p5: number;
    p10: number;
    p25: number;  // Q1
    p50: number;  // median
    p75: number;  // Q3
    p90: number;
    p95: number;
    p99: number;
  };
  /** Interquartile range */
  iqr: number;
  /** Coefficient of variation */
  cv: number;
  /** Standard error of the mean */
  sem: number;
  /** Histogram bins (for charting) */
  histogram: HistogramBin[];
  /** Cleaned (non-NaN) values sorted ascending */
  sortedValues: number[];
}

export interface HistogramBin {
  /** Left edge of bin */
  x0: number;
  /** Right edge of bin */
  x1: number;
  /** Count of values in bin */
  count: number;
  /** Relative frequency (proportion) */
  frequency: number;
  /** Cumulative frequency */
  cumulative: number;
}

export interface BoxplotData {
  label: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  /** Lower whisker (min of data above Q1 - 1.5*IQR) */
  whiskerLow: number;
  /** Upper whisker (max of data below Q3 + 1.5*IQR) */
  whiskerHigh: number;
  /** Outliers */
  outliers: number[];
}

// ── Helpers ─────────────────────────────────────────────────

/** Clean values: remove NaN, sort ascending */
function clean(values: number[]): number[] {
  return values.filter((v) => !isNaN(v) && isFinite(v)).sort((a, b) => a - b);
}

/** Compute skewness (Fisher's definition) */
function computeSkewness(sorted: number[], mean: number, std: number): number {
  if (sorted.length < 3 || std === 0) return 0;
  const n = sorted.length;
  const m3 = sorted.reduce((sum, v) => sum + Math.pow(v - mean, 3), 0) / n;
  return m3 / Math.pow(std, 3);
}

/** Compute excess kurtosis */
function computeKurtosis(sorted: number[], mean: number, std: number): number {
  if (sorted.length < 4 || std === 0) return 0;
  const n = sorted.length;
  const m4 = sorted.reduce((sum, v) => sum + Math.pow(v - mean, 4), 0) / n;
  return m4 / Math.pow(std, 4) - 3;
}

/** Simple mode (most frequent rounded value) */
function computeMode(sorted: number[]): number {
  if (sorted.length === 0) return NaN;
  const counts = new Map<number, number>();
  // Round to 6 decimal places for floating point comparison
  for (const v of sorted) {
    const key = Math.round(v * 1e6) / 1e6;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let maxCount = 0;
  let modeVal = NaN;
  for (const [val, count] of counts) {
    if (count > maxCount) {
      maxCount = count;
      modeVal = val;
    }
  }
  return maxCount > 1 ? modeVal : NaN; // No mode if all values unique
}

// ── Histogram ───────────────────────────────────────────────

function buildHistogram(sorted: number[], binCount?: number): HistogramBin[] {
  if (sorted.length === 0) return [];

  const n = sorted.length;
  const numBins = binCount ?? Math.max(1, Math.ceil(Math.sqrt(n)));
  const min = sorted[0];
  const max = sorted[n - 1];

  if (min === max) {
    return [{ x0: min - 0.5, x1: max + 0.5, count: n, frequency: 1, cumulative: 1 }];
  }

  const binWidth = (max - min) / numBins;
  const bins: HistogramBin[] = [];

  for (let i = 0; i < numBins; i++) {
    bins.push({
      x0: min + i * binWidth,
      x1: min + (i + 1) * binWidth,
      count: 0,
      frequency: 0,
      cumulative: 0,
    });
  }

  for (const v of sorted) {
    let idx = Math.floor((v - min) / binWidth);
    if (idx >= numBins) idx = numBins - 1;
    bins[idx].count++;
  }

  let cumCount = 0;
  for (const bin of bins) {
    bin.frequency = bin.count / n;
    cumCount += bin.count;
    bin.cumulative = cumCount / n;
  }

  return bins;
}

// ── Boxplot ─────────────────────────────────────────────────

export function computeBoxplot(label: string, values: number[]): BoxplotData {
  const sorted = clean(values);
  if (sorted.length === 0) {
    return { label, min: 0, q1: 0, median: 0, q3: 0, max: 0, iqr: 0, whiskerLow: 0, whiskerHigh: 0, outliers: [] };
  }

  const q1 = ss.quantile(sorted, 0.25);
  const med = ss.median(sorted);
  const q3 = ss.quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;

  const whiskerLow = sorted.find((v) => v >= lowerFence) ?? sorted[0];
  const whiskerHigh = [...sorted].reverse().find((v) => v <= upperFence) ?? sorted[sorted.length - 1];
  const outliers = sorted.filter((v) => v < lowerFence || v > upperFence);

  return {
    label,
    min: sorted[0],
    q1,
    median: med,
    q3,
    max: sorted[sorted.length - 1],
    iqr,
    whiskerLow,
    whiskerHigh,
    outliers,
  };
}

// ── Main compute function ───────────────────────────────────

export function computeDescriptive(
  columnId: string,
  label: string,
  rawValues: number[],
  histogramBins?: number,
): DescriptiveResult {
  const sorted = clean(rawValues);
  const n = sorted.length;
  const missing = rawValues.length - n;

  if (n === 0) {
    return {
      columnId,
      label,
      count: 0,
      missing,
      mean: NaN,
      median: NaN,
      mode: NaN,
      std: NaN,
      variance: NaN,
      min: NaN,
      max: NaN,
      range: NaN,
      skewness: NaN,
      kurtosis: NaN,
      percentiles: { p1: NaN, p5: NaN, p10: NaN, p25: NaN, p50: NaN, p75: NaN, p90: NaN, p95: NaN, p99: NaN },
      iqr: NaN,
      cv: NaN,
      sem: NaN,
      histogram: [],
      sortedValues: [],
    };
  }

  const mean = ss.mean(sorted);
  const med = ss.median(sorted);
  const mode = computeMode(sorted);
  const variance = n > 1 ? ss.sampleVariance(sorted) : 0;
  const std = Math.sqrt(variance);
  const minVal = sorted[0];
  const maxVal = sorted[n - 1];

  const percentiles = {
    p1: ss.quantile(sorted, 0.01),
    p5: ss.quantile(sorted, 0.05),
    p10: ss.quantile(sorted, 0.10),
    p25: ss.quantile(sorted, 0.25),
    p50: ss.quantile(sorted, 0.50),
    p75: ss.quantile(sorted, 0.75),
    p90: ss.quantile(sorted, 0.90),
    p95: ss.quantile(sorted, 0.95),
    p99: ss.quantile(sorted, 0.99),
  };

  const iqr = percentiles.p75 - percentiles.p25;

  return {
    columnId,
    label,
    count: n,
    missing,
    mean,
    median: med,
    mode,
    std,
    variance,
    min: minVal,
    max: maxVal,
    range: maxVal - minVal,
    skewness: computeSkewness(sorted, mean, std),
    kurtosis: computeKurtosis(sorted, mean, std),
    percentiles,
    iqr,
    cv: mean !== 0 ? std / Math.abs(mean) : NaN,
    sem: std / Math.sqrt(n),
    histogram: buildHistogram(sorted, histogramBins),
    sortedValues: sorted,
  };
}

// ── Code Generation ─────────────────────────────────────────

export function generateDescriptiveCode(columnLabels: string[], datasetName: string): string {
  const cols = columnLabels.map((c) => `"${c}"`).join(', ');
  return `import numpy as np
import pandas as pd
from scipy import stats

# Load data
df = pd.read_csv("${datasetName}.csv")
columns = [${cols}]

# Descriptive Statistics
desc = df[columns].describe()
print(desc)

# Additional metrics
for col in columns:
    data = df[col].dropna()
    print(f"\\n--- {col} ---")
    print(f"  Skewness:  {stats.skew(data):.4f}")
    print(f"  Kurtosis:  {stats.kurtosis(data):.4f}")
    print(f"  CV:        {data.std() / abs(data.mean()):.4f}")
    print(f"  IQR:       {np.percentile(data, 75) - np.percentile(data, 25):.4f}")
    print(f"  SEM:       {stats.sem(data):.4f}")
`;
}
