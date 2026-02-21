/* ============================================================
   FREQUENCIES ENGINE
   ============================================================
   Pure computation — no React, no side effects.
   Computes frequency tables, percentiles, and basic counts.
   Mirrors SPSS: Analyze > Descriptive Statistics > Frequencies
   ============================================================ */

import * as ss from 'simple-statistics';

// ── Types ───────────────────────────────────────────────────

export interface FrequencyBin {
  /** Value (or bin label) */
  value: string;
  /** Raw numeric key */
  numericValue: number;
  /** Absolute frequency */
  frequency: number;
  /** Relative frequency (proportion) */
  percent: number;
  /** Valid percent (excluding missing) */
  validPercent: number;
  /** Cumulative valid percent */
  cumulativePercent: number;
}

export interface FrequencyResult {
  columnId: string;
  label: string;
  /** Total observations (incl. missing) */
  totalN: number;
  /** Valid observations */
  validN: number;
  /** Missing count */
  missing: number;
  /** Number of distinct values */
  distinctValues: number;
  /** Mean */
  mean: number;
  /** Median */
  median: number;
  /** Mode */
  mode: number;
  /** Std. Dev. */
  std: number;
  /** Minimum */
  min: number;
  /** Maximum */
  max: number;
  /** Percentiles */
  percentiles: {
    p5: number;
    p10: number;
    p25: number;
    p50: number;
    p75: number;
    p90: number;
    p95: number;
  };
  /** Frequency table rows (capped at maxBins for continuous data) */
  table: FrequencyBin[];
  /** Whether data was binned (continuous) or counted (discrete) */
  isBinned: boolean;
  /** Histogram data for charting */
  histogram: { x0: number; x1: number; count: number; frequency: number }[];
}

// ── Helpers ─────────────────────────────────────────────────

function clean(values: number[]): number[] {
  return values.filter((v) => !isNaN(v) && isFinite(v));
}

function computeMode(sorted: number[]): number {
  if (sorted.length === 0) return NaN;
  const counts = new Map<number, number>();
  for (const v of sorted) {
    const key = Math.round(v * 1e6) / 1e6;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let maxCount = 0;
  let modeVal = NaN;
  for (const [val, count] of counts) {
    if (count > maxCount) { maxCount = count; modeVal = val; }
  }
  return maxCount > 1 ? modeVal : NaN;
}

// ── Main Compute ────────────────────────────────────────────

export function computeFrequencies(
  columnId: string,
  label: string,
  rawValues: number[],
  maxDistinctBeforeBinning = 30,
): FrequencyResult {
  const valid = clean(rawValues);
  const sorted = [...valid].sort((a, b) => a - b);
  const n = sorted.length;
  const missing = rawValues.length - n;

  if (n === 0) {
    return {
      columnId, label, totalN: rawValues.length, validN: 0, missing,
      distinctValues: 0, mean: NaN, median: NaN, mode: NaN, std: NaN,
      min: NaN, max: NaN,
      percentiles: { p5: NaN, p10: NaN, p25: NaN, p50: NaN, p75: NaN, p90: NaN, p95: NaN },
      table: [], isBinned: false, histogram: [],
    };
  }

  const mean = ss.mean(sorted);
  const med = ss.median(sorted);
  const mode = computeMode(sorted);
  const std = n > 1 ? ss.sampleStandardDeviation(sorted) : 0;

  const percentiles = {
    p5: ss.quantile(sorted, 0.05),
    p10: ss.quantile(sorted, 0.10),
    p25: ss.quantile(sorted, 0.25),
    p50: ss.quantile(sorted, 0.50),
    p75: ss.quantile(sorted, 0.75),
    p90: ss.quantile(sorted, 0.90),
    p95: ss.quantile(sorted, 0.95),
  };

  // Count distinct values
  const distinctSet = new Set(sorted.map((v) => Math.round(v * 1e6) / 1e6));
  const distinctValues = distinctSet.size;

  // Decide: frequency table (discrete) or binned histogram (continuous)
  const isBinned = distinctValues > maxDistinctBeforeBinning;
  let table: FrequencyBin[];
  let histogram: { x0: number; x1: number; count: number; frequency: number }[];

  if (!isBinned) {
    // Discrete frequency table
    const counts = new Map<number, number>();
    for (const v of sorted) {
      const key = Math.round(v * 1e6) / 1e6;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const entries = [...counts.entries()].sort((a, b) => a[0] - b[0]);
    let cumPercent = 0;
    table = entries.map(([val, freq]) => {
      const pct = (freq / rawValues.length) * 100;
      const validPct = (freq / n) * 100;
      cumPercent += validPct;
      return {
        value: fmtNum(val),
        numericValue: val,
        frequency: freq,
        percent: +pct.toFixed(2),
        validPercent: +validPct.toFixed(2),
        cumulativePercent: +cumPercent.toFixed(2),
      };
    });

    // Also build histogram from distinct values
    histogram = entries.map(([val, freq]) => ({
      x0: val - 0.5,
      x1: val + 0.5,
      count: freq,
      frequency: freq / n,
    }));
  } else {
    // Continuous → bin into histogram
    const numBins = Math.max(1, Math.ceil(Math.sqrt(n)));
    const minVal = sorted[0];
    const maxVal = sorted[n - 1];
    const binWidth = (maxVal - minVal) / numBins || 1;

    const bins: { x0: number; x1: number; count: number }[] = [];
    for (let i = 0; i < numBins; i++) {
      bins.push({ x0: minVal + i * binWidth, x1: minVal + (i + 1) * binWidth, count: 0 });
    }
    for (const v of sorted) {
      let idx = Math.floor((v - minVal) / binWidth);
      if (idx >= numBins) idx = numBins - 1;
      bins[idx].count++;
    }

    let cumPercent = 0;
    table = bins.map((b) => {
      const pct = (b.count / rawValues.length) * 100;
      const validPct = (b.count / n) * 100;
      cumPercent += validPct;
      return {
        value: `${fmtNum(b.x0)} – ${fmtNum(b.x1)}`,
        numericValue: (b.x0 + b.x1) / 2,
        frequency: b.count,
        percent: +pct.toFixed(2),
        validPercent: +validPct.toFixed(2),
        cumulativePercent: +cumPercent.toFixed(2),
      };
    });

    histogram = bins.map((b) => ({ ...b, frequency: b.count / n }));
  }

  return {
    columnId, label, totalN: rawValues.length, validN: n, missing,
    distinctValues, mean, median: med, mode, std,
    min: sorted[0], max: sorted[n - 1],
    percentiles, table, isBinned, histogram,
  };
}

function fmtNum(v: number): string {
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
}

// ── Code Generation ─────────────────────────────────────────

export function generateFrequenciesCode(columnLabels: string[], datasetName: string): string {
  const cols = columnLabels.map((c) => `"${c}"`).join(', ');
  return `import pandas as pd
import matplotlib.pyplot as plt

df = pd.read_csv("${datasetName}.csv")
columns = [${cols}]

for col in columns:
    print(f"\\n=== Frequencies: {col} ===")
    data = df[col].dropna()
    
    # Frequency table
    freq = data.value_counts().sort_index()
    pct = (freq / len(df) * 100).round(2)
    valid_pct = (freq / len(data) * 100).round(2)
    cum_pct = valid_pct.cumsum()
    
    freq_table = pd.DataFrame({
        'Frequency': freq,
        'Percent': pct,
        'Valid Percent': valid_pct,
        'Cumulative Percent': cum_pct
    })
    print(freq_table)
    
    # Statistics
    print(f"\\nN Valid: {len(data)}, Missing: {len(df) - len(data)}")
    print(f"Mean: {data.mean():.4f}, Median: {data.median():.4f}")
    print(f"Std.Dev: {data.std():.4f}")
    
    # Histogram
    data.hist(bins='auto', edgecolor='black')
    plt.title(f'Histogram: {col}')
    plt.xlabel(col)
    plt.ylabel('Frequency')
    plt.show()
`;
}
