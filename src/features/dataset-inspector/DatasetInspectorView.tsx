/* ============================================================
   DATASET INSPECTOR VIEW
   ============================================================
   Aggregated sector/industry-level analysis dashboard.
   • Scatter plots: any metric vs any metric, grouped by sector/industry
   • Heatmaps: sector × metric matrix with color-coded cells
   • All data aggregated from StockCatalogEntry metrics
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ZAxis, Cell, Legend,
} from 'recharts';
import { useStockDataStore } from '../../stores';
import type { StockCatalogEntry, StockCatalogMetrics } from '../../domain/stockData.types';
import './DatasetInspectorView.css';

// ── Metric definitions ──────────────────────────────────────

interface MetricDef {
  key: string;
  label: string;
  category: string;
  accessor: (m: StockCatalogMetrics) => number;
  format?: (v: number) => string;
  unit?: string;
}

const fmtPct = (v: number) => `${v.toFixed(2)}%`;
const fmtRatio = (v: number) => v.toFixed(2);
const fmtBig = (v: number) => {
  if (Math.abs(v) >= 1e12) return `${(v / 1e12).toFixed(1)}T`;
  if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return v.toFixed(1);
};
const fmtNum = (v: number) => v.toFixed(2);

const METRICS: MetricDef[] = [
  // Valuation
  { key: 'trailingPE',      label: 'Trailing P/E',          category: 'Valuation',    accessor: (m) => m.trailingPE,      format: fmtRatio },
  { key: 'forwardPE',       label: 'Forward P/E',           category: 'Valuation',    accessor: (m) => m.forwardPE,       format: fmtRatio },
  { key: 'pegRatio',        label: 'PEG Ratio',             category: 'Valuation',    accessor: (m) => m.pegRatio,        format: fmtRatio },
  { key: 'priceSales',      label: 'Price/Sales',           category: 'Valuation',    accessor: (m) => m.priceSales,      format: fmtRatio },
  { key: 'priceBook',       label: 'Price/Book',            category: 'Valuation',    accessor: (m) => m.priceBook,       format: fmtRatio },
  { key: 'evRevenue',       label: 'EV/Revenue',            category: 'Valuation',    accessor: (m) => m.evRevenue,       format: fmtRatio },
  { key: 'evEbitda',        label: 'EV/EBITDA',             category: 'Valuation',    accessor: (m) => m.evEbitda,        format: fmtRatio },
  { key: 'marketCapNum',    label: 'Market Cap',            category: 'Valuation',    accessor: (m) => m.marketCapNum,    format: fmtBig },
  { key: 'enterpriseValue', label: 'Enterprise Value',      category: 'Valuation',    accessor: (m) => m.enterpriseValue, format: fmtBig },
  // Profitability
  { key: 'profitMargin',    label: 'Profit Margin',         category: 'Profitability', accessor: (m) => m.profitMargin,    format: fmtPct, unit: '%' },
  { key: 'operatingMargin', label: 'Operating Margin',      category: 'Profitability', accessor: (m) => m.operatingMargin, format: fmtPct, unit: '%' },
  { key: 'returnOnAssets',  label: 'Return on Assets',      category: 'Profitability', accessor: (m) => m.returnOnAssets,  format: fmtPct, unit: '%' },
  { key: 'returnOnEquity',  label: 'Return on Equity',      category: 'Profitability', accessor: (m) => m.returnOnEquity,  format: fmtPct, unit: '%' },
  // Income
  { key: 'revenue',         label: 'Revenue',               category: 'Income',       accessor: (m) => m.revenue,         format: fmtBig },
  { key: 'grossProfit',     label: 'Gross Profit',          category: 'Income',       accessor: (m) => m.grossProfit,     format: fmtBig },
  { key: 'ebitda',          label: 'EBITDA',                category: 'Income',       accessor: (m) => m.ebitda,          format: fmtBig },
  { key: 'netIncome',       label: 'Net Income',            category: 'Income',       accessor: (m) => m.netIncome,       format: fmtBig },
  { key: 'dilutedEPS',      label: 'Diluted EPS',           category: 'Income',       accessor: (m) => m.dilutedEPS,      format: fmtNum },
  { key: 'revenueGrowthQoQ',label: 'Revenue Growth QoQ',   category: 'Income',       accessor: (m) => m.revenueGrowthQoQ,format: fmtPct, unit: '%' },
  { key: 'earningsGrowthQoQ',label:'Earnings Growth QoQ',  category: 'Income',       accessor: (m) => m.earningsGrowthQoQ,format: fmtPct, unit: '%' },
  // Balance
  { key: 'debtToEquity',    label: 'Debt/Equity',           category: 'Balance',      accessor: (m) => m.debtToEquity,    format: fmtRatio },
  { key: 'currentRatio',    label: 'Current Ratio',         category: 'Balance',      accessor: (m) => m.currentRatio,    format: fmtRatio },
  { key: 'totalDebt',       label: 'Total Debt',            category: 'Balance',      accessor: (m) => m.totalDebt,       format: fmtBig },
  { key: 'totalCash',       label: 'Total Cash',            category: 'Balance',      accessor: (m) => m.totalCash,       format: fmtBig },
  // Trading
  { key: 'beta',            label: 'Beta',                  category: 'Trading',      accessor: (m) => m.beta,            format: fmtRatio },
  { key: 'fiftyTwoWeekChange', label: '52-Week Change',     category: 'Trading',      accessor: (m) => m.fiftyTwoWeekChange, format: fmtPct, unit: '%' },
  { key: 'dividendYield',   label: 'Dividend Yield',        category: 'Trading',      accessor: (m) => m.dividendYield,   format: fmtPct, unit: '%' },
  // Ownership
  { key: 'heldByInsiders',  label: 'Insider Ownership',     category: 'Ownership',    accessor: (m) => m.heldByInsiders,  format: fmtPct, unit: '%' },
  { key: 'heldByInstitutions',label:'Institutional Own.',   category: 'Ownership',    accessor: (m) => m.heldByInstitutions, format: fmtPct, unit: '%' },
  { key: 'shortPercentFloat',label:'Short % Float',         category: 'Ownership',    accessor: (m) => m.shortPercentFloat, format: fmtPct, unit: '%' },
];

const METRIC_CATEGORIES = [...new Set(METRICS.map((m) => m.category))];

// ── Sector color palette ────────────────────────────────────

const SECTOR_COLORS = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6',
  '#06b6d4', '#ec4899', '#14b8a6', '#f97316', '#6366f1',
  '#84cc16', '#e11d48',
];

// ── Aggregation types ───────────────────────────────────────

type AggMode = 'mean' | 'median' | 'min' | 'max' | 'sum';
type GroupBy = 'sector' | 'industry';
type ViewMode = 'scatter' | 'heatmap' | 'correlation';
type CorrType = 'metrics' | 'entities';
type CorrScope = 'all' | 'sector' | 'industry';
type EntityLevel = 'sector' | 'industry' | 'company';
type SimilarityMethod = 'pearson' | 'spearman' | 'cosine' | 'euclidean';

/** Info texts for each method — shown in info tooltip */
const METHOD_INFO: Record<SimilarityMethod, { label: string; short: string; long: string }> = {
  pearson: {
    label: 'Pearson r',
    short: 'Lineare Korrelation',
    long: 'Misst die lineare Beziehung zwischen zwei Variablen. Werte: -1 (perfekt negativ) bis +1 (perfekt positiv). Empfindlich gegenüber Ausreißern. Bei Entity-Vergleich werden die Metrik-Vektoren z-normalisiert.',
  },
  spearman: {
    label: 'Spearman ρ',
    short: 'Rang-Korrelation',
    long: 'Misst die monotone Beziehung anhand von Rängen statt Rohwerten. Robust gegenüber Ausreißern und nicht-linearen Zusammenhängen. Ideal wenn die Rangordnung der Metriken wichtiger ist als die absoluten Werte.',
  },
  cosine: {
    label: 'Cosine Similarity',
    short: 'Winkel-Ähnlichkeit',
    long: 'Misst den Kosinus des Winkels zwischen zwei Vektoren im Metrik-Raum. Werte: -1 bis +1. Unabhängig von der Magnitude — fokussiert auf die "Richtung" des Profils. Auf z-normalisierten Daten berechnet.',
  },
  euclidean: {
    label: 'Euclidean Distance',
    short: 'Euklidischer Abstand',
    long: 'Misst den geometrischen Abstand im Metrik-Raum. Wird in eine Ähnlichkeit umgerechnet: sim = 1/(1+d). Werte: 0 (völlig verschieden) bis 1 (identisch). Auf z-normalisierten Daten berechnet.',
  },
};

const CORR_TYPE_INFO: Record<CorrType, { title: string; desc: string }> = {
  metrics: {
    title: 'Metric × Metric',
    desc: 'Korreliert Metriken untereinander über alle Aktien. Jede Aktie ist ein Datenpunkt. Zeigt z.B. ob P/E und Profit Margin zusammenhängen. Min. 3 Aktien im Scope benötigt.',
  },
  entities: {
    title: 'Entity × Entity',
    desc: 'Vergleicht Sektoren, Branchen oder einzelne Unternehmen anhand ihres Metrik-Profils. Die ausgewählten Metriken bilden die Dimensionen des Profil-Vektors. Z-Normalisierung sorgt für gleiche Gewichtung aller Metriken.',
  },
};

interface AggregatedGroup {
  name: string;
  count: number;
  entries: StockCatalogEntry[];
  aggregated: Record<string, number>;
  /** How many valid (finite) values contributed to each metric's aggregation */
  validCounts: Record<string, number>;
}

function aggregate(values: number[], mode: AggMode): number {
  const valid = values.filter((v) => isFinite(v));
  if (valid.length === 0) return NaN;
  switch (mode) {
    case 'mean':
      return valid.reduce((a, b) => a + b, 0) / valid.length;
    case 'median': {
      const sorted = [...valid].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }
    case 'min':
      return Math.min(...valid);
    case 'max':
      return Math.max(...valid);
    case 'sum':
      return valid.reduce((a, b) => a + b, 0);
  }
}

function groupEntries(
  catalog: StockCatalogEntry[],
  groupBy: GroupBy,
  aggMode: AggMode,
  metricAggOverrides?: Record<string, AggMode>,
): AggregatedGroup[] {
  const groups = new Map<string, StockCatalogEntry[]>();
  for (const entry of catalog) {
    const key = groupBy === 'sector' ? entry.sector : entry.industry;
    if (!key || key === '—' || key === 'N/A') continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(entry);
  }

  const result: AggregatedGroup[] = [];
  for (const [name, entries] of groups) {
    if (entries.length < 1) continue;
    const aggregated: Record<string, number> = {};
    const validCounts: Record<string, number> = {};
    for (const metric of METRICS) {
      const values = entries.map((e) => metric.accessor(e.metrics));
      const valid = values.filter((v) => isFinite(v));
      const effMode = metricAggOverrides?.[metric.key] ?? aggMode;
      aggregated[metric.key] = aggregate(values, effMode);
      validCounts[metric.key] = valid.length;
    }
    result.push({ name, count: entries.length, entries, aggregated, validCounts });
  }

  return result.sort((a, b) => b.count - a.count);
}

// ── Correlation computation ──────────────────────────────────

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (isFinite(xs[i]) && isFinite(ys[i])) pairs.push([xs[i], ys[i]]);
  }
  const n = pairs.length;
  if (n < 3) return NaN;
  const mx = pairs.reduce((s, p) => s + p[0], 0) / n;
  const my = pairs.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of pairs) {
    const dx = x - mx;
    const dy = y - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return NaN;
  return sxy / Math.sqrt(sxx * syy);
}

interface CorrelationMatrix {
  keys: string[];
  labels: string[];
  matrix: number[][];
}

function computeCorrelationMatrix(
  catalog: StockCatalogEntry[],
  metricKeys: string[],
): CorrelationMatrix {
  const defs = metricKeys.map((k) => METRICS.find((m) => m.key === k)!).filter(Boolean);
  const vectors: number[][] = defs.map((d) =>
    catalog.map((e) => d.accessor(e.metrics)),
  );
  const n = defs.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const r = pearsonCorrelation(vectors[i], vectors[j]);
      matrix[i][j] = r;
      matrix[j][i] = r;
    }
  }
  return {
    keys: defs.map((d) => d.key),
    labels: defs.map((d) => d.label),
    matrix,
  };
}

// ── Z-score normalization ────────────────────────────────────

function zNormalize(
  entities: { key: string; label: string; values: Record<string, number> }[],
  metricKeys: string[],
): Record<string, number>[] {
  // Compute mean & stddev per metric across all entities
  const stats = new Map<string, { mean: number; std: number }>();
  for (const mk of metricKeys) {
    const vals = entities.map((e) => e.values[mk]).filter(isFinite);
    if (vals.length < 2) { stats.set(mk, { mean: 0, std: 0 }); continue; }
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length;
    stats.set(mk, { mean, std: Math.sqrt(variance) || 1 });
  }
  return entities.map((e) => {
    const z: Record<string, number> = {};
    for (const mk of metricKeys) {
      const s = stats.get(mk)!;
      const raw = e.values[mk];
      z[mk] = isFinite(raw) && s.std > 0 ? (raw - s.mean) / s.std : NaN;
    }
    return z;
  });
}

// ── Spearman rank correlation ────────────────────────────────

function spearmanCorrelation(xs: number[], ys: number[]): number {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (isFinite(xs[i]) && isFinite(ys[i])) pairs.push([xs[i], ys[i]]);
  }
  if (pairs.length < 3) return NaN;
  const rankArr = (arr: number[]) => {
    const sorted = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const ranks = new Array<number>(arr.length);
    let k = 0;
    while (k < sorted.length) {
      let end = k + 1;
      while (end < sorted.length && sorted[end].v === sorted[k].v) end++;
      const avgRank = (k + end + 1) / 2;
      for (let m = k; m < end; m++) ranks[sorted[m].i] = avgRank;
      k = end;
    }
    return ranks;
  };
  const xRanks = rankArr(pairs.map((p) => p[0]));
  const yRanks = rankArr(pairs.map((p) => p[1]));
  return pearsonCorrelation(xRanks, yRanks);
}

// ── Cosine similarity ────────────────────────────────────────

function cosineSimilarity(xs: number[], ys: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  let count = 0;
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (!isFinite(xs[i]) || !isFinite(ys[i])) continue;
    dot += xs[i] * ys[i];
    magA += xs[i] ** 2;
    magB += ys[i] ** 2;
    count++;
  }
  if (count < 2 || magA === 0 || magB === 0) return NaN;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

// ── Euclidean distance → similarity ──────────────────────────

function euclideanSimilarity(xs: number[], ys: number[]): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (!isFinite(xs[i]) || !isFinite(ys[i])) continue;
    sum += (xs[i] - ys[i]) ** 2;
    count++;
  }
  if (count < 2) return NaN;
  const dist = Math.sqrt(sum);
  return 1 / (1 + dist);
}

/** Dispatch to the selected similarity function */
function computeSimilarity(xs: number[], ys: number[], method: SimilarityMethod): number {
  switch (method) {
    case 'pearson': return pearsonCorrelation(xs, ys);
    case 'spearman': return spearmanCorrelation(xs, ys);
    case 'cosine': return cosineSimilarity(xs, ys);
    case 'euclidean': return euclideanSimilarity(xs, ys);
  }
}

/** Entity × Entity similarity: compare entities by their z-normalized metric profile vectors */
function computeEntityCorrelationMatrix(
  entities: { key: string; label: string; values: Record<string, number> }[],
  metricKeys: string[],
  method: SimilarityMethod,
): CorrelationMatrix {
  const n = entities.length;
  // Z-normalize for fair weighting
  const zProfiles = zNormalize(entities, metricKeys);
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    matrix[i][i] = method === 'euclidean' ? 1 : 1;
    for (let j = i + 1; j < n; j++) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const mk of metricKeys) {
        const x = zProfiles[i][mk];
        const y = zProfiles[j][mk];
        if (isFinite(x) && isFinite(y)) {
          xs.push(x);
          ys.push(y);
        }
      }
      const r = computeSimilarity(xs, ys, method);
      matrix[i][j] = r;
      matrix[j][i] = r;
    }
  }
  return {
    keys: entities.map((e) => e.key),
    labels: entities.map((e) => e.label),
    matrix,
  };
}

/** Single-metric entity comparison — shows each entity's value for a single metric,
 *  and computes pairwise similarity on the rank of that one value across all entities */
function computeSingleMetricEntityMatrix(
  entities: { key: string; label: string; values: Record<string, number> }[],
  metricKey: string,
): { matrix: CorrelationMatrix; values: number[] } {
  const n = entities.length;
  const vals = entities.map((e) => e.values[metricKey]);
  // For single values: compute absolute-difference-based similarity: 1 - |a-b|/range
  const validVals = vals.filter(isFinite);
  const range = validVals.length > 1 ? Math.max(...validVals) - Math.min(...validVals) : 1;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      if (!isFinite(vals[i]) || !isFinite(vals[j])) {
        matrix[i][j] = NaN;
        matrix[j][i] = NaN;
      } else {
        const sim = range > 0 ? 1 - Math.abs(vals[i] - vals[j]) / range : 1;
        matrix[i][j] = sim;
        matrix[j][i] = sim;
      }
    }
  }
  return {
    matrix: {
      keys: entities.map((e) => e.key),
      labels: entities.map((e) => e.label),
      matrix,
    },
    values: vals,
  };
}

function corrColor(r: number): string {
  if (!isFinite(r)) return 'var(--color-bg-tertiary, #1a1a2e)';
  // -1 (red) → 0 (neutral dark) → +1 (blue)
  const t = (r + 1) / 2; // 0..1
  if (t < 0.5) {
    const s = t / 0.5;
    const red = Math.round(220 - 120 * s);
    const green = Math.round(50 + 50 * s);
    const blue = Math.round(50 + 50 * s);
    return `rgb(${red},${green},${blue})`;
  }
  const s = (t - 0.5) / 0.5;
  const red = Math.round(100 - 70 * s);
  const green = Math.round(100 - 10 * s);
  const blue = Math.round(100 + 155 * s);
  return `rgb(${red},${green},${blue})`;
}

// ── Heatmap color scale ─────────────────────────────────────

function heatColor(value: number, min: number, max: number): string {
  if (!isFinite(value) || !isFinite(min) || !isFinite(max) || min === max) {
    return 'var(--color-bg-tertiary, #1a1a2e)';
  }
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  // Blue → Cyan → Green → Yellow → Red
  if (t < 0.25) {
    const s = t / 0.25;
    const r = Math.round(30 * (1 - s));
    const g = Math.round(60 + 140 * s);
    const b = Math.round(200 + 55 * s);
    return `rgb(${r},${g},${b})`;
  }
  if (t < 0.5) {
    const s = (t - 0.25) / 0.25;
    const r = Math.round(30 * s);
    const g = Math.round(200 - 10 * s);
    const b = Math.round(255 - 155 * s);
    return `rgb(${r},${g},${b})`;
  }
  if (t < 0.75) {
    const s = (t - 0.5) / 0.25;
    const r = Math.round(30 + 195 * s);
    const g = Math.round(190 - 10 * s);
    const b = Math.round(100 - 70 * s);
    return `rgb(${r},${g},${b})`;
  }
  const s = (t - 0.75) / 0.25;
  const r = Math.round(225 + 30 * s);
  const g = Math.round(180 - 130 * s);
  const b = Math.round(30 - 20 * s);
  return `rgb(${r},${g},${b})`;
}

// ── Custom scatter tooltip ──────────────────────────────────

interface ScatterTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: Record<string, unknown> }>;
  xLabel: string;
  yLabel: string;
  xFormat: (v: number) => string;
  yFormat: (v: number) => string;
}

const ScatterTooltipContent: FC<ScatterTooltipProps> = ({
  active, payload, xLabel, yLabel, xFormat, yFormat,
}) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="di__tooltip">
      <div className="di__tooltip-name">{String(d.name)}</div>
      <div className="di__tooltip-row">
        <span className="di__tooltip-label">{xLabel}:</span>
        <span className="di__tooltip-value">{xFormat(d.x as number)}</span>
      </div>
      <div className="di__tooltip-row">
        <span className="di__tooltip-label">{yLabel}:</span>
        <span className="di__tooltip-value">{yFormat(d.y as number)}</span>
      </div>
      <div className="di__tooltip-count">{String(d.count)} companies</div>
    </div>
  );
};

// ── Info Tooltip component ──────────────────────────────────

const InfoTip: FC<{ text: string }> = ({ text }) => {
  const [open, setOpen] = useState(false);
  return (
    <span className="di__info-wrap">
      <button
        className="di__info-btn"
        onClick={() => setOpen((v) => !v)}
        title="Info"
        type="button"
      >
        i
      </button>
      {open && (
        <div className="di__info-popup">
          {text}
          <button className="di__info-close" onClick={() => setOpen(false)} type="button">\u00d7</button>
        </div>
      )}
    </span>
  );
};

// ── Main component ──────────────────────────────────────────

export const DatasetInspectorView: FC = () => {
  const catalog = useStockDataStore((s) => s.catalog);
  const loadCatalog = useStockDataStore((s) => s.loadCatalog);

  // View settings
  const [viewMode, setViewMode] = useState<ViewMode>('scatter');
  const [groupBy, setGroupBy] = useState<GroupBy>('sector');
  const [aggMode, setAggMode] = useState<AggMode>('median');
  const [xMetric, setXMetric] = useState('trailingPE');
  const [yMetric, setYMetric] = useState('profitMargin');
  const [heatMetrics, setHeatMetrics] = useState<string[]>([
    'trailingPE', 'profitMargin', 'returnOnEquity', 'beta',
    'dividendYield', 'debtToEquity', 'revenueGrowthQoQ', 'marketCapNum',
  ]);
  const [corrMetrics, setCorrMetrics] = useState<string[]>([
    'trailingPE', 'forwardPE', 'profitMargin', 'operatingMargin',
    'returnOnEquity', 'returnOnAssets', 'beta', 'dividendYield',
    'debtToEquity', 'revenueGrowthQoQ', 'priceSales', 'priceBook',
  ]);
  const [corrType, setCorrType] = useState<CorrType>('entities');
  const [corrScope, setCorrScope] = useState<CorrScope>('all');
  const [corrScopeValue, setCorrScopeValue] = useState<string>('');
  const [entityLevel, setEntityLevel] = useState<EntityLevel>('sector');
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [companyFilter, setCompanyFilter] = useState('');
  const [simMethod, setSimMethod] = useState<SimilarityMethod>('pearson');
  const [singleMetricMode, setSingleMetricMode] = useState(false);
  const [singleMetricKey, setSingleMetricKey] = useState('trailingPE');
  const [includeBenchmark, setIncludeBenchmark] = useState(false);
  const [metricAggOverrides, setMetricAggOverrides] = useState<Record<string, AggMode>>({});
  const [highlightedGroup, setHighlightedGroup] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('');

  // Load catalog if empty
  useMemo(() => {
    if (catalog.length === 0) loadCatalog();
  }, [catalog.length, loadCatalog]);

  // Unique values for correlation scope selectors
  const uniqueSectors = useMemo(
    () => [...new Set(catalog.map((e) => e.sector).filter((s) => s && s !== '—' && s !== 'N/A'))].sort(),
    [catalog],
  );
  const uniqueIndustries = useMemo(
    () => [...new Set(catalog.map((e) => e.industry).filter((s) => s && s !== '—' && s !== 'N/A'))].sort(),
    [catalog],
  );
  const uniqueCompanies = useMemo(
    () =>
      catalog
        .filter((e) => e.symbol)
        .map((e) => ({ symbol: e.symbol, name: e.name || e.symbol }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [catalog],
  );

  // Aggregated groups
  const groups = useMemo(
    () => groupEntries(catalog, groupBy, aggMode, metricAggOverrides),
    [catalog, groupBy, aggMode, metricAggOverrides],
  );

  // Sector color map
  const colorMap = useMemo(() => {
    const map = new Map<string, string>();
    groups.forEach((g, i) => map.set(g.name, SECTOR_COLORS[i % SECTOR_COLORS.length]));
    return map;
  }, [groups]);

  // Scatter data
  const xDef = METRICS.find((m) => m.key === xMetric) ?? METRICS[0];
  const yDef = METRICS.find((m) => m.key === yMetric) ?? METRICS[1];

  const scatterData = useMemo(() => {
    return groups
      .map((g) => ({
        name: g.name,
        x: g.aggregated[xMetric],
        y: g.aggregated[yMetric],
        count: g.count,
        color: colorMap.get(g.name) ?? '#666',
      }))
      .filter((d) => isFinite(d.x) && isFinite(d.y));
  }, [groups, xMetric, yMetric, colorMap]);

  // Heatmap data: metric ranges for normalization
  const heatmapData = useMemo(() => {
    const ranges: Record<string, { min: number; max: number }> = {};
    for (const mk of heatMetrics) {
      const vals = groups.map((g) => g.aggregated[mk]).filter(isFinite);
      if (vals.length) {
        ranges[mk] = { min: Math.min(...vals), max: Math.max(...vals) };
      }
    }
    return { groups, ranges };
  }, [groups, heatMetrics]);

  // Filtered catalog for metric × metric correlation scope
  const corrCatalog = useMemo(() => {
    if (corrScope === 'all' || !corrScopeValue) return catalog;
    if (corrScope === 'sector') return catalog.filter((e) => e.sector === corrScopeValue);
    return catalog.filter((e) => e.industry === corrScopeValue);
  }, [catalog, corrScope, corrScopeValue]);

  // Metric × Metric correlation matrix (supports method selection)
  const corrMetricMatrix = useMemo(() => {
    if (corrType !== 'metrics') return { keys: [], labels: [], matrix: [] };
    if (simMethod === 'pearson') return computeCorrelationMatrix(corrCatalog, corrMetrics);
    // For Spearman on metric × metric: each metric is a vector of stock values
    const defs = corrMetrics.map((k) => METRICS.find((m) => m.key === k)!).filter(Boolean);
    const vectors: number[][] = defs.map((d) =>
      corrCatalog.map((e) => d.accessor(e.metrics)),
    );
    const n = defs.length;
    const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      matrix[i][i] = 1;
      for (let j = i + 1; j < n; j++) {
        const r = computeSimilarity(vectors[i], vectors[j], simMethod);
        matrix[i][j] = r;
        matrix[j][i] = r;
      }
    }
    return { keys: defs.map((d) => d.key), labels: defs.map((d) => d.label), matrix };
  }, [corrType, corrCatalog, corrMetrics, simMethod]);

  // Build entity list (shared for multi- and single-metric modes)
  const entityList = useMemo(() => {
    if (corrType !== 'entities') return [];
    if (entityLevel === 'sector' || entityLevel === 'industry') {
      const gby: GroupBy = entityLevel === 'sector' ? 'sector' : 'industry';
      const entityGroups = groupEntries(catalog, gby, 'median');
      return entityGroups.slice(0, 30).map((g) => ({
        key: g.name,
        label: `${g.name} (${g.count})`,
        values: g.aggregated,
      }));
    }
    // Company level
    if (selectedCompanies.length < 2) return [];
    const companyEntities = selectedCompanies
      .map((sym) => catalog.find((e) => e.symbol === sym))
      .filter(Boolean)
      .map((e) => ({
        key: e!.symbol,
        label: `${e!.name} (${e!.symbol})`,
        values: Object.fromEntries(
          METRICS.map((m) => [m.key, m.accessor(e!.metrics)]),
        ),
      }));

    // Optionally include sector/industry benchmark aggregates
    if (includeBenchmark && companyEntities.length >= 2) {
      const selectedEntries = selectedCompanies
        .map((sym) => catalog.find((e) => e.symbol === sym))
        .filter(Boolean) as StockCatalogEntry[];
      // Collect unique sectors and industries of selected companies
      const sectors = new Set(selectedEntries.map((e) => e.sector).filter((s) => s && s !== '—' && s !== 'N/A'));
      const industries = new Set(selectedEntries.map((e) => e.industry).filter((s) => s && s !== '—' && s !== 'N/A'));
      // Build sector benchmarks
      for (const sector of sectors) {
        const sectorEntries = catalog.filter((e) => e.sector === sector);
        if (sectorEntries.length < 2) continue;
        const agg: Record<string, number> = {};
        for (const metric of METRICS) {
          const vals = sectorEntries.map((e) => metric.accessor(e.metrics)).filter(isFinite);
          if (vals.length > 0) {
            const sorted = [...vals].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            agg[metric.key] = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
          } else {
            agg[metric.key] = NaN;
          }
        }
        companyEntities.push({
          key: `_benchmark_sector_${sector}`,
          label: `[Sector] ${sector} (${sectorEntries.length})`,
          values: agg,
        });
      }
      // Build industry benchmarks
      for (const industry of industries) {
        const industryEntries = catalog.filter((e) => e.industry === industry);
        if (industryEntries.length < 2) continue;
        const agg: Record<string, number> = {};
        for (const metric of METRICS) {
          const vals = industryEntries.map((e) => metric.accessor(e.metrics)).filter(isFinite);
          if (vals.length > 0) {
            const sorted = [...vals].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            agg[metric.key] = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
          } else {
            agg[metric.key] = NaN;
          }
        }
        companyEntities.push({
          key: `_benchmark_industry_${industry}`,
          label: `[Industry] ${industry} (${industryEntries.length})`,
          values: agg,
        });
      }
    }

    return companyEntities;
  }, [corrType, entityLevel, catalog, selectedCompanies, includeBenchmark]);

  // Entity × Entity multi-metric similarity matrix
  const entityMatrix = useMemo(() => {
    if (corrType !== 'entities' || singleMetricMode || entityList.length < 2)
      return { keys: [], labels: [], matrix: [] } as CorrelationMatrix;
    return computeEntityCorrelationMatrix(entityList, corrMetrics, simMethod);
  }, [corrType, singleMetricMode, entityList, corrMetrics, simMethod]);

  // Entity × Entity single-metric comparison
  const singleMetricResult = useMemo(() => {
    if (corrType !== 'entities' || !singleMetricMode || entityList.length < 2)
      return null;
    return computeSingleMetricEntityMatrix(entityList, singleMetricKey);
  }, [corrType, singleMetricMode, entityList, singleMetricKey]);

  // Active correlation matrix (whichever mode is active)
  const corrMatrix = corrType === 'metrics'
    ? corrMetricMatrix
    : singleMetricMode && singleMetricResult
      ? singleMetricResult.matrix
      : entityMatrix;

  // Filtered company list for entity company selection
  const filteredCompanies = useMemo(() => {
    if (!companyFilter) return uniqueCompanies.slice(0, 60);
    const q = companyFilter.toLowerCase();
    return uniqueCompanies
      .filter((c) => c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q))
      .slice(0, 60);
  }, [uniqueCompanies, companyFilter]);

  const toggleCompany = useCallback((symbol: string) => {
    setSelectedCompanies((prev) =>
      prev.includes(symbol)
        ? prev.filter((s) => s !== symbol)
        : prev.length < 25 ? [...prev, symbol] : prev,
    );
  }, []);

  // Filtered metric list for selectors
  const filteredMetrics = filterCategory
    ? METRICS.filter((m) => m.category === filterCategory)
    : METRICS;

  const toggleHeatMetric = useCallback((key: string) => {
    setHeatMetrics((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }, []);

  const toggleCorrMetric = useCallback((key: string) => {
    setCorrMetrics((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }, []);

  const setMetricAggOverride = useCallback((key: string, mode: string) => {
    setMetricAggOverrides((prev) => {
      const next = { ...prev };
      if (mode === '' || mode === 'default') {
        delete next[key];
      } else {
        next[key] = mode as AggMode;
      }
      return next;
    });
  }, []);

  // ── Render ────────────────────────────────────────────────

  if (catalog.length === 0) {
    return (
      <div className="di">
        <div className="di__empty">
          <h2>Dataset Inspector</h2>
          <p>No stock data loaded. Please load data in the Financial Data view first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="di">
      {/* ── Header ── */}
      <div className="di__header">
        <h2 className="di__title">Dataset Inspector</h2>
        <div className="di__header-info">
          {catalog.length} stocks · {groups.length} {groupBy === 'sector' ? 'sectors' : 'industries'}
        </div>
      </div>

      <div className="di__layout">
        {/* ── Sidebar / Controls ── */}
        <aside className="di__sidebar">
          {/* View Mode */}
          <div className="di__control-group">
            <label className="di__control-label">View</label>
            <div className="di__toggle-row">
              <button
                className={`di__toggle-btn ${viewMode === 'scatter' ? 'di__toggle-btn--active' : ''}`}
                onClick={() => setViewMode('scatter')}
              >
                Scatter Plot
              </button>
              <button
                className={`di__toggle-btn ${viewMode === 'heatmap' ? 'di__toggle-btn--active' : ''}`}
                onClick={() => setViewMode('heatmap')}
              >
                Heatmap
              </button>
              <button
                className={`di__toggle-btn ${viewMode === 'correlation' ? 'di__toggle-btn--active' : ''}`}
                onClick={() => setViewMode('correlation')}
              >
                Correlation
              </button>
            </div>
          </div>

          {/* Group By */}
          <div className="di__control-group">
            <label className="di__control-label">Group by</label>
            <div className="di__toggle-row">
              <button
                className={`di__toggle-btn ${groupBy === 'sector' ? 'di__toggle-btn--active' : ''}`}
                onClick={() => setGroupBy('sector')}
              >
                Sector
              </button>
              <button
                className={`di__toggle-btn ${groupBy === 'industry' ? 'di__toggle-btn--active' : ''}`}
                onClick={() => setGroupBy('industry')}
              >
                Industry
              </button>
            </div>
          </div>

          {/* Aggregation Mode */}
          <div className="di__control-group">
            <label className="di__control-label">Aggregation</label>
            <div className="di__toggle-row">
              {(['mean', 'median', 'min', 'max', 'sum'] as AggMode[]).map((m) => (
                <button
                  key={m}
                  className={`di__toggle-btn di__toggle-btn--sm ${aggMode === m ? 'di__toggle-btn--active' : ''}`}
                  onClick={() => setAggMode(m)}
                >
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
            {aggMode === 'sum' && (
              <div className="di__scope-info">
                Sum: {groups.length} {groupBy === 'sector' ? 'Sektoren' : 'Industrien'} (min {Math.min(...groups.map((g) => g.count))}, max {Math.max(...groups.map((g) => g.count))} Aktien)
              </div>
            )}
          </div>

          {/* Metric Category Filter */}
          <div className="di__control-group">
            <label className="di__control-label">Metric Category</label>
            <select
              className="di__select"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {METRIC_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {viewMode === 'scatter' ? (
            <>
              {/* X Axis */}
              <div className="di__control-group">
                <label className="di__control-label">X-Axis</label>
                <select
                  className="di__select"
                  value={xMetric}
                  onChange={(e) => setXMetric(e.target.value)}
                >
                  {filteredMetrics.map((m) => (
                    <option key={m.key} value={m.key}>{m.label}</option>
                  ))}
                </select>
              </div>

              {/* Y Axis */}
              <div className="di__control-group">
                <label className="di__control-label">Y-Axis</label>
                <select
                  className="di__select"
                  value={yMetric}
                  onChange={(e) => setYMetric(e.target.value)}
                >
                  {filteredMetrics.map((m) => (
                    <option key={m.key} value={m.key}>{m.label}</option>
                  ))}
                </select>
              </div>
            </>
          ) : viewMode === 'heatmap' ? (
            /* Heatmap Metric Selection */
            <div className="di__control-group">
              <label className="di__control-label">
                Heatmap Metrics ({heatMetrics.length})
              </label>
              <div className="di__metric-checklist">
                {filteredMetrics.map((m) => (
                  <label key={m.key} className="di__metric-check">
                    <input
                      type="checkbox"
                      checked={heatMetrics.includes(m.key)}
                      onChange={() => toggleHeatMetric(m.key)}
                    />
                    <span>{m.label}</span>
                    {heatMetrics.includes(m.key) && (
                      <select
                        className="di__metric-agg-select"
                        value={metricAggOverrides[m.key] ?? ''}
                        onChange={(e) => setMetricAggOverride(m.key, e.target.value)}
                        title={`Aggregation for ${m.label}`}
                      >
                        <option value="">Default ({aggMode})</option>
                        <option value="mean">Mean</option>
                        <option value="median">Median</option>
                        <option value="min">Min</option>
                        <option value="max">Max</option>
                        <option value="sum">Sum</option>
                      </select>
                    )}
                  </label>
                ))}
              </div>
            </div>
          ) : (
            /* Correlation Controls */
            <>
              {/* Correlation Type Toggle */}
              <div className="di__control-group">
                <label className="di__control-label">
                  Correlation Type
                  <InfoTip text={CORR_TYPE_INFO[corrType].desc} />
                </label>
                <div className="di__toggle-row">
                  <button
                    className={`di__toggle-btn ${corrType === 'metrics' ? 'di__toggle-btn--active' : ''}`}
                    onClick={() => setCorrType('metrics')}
                  >
                    Metric × Metric
                  </button>
                  <button
                    className={`di__toggle-btn ${corrType === 'entities' ? 'di__toggle-btn--active' : ''}`}
                    onClick={() => setCorrType('entities')}
                  >
                    Entity × Entity
                  </button>
                </div>
              </div>

              {/* Similarity Method */}
              <div className="di__control-group">
                <label className="di__control-label">
                  Methode
                  <InfoTip text={METHOD_INFO[simMethod].long} />
                </label>
                <div className="di__toggle-row">
                  {(['pearson', 'spearman', 'cosine', 'euclidean'] as SimilarityMethod[]).map((m) => (
                    <button
                      key={m}
                      className={`di__toggle-btn di__toggle-btn--sm ${simMethod === m ? 'di__toggle-btn--active' : ''}`}
                      onClick={() => setSimMethod(m)}
                      title={METHOD_INFO[m].short}
                    >
                      {METHOD_INFO[m].label}
                    </button>
                  ))}
                </div>
              </div>

              {corrType === 'metrics' ? (
                /* Metric × Metric: scope filter */
                <div className="di__control-group">
                  <label className="di__control-label">
                    Scope
                    <InfoTip text="Wähle den Datenbereich für die Korrelationsberechnung. 'All Data' nutzt alle Aktien. 'Sector' oder 'Industry' filtert auf eine bestimmte Gruppe." />
                  </label>
                  <div className="di__toggle-row">
                    {(['all', 'sector', 'industry'] as CorrScope[]).map((s) => (
                      <button
                        key={s}
                        className={`di__toggle-btn di__toggle-btn--sm ${corrScope === s ? 'di__toggle-btn--active' : ''}`}
                        onClick={() => {
                          setCorrScope(s);
                          setCorrScopeValue('');
                        }}
                      >
                        {s === 'all' ? 'All Data' : s === 'sector' ? 'Sector' : 'Industry'}
                      </button>
                    ))}
                  </div>
                  {corrScope === 'sector' && (
                    <select
                      className="di__select"
                      value={corrScopeValue}
                      onChange={(e) => setCorrScopeValue(e.target.value)}
                    >
                      <option value="">-- Select Sector --</option>
                      {uniqueSectors.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  )}
                  {corrScope === 'industry' && (
                    <select
                      className="di__select"
                      value={corrScopeValue}
                      onChange={(e) => setCorrScopeValue(e.target.value)}
                    >
                      <option value="">-- Select Industry --</option>
                      {uniqueIndustries.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  )}
                  {corrScope !== 'all' && corrScopeValue && (
                    <div className="di__scope-info">
                      {corrCatalog.length} stocks in scope
                    </div>
                  )}
                </div>
              ) : (
                /* Entity × Entity: entity level + company selection */
                <>
                  <div className="di__control-group">
                    <label className="di__control-label">Entity Level</label>
                    <div className="di__toggle-row">
                      {(['sector', 'industry', 'company'] as EntityLevel[]).map((l) => (
                        <button
                          key={l}
                          className={`di__toggle-btn di__toggle-btn--sm ${entityLevel === l ? 'di__toggle-btn--active' : ''}`}
                          onClick={() => setEntityLevel(l)}
                        >
                          {l === 'sector' ? 'Sector' : l === 'industry' ? 'Industry' : 'Company'}
                        </button>
                      ))}
                    </div>
                    {entityLevel !== 'company' && (
                      <div className="di__scope-info">
                        {entityLevel === 'sector' ? uniqueSectors.length : uniqueIndustries.length} {entityLevel === 'sector' ? 'sectors' : 'industries'} compared
                      </div>
                    )}
                  </div>
                  {entityLevel === 'company' && (
                    <div className="di__control-group">
                      <label className="di__control-label">
                        Companies ({selectedCompanies.length}/25)
                      </label>
                      <input
                        className="di__search-input"
                        type="text"
                        placeholder="Search companies..."
                        value={companyFilter}
                        onChange={(e) => setCompanyFilter(e.target.value)}
                      />
                      <div className="di__metric-checklist di__company-checklist">
                        {filteredCompanies.map((c) => (
                          <label key={c.symbol} className="di__metric-check">
                            <input
                              type="checkbox"
                              checked={selectedCompanies.includes(c.symbol)}
                              onChange={() => toggleCompany(c.symbol)}
                            />
                            <span className="di__company-label" title={`${c.name} (${c.symbol})`}>
                              {c.name}
                            </span>
                            <span className="di__company-symbol">{c.symbol}</span>
                          </label>
                        ))}
                      </div>
                      {selectedCompanies.length < 2 && (
                        <div className="di__scope-warn">Select at least 2 companies</div>
                      )}
                      {selectedCompanies.length >= 2 && (
                        <label className="di__metric-check" style={{ marginTop: 4, fontWeight: 600 }}>
                          <input
                            type="checkbox"
                            checked={includeBenchmark}
                            onChange={() => setIncludeBenchmark((b) => !b)}
                          />
                          <span>Sektor-/Industrie-Benchmark einbeziehen</span>
                          <InfoTip text="Fügt automatisch die medianen Metrik-Werte des Sektors und der Industrie der ausgewählten Unternehmen als Vergleichs-Einheiten in die Matrix ein. So kannst du sehen, wie ähnlich jedes Unternehmen zu seinem Sektor-/Industrie-Durchschnitt ist." />
                        </label>
                      )}
                    </div>
                  )}

                  {/* Single vs Multi Metric Mode */}
                  <div className="di__control-group">
                    <label className="di__control-label">
                      Vergleichsmodus
                      <InfoTip text={singleMetricMode
                        ? 'Einzelne Metrik: Vergleicht Entities anhand einer einzelnen Metrik. Ähnlichkeit = 1 - |Diff|/Range. Zeigt die Werte in der Matrix.'
                        : 'Multi-Metrik Profil: Vergleicht Entities über alle ausgewählten Metriken als Profil-Vektor. Z-Normalisierung sorgt für gleiche Gewichtung.'
                      } />
                    </label>
                    <div className="di__toggle-row">
                      <button
                        className={`di__toggle-btn ${!singleMetricMode ? 'di__toggle-btn--active' : ''}`}
                        onClick={() => setSingleMetricMode(false)}
                      >
                        Multi-Metrik
                      </button>
                      <button
                        className={`di__toggle-btn ${singleMetricMode ? 'di__toggle-btn--active' : ''}`}
                        onClick={() => setSingleMetricMode(true)}
                      >
                        Einzelne Metrik
                      </button>
                    </div>
                    {singleMetricMode && (
                      <select
                        className="di__select"
                        value={singleMetricKey}
                        onChange={(e) => setSingleMetricKey(e.target.value)}
                      >
                        {METRICS.map((m) => (
                          <option key={m.key} value={m.key}>{m.label}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </>
              )}

              {/* Correlation Metrics (shared, hidden in single-metric mode) */}
              {!(corrType === 'entities' && singleMetricMode) && (
                <div className="di__control-group">
                  <label className="di__control-label">
                    {corrType === 'entities' ? 'Profil-Dimensionen' : 'Korrelationsmetriken'} ({corrMetrics.length})
                    <InfoTip text={corrType === 'entities'
                      ? 'Wähle die Metriken, die den Profil-Vektor bilden. Mehr Dimensionen = differenzierterer Vergleich. Alle werden z-normalisiert.'
                      : 'Wähle die Metriken, deren paarweise Korrelation berechnet wird. Jede Aktie im Scope liefert einen Datenpunkt.'
                    } />
                  </label>
                  <div className="di__metric-checklist">
                    {filteredMetrics.map((m) => (
                      <label key={m.key} className="di__metric-check">
                        <input
                          type="checkbox"
                          checked={corrMetrics.includes(m.key)}
                          onChange={() => toggleCorrMetric(m.key)}
                        />
                        <span>{m.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Group Legend */}
          <div className="di__control-group">
            <label className="di__control-label">
              {groupBy === 'sector' ? 'Sectors' : 'Industries'} ({groups.length})
            </label>
            <div className="di__legend">
              {groups.slice(0, 30).map((g) => (
                <div
                  key={g.name}
                  className={`di__legend-item ${highlightedGroup === g.name ? 'di__legend-item--active' : ''}`}
                  onMouseEnter={() => setHighlightedGroup(g.name)}
                  onMouseLeave={() => setHighlightedGroup(null)}
                >
                  <span
                    className="di__legend-dot"
                    style={{ background: colorMap.get(g.name) }}
                  />
                  <span className="di__legend-name">{g.name}</span>
                  <span className="di__legend-count">{g.count}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* ── Main Chart Area ── */}
        <div className="di__main">
          {viewMode === 'correlation' ? (
            /* ── Correlation Heatmap ── */
            <div className="di__heatmap-container">
              <h3 className="di__chart-title">
                {corrType === 'metrics'
                  ? 'Cross-Metric Correlation Matrix'
                  : singleMetricMode
                    ? `Einzelmetrik-Vergleich: ${METRICS.find((m) => m.key === singleMetricKey)?.label ?? singleMetricKey}`
                    : `${entityLevel === 'sector' ? 'Sector' : entityLevel === 'industry' ? 'Industry' : 'Company'} Similarity Matrix`}
                <span className="di__chart-subtitle">
                  {corrType === 'metrics'
                    ? `(${METHOD_INFO[simMethod].label} · ${corrMatrix.labels.length} Metriken · ${corrCatalog.length} Aktien${corrScope !== 'all' && corrScopeValue ? ` · ${corrScope}: ${corrScopeValue}` : ''})`
                    : singleMetricMode
                      ? `(Normalisierte Differenz · ${corrMatrix.labels.length} ${entityLevel === 'sector' ? 'Sektoren' : entityLevel === 'industry' ? 'Branchen' : 'Unternehmen'})`
                      : `(${METHOD_INFO[simMethod].label} · ${corrMetrics.length} Metrik-Dimensionen · ${corrMatrix.labels.length} ${entityLevel === 'sector' ? 'Sektoren' : entityLevel === 'industry' ? 'Branchen' : 'Unternehmen'})`}
                </span>
              </h3>
              {corrMatrix.labels.length < 2 ? (
                <div className="di__chart-empty">
                  {corrType === 'entities' && entityLevel === 'company' && selectedCompanies.length < 2
                    ? 'Mindestens 2 Unternehmen auswaehlen'
                    : corrType === 'entities' && singleMetricMode
                      ? 'Mindestens 2 Entitaeten benoetigt'
                      : 'Mindestens 2 Metriken auswaehlen'}
                </div>
              ) : (
                <>
                  <div className="di__heatmap-scroll">
                    <table className="di__heatmap-table di__heatmap-table--corr">
                      <thead>
                        <tr>
                          <th className="di__heatmap-corner" />
                          {corrMatrix.labels.map((label, i) => (
                            <th key={corrMatrix.keys[i]} className="di__heatmap-col-header di__heatmap-col-header--corr" title={label}>
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {corrMatrix.labels.map((rowLabel, i) => (
                          <tr key={corrMatrix.keys[i]} className="di__heatmap-row">
                            <td className="di__heatmap-row-header">{rowLabel}</td>
                            {corrMatrix.matrix[i].map((r, j) => {
                              const isDiag = i === j;
                              const isEuclid = simMethod === 'euclidean' && !singleMetricMode;
                              const isSingleMetric = corrType === 'entities' && singleMetricMode;
                              // For single-metric & euclidean: scale is 0..1; for correlation methods: -1..+1
                              const cellColor = isDiag
                                ? 'var(--color-bg-tertiary, #1a1a2e)'
                                : isSingleMetric
                                  ? `hsl(${(r * 120).toFixed(0)}, 60%, ${35 + r * 15}%)`
                                  : corrColor(r);
                              const strongThreshold = (isEuclid || isSingleMetric) ? 0.7 : 0.7;
                              const isStrong = isSingleMetric ? r >= strongThreshold : Math.abs(r) >= strongThreshold;
                              // Tooltip with optional actual value for single-metric mode
                              const singleVals = isSingleMetric && singleMetricResult;
                              const tooltipExtra = singleVals
                                ? ` | ${rowLabel}: ${singleVals.values[i]?.toFixed(2) ?? '—'}, ${corrMatrix.labels[j]}: ${singleVals.values[j]?.toFixed(2) ?? '—'}`
                                : '';
                              const methodLabel = isSingleMetric ? 'sim' : METHOD_INFO[simMethod].label;
                              return (
                                <td
                                  key={corrMatrix.keys[j]}
                                  className={`di__corr-cell ${isDiag ? 'di__corr-cell--diag' : ''} ${isStrong ? 'di__corr-cell--strong' : ''}`}
                                  style={{ background: cellColor }}
                                  title={`${rowLabel} x ${corrMatrix.labels[j]}: ${methodLabel} = ${isFinite(r) ? r.toFixed(3) : '—'}${tooltipExtra}`}
                                >
                                  {isFinite(r) ? (isDiag ? '1.00' : r.toFixed(2)) : '—'}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Legend: adapt scale label to method */}
                  {(simMethod === 'euclidean' && corrType !== 'metrics' && !singleMetricMode) || (corrType === 'entities' && singleMetricMode) ? (
                    <div className="di__corr-legend">
                      <span className="di__corr-legend-label">0.0</span>
                      <div className="di__corr-gradient di__corr-gradient--uni" />
                      <span className="di__corr-legend-label">1.0</span>
                    </div>
                  ) : (
                    <div className="di__corr-legend">
                      <span className="di__corr-legend-label">-1.0</span>
                      <div className="di__corr-gradient" />
                      <span className="di__corr-legend-label">0.0</span>
                      <div className="di__corr-gradient di__corr-gradient--pos" />
                      <span className="di__corr-legend-label">+1.0</span>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : viewMode === 'scatter' ? (
            <div className="di__chart-container">
              <h3 className="di__chart-title">
                {yDef.label} vs {xDef.label}
                <span className="di__chart-subtitle">
                  ({aggMode} per {groupBy} · {scatterData.length} groups)
                </span>
              </h3>
              {scatterData.length > 0 ? (
                <ResponsiveContainer width="100%" height={500}>
                  <ScatterChart margin={{ top: 20, right: 30, bottom: 60, left: 60 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.06)"
                    />
                    <XAxis
                      type="number"
                      dataKey="x"
                      name={xDef.label}
                      tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
                      tickFormatter={xDef.format ?? fmtNum}
                      label={{
                        value: xDef.label,
                        position: 'bottom',
                        offset: 40,
                        fill: 'var(--color-text-secondary)',
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      type="number"
                      dataKey="y"
                      name={yDef.label}
                      tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
                      tickFormatter={yDef.format ?? fmtNum}
                      label={{
                        value: yDef.label,
                        angle: -90,
                        position: 'left',
                        offset: 40,
                        fill: 'var(--color-text-secondary)',
                        fontSize: 11,
                      }}
                    />
                    <ZAxis
                      type="number"
                      dataKey="count"
                      range={[60, 400]}
                      name="Companies"
                    />
                    <Tooltip
                      content={
                        <ScatterTooltipContent
                          xLabel={xDef.label}
                          yLabel={yDef.label}
                          xFormat={xDef.format ?? fmtNum}
                          yFormat={yDef.format ?? fmtNum}
                        />
                      }
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 10, color: 'var(--color-text-muted)' }}
                    />
                    <Scatter
                      name={`${groupBy === 'sector' ? 'Sectors' : 'Industries'}`}
                      data={scatterData}
                    >
                      {scatterData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.color}
                          fillOpacity={
                            !highlightedGroup || highlightedGroup === entry.name ? 0.85 : 0.15
                          }
                          stroke={highlightedGroup === entry.name ? '#fff' : 'transparent'}
                          strokeWidth={highlightedGroup === entry.name ? 2 : 0}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              ) : (
                <div className="di__chart-empty">
                  No valid data for this metric combination
                </div>
              )}
            </div>
          ) : (
            /* ── Heatmap View ── */
            <div className="di__heatmap-container">
              <h3 className="di__chart-title">
                Metric Heatmap
                <span className="di__chart-subtitle">
                  ({aggMode}{Object.keys(metricAggOverrides).length > 0 ? ' + overrides' : ''} per {groupBy} · {heatMetrics.length} metrics)
                </span>
              </h3>
              <div className="di__heatmap-scroll">
                <table className="di__heatmap-table">
                  <thead>
                    <tr>
                      <th className="di__heatmap-corner">
                        {groupBy === 'sector' ? 'Sector' : 'Industry'}
                      </th>
                      {heatMetrics.map((mk) => {
                        const def = METRICS.find((m) => m.key === mk);
                        return (
                          <th key={mk} className="di__heatmap-col-header" title={def?.label ?? mk}>
                            {def?.label ?? mk}
                          </th>
                        );
                      })}
                      <th className="di__heatmap-col-header di__heatmap-col-header--count">n</th>
                    </tr>
                  </thead>
                  <tbody>
                    {heatmapData.groups.map((g) => (
                      <tr
                        key={g.name}
                        className={`di__heatmap-row ${highlightedGroup === g.name ? 'di__heatmap-row--highlight' : ''}`}
                        onMouseEnter={() => setHighlightedGroup(g.name)}
                        onMouseLeave={() => setHighlightedGroup(null)}
                      >
                        <td className="di__heatmap-row-header">
                          <span
                            className="di__legend-dot"
                            style={{ background: colorMap.get(g.name) }}
                          />
                          {g.name}
                        </td>
                        {heatMetrics.map((mk) => {
                          const val = g.aggregated[mk];
                          const def = METRICS.find((m) => m.key === mk);
                          const range = heatmapData.ranges[mk];
                          const bgColor = range
                            ? heatColor(val, range.min, range.max)
                            : 'transparent';
                          const effAgg = metricAggOverrides[mk] ?? aggMode;
                          const nValid = g.validCounts?.[mk] ?? 0;
                          return (
                            <td
                              key={mk}
                              className="di__heatmap-cell"
                              style={{ background: bgColor }}
                              title={`${g.name} · ${def?.label}: ${isFinite(val) ? (def?.format ?? fmtNum)(val) : '—'}\n${effAgg} of ${nValid}/${g.count} valid values`}
                            >
                              {isFinite(val) ? (def?.format ?? fmtNum)(val) : '—'}
                            </td>
                          );
                        })}
                        <td className="di__heatmap-cell di__heatmap-cell--count">{g.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Color scale legend */}
              <div className="di__heatmap-legend">
                <span>Low</span>
                <div className="di__heatmap-gradient" />
                <span>High</span>
              </div>
            </div>
          )}

          {/* ── Summary Stats Table ── */}
          <div className="di__summary">
            <h3 className="di__summary-title">
              Group Statistics — Top {Math.min(groups.length, 10)} {groupBy === 'sector' ? 'Sectors' : 'Industries'}
            </h3>
            <div className="di__summary-scroll">
              <table className="di__summary-table">
                <thead>
                  <tr>
                    <th>{groupBy === 'sector' ? 'Sector' : 'Industry'}</th>
                    <th>Stocks</th>
                    <th>Avg P/E</th>
                    <th>Avg Margin</th>
                    <th>Avg ROE</th>
                    <th>Avg Beta</th>
                    <th>Avg Div Yield</th>
                    <th>Avg D/E</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.slice(0, 10).map((g) => (
                    <tr
                      key={g.name}
                      className={highlightedGroup === g.name ? 'di__summary-row--highlight' : ''}
                      onMouseEnter={() => setHighlightedGroup(g.name)}
                      onMouseLeave={() => setHighlightedGroup(null)}
                    >
                      <td className="di__summary-cell--name">
                        <span className="di__legend-dot" style={{ background: colorMap.get(g.name) }} />
                        {g.name}
                      </td>
                      <td className="di__summary-cell--num">{g.count}</td>
                      <td className="di__summary-cell--num">{isFinite(g.aggregated.trailingPE) ? g.aggregated.trailingPE.toFixed(1) : '—'}</td>
                      <td className="di__summary-cell--num">{isFinite(g.aggregated.profitMargin) ? `${g.aggregated.profitMargin.toFixed(1)}%` : '—'}</td>
                      <td className="di__summary-cell--num">{isFinite(g.aggregated.returnOnEquity) ? `${g.aggregated.returnOnEquity.toFixed(1)}%` : '—'}</td>
                      <td className="di__summary-cell--num">{isFinite(g.aggregated.beta) ? g.aggregated.beta.toFixed(2) : '—'}</td>
                      <td className="di__summary-cell--num">{isFinite(g.aggregated.dividendYield) ? `${g.aggregated.dividendYield.toFixed(2)}%` : '—'}</td>
                      <td className="di__summary-cell--num">{isFinite(g.aggregated.debtToEquity) ? g.aggregated.debtToEquity.toFixed(1) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
