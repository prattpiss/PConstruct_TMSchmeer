/* ============================================================
   DATA NORMALIZATION ENGINE
   ============================================================
   Pure functions for normalizing, aligning, transforming, and
   detecting scale levels of heterogeneous financial data.
   No React, no side effects.
   ============================================================ */

import type {
  ScaleLevel,
  FinancialDataType,
  Frequency,
} from '../../../domain/timeseries.types';

// ── Types ───────────────────────────────────────────────────

/** Result of auto-detecting a column's scale level */
export interface ScaleDetection {
  scaleLevel: ScaleLevel;
  dataType: FinancialDataType;
  confidence: number;         // 0–1
  reason: string;
}

/** Column metadata enriched with detection results */
export interface EnrichedColumnMeta {
  id: string;
  label: string;
  scaleLevel: ScaleLevel;
  dataType: FinancialDataType;
  unit?: string;
  decimals: number;
  detection: ScaleDetection;
}

/** Alignment result when merging multiple series */
export interface AlignedFrame {
  dates: string[];
  columns: Record<string, (number | null)[]>;
}

/** Data quality report for a numeric column */
export interface DataQualityReport {
  totalCount: number;
  validCount: number;
  missingCount: number;
  missingPct: number;
  zeroCount: number;
  negativeCount: number;
  infiniteCount: number;
  duplicateCount: number;
  outlierCount: number;
  outlierThreshold: number;
  quality: 'good' | 'acceptable' | 'poor';
}

// ── Scale Level Detection ───────────────────────────────────

/**
 * Auto-detect the scale level and financial data type of a column
 * based on its label and value characteristics.
 */
export function detectScale(
  label: string,
  values: number[],
): ScaleDetection {
  const clean = values.filter((v) => !isNaN(v) && isFinite(v));
  const low = label.toLowerCase().trim();

  // -- Nominal detection (categorical encoded as numbers) --
  const unique = new Set(clean);
  if (unique.size <= 5 && clean.length > 20) {
    return { scaleLevel: 'nominal', dataType: 'custom', confidence: 0.7, reason: 'Very few unique values relative to N' };
  }

  // -- Volume: always ratio --
  if (/volume|vol\b|shares|turnover/i.test(low)) {
    return { scaleLevel: 'ratio', dataType: 'volume', confidence: 0.95, reason: 'Volume field — count data with natural zero' };
  }

  // -- Returns / log returns: ratio with meaningful zero --
  if (/\breturn\b|log.?ret|pct.?change|change.?%|daily.?ret/i.test(low)) {
    return { scaleLevel: 'ratio', dataType: 'return', confidence: 0.95, reason: 'Return/change field — ratio with true zero' };
  }
  if (/\blog.?return\b/i.test(low)) {
    return { scaleLevel: 'ratio', dataType: 'log_return', confidence: 0.95, reason: 'Log return — ratio scale' };
  }

  // -- Volatility --
  if (/volatil|vol$|vix|iv\b|implied/i.test(low)) {
    return { scaleLevel: 'ratio', dataType: 'volatility', confidence: 0.9, reason: 'Volatility field — ratio scale' };
  }

  // -- Yield / spread --
  if (/yield|coupon|dividend.?rate/i.test(low)) {
    return { scaleLevel: 'ratio', dataType: 'yield', confidence: 0.9, reason: 'Yield field — ratio scale' };
  }
  if (/spread|basis|premium/i.test(low)) {
    return { scaleLevel: 'interval', dataType: 'spread', confidence: 0.85, reason: 'Spread — interval (differences between prices)' };
  }

  // -- Ratios (P/E, P/B, etc.) --
  if (/ratio|p[/_]e|p[/_]b|ev[/_]|debt[/_]|current.?ratio|quick.?ratio|roa|roe|margin/i.test(low)) {
    return { scaleLevel: 'ratio', dataType: 'ratio', confidence: 0.85, reason: 'Financial ratio — ratio scale' };
  }

  // -- Score --
  if (/score|rating|rank|grade|esg/i.test(low)) {
    return { scaleLevel: 'ordinal', dataType: 'score', confidence: 0.8, reason: 'Score/rating — ordinal scale' };
  }

  // -- Prices: ratio (natural zero, ratios meaningful) --
  if (/price|close|open|high|low|adj|bid|ask|last|strike|nav/i.test(low)) {
    return { scaleLevel: 'ratio', dataType: 'price', confidence: 0.9, reason: 'Price field — ratio scale, natural zero' };
  }

  // -- Factor --
  if (/factor|beta|alpha|sharpe|sortino|treynor|info.?ratio/i.test(low)) {
    return { scaleLevel: 'interval', dataType: 'factor', confidence: 0.85, reason: 'Factor/risk metric — interval scale' };
  }

  // -- Fallback: statistical heuristic --
  const allPositive = clean.every((v) => v >= 0);
  const allIntegers = clean.every((v) => Number.isInteger(v));

  if (allPositive && allIntegers && unique.size < clean.length * 0.1) {
    return { scaleLevel: 'ordinal', dataType: 'custom', confidence: 0.5, reason: 'Few unique positive integers — likely ordinal' };
  }

  if (allPositive) {
    return { scaleLevel: 'ratio', dataType: 'custom', confidence: 0.6, reason: 'All positive values — likely ratio scale' };
  }

  // Centered around zero often = interval
  const mean = clean.reduce((s, v) => s + v, 0) / clean.length;
  if (Math.abs(mean) < Math.abs(clean[0] || 1) * 0.1) {
    return { scaleLevel: 'interval', dataType: 'custom', confidence: 0.5, reason: 'Near-zero mean — likely interval (diffs/residuals)' };
  }

  return { scaleLevel: 'ratio', dataType: 'custom', confidence: 0.4, reason: 'Default assumption — ratio scale' };
}

// ── Allowed Statistical Methods per Scale Level ─────────────

const ALLOWED_METHODS: Record<ScaleLevel, Set<string>> = {
  nominal:  new Set(['mode', 'frequency', 'chi_squared', 'entropy']),
  ordinal:  new Set(['mode', 'frequency', 'chi_squared', 'entropy', 'median', 'percentile', 'iqr', 'rank_correlation', 'mann_whitney', 'kruskal_wallis']),
  interval: new Set(['mode', 'frequency', 'chi_squared', 'entropy', 'median', 'percentile', 'iqr', 'rank_correlation', 'mann_whitney', 'kruskal_wallis', 'mean', 'std', 'variance', 'skewness', 'kurtosis', 'correlation', 't_test', 'anova', 'regression']),
  ratio:    new Set(['mode', 'frequency', 'chi_squared', 'entropy', 'median', 'percentile', 'iqr', 'rank_correlation', 'mann_whitney', 'kruskal_wallis', 'mean', 'std', 'variance', 'skewness', 'kurtosis', 'correlation', 't_test', 'anova', 'regression', 'cv', 'geometric_mean', 'log_transform']),
};

/** Check if a statistical method is valid for a given scale level */
export function isMethodAllowed(scaleLevel: ScaleLevel, method: string): boolean {
  return ALLOWED_METHODS[scaleLevel]?.has(method) ?? false;
}

/** Get all allowed methods for a scale level */
export function getAllowedMethods(scaleLevel: ScaleLevel): string[] {
  return Array.from(ALLOWED_METHODS[scaleLevel] ?? []);
}

// ── Normalization / Transform Functions ─────────────────────

/** Strip commas, %, currency signs, and parse to number */
export function parseFinancialValue(val: unknown): number {
  if (val === null || val === undefined || val === '' || val === '-' || val === 'N/A' || val === 'None') return NaN;
  if (typeof val === 'number') return isFinite(val) ? val : NaN;
  const s = String(val)
    .replace(/[$€£¥₹,]/g, '')
    .replace(/\s/g, '')
    .replace(/%$/, '')
    .replace(/[()]/g, (m) => (m === '(' ? '-' : ''));  // (123) → -123
  if (s === '' || s === '-') return NaN;
  const n = Number(s);
  return isFinite(n) ? n : NaN;
}

/** Normalize various date strings to YYYY-MM-DD */
export function normalizeDate(raw: string): string {
  if (!raw) return '';
  // Already ISO
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  // "Jan 27, 2026", "27 Jan 2026", etc.
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return raw;
}

/** Min-max normalization to [0, 1] */
export function minMaxScale(values: number[]): number[] {
  const clean = values.filter((v) => !isNaN(v) && isFinite(v));
  if (clean.length === 0) return values.map(() => NaN);
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const range = max - min;
  if (range === 0) return values.map((v) => (isNaN(v) ? NaN : 0.5));
  return values.map((v) => (isNaN(v) ? NaN : (v - min) / range));
}

/** Z-score standardization (mean=0, std=1) */
export function zScore(values: number[]): number[] {
  const clean = values.filter((v) => !isNaN(v) && isFinite(v));
  if (clean.length < 2) return values.map(() => NaN);
  const mean = clean.reduce((s, v) => s + v, 0) / clean.length;
  const variance = clean.reduce((s, v) => s + (v - mean) ** 2, 0) / (clean.length - 1);
  const std = Math.sqrt(variance);
  if (std === 0) return values.map((v) => (isNaN(v) ? NaN : 0));
  return values.map((v) => (isNaN(v) ? NaN : (v - mean) / std));
}

/** Log transform (natural log), handles negatives with NaN */
export function logTransform(values: number[]): number[] {
  return values.map((v) => (v > 0 ? Math.log(v) : NaN));
}

/** Compute simple returns from a price series */
export function computeReturns(prices: number[]): number[] {
  const result: number[] = [NaN];
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1];
    const curr = prices[i];
    result.push(!isNaN(prev) && !isNaN(curr) && prev !== 0 ? (curr - prev) / prev : NaN);
  }
  return result;
}

/** Compute log returns from a price series */
export function computeLogReturns(prices: number[]): number[] {
  const result: number[] = [NaN];
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1];
    const curr = prices[i];
    result.push(!isNaN(prev) && !isNaN(curr) && prev > 0 && curr > 0
      ? Math.log(curr / prev)
      : NaN);
  }
  return result;
}

/** Compute rolling window values (SMA, rolling std, etc.) */
export function rollingWindow(values: number[], window: number, fn: (chunk: number[]) => number): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    if (i < window - 1) {
      result.push(NaN);
    } else {
      const chunk = values.slice(i - window + 1, i + 1).filter((v) => !isNaN(v));
      result.push(chunk.length === window ? fn(chunk) : NaN);
    }
  }
  return result;
}

/** Simple moving average */
export function sma(values: number[], window: number): number[] {
  return rollingWindow(values, window, (c) => c.reduce((s, v) => s + v, 0) / c.length);
}

/** Rolling standard deviation */
export function rollingStd(values: number[], window: number): number[] {
  return rollingWindow(values, window, (c) => {
    const mean = c.reduce((s, v) => s + v, 0) / c.length;
    return Math.sqrt(c.reduce((s, v) => s + (v - mean) ** 2, 0) / (c.length - 1));
  });
}

/** Pct rank: returns where each value stands in the sample (0–1) */
export function percentRank(values: number[]): number[] {
  const sorted = values.filter((v) => !isNaN(v)).sort((a, b) => a - b);
  if (sorted.length === 0) return values.map(() => NaN);
  return values.map((v) => {
    if (isNaN(v)) return NaN;
    const below = sorted.filter((s) => s < v).length;
    return below / (sorted.length - 1);
  });
}

// ── Data Quality ────────────────────────────────────────────

/** Assess data quality for a numeric column */
export function assessDataQuality(values: number[]): DataQualityReport {
  const n = values.length;
  const valid = values.filter((v) => !isNaN(v) && isFinite(v));
  const missing = n - valid.length;
  const zeros = valid.filter((v) => v === 0).length;
  const negatives = valid.filter((v) => v < 0).length;
  const infinites = values.filter((v) => !isFinite(v) && !isNaN(v)).length;

  // Duplicate dates would be detected elsewhere; here count dupe values
  const seen = new Set<number>();
  let dupes = 0;
  for (const v of valid) {
    if (seen.has(v)) dupes++;
    seen.add(v);
  }

  // Outliers via IQR method
  const sorted = [...valid].sort((a, b) => a - b);
  let outlierCount = 0;
  let threshold = 0;
  if (sorted.length >= 4) {
    const q1 = sorted[Math.floor(sorted.length * 0.25)];
    const q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    threshold = 1.5 * iqr;
    const low = q1 - threshold;
    const high = q3 + threshold;
    outlierCount = sorted.filter((v) => v < low || v > high).length;
  }

  const missingPct = n > 0 ? missing / n : 0;
  const quality: 'good' | 'acceptable' | 'poor' =
    missingPct > 0.3 || outlierCount > n * 0.15 ? 'poor' :
    missingPct > 0.1 || outlierCount > n * 0.05 ? 'acceptable' : 'good';

  return {
    totalCount: n,
    validCount: valid.length,
    missingCount: missing,
    missingPct,
    zeroCount: zeros,
    negativeCount: negatives,
    infiniteCount: infinites,
    duplicateCount: dupes,
    outlierCount,
    outlierThreshold: threshold,
    quality,
  };
}

// ── Date / Time Series Alignment ────────────────────────────

/** Detect the frequency of a date series */
export function detectFrequency(dates: string[]): Frequency {
  if (dates.length < 2) return 'daily';
  const sorted = [...dates].sort();
  const diffs: number[] = [];
  for (let i = 1; i < Math.min(sorted.length, 30); i++) {
    const d1 = new Date(sorted[i - 1]).getTime();
    const d2 = new Date(sorted[i]).getTime();
    if (!isNaN(d1) && !isNaN(d2)) {
      diffs.push(Math.abs(d2 - d1));
    }
  }
  if (diffs.length === 0) return 'daily';
  const medianDiff = diffs.sort((a, b) => a - b)[Math.floor(diffs.length / 2)];
  const days = medianDiff / (1000 * 60 * 60 * 24);

  if (days <= 1.5) return 'daily';
  if (days <= 8) return 'weekly';
  if (days <= 35) return 'monthly';
  if (days <= 100) return 'quarterly';
  return 'annual';
}

/**
 * Align multiple date-indexed columns to a common date grid.
 * Missing values get null. Sorted ascending by date.
 */
export function alignByDate(
  series: Array<{ dates: string[]; columnId: string; values: number[] }>,
  policy: 'inner' | 'outer' = 'inner',
): AlignedFrame {
  // Collect all unique dates
  const dateSets = series.map((s) => new Set(s.dates));

  let allDates: Set<string>;
  if (policy === 'inner') {
    // Intersection
    allDates = dateSets.reduce((acc, ds) => {
      const result = new Set<string>();
      for (const d of acc) {
        if (ds.has(d)) result.add(d);
      }
      return result;
    });
  } else {
    // Union
    allDates = new Set<string>();
    for (const ds of dateSets) {
      for (const d of ds) allDates.add(d);
    }
  }

  const sortedDates = [...allDates].sort();
  const columns: Record<string, (number | null)[]> = {};

  for (const s of series) {
    const dateMap = new Map<string, number>();
    for (let i = 0; i < s.dates.length; i++) {
      dateMap.set(s.dates[i], s.values[i]);
    }
    columns[s.columnId] = sortedDates.map((d) => {
      const v = dateMap.get(d);
      return v !== undefined && !isNaN(v) ? v : null;
    });
  }

  return { dates: sortedDates, columns };
}

/** Forward-fill null values */
export function forwardFill(values: (number | null)[]): (number | null)[] {
  const result = [...values];
  for (let i = 1; i < result.length; i++) {
    if (result[i] === null) result[i] = result[i - 1];
  }
  return result;
}

/** Backward-fill null values */
export function backwardFill(values: (number | null)[]): (number | null)[] {
  const result = [...values];
  for (let i = result.length - 2; i >= 0; i--) {
    if (result[i] === null) result[i] = result[i + 1];
  }
  return result;
}

/** Linear interpolation for null values */
export function interpolateLinear(values: (number | null)[]): (number | null)[] {
  const result = [...values];
  for (let i = 0; i < result.length; i++) {
    if (result[i] !== null) continue;
    // Find prev and next non-null
    let prevIdx = i - 1;
    while (prevIdx >= 0 && result[prevIdx] === null) prevIdx--;
    let nextIdx = i + 1;
    while (nextIdx < result.length && result[nextIdx] === null) nextIdx++;
    if (prevIdx >= 0 && nextIdx < result.length && result[prevIdx] !== null && result[nextIdx] !== null) {
      const pv = result[prevIdx]!;
      const nv = result[nextIdx]!;
      const frac = (i - prevIdx) / (nextIdx - prevIdx);
      result[i] = pv + frac * (nv - pv);
    }
  }
  return result;
}

/** Resample a daily series to a lower frequency (weekly, monthly) */
export function resample(
  dates: string[],
  values: number[],
  targetFreq: 'weekly' | 'monthly' | 'quarterly' | 'annual',
  aggregation: 'last' | 'mean' | 'sum' = 'last',
): { dates: string[]; values: number[] } {
  if (dates.length === 0) return { dates: [], values: [] };

  const bucketKey = (d: string): string => {
    switch (targetFreq) {
      case 'weekly': {
        const dt = new Date(d);
        const day = dt.getDay();
        const mon = new Date(dt);
        mon.setDate(mon.getDate() - ((day + 6) % 7));
        return mon.toISOString().slice(0, 10);
      }
      case 'monthly': return d.slice(0, 7);
      case 'quarterly': {
        const m = parseInt(d.slice(5, 7), 10);
        const q = Math.ceil(m / 3);
        return `${d.slice(0, 4)}-Q${q}`;
      }
      case 'annual': return d.slice(0, 4);
    }
  };

  const buckets = new Map<string, { date: string; vals: number[] }>();
  for (let i = 0; i < dates.length; i++) {
    const key = bucketKey(dates[i]);
    if (!buckets.has(key)) {
      buckets.set(key, { date: dates[i], vals: [] });
    }
    const bucket = buckets.get(key)!;
    bucket.date = dates[i]; // last date in bucket
    if (!isNaN(values[i])) bucket.vals.push(values[i]);
  }

  const outDates: string[] = [];
  const outValues: number[] = [];
  for (const [, bucket] of buckets) {
    outDates.push(bucket.date);
    if (bucket.vals.length === 0) {
      outValues.push(NaN);
    } else if (aggregation === 'last') {
      outValues.push(bucket.vals[bucket.vals.length - 1]);
    } else if (aggregation === 'sum') {
      outValues.push(bucket.vals.reduce((s, v) => s + v, 0));
    } else {
      outValues.push(bucket.vals.reduce((s, v) => s + v, 0) / bucket.vals.length);
    }
  }

  return { dates: outDates, values: outValues };
}
