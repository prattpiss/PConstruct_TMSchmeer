/* ============================================================
   useAnalysisData — unified hook for accessing numerical data
   ============================================================
   Provides flat tables of named numeric columns from ALL
   data sources: Stock Data (9 sub-types), Alpha Vantage
   datasets (IndexedDB), and the generic DataStore.
   ============================================================ */

import { useMemo, useCallback, useState } from 'react';
import { useStockDataStore, useAVDatasetStore, useDataStore } from '../../../stores';
import type {
  HistoricalRow,
  StockHistorical,
  StockFinancials,
  StockStatistics,
  StockAnalysis,
  StockSummary,
  StockCatalogEntry,
} from '../../../domain/stockData.types';
import { parseMetricValue } from '../../../domain/stockData.types';
import type { AVDatasetEntry } from '../../../domain/avDataset.types';
import type { DataSet } from '../../../domain/timeseries.types';
import { detectScale, type ScaleDetection } from '../engine/dataNormalization';

// ── Types ───────────────────────────────────────────────────

export interface AnalysisColumn {
  /** Unique column id */
  id: string;
  /** Display label */
  label: string;
  /** Numeric values (NaN for missing) */
  values: number[];
  /** Number of non-NaN values */
  validCount: number;
  /** Number of NaN/missing values */
  missingCount: number;
  /** Source identifier */
  source: string;
  /** Auto-detected scale level */
  scale?: ScaleDetection;
}

export type DataSourceCategory =
  | 'historical'
  | 'financials'
  | 'statistics'
  | 'analysis'
  | 'summary'
  | 'catalog-metrics'
  | 'catalog-sector-agg'
  | 'catalog-industry-agg'
  | 'catalog-sector-stocks'
  | 'catalog-industry-stocks'
  | 'sector-timeseries'
  | 'industry-timeseries'
  | 'av-timeseries'
  | 'av-fundamentals'
  | 'av-technicals'
  | 'av-economic'
  | 'av-commodities'
  | 'dataset';

/** Data frequency / granularity */
export type DataFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual' | 'snapshot' | 'unknown';

export interface AnalysisDataSet {
  /** Dataset identifier */
  id: string;
  /** Display name */
  name: string;
  /** Number of rows */
  rowCount: number;
  /** Available numeric columns */
  columns: AnalysisColumn[];
  /** Optional date/time column (ISO strings) */
  dates?: string[];
  /** Source type */
  sourceType: 'stock' | 'av' | 'dataset' | 'import';
  /** More specific category */
  category: DataSourceCategory;
  /** Data frequency / granularity */
  frequency?: DataFrequency;
  /** Symbol (if applicable) */
  symbol?: string;
  /** Sector from stock catalog (e.g. "Technology") */
  sector?: string;
  /** Industry from stock catalog (e.g. "Consumer Electronics") */
  industry?: string;
  /** Human-readable stock name from catalog (e.g. "Apple Inc.") */
  stockName?: string;
}

// ── Parsing helpers ─────────────────────────────────────────

function parseNum(val: unknown): number {
  if (val === null || val === undefined || val === '' || val === '-' || val === 'N/A' || val === '--' || val === '\u2014') return NaN;
  if (typeof val === 'number') return isFinite(val) ? val : NaN;
  return parseMetricValue(String(val));
}

function normDate(raw: string): string {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return raw;
}

function makeCol(id: string, label: string, values: number[], source: string): AnalysisColumn {
  const valid = values.filter((v) => !isNaN(v));
  return {
    id,
    label,
    values,
    validCount: valid.length,
    missingCount: values.length - valid.length,
    source,
    scale: detectScale(label, values),
  };
}

/** Metadata propagated from StockCatalogEntry to datasets */
interface StockMeta { sector?: string; industry?: string; stockName?: string }

// ── Adapters: Stock Data ────────────────────────────────────

function extractHistoricalRows(hist: StockHistorical, symbol: string): HistoricalRow[] {
  if (!hist || typeof hist !== 'object') return [];
  if ('data' in hist && Array.isArray(hist.data)) {
    const match = hist.data.find((d) => d.symbol === symbol) ?? hist.data[0];
    return match?.filters?.history?.rows ?? [];
  }
  if ('symbol' in hist && 'filters' in hist && typeof hist.filters === 'object' && !Array.isArray(hist.filters)) {
    return (hist.filters as { history: { rows: HistoricalRow[] } })?.history?.rows ?? [];
  }
  return [];
}

function fromHistorical(symbol: string, rows: HistoricalRow[], meta?: StockMeta): AnalysisDataSet | null {
  if (rows.length === 0) return null;
  const fields = ['open', 'high', 'low', 'close', 'adj_close', 'volume'] as const;
  const dates = rows.map((r) => normDate(r.date));
  const columns: AnalysisColumn[] = fields.map((f) => {
    const vals = rows.map((r) => parseNum(r[f]));
    return makeCol(`${symbol}:hist:${f}`, f.replace(/_/g, ' '), vals, symbol);
  });
  // Daily + log returns
  const adj = columns.find((c) => c.label === 'adj close')?.values ?? [];
  if (adj.length > 1) {
    const ret: number[] = [NaN];
    const logRet: number[] = [NaN];
    for (let i = 1; i < adj.length; i++) {
      const p = adj[i - 1], c = adj[i];
      ret.push(!isNaN(p) && !isNaN(c) && p !== 0 ? (c - p) / p : NaN);
      logRet.push(!isNaN(p) && !isNaN(c) && p > 0 && c > 0 ? Math.log(c / p) : NaN);
    }
    columns.push(makeCol(`${symbol}:hist:daily_return`, 'daily return', ret, symbol));
    columns.push(makeCol(`${symbol}:hist:log_return`, 'log return', logRet, symbol));
  }
  return { id: `${symbol}:historical`, name: `${symbol} \u2014 Historical Prices`, rowCount: rows.length, columns, dates, sourceType: 'stock', category: 'historical', frequency: 'daily', symbol, ...meta };
}

function extractStatements(fin: StockFinancials, symbol: string) {
  if (!fin || typeof fin !== 'object') return undefined;
  if ('data' in fin && Array.isArray(fin.data)) {
    return (fin.data.find((d) => d.symbol === symbol) ?? fin.data[0])?.statements;
  }
  if ('statements' in fin) return fin.statements;
  return undefined;
}

function fromFinancials(symbol: string, fin: StockFinancials, meta?: StockMeta): AnalysisDataSet | null {
  const stmts = extractStatements(fin, symbol);
  if (!stmts) return null;
  const columns: AnalysisColumn[] = [];
  const allDates: string[] = [];
  for (const [stmtType, freqs] of Object.entries(stmts)) {
    for (const [freq, stmt] of Object.entries(freqs as Record<string, { dates: string[]; rows_flat: Array<{ id: string; label: string; periods: Record<string, string> }> }>)) {
      if (!stmt?.dates?.length || !stmt?.rows_flat?.length) continue;
      const dates = stmt.dates.map(normDate);
      if (allDates.length === 0) allDates.push(...dates);
      for (const row of stmt.rows_flat) {
        const vals = stmt.dates.map((d) => parseNum(row.periods[d]));
        if (vals.every((v) => isNaN(v))) continue;
        columns.push(makeCol(`${symbol}:fin:${stmtType}:${freq}:${row.id}`, `${row.label} (${stmtType} ${freq})`, vals, symbol));
      }
    }
  }
  if (columns.length === 0) return null;
  return { id: `${symbol}:financials`, name: `${symbol} \u2014 Financial Statements`, rowCount: allDates.length, columns, dates: allDates, sourceType: 'stock', category: 'financials', frequency: 'quarterly', symbol, ...meta };
}

function fromStatistics(symbol: string, stats: StockStatistics, meta?: StockMeta): AnalysisDataSet | null {
  if (!stats || typeof stats !== 'object' || !('sections' in stats) || !stats.sections) return null;
  const columns: AnalysisColumn[] = [];
  for (const [, section] of Object.entries(stats.sections)) {
    if (!section?.data) continue;
    for (const [key, item] of Object.entries(section.data)) {
      if ('timeseries' in item && item.timeseries) {
        const entries = Object.entries(item.timeseries).sort(([a], [b]) => a.localeCompare(b));
        const vals = entries.map(([, v]) => parseNum(v));
        if (vals.every((v) => isNaN(v))) continue;
        columns.push(makeCol(`${symbol}:stats:${key}`, `${item.label} (timeseries)`, vals, symbol));
      } else if ('value' in item) {
        const val = parseNum(item.value);
        if (!isNaN(val)) {
          columns.push(makeCol(`${symbol}:stats:${key}`, item.label, [val], symbol));
        }
      }
    }
  }
  if (columns.length === 0) return null;
  return { id: `${symbol}:statistics`, name: `${symbol} \u2014 Key Statistics`, rowCount: 1, columns, sourceType: 'stock', category: 'statistics', frequency: 'snapshot', symbol, ...meta };
}

function extractAnalysisSections(analysis: StockAnalysis, symbol: string) {
  if (!analysis || typeof analysis !== 'object') return undefined;
  if ('data' in analysis && Array.isArray(analysis.data)) {
    return (analysis.data.find((d) => d.symbol === symbol) ?? analysis.data[0])?.sections;
  }
  if ('sections' in analysis) return analysis.sections;
  return undefined;
}

function fromAnalysis(symbol: string, analysis: StockAnalysis, meta?: StockMeta): AnalysisDataSet | null {
  const sections = extractAnalysisSections(analysis, symbol);
  if (!sections) return null;
  const columns: AnalysisColumn[] = [];
  // AnalysisMatrix sections: earnings_estimate, revenue_estimate, etc.
  const matrixKeys = ['earnings_estimate', 'revenue_estimate', 'earnings_history', 'eps_trend', 'eps_revisions'] as const;
  for (const key of matrixKeys) {
    const matrix = sections[key];
    if (!matrix || typeof matrix !== 'object') continue;
    for (const [metric, periods] of Object.entries(matrix)) {
      if (!periods || typeof periods !== 'object') continue;
      const entries = Object.entries(periods as Record<string, number | null>);
      const vals = entries.map(([, v]) => (v !== null && v !== undefined ? v : NaN));
      if (vals.every((v) => isNaN(v))) continue;
      columns.push(makeCol(`${symbol}:analysis:${key}:${metric}`, `${metric} (${key.replace(/_/g, ' ')})`, vals, symbol));
    }
  }
  // Growth estimates
  if (sections.growth_estimates) {
    for (const [period, ge] of Object.entries(sections.growth_estimates)) {
      if (ge && typeof ge === 'object' && 'company' in ge) {
        const val = ge.company;
        if (val !== null && val !== undefined && !isNaN(val)) {
          columns.push(makeCol(`${symbol}:analysis:growth:${period}`, `Growth ${period}`, [val], symbol));
        }
      }
    }
  }
  if (columns.length === 0) return null;
  return { id: `${symbol}:analysis`, name: `${symbol} \u2014 Analyst Estimates`, rowCount: Math.max(...columns.map((c) => c.values.length)), columns, sourceType: 'stock', category: 'analysis', frequency: 'snapshot', symbol, ...meta };
}

function fromSummary(symbol: string, summary: StockSummary, meta?: StockMeta): AnalysisDataSet | null {
  if (!summary || typeof summary !== 'object' || !('sections' in summary) || !summary.sections) return null;
  const columns: AnalysisColumn[] = [];
  for (const [sectionKey, section] of Object.entries(summary.sections)) {
    if (!section?.data) continue;
    for (const [key, item] of Object.entries(section.data)) {
      const val = parseNum(item.value);
      if (!isNaN(val)) {
        columns.push(makeCol(`${symbol}:summary:${sectionKey}:${key}`, item.label, [val], symbol));
      }
    }
  }
  if (columns.length === 0) return null;
  return { id: `${symbol}:summary`, name: `${symbol} \u2014 Summary`, rowCount: 1, columns, sourceType: 'stock', category: 'summary', frequency: 'snapshot', symbol, ...meta };
}

// ── Shared metric keys for catalog/aggregate adapters ──────

const CATALOG_METRIC_KEYS = [
  'marketCapNum', 'enterpriseValue', 'trailingPE', 'forwardPE', 'pegRatio',
  'priceSales', 'priceBook', 'evRevenue', 'evEbitda',
  'profitMargin', 'operatingMargin', 'returnOnAssets', 'returnOnEquity',
  'revenue', 'revenuePerShare', 'revenueGrowthQoQ', 'grossProfit', 'ebitda',
  'netIncome', 'dilutedEPS', 'earningsGrowthQoQ',
  'totalCash', 'totalCashPerShare', 'totalDebt', 'debtToEquity',
  'currentRatio', 'bookValuePerShare',
  'operatingCashFlow', 'leveredFreeCashFlow',
  'beta', 'fiftyTwoWeekChange', 'fiftyTwoWeekHigh', 'fiftyTwoWeekLow',
  'fiftyDayMA', 'twoHundredDayMA',
  'avgVolume3m', 'avgVolume10d', 'sharesOutstanding', 'floatShares',
  'heldByInsiders', 'heldByInstitutions', 'shortRatio', 'shortPercentFloat',
  'dividendYield', 'payoutRatio', 'employees', 'governanceScore',
] as const;

function prettyLabel(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()).trim();
}

function extractMetricVal(e: StockCatalogEntry, key: string): number {
  const v = e.metrics?.[key as keyof typeof e.metrics];
  return typeof v === 'number' && isFinite(v) ? v : NaN;
}

/** Compute median of numeric array (ignoring NaN) */
function medianOf(vals: number[]): number {
  const valid = vals.filter((v) => !isNaN(v) && isFinite(v));
  if (valid.length === 0) return NaN;
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function fromCatalogMetrics(entries: StockCatalogEntry[]): AnalysisDataSet | null {
  if (entries.length === 0) return null;

  // --- Build sector/industry group averages for each metric ---
  const sectorGroups = new Map<string, StockCatalogEntry[]>();
  const industryGroups = new Map<string, StockCatalogEntry[]>();
  for (const e of entries) {
    if (e.sector && e.sector !== '\u2014' && e.sector !== 'N/A') {
      if (!sectorGroups.has(e.sector)) sectorGroups.set(e.sector, []);
      sectorGroups.get(e.sector)!.push(e);
    }
    if (e.industry && e.industry !== '\u2014' && e.industry !== 'N/A') {
      if (!industryGroups.has(e.industry)) industryGroups.set(e.industry, []);
      industryGroups.get(e.industry)!.push(e);
    }
  }

  // Pre-compute group medians: groupName -> metricKey -> median
  const sectorMedians = new Map<string, Map<string, number>>();
  for (const [name, members] of sectorGroups) {
    const m = new Map<string, number>();
    for (const key of CATALOG_METRIC_KEYS) {
      m.set(key, medianOf(members.map((e) => extractMetricVal(e, key))));
    }
    sectorMedians.set(name, m);
  }
  const industryMedians = new Map<string, Map<string, number>>();
  for (const [name, members] of industryGroups) {
    const m = new Map<string, number>();
    for (const key of CATALOG_METRIC_KEYS) {
      m.set(key, medianOf(members.map((e) => extractMetricVal(e, key))));
    }
    industryMedians.set(name, m);
  }

  // --- Stock-level columns ---
  const columns: AnalysisColumn[] = CATALOG_METRIC_KEYS.map((key) => {
    const vals = entries.map((e) => extractMetricVal(e, key));
    return makeCol(`catalog:${key}`, prettyLabel(key), vals, 'catalog');
  }).filter((c) => c.validCount > 0);

  // --- Add sector average columns (per stock: value = its sector's median) ---
  for (const key of CATALOG_METRIC_KEYS) {
    const vals = entries.map((e) => {
      const sm = sectorMedians.get(e.sector);
      return sm ? sm.get(key) ?? NaN : NaN;
    });
    const col = makeCol(`catalog:sector_avg:${key}`, `Sector Avg ${prettyLabel(key)}`, vals, 'catalog');
    if (col.validCount > 0) columns.push(col);
  }

  // --- Add industry average columns (per stock: value = its industry's median) ---
  for (const key of CATALOG_METRIC_KEYS) {
    const vals = entries.map((e) => {
      const im = industryMedians.get(e.industry);
      return im ? im.get(key) ?? NaN : NaN;
    });
    const col = makeCol(`catalog:industry_avg:${key}`, `Industry Avg ${prettyLabel(key)}`, vals, 'catalog');
    if (col.validCount > 0) columns.push(col);
  }

  // --- Add deviation columns: stock - sector median ---
  for (const key of CATALOG_METRIC_KEYS) {
    const vals = entries.map((e) => {
      const v = extractMetricVal(e, key);
      const sm = sectorMedians.get(e.sector);
      const sectorVal = sm ? sm.get(key) ?? NaN : NaN;
      return isFinite(v) && isFinite(sectorVal) ? v - sectorVal : NaN;
    });
    const col = makeCol(`catalog:dev_sector:${key}`, `\u0394 Sector ${prettyLabel(key)}`, vals, 'catalog');
    if (col.validCount > 0) columns.push(col);
  }

  if (columns.length === 0) return null;
  return { id: 'catalog:cross-section', name: 'Stock Catalog \u2014 Cross-Section Metrics', rowCount: entries.length, columns, sourceType: 'stock', category: 'catalog-metrics', frequency: 'snapshot' };
}

// ── Sector Aggregates (one row per sector) ──────────────────

function fromSectorAggregates(entries: StockCatalogEntry[]): AnalysisDataSet | null {
  if (entries.length === 0) return null;
  const groups = new Map<string, StockCatalogEntry[]>();
  for (const e of entries) {
    if (e.sector && e.sector !== '\u2014' && e.sector !== 'N/A') {
      if (!groups.has(e.sector)) groups.set(e.sector, []);
      groups.get(e.sector)!.push(e);
    }
  }
  const sectorNames = [...groups.keys()].sort();
  if (sectorNames.length < 2) return null;

  const columns: AnalysisColumn[] = [];

  // Stock count per sector
  columns.push(makeCol('sector-agg:count', 'Stock Count', sectorNames.map((s) => groups.get(s)!.length), 'sector-agg'));

  for (const key of CATALOG_METRIC_KEYS) {
    // Median
    const medVals = sectorNames.map((s) => medianOf(groups.get(s)!.map((e) => extractMetricVal(e, key))));
    const medCol = makeCol(`sector-agg:median:${key}`, `${prettyLabel(key)} (Median)`, medVals, 'sector-agg');
    if (medCol.validCount > 0) columns.push(medCol);

    // Mean
    const meanVals = sectorNames.map((s) => {
      const valid = groups.get(s)!.map((e) => extractMetricVal(e, key)).filter(isFinite);
      return valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : NaN;
    });
    const meanCol = makeCol(`sector-agg:mean:${key}`, `${prettyLabel(key)} (Mean)`, meanVals, 'sector-agg');
    if (meanCol.validCount > 0) columns.push(meanCol);

    // Sum (for absolute metrics like revenue, market cap)
    const sumVals = sectorNames.map((s) => {
      const valid = groups.get(s)!.map((e) => extractMetricVal(e, key)).filter(isFinite);
      return valid.length > 0 ? valid.reduce((a, b) => a + b, 0) : NaN;
    });
    const sumCol = makeCol(`sector-agg:sum:${key}`, `${prettyLabel(key)} (Sum)`, sumVals, 'sector-agg');
    if (sumCol.validCount > 0) columns.push(sumCol);
  }

  if (columns.length <= 1) return null;
  return {
    id: 'catalog:sector-aggregates',
    name: 'Sector Aggregates \u2014 Aggregated Metrics per Sector',
    rowCount: sectorNames.length,
    columns,
    sourceType: 'stock',
    category: 'catalog-sector-agg',
    frequency: 'snapshot',
  };
}

// ── Industry Aggregates (one row per industry) ──────────────

function fromIndustryAggregates(entries: StockCatalogEntry[]): AnalysisDataSet | null {
  if (entries.length === 0) return null;
  const groups = new Map<string, StockCatalogEntry[]>();
  for (const e of entries) {
    if (e.industry && e.industry !== '\u2014' && e.industry !== 'N/A') {
      if (!groups.has(e.industry)) groups.set(e.industry, []);
      groups.get(e.industry)!.push(e);
    }
  }
  const industryNames = [...groups.keys()].sort();
  if (industryNames.length < 2) return null;

  const columns: AnalysisColumn[] = [];

  // Stock count per industry
  columns.push(makeCol('industry-agg:count', 'Stock Count', industryNames.map((i) => groups.get(i)!.length), 'industry-agg'));

  for (const key of CATALOG_METRIC_KEYS) {
    // Median
    const medVals = industryNames.map((i) => medianOf(groups.get(i)!.map((e) => extractMetricVal(e, key))));
    const medCol = makeCol(`industry-agg:median:${key}`, `${prettyLabel(key)} (Median)`, medVals, 'industry-agg');
    if (medCol.validCount > 0) columns.push(medCol);

    // Mean
    const meanVals = industryNames.map((i) => {
      const valid = groups.get(i)!.map((e) => extractMetricVal(e, key)).filter(isFinite);
      return valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : NaN;
    });
    const meanCol = makeCol(`industry-agg:mean:${key}`, `${prettyLabel(key)} (Mean)`, meanVals, 'industry-agg');
    if (meanCol.validCount > 0) columns.push(meanCol);

    // Sum
    const sumVals = industryNames.map((i) => {
      const valid = groups.get(i)!.map((e) => extractMetricVal(e, key)).filter(isFinite);
      return valid.length > 0 ? valid.reduce((a, b) => a + b, 0) : NaN;
    });
    const sumCol = makeCol(`industry-agg:sum:${key}`, `${prettyLabel(key)} (Sum)`, sumVals, 'industry-agg');
    if (sumCol.validCount > 0) columns.push(sumCol);
  }

  if (columns.length <= 1) return null;
  return {
    id: 'catalog:industry-aggregates',
    name: 'Industry Aggregates \u2014 Aggregated Metrics per Industry',
    rowCount: industryNames.length,
    columns,
    sourceType: 'stock',
    category: 'catalog-industry-agg',
    frequency: 'snapshot',
  };
}

// ── Sector / Industry TIME-SERIES aggregation ───────────────
// Aggregates daily historical data across all loaded stocks per sector/industry.
// Produces equal-weight portfolios with: mean close, mean return, cumulative index,
// rolling 20d volatility, rolling 60d Sharpe.

interface LoadedHistorical {
  symbol: string;
  dates: string[];
  adjClose: number[];
  dailyReturn: number[];
}

function buildHistoricalForSymbol(symbol: string, hist: unknown): LoadedHistorical | null {
  const rows = extractHistoricalRows(hist as StockHistorical, symbol);
  if (rows.length < 5) return null;
  const dates = rows.map((r) => normDate(r.date));
  const adjClose = rows.map((r) => parseNum(r.adj_close));
  const dailyReturn: number[] = [NaN];
  for (let i = 1; i < adjClose.length; i++) {
    const p = adjClose[i - 1], c = adjClose[i];
    dailyReturn.push(!isNaN(p) && !isNaN(c) && p !== 0 ? (c - p) / p : NaN);
  }
  return { symbol, dates, adjClose, dailyReturn };
}

/** Rolling window mean */
function rollingMean(arr: number[], w: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < arr.length; i++) {
    if (i < w - 1) { out.push(NaN); continue; }
    let sum = 0, n = 0;
    for (let j = i - w + 1; j <= i; j++) {
      if (!isNaN(arr[j])) { sum += arr[j]; n++; }
    }
    out.push(n > w * 0.5 ? sum / n : NaN);
  }
  return out;
}

/** Rolling window standard deviation */
function rollingStd(arr: number[], w: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < arr.length; i++) {
    if (i < w - 1) { out.push(NaN); continue; }
    const vals: number[] = [];
    for (let j = i - w + 1; j <= i; j++) {
      if (!isNaN(arr[j])) vals.push(arr[j]);
    }
    if (vals.length < w * 0.5) { out.push(NaN); continue; }
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
    out.push(Math.sqrt(variance));
  }
  return out;
}

function buildTimeSeriesAggregate(
  groupName: string,
  stocks: LoadedHistorical[],
  category: 'sector-timeseries' | 'industry-timeseries',
  idPrefix: string,
): AnalysisDataSet | null {
  if (stocks.length < 2) return null;

  // Find common dates across all stocks in this group
  const dateSets = stocks.map((s) => new Set(s.dates));
  let commonDates: string[];
  if (stocks.length <= 3) {
    // Intersection for small groups
    const first = dateSets[0];
    commonDates = [...first].filter((d) => dateSets.every((ds) => ds.has(d))).sort();
  } else {
    // For larger groups, use dates present in at least 50% of stocks
    const dateCounts = new Map<string, number>();
    for (const ds of dateSets) for (const d of ds) dateCounts.set(d, (dateCounts.get(d) ?? 0) + 1);
    const threshold = Math.max(2, Math.floor(stocks.length * 0.5));
    commonDates = [...dateCounts.entries()].filter(([, c]) => c >= threshold).map(([d]) => d).sort();
  }

  if (commonDates.length < 10) return null;

  // Build date→index maps for each stock
  const stockMaps = stocks.map((s) => {
    const m = new Map<string, number>();
    s.dates.forEach((d, i) => m.set(d, i));
    return m;
  });

  // Equal-weight mean adj close and mean daily return per common date
  const nn = commonDates.length;
  const meanClose: number[] = new Array(nn);
  const meanReturn: number[] = new Array(nn);
  const medianReturn: number[] = new Array(nn);

  for (let t = 0; t < nn; t++) {
    const d = commonDates[t];
    const closes: number[] = [];
    const rets: number[] = [];
    for (let s = 0; s < stocks.length; s++) {
      const idx = stockMaps[s].get(d);
      if (idx !== undefined) {
        if (!isNaN(stocks[s].adjClose[idx])) closes.push(stocks[s].adjClose[idx]);
        if (!isNaN(stocks[s].dailyReturn[idx])) rets.push(stocks[s].dailyReturn[idx]);
      }
    }
    meanClose[t] = closes.length > 0 ? closes.reduce((a, b) => a + b, 0) / closes.length : NaN;
    if (rets.length > 0) {
      meanReturn[t] = rets.reduce((a, b) => a + b, 0) / rets.length;
      const sorted = [...rets].sort((a, b) => a - b);
      medianReturn[t] = sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)];
    } else {
      meanReturn[t] = NaN;
      medianReturn[t] = NaN;
    }
  }

  // Cumulative equal-weight index (base 100)
  const eqIndex: number[] = [100];
  for (let i = 1; i < nn; i++) {
    eqIndex.push(!isNaN(meanReturn[i]) ? eqIndex[i - 1] * (1 + meanReturn[i]) : eqIndex[i - 1]);
  }

  // Rolling 20-day volatility (annualized)
  const vol20 = rollingStd(meanReturn, 20).map((v) => v * Math.sqrt(252));

  // Rolling 60-day Sharpe (annualized, rf ≈ 0)
  const rm60 = rollingMean(meanReturn, 60);
  const rs60 = rollingStd(meanReturn, 60);
  const sharpe60 = rm60.map((m, i) => {
    if (isNaN(m) || isNaN(rs60[i]) || rs60[i] === 0) return NaN;
    return (m * 252) / (rs60[i] * Math.sqrt(252));
  });

  // Number of constituents contributing per date
  const constituentCount: number[] = commonDates.map((d) => {
    let cnt = 0;
    for (let s = 0; s < stocks.length; s++) {
      const idx = stockMaps[s].get(d);
      if (idx !== undefined && !isNaN(stocks[s].adjClose[idx])) cnt++;
    }
    return cnt;
  });

  const src = `${idPrefix}:${groupName}`;
  const columns: AnalysisColumn[] = [
    makeCol(`${src}:constituents`, 'Constituents', constituentCount, src),
    makeCol(`${src}:mean-close`, 'Mean Adj Close', meanClose, src),
    makeCol(`${src}:mean-return`, 'Mean Daily Return', meanReturn, src),
    makeCol(`${src}:median-return`, 'Median Daily Return', medianReturn, src),
    makeCol(`${src}:eq-index`, 'Equal-Weight Index', eqIndex, src),
    makeCol(`${src}:vol20`, 'Volatility (20d ann.)', vol20, src),
    makeCol(`${src}:sharpe60`, 'Sharpe Ratio (60d ann.)', sharpe60, src),
  ];

  const label = category === 'sector-timeseries' ? 'Sector' : 'Industry';
  return {
    id: `${idPrefix}:${groupName}`,
    name: `${label}: ${groupName} \u2014 Time Series (${stocks.length} Stocks)`,
    rowCount: nn,
    columns,
    dates: commonDates,
    sourceType: 'stock',
    category,
    frequency: 'daily',
    sector: category === 'sector-timeseries' ? groupName : undefined,
    industry: category === 'industry-timeseries' ? groupName : undefined,
  };
}

function fromSectorTimeSeries(
  catalog: StockCatalogEntry[],
  cache: Record<string, Partial<{ historical: unknown }>>,
): AnalysisDataSet[] {
  const results: AnalysisDataSet[] = [];
  const groups = new Map<string, LoadedHistorical[]>();
  for (const entry of catalog) {
    const sect = entry.sector;
    if (!sect || sect === '\u2014' || sect === 'N/A') continue;
    const sc = cache[entry.symbol];
    if (!sc?.historical) continue;
    const lh = buildHistoricalForSymbol(entry.symbol, sc.historical);
    if (!lh) continue;
    if (!groups.has(sect)) groups.set(sect, []);
    groups.get(sect)!.push(lh);
  }
  for (const [sector, stocks] of groups) {
    const ds = buildTimeSeriesAggregate(sector, stocks, 'sector-timeseries', 'sector-ts');
    if (ds) results.push(ds);
  }
  return results;
}

function fromIndustryTimeSeries(
  catalog: StockCatalogEntry[],
  cache: Record<string, Partial<{ historical: unknown }>>,
): AnalysisDataSet[] {
  const results: AnalysisDataSet[] = [];
  const groups = new Map<string, LoadedHistorical[]>();
  for (const entry of catalog) {
    const ind = entry.industry;
    if (!ind || ind === '\u2014' || ind === 'N/A') continue;
    const sc = cache[entry.symbol];
    if (!sc?.historical) continue;
    const lh = buildHistoricalForSymbol(entry.symbol, sc.historical);
    if (!lh) continue;
    if (!groups.has(ind)) groups.set(ind, []);
    groups.get(ind)!.push(lh);
  }
  for (const [industry, stocks] of groups) {
    const ds = buildTimeSeriesAggregate(industry, stocks, 'industry-timeseries', 'industry-ts');
    if (ds) results.push(ds);
  }
  return results;
}

// ── Per-Sector stock-level datasets (one dataset per sector) ──

function fromPerSectorDatasets(entries: StockCatalogEntry[]): AnalysisDataSet[] {
  if (entries.length === 0) return [];
  const groups = new Map<string, StockCatalogEntry[]>();
  for (const e of entries) {
    if (e.sector && e.sector !== '\u2014' && e.sector !== 'N/A') {
      if (!groups.has(e.sector)) groups.set(e.sector, []);
      groups.get(e.sector)!.push(e);
    }
  }

  const result: AnalysisDataSet[] = [];
  for (const [sectorName, members] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (members.length < 2) continue;
    const columns: AnalysisColumn[] = CATALOG_METRIC_KEYS.map((key) => {
      const vals = members.map((e) => extractMetricVal(e, key));
      return makeCol(`sector:${sectorName}:${key}`, prettyLabel(key), vals, sectorName);
    }).filter((c) => c.validCount > 0);

    if (columns.length === 0) continue;

    // Also add sector-median reference column per metric (same value for all stocks = the sector median)
    for (const key of CATALOG_METRIC_KEYS) {
      const med = medianOf(members.map((e) => extractMetricVal(e, key)));
      if (!isFinite(med)) continue;
      const vals = members.map(() => med);
      columns.push(makeCol(`sector:${sectorName}:median:${key}`, `Sector Median ${prettyLabel(key)}`, vals, sectorName));
    }

    // Deviation: stock value - sector median
    for (const key of CATALOG_METRIC_KEYS) {
      const med = medianOf(members.map((e) => extractMetricVal(e, key)));
      if (!isFinite(med)) continue;
      const vals = members.map((e) => {
        const v = extractMetricVal(e, key);
        return isFinite(v) ? v - med : NaN;
      });
      const col = makeCol(`sector:${sectorName}:dev:${key}`, `\u0394 ${prettyLabel(key)}`, vals, sectorName);
      if (col.validCount > 0) columns.push(col);
    }

    result.push({
      id: `catalog:sector:${sectorName}`,
      name: `Sector: ${sectorName} \u2014 ${members.length} Stocks`,
      rowCount: members.length,
      columns,
      sourceType: 'stock',
      category: 'catalog-sector-stocks',
      frequency: 'snapshot',
      sector: sectorName,
    });
  }
  return result;
}

// ── Per-Industry stock-level datasets (one dataset per industry) ──

function fromPerIndustryDatasets(entries: StockCatalogEntry[]): AnalysisDataSet[] {
  if (entries.length === 0) return [];
  const groups = new Map<string, StockCatalogEntry[]>();
  for (const e of entries) {
    if (e.industry && e.industry !== '\u2014' && e.industry !== 'N/A') {
      if (!groups.has(e.industry)) groups.set(e.industry, []);
      groups.get(e.industry)!.push(e);
    }
  }

  const result: AnalysisDataSet[] = [];
  for (const [industryName, members] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (members.length < 2) continue;
    // Find sector for this industry (most common among members)
    const sectorCounts = new Map<string, number>();
    for (const m of members) {
      if (m.sector) sectorCounts.set(m.sector, (sectorCounts.get(m.sector) ?? 0) + 1);
    }
    const majorSector = [...sectorCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

    const columns: AnalysisColumn[] = CATALOG_METRIC_KEYS.map((key) => {
      const vals = members.map((e) => extractMetricVal(e, key));
      return makeCol(`industry:${industryName}:${key}`, prettyLabel(key), vals, industryName);
    }).filter((c) => c.validCount > 0);

    if (columns.length === 0) continue;

    // Industry-median reference columns
    for (const key of CATALOG_METRIC_KEYS) {
      const med = medianOf(members.map((e) => extractMetricVal(e, key)));
      if (!isFinite(med)) continue;
      const vals = members.map(() => med);
      columns.push(makeCol(`industry:${industryName}:median:${key}`, `Industry Median ${prettyLabel(key)}`, vals, industryName));
    }

    // Deviation: stock value - industry median
    for (const key of CATALOG_METRIC_KEYS) {
      const med = medianOf(members.map((e) => extractMetricVal(e, key)));
      if (!isFinite(med)) continue;
      const vals = members.map((e) => {
        const v = extractMetricVal(e, key);
        return isFinite(v) ? v - med : NaN;
      });
      const col = makeCol(`industry:${industryName}:dev:${key}`, `\u0394 ${prettyLabel(key)}`, vals, industryName);
      if (col.validCount > 0) columns.push(col);
    }

    result.push({
      id: `catalog:industry:${industryName}`,
      name: `Industry: ${industryName} \u2014 ${members.length} Stocks`,
      rowCount: members.length,
      columns,
      sourceType: 'stock',
      category: 'catalog-industry-stocks',
      frequency: 'snapshot',
      sector: majorSector,
      industry: industryName,
    });
  }
  return result;
}

// ── Adapters: Alpha Vantage ─────────────────────────────────

function fromAVEntry(entry: AVDatasetEntry): AnalysisDataSet | null {
  if (!entry.data || typeof entry.data !== 'object') return null;
  const data = entry.data as Record<string, unknown>;

  // AV time series: { "Meta Data": {...}, "Time Series (Daily)": { "2026-02-19": { "1. open": "...", ... } } }
  const tsKey = Object.keys(data).find((k) => /time series|technical|monthly|weekly/i.test(k));
  if (tsKey && typeof data[tsKey] === 'object' && data[tsKey] !== null) {
    const tsData = data[tsKey] as Record<string, Record<string, string>>;
    const sortedDates = Object.keys(tsData).sort();
    if (sortedDates.length === 0) return null;
    const dates = sortedDates.map(normDate);
    // Auto-detect column keys from first entry
    const firstEntry = tsData[sortedDates[0]];
    const colKeys = Object.keys(firstEntry ?? {});
    const columns: AnalysisColumn[] = colKeys.map((ck) => {
      // strip "1. ", "2. " prefixes
      const label = ck.replace(/^\d+\.\s*/, '');
      const vals = sortedDates.map((d) => parseNum(tsData[d]?.[ck]));
      return makeCol(`av:${entry.id}:${ck}`, label, vals, entry.symbol || 'AV');
    }).filter((c) => c.validCount > 0);

    if (columns.length === 0) return null;
    const catMap: Record<string, DataSourceCategory> = {
      timeseries: 'av-timeseries', technicals: 'av-technicals',
      economic: 'av-economic', commodities: 'av-commodities',
    };
    return {
      id: `av:${entry.id}`,
      name: `AV \u2014 ${entry.endpointLabel} (${entry.symbol || 'global'})`,
      rowCount: sortedDates.length,
      columns,
      dates,
      sourceType: 'av',
      category: catMap[entry.category] ?? 'av-timeseries',
      frequency: /daily/i.test(tsKey) ? 'daily' : /weekly/i.test(tsKey) ? 'weekly' : /monthly/i.test(tsKey) ? 'monthly' : 'daily',
      symbol: entry.symbol,
    };
  }

  // AV fundamentals / single-value objects — try to extract arrays
  if (Array.isArray(data.annualReports) || Array.isArray(data.quarterlyReports) || Array.isArray(data.annualEarnings) || Array.isArray(data.quarterlyEarnings)) {
    const columns: AnalysisColumn[] = [];
    const allDates: string[] = [];
    for (const [arrKey, arr] of Object.entries(data)) {
      if (!Array.isArray(arr) || arr.length === 0) continue;
      const rows = arr as Array<Record<string, string>>;
      const dateKey = Object.keys(rows[0]).find((k) => /date|fiscal/i.test(k));
      if (dateKey && allDates.length === 0) {
        allDates.push(...rows.map((r) => normDate(r[dateKey] ?? '')));
      }
      for (const field of Object.keys(rows[0])) {
        if (/date|fiscal|currency|report/i.test(field)) continue;
        const vals = rows.map((r) => parseNum(r[field]));
        if (vals.every((v) => isNaN(v))) continue;
        const label = field.replace(/([A-Z])/g, ' $1').trim();
        columns.push(makeCol(`av:${entry.id}:${arrKey}:${field}`, `${label} (${arrKey})`, vals, entry.symbol || 'AV'));
      }
    }
    if (columns.length > 0) {
      return {
        id: `av:${entry.id}`,
        name: `AV \u2014 ${entry.endpointLabel} (${entry.symbol || 'global'})`,
        rowCount: allDates.length || Math.max(...columns.map((c) => c.values.length)),
        columns,
        dates: allDates.length > 0 ? allDates : undefined,
        sourceType: 'av',
        category: 'av-fundamentals',
        frequency: Object.keys(data).some((k) => /annual/i.test(k)) ? 'annual' : 'quarterly',
        symbol: entry.symbol,
      };
    }
  }

  // AV economic indicators: { "name": "...", "data": [{ "date": "...", "value": "..." }] }
  if (Array.isArray(data.data)) {
    const rows = data.data as Array<{ date?: string; value?: string }>;
    const dates = rows.map((r) => normDate(r.date ?? ''));
    const vals = rows.map((r) => parseNum(r.value));
    if (vals.some((v) => !isNaN(v))) {
      const name = typeof data.name === 'string' ? data.name : entry.endpointLabel;
      return {
        id: `av:${entry.id}`,
        name: `AV \u2014 ${name}`,
        rowCount: rows.length,
        columns: [makeCol(`av:${entry.id}:value`, name, vals, 'AV')],
        dates,
        sourceType: 'av',
        category: 'av-economic',
        frequency: rows.length > 100 ? 'monthly' : rows.length > 20 ? 'quarterly' : 'annual',
      };
    }
  }

  return null;
}

// ── Adapter: Generic DataStore ──────────────────────────────

function fromDataSet(ds: DataSet): AnalysisDataSet | null {
  if (!ds.series?.length) return null;
  const columns: AnalysisColumn[] = [];
  const allDates: string[] = [];
  for (const ts of ds.series) {
    if (!ts.data?.length) continue;
    if (allDates.length === 0) {
      allDates.push(...ts.data.map((dp) => new Date(dp.timestamp).toISOString().slice(0, 10)));
    }
    for (const col of ts.schema.columns) {
      const vals = ts.data.map((dp) => {
        const v = dp.values[col.id];
        return v !== null && v !== undefined && isFinite(v) ? v : NaN;
      });
      columns.push({
        id: `ds:${ds.id}:${col.id}`,
        label: col.label,
        values: vals,
        validCount: vals.filter((v) => !isNaN(v)).length,
        missingCount: vals.filter((v) => isNaN(v)).length,
        source: ds.name,
        scale: { scaleLevel: col.scaleLevel, dataType: col.dataType, confidence: 1, reason: 'Schema-defined' },
      });
    }
  }
  if (columns.length === 0) return null;
  return { id: `ds:${ds.id}`, name: ds.name, rowCount: allDates.length || Math.max(...columns.map((c) => c.values.length)), columns, dates: allDates.length > 0 ? allDates : undefined, sourceType: 'dataset', category: 'dataset', frequency: 'unknown' };
}

// ── Hook ────────────────────────────────────────────────────

export function useAnalysisData() {
  const catalog = useStockDataStore((s) => s.catalog);
  const cache = useStockDataStore((s) => s.cache);
  const loadCatalog = useStockDataStore((s) => s.loadCatalog);
  const selectStock = useStockDataStore((s) => s.selectStock);

  const loadFileForSymbol = useStockDataStore((s) => s.loadFileForSymbol);

  const avDatasets = useAVDatasetStore((s) => s.datasets);
  const avEntries = useAVDatasetStore((s) => s.activeEntries);
  const avBrowse = useAVDatasetStore((s) => s.browseDataset);
  const avLoaded = useAVDatasetStore((s) => s.loaded);
  const avLoadDatasets = useAVDatasetStore((s) => s.loadDatasets);

  const dataSets = useDataStore((s) => s.dataSets);

  /** User-imported datasets (file uploads, API pulls, etc.) */
  const [importedDatasets, setImportedDatasets] = useState<AnalysisDataSet[]>([]);

  /** Add a dataset from the import dialog */
  const addImportedDataset = useCallback((ds: AnalysisDataSet) => {
    setImportedDatasets((prev) => [...prev.filter((p) => p.id !== ds.id), ds]);
  }, []);

  /** All available analysis datasets from every source */
  const datasets = useMemo<AnalysisDataSet[]>(() => {
    const result: AnalysisDataSet[] = [];

    // ── 1. Catalog cross-section metrics (all stocks at once) ──
    if (catalog.length > 0) {
      const catDs = fromCatalogMetrics(catalog);
      if (catDs) result.push(catDs);

      // Sector aggregates (one row per sector)
      const sectorAgg = fromSectorAggregates(catalog);
      if (sectorAgg) result.push(sectorAgg);

      // Industry aggregates (one row per industry)
      const industryAgg = fromIndustryAggregates(catalog);
      if (industryAgg) result.push(industryAgg);

      // Per-sector stock-level datasets (e.g. "Sector: Healthcare — 45 Stocks")
      result.push(...fromPerSectorDatasets(catalog));

      // Per-industry stock-level datasets (e.g. "Industry: Consumer Electronics — 12 Stocks")
      result.push(...fromPerIndustryDatasets(catalog));
    }

    // ── 2. Per-symbol stock data (all cached sub-types) ──
    for (const entry of catalog) {
      const sc = cache[entry.symbol];
      if (!sc) continue;

      // Propagate stock metadata from catalog entry
      const meta: StockMeta = {
        sector: entry.sector || undefined,
        industry: entry.industry || undefined,
        stockName: entry.name || undefined,
      };

      // Historical OHLCV
      if (sc.historical) {
        const rows = extractHistoricalRows(sc.historical as StockHistorical, entry.symbol);
        const ds = fromHistorical(entry.symbol, rows, meta);
        if (ds) result.push(ds);
      }

      // Financial statements
      if (sc.financials) {
        const ds = fromFinancials(entry.symbol, sc.financials as StockFinancials, meta);
        if (ds) result.push(ds);
      }

      // Key statistics
      if (sc.statistics) {
        const ds = fromStatistics(entry.symbol, sc.statistics as StockStatistics, meta);
        if (ds) result.push(ds);
      }

      // Analyst estimates
      if (sc.analysis) {
        const ds = fromAnalysis(entry.symbol, sc.analysis as StockAnalysis, meta);
        if (ds) result.push(ds);
      }

      // Summary
      if (sc.summary) {
        const ds = fromSummary(entry.symbol, sc.summary as StockSummary, meta);
        if (ds) result.push(ds);
      }
    }

    // ── 2b. Sector & Industry time-series aggregation (from loaded historicals) ──
    if (catalog.length > 0) {
      result.push(...fromSectorTimeSeries(catalog, cache as Record<string, Partial<{ historical: unknown }>>));
      result.push(...fromIndustryTimeSeries(catalog, cache as Record<string, Partial<{ historical: unknown }>>));
    }

    // ── 3. Alpha Vantage stored entries ──
    for (const entry of avEntries) {
      const ds = fromAVEntry(entry);
      if (ds) result.push(ds);
    }

    // ── 4. Generic DataStore datasets ──
    for (const ds of Object.values(dataSets)) {
      const ads = fromDataSet(ds);
      if (ads) result.push(ads);
    }

    // ── 5. User-imported datasets ──
    result.push(...importedDatasets);

    return result;
  }, [catalog, cache, avEntries, dataSets, importedDatasets]);

  /** Load a stock's full data (all sub-types) if not already cached */
  const ensureStockData = useCallback(async (symbol: string) => {
    const symbolCache = cache[symbol] ?? {};
    // selectStock loads summary/profile/historical
    if (!symbolCache.historical) {
      await selectStock(symbol);
    }
    // Load remaining data types that selectStock doesn't cover
    const extras: Array<'financials' | 'statistics' | 'analysis'> = ['financials', 'statistics', 'analysis'];
    await Promise.all(
      extras.filter((k) => !cache[symbol]?.[k]).map((k) => loadFileForSymbol(symbol, k)),
    );
  }, [cache, selectStock, loadFileForSymbol]);

  /** Load AV datasets from IndexedDB if not yet loaded */
  const ensureAVData = useCallback(async () => {
    if (!avLoaded) {
      await avLoadDatasets();
    }
    // Browse each AV dataset to load entries
    for (const ds of avDatasets) {
      await avBrowse(ds.id);
    }
  }, [avLoaded, avLoadDatasets, avDatasets, avBrowse]);

  return {
    datasets,
    catalog,
    loadCatalog,
    ensureStockData,
    ensureAVData,
    avDatasets,
    addImportedDataset,
  };
}
