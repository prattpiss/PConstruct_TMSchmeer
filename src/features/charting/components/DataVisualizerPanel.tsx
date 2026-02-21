/* ============================================================
   DATA VISUALIZER PANEL
   ============================================================
   Interactive data visualization using:
     • lightweight-charts  — financial candlestick / line / area
     • recharts            — bar, scatter, pie, composed, etc.

   Data sources:
     1. Stock Data (uploaded) — symbols from catalog, 9 file types
     2. API Datasets (Alpha Vantage) — IndexedDB folders & datasets

   Flow:
     1. Pick source → browse tree → pick data item
     2. Auto-detect data shape (timeseries, single-value, tabular)
     3. Choose chart type (or auto-suggested)
     4. Render

   This is a *visualizer*, not an analysis tool.
   ============================================================ */

import {
  type FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAVDatasetStore } from '../../../stores/avDataset/avDatasetStore';
import { useStockDataStore } from '../../../stores/stockData/stockDataStore';
import type { AVDatasetEntry, AVDatasetFolder } from '../../../domain/avDataset.types';
import type { StockDataFiles, HistoricalRow } from '../../../domain/stockData.types';
import type { Time } from 'lightweight-charts';
import { fetchStockFile } from '../../financial-data/stockDataAdapter';
import * as storage from '../../../services/avStorage/avStorageService';

// ── Chart type registry ─────────────────────────────────────

export type ChartKind =
  | 'candlestick'
  | 'line'
  | 'area'
  | 'bar'
  | 'scatter'
  | 'pie'
  | 'composed'
  | 'table';

interface ChartOption {
  kind: ChartKind;
  label: string;
  icon: string;
  /** true = works with timeseries OHLCV */
  timeseries?: boolean;
  /** true = works with any numeric array */
  generic?: boolean;
}

const CHART_OPTIONS: ChartOption[] = [
  { kind: 'candlestick', label: 'Candlestick', icon: '┃', timeseries: true },
  { kind: 'line',        label: 'Line',        icon: '╱', timeseries: true, generic: true },
  { kind: 'area',        label: 'Area',        icon: '▦',  timeseries: true, generic: true },
  { kind: 'bar',         label: 'Bar',         icon: '▥',  generic: true },
  { kind: 'scatter',     label: 'Scatter',     icon: '⬡',  generic: true },
  { kind: 'pie',         label: 'Pie / Donut', icon: '◔',  generic: true },
  { kind: 'composed',    label: 'Composed',    icon: '▩',  timeseries: true, generic: true },
  { kind: 'table',       label: 'Data Table',  icon: '▤',  generic: true },
];

// ── Data shape detection ────────────────────────────────────

interface ParsedSeries {
  /** array of timeseries rows (Date + numeric cols) */
  rows: Record<string, string | number>[];
  /** Column keys (excluding date) */
  numericKeys: string[];
  /** Date key */
  dateKey: string | null;
  /** Is OHLCV? */
  isOHLCV: boolean;
}

/** Normalize various date string formats to yyyy-mm-dd for lightweight-charts */
function normalizeDate(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return dateStr;
}

/** Check whether ALL rows in a parsed series have valid yyyy-mm-dd date values suitable for lightweight-charts */
function isValidDateKey(parsed: ParsedSeries): boolean {
  if (!parsed.dateKey || parsed.rows.length === 0) return false;
  // ALL rows must normalize to valid yyyy-mm-dd — even one non-date value would crash lightweight-charts
  return parsed.rows.every((row) => {
    const val = String(row[parsed.dateKey!]);
    const normalized = normalizeDate(val);
    return /^\d{4}-\d{2}-\d{2}$/.test(normalized);
  });
}

/** Parse stock_data HistoricalRow[] into our standard format */
function parseHistoricalRows(rows: HistoricalRow[]): ParsedSeries | null {
  if (!rows || rows.length === 0) return null;
  const parsed = rows.map((r) => ({
    date: normalizeDate(r.date),
    open: parseFloat(String(r.open).replace(/,/g, '')) || 0,
    high: parseFloat(String(r.high).replace(/,/g, '')) || 0,
    low: parseFloat(String(r.low).replace(/,/g, '')) || 0,
    close: parseFloat(String(r.close).replace(/,/g, '')) || 0,
    adj_close: parseFloat(String(r.adj_close).replace(/,/g, '')) || 0,
    volume: parseFloat(String(r.volume).replace(/,/g, '')) || 0,
  }));
  // lightweight-charts requires ascending time order
  parsed.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return {
    rows: parsed,
    numericKeys: ['open', 'high', 'low', 'close', 'adj_close', 'volume'],
    dateKey: 'date',
    isOHLCV: true,
  };
}

/** Parse a human-readable value string ("3.75T", "26.92%", "54.7B") to a number */
function parseHumanValue(val: unknown): number | null {
  if (typeof val === 'number') return val;
  if (typeof val !== 'string') return null;
  const s = val.replace(/,/g, '').trim();
  if (s === '' || s === '-' || s === 'N/A' || s === '--') return null;
  // Handle suffixes: T, B, M, K
  const suffixMatch = s.match(/^(-?[\d.]+)\s*([TBMK%]?)$/i);
  if (suffixMatch) {
    const n = parseFloat(suffixMatch[1]);
    if (isNaN(n)) return null;
    const suffix = suffixMatch[2].toUpperCase();
    if (suffix === 'T') return n * 1e12;
    if (suffix === 'B') return n * 1e9;
    if (suffix === 'M') return n * 1e6;
    if (suffix === 'K') return n * 1e3;
    if (suffix === '%') return n;
    return n;
  }
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

/**
 * summary.json: { sections: { sectionKey: { name, data: { fieldKey: { label, value } } } } }
 * → single-row table with label as column name, parsed value
 */
function parseSummarySections(raw: Record<string, unknown>): ParsedSeries | null {
  const sections = raw.sections as Record<string, { name?: string; data?: Record<string, { label?: string; value?: unknown }> }> | undefined;
  if (!sections) return null;

  const row: Record<string, string | number> = {};
  const numericKeys: string[] = [];

  for (const sec of Object.values(sections)) {
    if (!sec.data) continue;
    for (const field of Object.values(sec.data)) {
      const label = field.label ?? '';
      const n = parseHumanValue(field.value);
      if (n !== null && label) {
        row[label] = n;
        numericKeys.push(label);
      }
    }
  }

  if (numericKeys.length < 2) return null;
  return { rows: [row], numericKeys, dateKey: null, isOHLCV: false };
}

/**
 * statistics.json: { sections: { key: { data: { field: { label, timeseries: { current, date1, ... } } } } } }
 * → multi-row table pivoted by date, each metric is a column
 */
function parseStatisticsTimeseries(raw: Record<string, unknown>): ParsedSeries | null {
  const sections = raw.sections as Record<string, { category?: string; data?: Record<string, { label?: string; timeseries?: Record<string, unknown>; value?: unknown }> }> | undefined;
  if (!sections) return null;

  // Collect all timeseries metrics
  type Metric = { label: string; values: Record<string, number> };
  const metrics: Metric[] = [];
  const dateSet = new Set<string>();

  // Also collect single-value fields
  const singleRow: Record<string, string | number> = {};
  const singleNumKeys: string[] = [];

  for (const sec of Object.values(sections)) {
    if (!sec.data) continue;
    for (const field of Object.values(sec.data)) {
      if (field.timeseries && typeof field.timeseries === 'object') {
        const ts = field.timeseries as Record<string, unknown>;
        const label = field.label ?? '';
        const vals: Record<string, number> = {};
        for (const [dk, dv] of Object.entries(ts)) {
          const n = parseHumanValue(dv);
          if (n !== null) {
            const dateLabel = dk === 'current' ? 'Current' : dk.replace(/_/g, '/');
            vals[dateLabel] = n;
            dateSet.add(dateLabel);
          }
        }
        if (Object.keys(vals).length > 0 && label) {
          metrics.push({ label, values: vals });
        }
      } else if (field.value !== undefined) {
        const label = field.label ?? '';
        const n = parseHumanValue(field.value);
        if (n !== null && label) {
          singleRow[label] = n;
          singleNumKeys.push(label);
        }
      }
    }
  }

  // Prefer timeseries view if available
  if (metrics.length > 0 && dateSet.size > 0) {
    const dates = Array.from(dateSet).sort();
    const numericKeys = metrics.map((m) => m.label);
    const rows = dates.map((d) => {
      const row: Record<string, string | number> = { period: d };
      metrics.forEach((m) => { row[m.label] = m.values[d] ?? 0; });
      return row;
    });
    return { rows, numericKeys, dateKey: 'period', isOHLCV: false };
  }

  // Fallback to single-value table
  if (singleNumKeys.length >= 2) {
    return { rows: [singleRow], numericKeys: singleNumKeys, dateKey: null, isOHLCV: false };
  }
  return null;
}

/**
 * financials.json: { data: [{ statements: { income/balance_sheet/cash_flow: { annual/quarterly: { dates, rows_flat } } } }] }
 * → rows pivoted by date period, each financial line item is a column
 */
function parseFinancials(raw: Record<string, unknown>): ParsedSeries | null {
  const dataArr = raw.data as Array<{ statements?: Record<string, Record<string, { dates?: string[]; rows_flat?: Array<{ label?: string; level?: number; periods?: Record<string, unknown> }> }>> }> | undefined;
  if (!dataArr || dataArr.length === 0) return null;

  const stmts = dataArr[0].statements;
  if (!stmts) return null;

  // Try each statement type in order
  for (const stmtType of ['income', 'balance_sheet', 'cash_flow']) {
    const stmt = stmts[stmtType];
    if (!stmt) continue;

    // Prefer annual, fallback to quarterly
    const view = stmt.annual ?? stmt.quarterly;
    if (!view?.dates || !view?.rows_flat) continue;

    const dates = view.dates.filter((d) => d !== 'TTM');
    if (dates.length === 0) continue;

    // Collect top-level rows only (level 0) to avoid duplicates
    const items = view.rows_flat.filter((r) => r.level === 0 && r.label && r.periods);
    if (items.length === 0) continue;

    const numericKeys = items.map((r) => r.label!);

    const rows = dates.map((d) => {
      const row: Record<string, string | number> = { period: d };
      items.forEach((item) => {
        const val = item.periods?.[d];
        const n = parseHumanValue(val);
        row[item.label!] = n ?? 0;
      });
      return row;
    });

    return { rows, numericKeys, dateKey: 'period', isOHLCV: false };
  }
  return null;
}

/**
 * analysis.json: { data: [{ sections: { sectionKey: { metricKey: { period: value } } } }] }
 * → rows pivot by period, each metric is a column
 */
function parseAnalysis(raw: Record<string, unknown>): ParsedSeries | null {
  const dataArr = raw.data as Array<{ sections?: Record<string, Record<string, Record<string, unknown>>> }> | undefined;
  if (!dataArr || dataArr.length === 0) return null;
  const sections = dataArr[0].sections;
  if (!sections) return null;

  // Collect all metrics across all sections
  type MetricData = { label: string; values: Record<string, number> };
  const metrics: MetricData[] = [];
  const periodSet = new Set<string>();

  for (const [secKey, secData] of Object.entries(sections)) {
    if (typeof secData !== 'object' || secData === null) continue;
    const secPrefix = secKey.replace(/_/g, ' ');
    for (const [metricKey, metricVal] of Object.entries(secData)) {
      if (typeof metricVal !== 'object' || metricVal === null) continue;
      const periodMap = metricVal as Record<string, unknown>;
      // Check if this looks like a period→value mapping (at least 2 entries, values are numbers)
      const entries = Object.entries(periodMap);
      if (entries.length < 2) continue;
      const numEntries = entries.filter(([, v]) => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v))));
      if (numEntries.length < 2) continue;

      const rawLabel = metricKey.replace(/_/g, ' ');
      // Prefix with section name to avoid duplicate keys across sections
      const label = `${secPrefix}: ${rawLabel}`;
      const vals: Record<string, number> = {};
      for (const [pk, pv] of entries) {
        const n = parseHumanValue(pv);
        if (n !== null) {
          vals[pk] = n;
          periodSet.add(pk);
        }
      }
      if (Object.keys(vals).length > 0) {
        metrics.push({ label, values: vals });
      }
    }
  }

  if (metrics.length === 0 || periodSet.size === 0) return null;

  const periods = Array.from(periodSet);
  const numericKeys = metrics.map((m) => m.label);
  const rows = periods.map((p) => {
    const row: Record<string, string | number> = { period: p };
    metrics.forEach((m) => { row[m.label] = m.values[p] ?? 0; });
    return row;
  });

  return { rows, numericKeys, dateKey: 'period', isOHLCV: false };
}

/** Try to extract tabular data from deeply nested stock data objects */
function parseStockData(raw: unknown, fileKey: string): ParsedSeries | null {
  if (!raw) return null;
  const obj = raw as Record<string, unknown>;

  // Historical: special structure with filters.history.rows
  if (fileKey === 'historical') {
    // Format 1: { data: [{ filters: { history: { rows } } }] }
    if (Array.isArray(obj.data)) {
      const first = obj.data[0] as Record<string, unknown> | undefined;
      const history = (first?.filters as Record<string, unknown>)?.history as
        | { rows: HistoricalRow[] }
        | undefined;
      if (history?.rows) return parseHistoricalRows(history.rows);
    }
    // Format 2: { filters: { history: { rows } } }
    const history = (obj.filters as Record<string, unknown>)?.history as
      | { rows: HistoricalRow[] }
      | undefined;
    if (history?.rows) return parseHistoricalRows(history.rows);
  }

  // Summary: sections → data → { label, value } pairs
  if (fileKey === 'summary') {
    const result = parseSummarySections(obj);
    if (result) return result;
  }

  // Statistics: sections with timeseries data
  if (fileKey === 'statistics') {
    const result = parseStatisticsTimeseries(obj);
    if (result) return result;
  }

  // Financials: data[0].statements.{type}.{view}.{dates, rows_flat}
  if (fileKey === 'financials') {
    const result = parseFinancials(obj);
    if (result) return result;
  }

  // Analyst Ratings: data[0].sections with metric→period mapping
  if (fileKey === 'analysis') {
    const result = parseAnalysis(obj);
    if (result) return result;
  }

  // Options: extract calls/puts tables
  if (fileKey === 'options') {
    const expDate = obj.expiration_date as Record<string, unknown> | undefined;
    if (expDate) {
      const calls = expDate.calls as Record<string, unknown>[] | undefined;
      const puts = expDate.puts as Record<string, unknown>[] | undefined;
      const contracts = [...(calls ?? []), ...(puts ?? [])];
      if (contracts.length > 0) {
        return parseGenericArray(contracts);
      }
    }
  }

  // Try generic approach: if it's an array
  if (Array.isArray(raw) && raw.length > 0) {
    return parseGenericArray(raw as Record<string, unknown>[]);
  }

  // Generic object fallback
  if (typeof raw === 'object' && raw !== null) {
    // Try direct children arrays
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object') {
        const result = parseGenericArray(val as Record<string, unknown>[]);
        if (result) return result;
      }
    }

    // Deep search for arrays inside nested objects
    const deepArrays = findArraysDeep(obj);
    if (deepArrays.length > 0) {
      const best = deepArrays.reduce((a, b) => (a.arr.length >= b.arr.length ? a : b));
      const result = parseGenericArray(best.arr);
      if (result) return result;
    }

    // Try structured parsing (summary-like or statistics-like) as final attempt
    const summaryResult = parseSummarySections(obj);
    if (summaryResult) return summaryResult;
    const statsResult = parseStatisticsTimeseries(obj);
    if (statsResult) return statsResult;
    const analysisResult = parseAnalysis(obj);
    if (analysisResult) return analysisResult;

    // Flatten entire nested object to key-value pairs → single-row table
    const flat = flattenToRow(obj);
    const flatNumKeys = Object.keys(flat).filter((k) => typeof flat[k] === 'number');
    if (flatNumKeys.length >= 2) {
      return { rows: [flat], numericKeys: flatNumKeys, dateKey: null, isOHLCV: false };
    }
  }

  return null;
}

/** Generic array → ParsedSeries */
function parseGenericArray(arr: Record<string, unknown>[]): ParsedSeries | null {
  if (arr.length === 0 || typeof arr[0] !== 'object') return null;
  const sample = arr[0];
  const keys = Object.keys(sample);
  const dateKey = keys.find((k) => /date|time|timestamp|fiscalDate|Ending/i.test(k)) ?? null;

  // Skip purely metadata string keys (e.g. reportedCurrency, symbol)
  const skipKeys = new Set<string>();
  keys.forEach((k) => {
    if (k === dateKey) return;
    // Check across multiple rows to determine if a key is always non-numeric
    const isAlwaysString = arr.slice(0, 5).every((item) => {
      const v = item[k];
      if (v === null || v === undefined || v === 'None') return true;
      if (typeof v === 'number') return false;
      if (typeof v === 'string') return isNaN(Number(v));
      return true;
    });
    if (isAlwaysString) skipKeys.add(k);
  });

  const numericKeys = keys.filter(
    (k) => k !== dateKey && !skipKeys.has(k) && typeof sample[k] === 'number',
  );
  if (numericKeys.length === 0) {
    // Try to parse string numbers (AV returns all values as strings)
    const parsed = keys.filter(
      (k) => k !== dateKey && !skipKeys.has(k) && typeof sample[k] === 'string' && !isNaN(Number(sample[k])) && (sample[k] as string).trim() !== '' && sample[k] !== 'None',
    );
    if (parsed.length === 0) return null;
    const rows = arr.map((item) => {
      const row: Record<string, string | number> = {};
      keys.forEach((k) => {
        if (k === dateKey) row[k] = normalizeDate(String(item[k] ?? ''));
        else if (parsed.includes(k)) {
          const v = item[k];
          row[k] = (v === 'None' || v === null || v === undefined) ? 0 : (parseFloat(v as string) || 0);
        }
        else row[k] = String(item[k] ?? '');
      });
      return row;
    });
    const isOHLCV = parsed.some((k) => /open/i.test(k)) && parsed.some((k) => /close/i.test(k));
    return { rows, numericKeys: parsed, dateKey, isOHLCV };
  }
  const rows = arr.map((item) => {
    const row: Record<string, string | number> = {};
    keys.forEach((k) => {
      if (k === dateKey) row[k] = normalizeDate(String(item[k] ?? ''));
      else row[k] = (typeof item[k] === 'number' ? item[k] : String(item[k] ?? '')) as string | number;
    });
    return row;
  });
  const isOHLCV = numericKeys.some((k) => /open/i.test(k)) &&
                  numericKeys.some((k) => /close/i.test(k));
  return { rows, numericKeys, dateKey, isOHLCV };
}

function parseTimeseriesData(raw: unknown): ParsedSeries | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  // Alpha Vantage timeseries pattern: look for key containing "Time Series"
  const tsKey = Object.keys(obj).find(
    (k) => k.includes('Time Series') || k.includes('Monthly') || k.includes('Weekly'),
  );
  if (tsKey && typeof obj[tsKey] === 'object' && obj[tsKey] !== null) {
    const tsObj = obj[tsKey] as Record<string, Record<string, string>>;
    const dates = Object.keys(tsObj).sort();
    if (dates.length === 0) return null;

    const sampleRow = tsObj[dates[0]];
    const rawKeys = Object.keys(sampleRow);

    // Normalize keys: "1. open" → "open"
    const normalizeKey = (k: string) => k.replace(/^\d+\.\s*/, '').toLowerCase();

    const numericKeys = rawKeys.map(normalizeKey);
    const rows = dates.map((d) => {
      const row: Record<string, string | number> = { date: d };
      rawKeys.forEach((rk) => {
        row[normalizeKey(rk)] = parseFloat(tsObj[d][rk]) || 0;
      });
      return row;
    });

    const isOHLCV = numericKeys.some((k) => k === 'open') &&
                    numericKeys.some((k) => k === 'close');

    return { rows, numericKeys, dateKey: 'date', isOHLCV };
  }

  // AV Fundamentals pattern: { annualReports: [...], quarterlyReports: [...] }
  // Also handles: { annualEarnings: [...], quarterlyEarnings: [...] }
  const reportKey = Object.keys(obj).find(
    (k) => /^(annual|quarterly)(Reports|Earnings)/i.test(k) && Array.isArray(obj[k]),
  );
  if (reportKey) {
    const reports = obj[reportKey] as Record<string, unknown>[];
    if (reports.length > 0) {
      const result = parseGenericArray(reports);
      if (result) {
        // Sort by date ascending
        if (result.dateKey) {
          result.rows.sort((a, b) => {
            const da = String(a[result.dateKey!]);
            const db = String(b[result.dateKey!]);
            return da < db ? -1 : da > db ? 1 : 0;
          });
        }
        return result;
      }
    }
  }

  // Generic array pattern
  if (Array.isArray(raw) && raw.length > 0 && typeof raw[0] === 'object') {
    return parseGenericArray(raw as Record<string, unknown>[]);
  }

  // Structured section data (similar to analysis.json format)
  const analysisResult = parseAnalysis(obj);
  if (analysisResult) return analysisResult;

  // Summary-like sections
  const summaryResult = parseSummarySections(obj);
  if (summaryResult) return summaryResult;

  // Deep search for arrays
  const deepArrays = findArraysDeep(obj);
  if (deepArrays.length > 0) {
    const best = deepArrays.reduce((a, b) => (a.arr.length >= b.arr.length ? a : b));
    const result = parseGenericArray(best.arr);
    if (result) return result;
  }

  // Flatten to single row
  const flat = flattenToRow(obj as Record<string, unknown>);
  const flatNumKeys = Object.keys(flat).filter((k) => typeof flat[k] === 'number');
  if (flatNumKeys.length >= 2) {
    return { rows: [flat], numericKeys: flatNumKeys, dateKey: null, isOHLCV: false };
  }

  return null;
}

// ── Deep extraction helpers ─────────────────────────────────

/** Walk an object tree and collect all arrays of objects */
function findArraysDeep(
  obj: unknown,
  maxDepth = 6,
): { path: string; arr: Record<string, unknown>[] }[] {
  const results: { path: string; arr: Record<string, unknown>[] }[] = [];
  function walk(node: unknown, path: string, depth: number) {
    if (depth > maxDepth) return;
    if (Array.isArray(node) && node.length > 0 && typeof node[0] === 'object' && node[0] !== null) {
      results.push({ path, arr: node as Record<string, unknown>[] });
    }
    if (typeof node === 'object' && node !== null && !Array.isArray(node)) {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        walk(v, path ? `${path}.${k}` : k, depth + 1);
      }
    }
  }
  walk(obj, '', 0);
  return results;
}

/** Flatten a nested object into a single row of key-value pairs */
function flattenToRow(
  obj: Record<string, unknown>,
  prefix = '',
): Record<string, string | number> {
  const result: Record<string, string | number> = {};
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val === null || val === undefined) continue;
    if (typeof val === 'number') {
      result[fullKey] = val;
    } else if (typeof val === 'string') {
      const n = Number(val);
      if (!isNaN(n) && val.trim() !== '') result[fullKey] = n;
      else result[fullKey] = val;
    } else if (typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(result, flattenToRow(val as Record<string, unknown>, fullKey));
    }
  }
  return result;
}

// ── Types ───────────────────────────────────────────────────

type DataSource = 'stock-data' | 'api-datasets';

const STOCK_FILE_LABELS: Record<keyof StockDataFiles, string> = {
  metadata: 'Metadata',
  summary: 'Summary',
  profile: 'Company Profile',
  statistics: 'Statistics',
  financials: 'Financials',
  holders: 'Holders',
  analysis: 'Analyst Ratings',
  historical: 'Historical Prices',
  options: 'Options Chain',
};

// ── Component ───────────────────────────────────────────────

export const DataVisualizerPanel: FC = () => {
  // AV Datasets
  const avDatasets = useAVDatasetStore((s) => s.datasets);
  const avFolders = useAVDatasetStore((s) => s.folders);
  const avLoaded = useAVDatasetStore((s) => s.loaded);
  const loadDatasets = useAVDatasetStore((s) => s.loadDatasets);

  // Stock Data
  const catalog = useStockDataStore((s) => s.catalog);
  const catalogLoading = useStockDataStore((s) => s.catalogLoading);
  const loadCatalog = useStockDataStore((s) => s.loadCatalog);

  useEffect(() => {
    if (!avLoaded) loadDatasets();
    if (catalog.length === 0 && !catalogLoading) loadCatalog();
  }, [avLoaded, loadDatasets, catalog.length, catalogLoading, loadCatalog]);

  // ── State ───────────────────────────────────────────
  const [activeSource, setActiveSource] = useState<DataSource>('stock-data');
  const [chartKind, setChartKind] = useState<ChartKind>('line');
  const [parsed, setParsed] = useState<ParsedSeries | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [xAxisKey, setXAxisKey] = useState<string | null>(null);
  const [dataLabel, setDataLabel] = useState<string>('');

  // Stock Data state
  const [expandedSymbols, setExpandedSymbols] = useState<Set<string>>(new Set());
  const [stockLoading, setStockLoading] = useState(false);

  // AV Dataset state
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['__root__']));
  const [expandedDatasets, setExpandedDatasets] = useState<Set<string>>(new Set());
  const [avEntries, setAvEntries] = useState<Record<string, AVDatasetEntry[]>>({});
  const [selectedAvEntryId, setSelectedAvEntryId] = useState<string | null>(null);

  // Toggle stock symbol expansion
  const toggleSymbol = useCallback((symbol: string) => {
    setExpandedSymbols((prev) => {
      const next = new Set(prev);
      if (next.has(symbol)) next.delete(symbol);
      else next.add(symbol);
      return next;
    });
  }, []);

  // Toggle folder expansion
  const toggleFolder = useCallback((folderId: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  }, []);

  // Toggle dataset expansion + load entries
  const toggleDataset = useCallback(async (datasetId: string) => {
    setExpandedDatasets((prev) => {
      const next = new Set(prev);
      if (next.has(datasetId)) next.delete(datasetId);
      else next.add(datasetId);
      return next;
    });
    // Load entries if not loaded
    if (!avEntries[datasetId]) {
      const entries = await storage.getEntriesByDataset(datasetId);
      setAvEntries((prev) => ({ ...prev, [datasetId]: entries }));
    }
  }, [avEntries]);

  // Select a stock file
  const selectStockFile = useCallback(async (symbol: string, fileKey: keyof StockDataFiles) => {
    setStockLoading(true);
    setSelectedAvEntryId(null);
    setXAxisKey(null);
    try {
      const data = await fetchStockFile(symbol, fileKey);
      const p = parseStockData(data, fileKey);
      setParsed(p);
      setDataLabel(`${symbol} / ${STOCK_FILE_LABELS[fileKey]}`);
      if (p) {
        if (p.isOHLCV) {
          setChartKind('candlestick');
          setSelectedKeys(['open', 'high', 'low', 'close']);
        } else {
          setChartKind(p.numericKeys.length > 0 ? 'line' : 'table');
          setSelectedKeys(p.numericKeys.slice(0, 3));
        }
      }
    } catch {
      setParsed(null);
    }
    setStockLoading(false);
  }, []);

  // Select an AV entry
  const selectAvEntry = useCallback((entry: AVDatasetEntry) => {
    setSelectedAvEntryId(entry.id);
    setXAxisKey(null);
    const p = parseTimeseriesData(entry.data);
    setParsed(p);
    setDataLabel(`${entry.symbol !== '—' ? entry.symbol + ' · ' : ''}${entry.endpointLabel}`);
    if (p) {
      if (p.isOHLCV) {
        setChartKind('candlestick');
        setSelectedKeys(['open', 'high', 'low', 'close']);
      } else {
        setChartKind('line');
        setSelectedKeys(p.numericKeys.slice(0, 3));
      }
    }
  }, []);

  // Available chart types based on data shape
  const availableCharts = useMemo(() => {
    if (!parsed) return CHART_OPTIONS.filter((o) => o.kind === 'table');
    return CHART_OPTIONS.filter((o) => {
      if (parsed.isOHLCV && o.timeseries) return true;
      if (parsed.numericKeys.length > 0 && o.generic) return true;
      if (o.timeseries && parsed.dateKey && parsed.numericKeys.length > 0) return true;
      return false;
    });
  }, [parsed]);

  const toggleKey = useCallback((key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }, []);

  // ── Build AV folder tree ─────────────────────────────
  const avTree = useMemo(() => {
    // Group datasets by parentId
    const rootDatasets = avDatasets.filter((ds) => !ds.parentId);
    const rootFolders = avFolders.filter((f) => !f.parentId);

    const getChildFolders = (parentId: string) =>
      avFolders.filter((f) => f.parentId === parentId);
    const getChildDatasets = (parentId: string) =>
      avDatasets.filter((ds) => ds.parentId === parentId);

    return { rootDatasets, rootFolders, getChildFolders, getChildDatasets };
  }, [avDatasets, avFolders]);

  // ── Render ────────────────────────────────────────────
  const hasData = catalog.length > 0 || avDatasets.length > 0;

  if (!hasData && !catalogLoading && avLoaded) {
    return (
      <div className="datavis">
        <div className="datavis__empty">
          <h3 className="datavis__empty-title">Data Visualizer</h3>
          <p className="datavis__empty-text">
            No data sources available. Load stock data or fetch API data first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="datavis">
      {/* ── Sidebar: Data Source Tree ────────────────── */}
      <aside className="datavis__sidebar">
        {/* Source tabs */}
        <div className="datavis__source-tabs">
          <button
            className={`datavis__source-tab ${activeSource === 'stock-data' ? 'datavis__source-tab--active' : ''}`}
            onClick={() => setActiveSource('stock-data')}
          >
            Stock Data
          </button>
          <button
            className={`datavis__source-tab ${activeSource === 'api-datasets' ? 'datavis__source-tab--active' : ''}`}
            onClick={() => setActiveSource('api-datasets')}
          >
            API Datasets
          </button>
        </div>

        {/* ── Stock Data Tree ────────────────────────── */}
        {activeSource === 'stock-data' && (
          <div className="datavis__tree">
            {catalogLoading && (
              <div className="datavis__tree-loading">Loading catalog…</div>
            )}
            {catalog.map((entry) => (
              <div key={entry.symbol} className="datavis__tree-node">
                <button
                  className="datavis__tree-branch"
                  onClick={() => toggleSymbol(entry.symbol)}
                >
                  <span className="datavis__tree-arrow">
                    {expandedSymbols.has(entry.symbol) ? '▾' : '▸'}
                  </span>
                  <span className="datavis__tree-label">{entry.symbol}</span>
                  <span className="datavis__tree-hint">{entry.name}</span>
                </button>

                {expandedSymbols.has(entry.symbol) && (
                  <div className="datavis__tree-children">
                    {(Object.keys(STOCK_FILE_LABELS) as Array<keyof StockDataFiles>).map(
                      (fileKey) =>
                        (!entry.availableTabs ||
                          entry.availableTabs.includes(
                            fileKey === 'options' ? 'options' : (fileKey as never),
                          ) ||
                          ['metadata', 'summary', 'profile'].includes(fileKey)) && (
                          <button
                            key={fileKey}
                            className="datavis__tree-leaf"
                            onClick={() => selectStockFile(entry.symbol, fileKey)}
                          >
                            <span className="datavis__tree-label">
                              {STOCK_FILE_LABELS[fileKey]}
                            </span>
                          </button>
                        ),
                    )}
                  </div>
                )}
              </div>
            ))}
            {!catalogLoading && catalog.length === 0 && (
              <div className="datavis__tree-empty">No stock data available</div>
            )}
          </div>
        )}

        {/* ── API Datasets Tree ──────────────────────── */}
        {activeSource === 'api-datasets' && (
          <div className="datavis__tree">
            {!avLoaded && (
              <div className="datavis__tree-loading">Loading datasets…</div>
            )}

            {/* Render folders recursively */}
            {avTree.rootFolders.map((folder) => (
              <AVFolderNode
                key={folder.id}
                folder={folder}
                getChildFolders={avTree.getChildFolders}
                getChildDatasets={avTree.getChildDatasets}
                expandedFolders={expandedFolders}
                expandedDatasets={expandedDatasets}
                avEntries={avEntries}
                selectedAvEntryId={selectedAvEntryId}
                toggleFolder={toggleFolder}
                toggleDataset={toggleDataset}
                selectAvEntry={selectAvEntry}
              />
            ))}

            {/* Root-level datasets */}
            {avTree.rootDatasets.map((ds) => (
              <AVDatasetNode
                key={ds.id}
                dataset={ds}
                expandedDatasets={expandedDatasets}
                avEntries={avEntries}
                selectedAvEntryId={selectedAvEntryId}
                toggleDataset={toggleDataset}
                selectAvEntry={selectAvEntry}
              />
            ))}

            {avLoaded && avDatasets.length === 0 && (
              <div className="datavis__tree-empty">
                No API datasets saved yet. Fetch data via API Explorer first.
              </div>
            )}
          </div>
        )}

        {/* Chart type picker */}
        {parsed && (
          <div className="datavis__section">
            <label className="datavis__label">Chart Type</label>
            <div className="datavis__chart-types">
              {availableCharts.map((opt) => (
                <button
                  key={opt.kind}
                  className={`datavis__chart-type-btn ${
                    chartKind === opt.kind ? 'datavis__chart-type-btn--active' : ''
                  }`}
                  onClick={() => setChartKind(opt.kind)}
                  title={opt.label}
                >
                  <span className="datavis__chart-type-icon">{opt.icon}</span>
                  <span className="datavis__chart-type-label">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Axis & Column selector */}
        {parsed && chartKind !== 'candlestick' && chartKind !== 'table' && (
          <div className="datavis__section">
            {/* X-Axis picker */}
            {chartKind !== 'pie' && (
              <>
                <label className="datavis__label">X-Axis</label>
                <select
                  className="datavis__select"
                  value={xAxisKey ?? parsed.dateKey ?? ''}
                  onChange={(e) => setXAxisKey(e.target.value || null)}
                >
                  {parsed.dateKey && (
                    <option value={parsed.dateKey}>{parsed.dateKey} (date)</option>
                  )}
                  {parsed.numericKeys.map((k, i) => (
                    <option key={`x-${i}`} value={k}>{k}</option>
                  ))}
                  {parsed.rows.length > 0 &&
                    Object.keys(parsed.rows[0])
                      .filter((k) => k !== parsed.dateKey && !parsed.numericKeys.includes(k))
                      .map((k) => <option key={`xt-${k}`} value={k}>{k} (text)</option>)}
                </select>
              </>
            )}

            {/* Scatter: explicit X/Y axis dropdowns */}
            {chartKind === 'scatter' && parsed.numericKeys.length >= 2 && (
              <>
                <label className="datavis__label">Scatter X</label>
                <select
                  className="datavis__select"
                  value={selectedKeys[0] ?? parsed.numericKeys[0]}
                  onChange={(e) =>
                    setSelectedKeys((prev) => [e.target.value, prev[1] ?? parsed.numericKeys[1] ?? prev[0]])
                  }
                >
                  {parsed.numericKeys.map((k, i) => (
                    <option key={`sx-${i}`} value={k}>{k}</option>
                  ))}
                </select>
                <label className="datavis__label">Scatter Y</label>
                <select
                  className="datavis__select"
                  value={selectedKeys[1] ?? parsed.numericKeys[1]}
                  onChange={(e) =>
                    setSelectedKeys((prev) => [prev[0] ?? parsed.numericKeys[0], e.target.value])
                  }
                >
                  {parsed.numericKeys.map((k, i) => (
                    <option key={`sy-${i}`} value={k}>{k}</option>
                  ))}
                </select>
              </>
            )}

            {/* Y-Axis / Value columns */}
            <label className="datavis__label">
              {chartKind === 'pie' ? 'Values' : chartKind === 'scatter' ? 'Columns' : 'Y-Axis'}
            </label>
            <div className="datavis__col-list">
              {parsed.numericKeys.map((k, i) => (
                <label key={`col-${i}`} className="datavis__col-item">
                  <input
                    type="checkbox"
                    checked={selectedKeys.includes(k)}
                    onChange={() => toggleKey(k)}
                  />
                  <span>{k}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Data info */}
        {parsed && (
          <div className="datavis__section datavis__data-info">
            <span className="datavis__info-tag">{parsed.rows.length} rows</span>
            <span className="datavis__info-tag">{parsed.numericKeys.length} cols</span>
            {parsed.isOHLCV && <span className="datavis__info-tag datavis__info-tag--ohlcv">OHLCV</span>}
          </div>
        )}
      </aside>

      {/* ── Main chart area ──────────────────────────── */}
      <main className="datavis__main">
        {stockLoading ? (
          <div className="datavis__placeholder">
            <span className="datavis__placeholder-icon">…</span>
            <p>Loading data…</p>
          </div>
        ) : !parsed && !dataLabel ? (
          <div className="datavis__placeholder">
            <span className="datavis__placeholder-icon">◇</span>
            <p>Select a data source to visualize</p>
            <span className="datavis__placeholder-hint">
              Browse stock data or API datasets in the sidebar
            </span>
          </div>
        ) : !parsed ? (
          <div className="datavis__placeholder">
            <span className="datavis__placeholder-icon">!</span>
            <p>Unable to parse data for visualization</p>
            <span className="datavis__placeholder-hint">
              Data may not be in a supported format (timeseries / array)
            </span>
          </div>
        ) : chartKind === 'table' ? (
          <DataTable parsed={parsed} />
        ) : chartKind === 'candlestick' && parsed.isOHLCV ? (
          <LightweightChartView parsed={parsed} kind={chartKind} />
        ) : (chartKind === 'line' || chartKind === 'area') && parsed.dateKey && isValidDateKey(parsed) && (!xAxisKey || xAxisKey === parsed.dateKey) ? (
          <LightweightChartView parsed={parsed} kind={chartKind} selectedKeys={selectedKeys} />
        ) : (
          <RechartsView parsed={parsed} kind={chartKind} selectedKeys={selectedKeys} xAxisKey={xAxisKey} />
        )}

        {/* Bottom info bar */}
        {dataLabel && (
          <div className="datavis__bottom-bar">
            <span>{dataLabel}</span>
            {parsed && (
              <>
                <span>·</span>
                <span>{parsed.rows.length} rows</span>
                <span>·</span>
                <span>{parsed.numericKeys.length} columns</span>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

// ── AV Folder Node (recursive) ──────────────────────────────

const AVFolderNode: FC<{
  folder: AVDatasetFolder;
  getChildFolders: (parentId: string) => AVDatasetFolder[];
  getChildDatasets: (parentId: string) => ReturnType<typeof useAVDatasetStore.getState>['datasets'];
  expandedFolders: Set<string>;
  expandedDatasets: Set<string>;
  avEntries: Record<string, AVDatasetEntry[]>;
  selectedAvEntryId: string | null;
  toggleFolder: (id: string) => void;
  toggleDataset: (id: string) => void;
  selectAvEntry: (entry: AVDatasetEntry) => void;
}> = ({
  folder, getChildFolders, getChildDatasets,
  expandedFolders, expandedDatasets, avEntries,
  selectedAvEntryId, toggleFolder, toggleDataset, selectAvEntry,
}) => {
  const isOpen = expandedFolders.has(folder.id);
  const childFolders = getChildFolders(folder.id);
  const childDatasets = getChildDatasets(folder.id);

  return (
    <div className="datavis__tree-node">
      <button className="datavis__tree-branch" onClick={() => toggleFolder(folder.id)}>
        <span className="datavis__tree-arrow">{isOpen ? '▾' : '▸'}</span>
        <span className="datavis__tree-label">{folder.name}</span>
      </button>
      {isOpen && (
        <div className="datavis__tree-children">
          {childFolders.map((f) => (
            <AVFolderNode
              key={f.id}
              folder={f}
              getChildFolders={getChildFolders}
              getChildDatasets={getChildDatasets}
              expandedFolders={expandedFolders}
              expandedDatasets={expandedDatasets}
              avEntries={avEntries}
              selectedAvEntryId={selectedAvEntryId}
              toggleFolder={toggleFolder}
              toggleDataset={toggleDataset}
              selectAvEntry={selectAvEntry}
            />
          ))}
          {childDatasets.map((ds) => (
            <AVDatasetNode
              key={ds.id}
              dataset={ds}
              expandedDatasets={expandedDatasets}
              avEntries={avEntries}
              selectedAvEntryId={selectedAvEntryId}
              toggleDataset={toggleDataset}
              selectAvEntry={selectAvEntry}
            />
          ))}
          {childFolders.length === 0 && childDatasets.length === 0 && (
            <div className="datavis__tree-empty">Empty folder</div>
          )}
        </div>
      )}
    </div>
  );
};

// ── AV Dataset Node ─────────────────────────────────────────

const AVDatasetNode: FC<{
  dataset: ReturnType<typeof useAVDatasetStore.getState>['datasets'][number];
  expandedDatasets: Set<string>;
  avEntries: Record<string, AVDatasetEntry[]>;
  selectedAvEntryId: string | null;
  toggleDataset: (id: string) => void;
  selectAvEntry: (entry: AVDatasetEntry) => void;
}> = ({ dataset, expandedDatasets, avEntries, selectedAvEntryId, toggleDataset, selectAvEntry }) => {
  const isOpen = expandedDatasets.has(dataset.id);
  const entries = avEntries[dataset.id] ?? [];

  return (
    <div className="datavis__tree-node">
      <button className="datavis__tree-branch" onClick={() => toggleDataset(dataset.id)}>
        <span className="datavis__tree-arrow">{isOpen ? '▾' : '▸'}</span>
        <span className="datavis__tree-label">{dataset.name}</span>
        <span className="datavis__tree-count">{dataset.entryCount}</span>
      </button>
      {isOpen && (
        <div className="datavis__tree-children">
          {entries.length === 0 && (
            <div className="datavis__tree-empty">Loading entries…</div>
          )}
          {entries.map((entry) => (
            <button
              key={entry.id}
              className={`datavis__tree-leaf ${
                selectedAvEntryId === entry.id ? 'datavis__tree-leaf--active' : ''
              }`}
              onClick={() => selectAvEntry(entry)}
            >
              <span className="datavis__tree-label">
                {entry.symbol !== '—' ? `${entry.symbol} · ` : ''}{entry.endpointLabel}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Lightweight Charts (Candlestick / Line / Area) ──────────

const COLORS = [
  'rgba(38, 166, 154, 1)',   // teal
  'rgba(239, 83, 80, 1)',    // red
  'rgba(66, 165, 245, 1)',   // blue
  'rgba(255, 183, 77, 1)',   // amber
  'rgba(171, 71, 188, 1)',   // purple
  'rgba(102, 187, 106, 1)',  // green
];

const LightweightChartView: FC<{
  parsed: ParsedSeries;
  kind: ChartKind;
  selectedKeys?: string[];
}> = ({ parsed, kind, selectedKeys }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ReturnType<typeof import('lightweight-charts').createChart> | null>(null);

  useEffect(() => {
    let disposed = false;

    const init = async () => {
      const el = containerRef.current;
      if (!el) return;

      const lw = await import('lightweight-charts');

      // Dispose previous
      if (chartRef.current) {
        try { chartRef.current.remove(); } catch { /* already disposed */ }
        chartRef.current = null;
      }

      if (disposed) return;

      // Wait for container to have dimensions (may be 0 on initial render)
      if (!el.clientWidth || !el.clientHeight) {
        await new Promise<void>((resolve) => {
          const sizeObserver = new ResizeObserver(() => {
            if (el.clientWidth > 0 && el.clientHeight > 0) {
              sizeObserver.disconnect();
              resolve();
            }
          });
          sizeObserver.observe(el);
        });
        if (disposed) return;
      }

      const chart = lw.createChart(el, {
        width: el.clientWidth,
        height: el.clientHeight,
        layout: {
          background: { color: 'transparent' },
          textColor: 'rgba(180, 180, 180, 0.9)',
          fontFamily: 'var(--font-mono, monospace)',
        },
        grid: {
          vertLines: { color: 'rgba(255,255,255,0.04)' },
          horzLines: { color: 'rgba(255,255,255,0.04)' },
        },
        crosshair: { mode: lw.CrosshairMode.Normal },
        timeScale: { borderColor: 'rgba(255,255,255,0.1)' },
        rightPriceScale: { borderColor: 'rgba(255,255,255,0.1)' },
      });

      chartRef.current = chart;

      const rows = parsed.rows;

      if (kind === 'candlestick' && parsed.isOHLCV) {
        const series = chart.addSeries(lw.CandlestickSeries, {
          upColor: '#26a69a',
          downColor: '#ef5350',
          wickUpColor: '#26a69a',
          wickDownColor: '#ef5350',
          borderVisible: false,
        });
        // Build candlestick data, deduplicate by date (keep last entry per date), then sort ascending
        const candleMap = new Map<string, { time: Time; open: number; high: number; low: number; close: number }>();
        for (const r of rows) {
          const t = normalizeDate(String(r[parsed.dateKey!]));
          if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) continue;
          candleMap.set(t, {
            time: t as Time,
            open: r['open'] as number,
            high: r['high'] as number,
            low: r['low'] as number,
            close: r['close'] as number,
          });
        }
        const data = Array.from(candleMap.values()).sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
        if (data.length > 0) series.setData(data);

        // Volume as histogram if available
        if (parsed.numericKeys.includes('volume')) {
          const volSeries = chart.addSeries(lw.HistogramSeries, {
            priceFormat: { type: 'volume' },
            priceScaleId: 'volume',
          });
          chart.priceScale('volume').applyOptions({
            scaleMargins: { top: 0.8, bottom: 0 },
          });
          const volMap = new Map<string, { time: Time; value: number; color: string }>();
          for (const r of rows) {
            const t = normalizeDate(String(r[parsed.dateKey!]));
            if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) continue;
            volMap.set(t, {
              time: t as Time,
              value: r['volume'] as number,
              color: (r['close'] as number) >= (r['open'] as number)
                ? 'rgba(38,166,154,0.3)'
                : 'rgba(239,83,80,0.3)',
            });
          }
          const volData = Array.from(volMap.values()).sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
          if (volData.length > 0) volSeries.setData(volData);
        }
      } else {
        // Line or Area series for each selected key
        const keys = selectedKeys?.length ? selectedKeys : parsed.numericKeys.slice(0, 3);
        keys.forEach((key, i) => {
          if (kind === 'area') {
            const series = chart.addSeries(lw.AreaSeries, {
              lineColor: COLORS[i % COLORS.length],
              topColor: COLORS[i % COLORS.length].replace('1)', '0.3)'),
              bottomColor: COLORS[i % COLORS.length].replace('1)', '0.02)'),
              lineWidth: 2,
              title: key,
            });
            const data = rows
              .map((r) => ({
                time: normalizeDate(String(parsed.dateKey ? r[parsed.dateKey] : r['date'] ?? '')) as Time,
                value: r[key] as number,
              }))
              .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.time as string))
              .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
            if (data.length > 0) series.setData(data);
          } else {
            const series = chart.addSeries(lw.LineSeries, {
              color: COLORS[i % COLORS.length],
              lineWidth: 2,
              title: key,
            });
            const data = rows
              .map((r) => ({
                time: normalizeDate(String(parsed.dateKey ? r[parsed.dateKey] : r['date'] ?? '')) as Time,
                value: r[key] as number,
              }))
              .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.time as string))
              .sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
            if (data.length > 0) series.setData(data);
          }
        });
      }

      chart.timeScale().fitContent();

      // Resize handler
      const ro = new ResizeObserver(() => {
        if (el && chart) {
          chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
        }
      });
      ro.observe(el);

      return () => {
        ro.disconnect();
        try { chart.remove(); } catch { /* already disposed */ }
      };
    };

    const cleanup = init();
    return () => {
      disposed = true;
      cleanup.then((fn) => fn?.()).catch(() => { /* ignore */ });
    };
  }, [parsed, kind, selectedKeys]);

  return <div className="datavis__lw-chart" ref={containerRef} />;
};

// ── Recharts View (Bar, Scatter, Pie, Composed) ─────────────

/** Wrapper that continuously tracks container dimensions and only renders children with explicit measured size */
const SizedContainer: FC<{ children: (w: number, h: number) => React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setSize({ w, h });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ flex: 1, minHeight: 0, minWidth: 0, width: '100%', height: '100%' }}>
      {size ? children(size.w, size.h) : null}
    </div>
  );
};

const RechartsView: FC<{
  parsed: ParsedSeries;
  kind: ChartKind;
  selectedKeys: string[];
  xAxisKey?: string | null;
}> = ({ parsed, kind, selectedKeys, xAxisKey }) => {
  const [rc, setRc] = useState<typeof import('recharts') | null>(null);

  useEffect(() => {
    import('recharts').then(setRc);
  }, []);

  if (!rc) {
    return <div className="datavis__placeholder"><p>Loading chart library…</p></div>;
  }

  const keys = selectedKeys.length ? selectedKeys : parsed.numericKeys.slice(0, 3);
  const data = parsed.rows;

  // Shared tooltip & style config
  const tooltipStyle = {
    background: '#1a1a2e',
    border: '1px solid #333',
    borderRadius: 6,
    fontSize: 11,
  };
  const tickStyle = { fill: '#888', fontSize: 10 };
  const xDataKey = xAxisKey ?? parsed.dateKey ?? undefined;

  if (kind === 'line') {
    return (
      <SizedContainer>
      {(w, h) => (
        <rc.LineChart width={w} height={h} data={data} margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
          <rc.CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <rc.XAxis dataKey={xDataKey} tick={tickStyle} tickLine={false} />
          <rc.YAxis tick={tickStyle} tickLine={false} />
          <rc.Tooltip contentStyle={tooltipStyle} />
          <rc.Legend wrapperStyle={{ fontSize: 11 }} />
          {keys.map((k, i) => (
            <rc.Line key={k} type="monotone" dataKey={k} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
          ))}
        </rc.LineChart>
      )}
      </SizedContainer>
    );
  }

  if (kind === 'area') {
    return (
      <SizedContainer>
      {(w, h) => (
        <rc.AreaChart width={w} height={h} data={data} margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
          <rc.CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <rc.XAxis dataKey={xDataKey} tick={tickStyle} tickLine={false} />
          <rc.YAxis tick={tickStyle} tickLine={false} />
          <rc.Tooltip contentStyle={tooltipStyle} />
          <rc.Legend wrapperStyle={{ fontSize: 11 }} />
          {keys.map((k, i) => (
            <rc.Area
              key={k}
              type="monotone"
              dataKey={k}
              stroke={COLORS[i % COLORS.length]}
              fill={COLORS[i % COLORS.length]}
              fillOpacity={0.15}
              strokeWidth={2}
            />
          ))}
        </rc.AreaChart>
      )}
      </SizedContainer>
    );
  }

  if (kind === 'bar') {
    return (
      <SizedContainer>
      {(w, h) => (
        <rc.BarChart width={w} height={h} data={data} margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
          <rc.CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <rc.XAxis dataKey={xDataKey} tick={tickStyle} tickLine={false} />
          <rc.YAxis tick={tickStyle} tickLine={false} />
          <rc.Tooltip contentStyle={tooltipStyle} />
          <rc.Legend wrapperStyle={{ fontSize: 11 }} />
          {keys.map((k, i) => (
            <rc.Bar key={k} dataKey={k} fill={COLORS[i % COLORS.length]} radius={[2, 2, 0, 0]} />
          ))}
        </rc.BarChart>
      )}
      </SizedContainer>
    );
  }

  if (kind === 'scatter') {
    const xKey = keys[0] ?? parsed.numericKeys[0];
    const yKey = keys[1] ?? parsed.numericKeys[1] ?? parsed.numericKeys[0];
    return (
      <SizedContainer>
      {(w, h) => (
        <rc.ScatterChart width={w} height={h} margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
          <rc.CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <rc.XAxis dataKey={xKey} name={xKey} tick={tickStyle} tickLine={false} />
          <rc.YAxis dataKey={yKey} name={yKey} tick={tickStyle} tickLine={false} />
          <rc.Tooltip contentStyle={tooltipStyle} />
          <rc.Scatter data={data} fill={COLORS[0]} />
        </rc.ScatterChart>
      )}
      </SizedContainer>
    );
  }

  if (kind === 'pie') {
    // Aggregate: sum each selected key, filter out zeros
    const pieData = keys
      .map((k) => ({
        name: k,
        value: data.reduce((sum, row) => sum + (Number(row[k]) || 0), 0),
      }))
      .filter((d) => d.value !== 0);
    if (pieData.length === 0) {
      return <div className="datavis__placeholder"><p>No non-zero values for pie chart</p></div>;
    }
    return (
      <SizedContainer>
      {(w, h) => (
        <rc.PieChart width={w} height={h}>
          <rc.Pie
            data={pieData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius="70%"
            innerRadius="35%"
            label={({ name, percent }: { name?: string; percent?: number }) =>
              `${name ?? ''}: ${((percent ?? 0) * 100).toFixed(1)}%`
            }
            labelLine={{ stroke: '#555' }}
          >
            {pieData.map((_, i) => (
              <rc.Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </rc.Pie>
          <rc.Tooltip contentStyle={tooltipStyle} />
          <rc.Legend wrapperStyle={{ fontSize: 11 }} />
        </rc.PieChart>
      )}
      </SizedContainer>
    );
  }

  // Composed (default fallback)
  return (
    <SizedContainer>
    {(w, h) => (
      <rc.ComposedChart width={w} height={h} data={data} margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
        <rc.CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
        <rc.XAxis dataKey={xDataKey} tick={tickStyle} tickLine={false} />
        <rc.YAxis tick={tickStyle} tickLine={false} />
        <rc.Tooltip contentStyle={tooltipStyle} />
        <rc.Legend wrapperStyle={{ fontSize: 11 }} />
        {keys.map((k, i) =>
          i === 0 ? (
            <rc.Bar key={k} dataKey={k} fill={COLORS[i % COLORS.length]} radius={[2, 2, 0, 0]} />
          ) : (
            <rc.Line
              key={k}
              type="monotone"
              dataKey={k}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
            />
          ),
        )}
      </rc.ComposedChart>
    )}
    </SizedContainer>
  );
};

// ── Data Table ──────────────────────────────────────────────

const DataTable: FC<{ parsed: ParsedSeries }> = ({ parsed }) => {
  const allKeys = parsed.dateKey
    ? [parsed.dateKey, ...parsed.numericKeys]
    : parsed.numericKeys;

  return (
    <div className="datavis__table-wrap">
      <table className="datavis__table">
        <thead>
          <tr>
            {allKeys.map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {parsed.rows.map((row, i) => (
            <tr key={i}>
              {allKeys.map((k) => (
                <td key={k}>
                  {typeof row[k] === 'number'
                    ? (row[k] as number).toLocaleString('en-US', { maximumFractionDigits: 4 })
                    : String(row[k] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
