/* ============================================================
   CROSS-DATASET VARIABLE SELECTOR
   ============================================================
   Enhanced SPSS-style dual-list variable selector that shows
   variables from ALL loaded datasets, grouped by source.
   Supports:
     - Multi-dataset variable selection
     - Dataset grouping with collapsible headers
     - Scale-level icons (SPSS-style)
     - Search across all datasets
     - Compatibility indicators (row counts, date alignment)
     - Role assignment (dependent/independent/grouping)
     - Filtering by source type, sector, industry, scale level
     - Grouping modes: by dataset, sector, industry, source type
     - Collapse-all / Expand-all controls
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import type { AnalysisColumn, AnalysisDataSet } from '../hooks/useAnalysisData';
import { InfoTip, STAT_INFO } from './InfoTip';
import { makeVarKey, type VariableKey } from '../variableKey';

// ── Types ───────────────────────────────────────────────────

export type VariableRole = 'dependent' | 'independent' | 'factor' | 'grouping' | 'none';

/** A selected variable with its source dataset info */
export interface CrossDatasetVariable {
  column: AnalysisColumn;
  datasetId: string;
  datasetName: string;
  role: VariableRole;
}

/** Grouping mode for the available variables panel */
export type GroupingMode = 'dataset' | 'sector' | 'industry' | 'sourceType';

/** Method-specific options for role labeling */
export interface MethodOptions {
  partialControlCount?: number;
  canonicalSet1Size?: number;
}

interface Props {
  /** All loaded datasets */
  datasets: AnalysisDataSet[];
  /** Currently selected variable keys (datasetId::columnId) */
  selectedKeys: Set<VariableKey>;
  /** Callback when selection changes */
  onSelectionChange: (keys: Set<VariableKey>) => void;
  /** Optional: currently active/primary dataset (highlighted) */
  primaryDatasetId?: string | null;
  /** Whether to show role assignment */
  showRoles?: boolean;
  /** Maximum selectable variables (0 = unlimited) */
  maxSelection?: number;
  /** Active analysis method for contextual hints */
  activeMethod?: string | null;
  /** Method-specific options (control count, set split, etc.) */
  methodOptions?: MethodOptions;
}

// ── Scale level icons (SPSS-style) ──────────────────────────

const SCALE_ICONS: Record<string, { icon: string; title: string; color: string }> = {
  ratio:    { icon: '\u{1D4AE}', title: 'Scale (Ratio)',    color: 'var(--color-accent)' },
  interval: { icon: '\u{1D4AE}', title: 'Scale (Interval)', color: 'var(--color-accent)' },
  ordinal:  { icon: '\u25A4',    title: 'Ordinal',           color: 'var(--color-warning)' },
  nominal:  { icon: '\u2261',    title: 'Nominal',           color: 'var(--color-positive)' },
};

function getScaleIcon(col: AnalysisColumn) {
  const level = col.scale?.scaleLevel ?? 'ratio';
  return SCALE_ICONS[level] ?? SCALE_ICONS.ratio;
}

// ── Variable Role Labels per Method ─────────────────────────

/** Returns a short role badge label for a variable at position idx for the given analysis method */
function getRoleLabel(method: string | null | undefined, idx: number, total: number, opts?: MethodOptions): string | null {
  if (!method) return null;
  switch (method) {
    // ── Regression (dep / independent) ──
    case 'linear':
    case 'logistic':
      return idx === 0 ? 'Y (Dep.)' : `X${idx}`;
    case 'polynomial':
      return idx === 0 ? 'Y (Dep.)' : idx === 1 ? 'X (Ind.)' : null;

    // ── Compare Means (test / group or dep / factor) ──
    case 'independent-t':
    case 'mann-whitney':
      return idx === 0 ? 'Test' : idx === 1 ? 'Group' : null;
    case 'oneway-anova':
    case 'kruskal':
      return idx === 0 ? 'Dep.' : idx === 1 ? 'Factor' : null;

    // ── MANOVA (DVs / factor = last) ──
    case 'manova':
      return idx < total - 1 ? `DV${idx + 1}` : 'Factor';

    // ── Discriminant (predictors / group = last) ──
    case 'discriminant':
      return idx < total - 1 ? `X${idx + 1}` : 'Group';

    // ── Partial Correlation (correlating / control = last N) ──
    case 'partial': {
      const nCtrl = Math.max(1, Math.min(opts?.partialControlCount ?? 1, total - 2));
      const cutoff = total - nCtrl;
      return idx < cutoff ? `Corr${idx + 1}` : `Ctrl${idx - cutoff + 1}`;
    }

    // ── Canonical Correlation (Set 1 / Set 2) ──
    case 'canonical': {
      const s1 = opts?.canonicalSet1Size && opts.canonicalSet1Size > 0 && opts.canonicalSet1Size < total
        ? opts.canonicalSet1Size
        : Math.floor(total / 2);
      return idx < s1 ? `Set1.${idx + 1}` : `Set2.${idx - s1 + 1}`;
    }

    // ── Crosstabs (row / column) ──
    case 'crosstabs':
      return idx === 0 ? 'Row' : idx === 1 ? 'Col' : null;

    // ── Cross-correlation (2 time series) ──
    case 'cross-corr':
      return idx === 0 ? 'X(t)' : idx === 1 ? 'Y(t)' : null;

    // ── Paired T (pairs) ──
    case 'paired-t':
      return `Pair${Math.floor(idx / 2) + 1}.${idx % 2 === 0 ? 'A' : 'B'}`;

    default:
      return null;
  }
}

// ── Symbol Legend (for InfoTip) ─────────────────────────────

const SYMBOL_LEGEND = `Symbol Legend — Variable Icons

━━ SCALE LEVEL ICONS
$\\mathcal{S}$ (blue) — Scale (Ratio): Continuous numeric data with a true zero point. Supports all arithmetic operations. Examples: price, volume, market cap, returns.
$\\mathcal{S}$ (blue) — Scale (Interval): Continuous numeric data without a true zero. Differences are meaningful but ratios are not. Examples: temperature, date index.
▤ (yellow) — Ordinal: Categorical data with a natural ordering. Examples: rating (AAA, AA, A…), risk tier (1, 2, 3), quartile.
≡ (green) — Nominal: Categorical data without ordering. Examples: sector code, exchange code, ticker ID.

━━ DATA TYPE LABELS
price — Asset prices (open, high, low, close, adj. close)
return — Percentage returns (daily, weekly, monthly)
log_return — Logarithmic returns
volatility — Volatility measures (std. dev., VIX, implied vol)
volume — Trading volume
factor — Factor exposure scores
spread — Spread measures (bid-ask, credit spread)
yield — Yield measures (dividend yield, bond yield)
ratio — Financial ratios (P/E, P/B, ROE)
score — Computed scores and indices
custom — User-defined or unclassified

━━ INLINE BADGES
Valid: N — Number of non-missing numeric observations
Nm — N missing values (red badge indicates data gaps)
⌂ — Dataset has a date column for time alignment

━━ COLOR CODING
Blue accent — Scale (metric) variables, suitable for all statistical methods
Yellow — Ordinal variables, use rank-based methods (Spearman, Mann-Whitney, Kruskal-Wallis)
Green — Nominal/categorical variables, use frequency-based methods (Crosstabs, Chi-Square)

━━ TIPS
• Hover over any variable for detailed info (dataset, type, scale, stats)
• Click ▸ to expand a preview with sparkline chart and quick statistics
• Double-click a variable to move it between Available ↔ Selected
• Ctrl+Click to select multiple variables at once`;

/** Build a rich tooltip string for a variable item */
function buildVarTooltip(
  col: AnalysisColumn,
  datasetName: string,
  ds: AnalysisDataSet,
): string {
  const si = getScaleIcon(col);
  const scale = col.scale;
  const parts: string[] = [];

  // Header
  parts.push(`${col.label}`);
  parts.push(`Dataset: ${datasetName}`);

  // Dataset metadata
  if (ds.symbol) parts.push(`Symbol: ${ds.symbol}`);
  if (ds.stockName) parts.push(`Name: ${ds.stockName}`);
  if (ds.sector) parts.push(`Sector: ${ds.sector}`);
  if (ds.industry) parts.push(`Industry: ${ds.industry}`);
  parts.push(`Source: ${ds.sourceType} (${ds.category})`);
  if (ds.frequency) parts.push(`Frequency: ${ds.frequency}`);
  parts.push(`Rows: ${ds.rowCount}`);

  // Date range
  if (ds.dates && ds.dates.length > 0) {
    parts.push(`Date Range: ${ds.dates[0]} → ${ds.dates[ds.dates.length - 1]}`);
  }

  // Scale & type info
  parts.push('');
  parts.push(`Scale: ${si.title}`);
  if (scale?.dataType) parts.push(`Data Type: ${scale.dataType}`);
  if (scale?.confidence !== undefined) parts.push(`Detection Confidence: ${(scale.confidence * 100).toFixed(0)}%`);
  if (scale?.reason) parts.push(`Reason: ${scale.reason}`);

  // Quick statistics
  const valid = col.values.filter((v) => !isNaN(v));
  parts.push('');
  parts.push(`Valid: ${col.validCount}, Missing: ${col.missingCount}`);
  if (valid.length > 0) {
    const mean = valid.reduce((s, v) => s + v, 0) / valid.length;
    const variance = valid.length > 1 ? valid.reduce((s, v) => s + (v - mean) ** 2, 0) / (valid.length - 1) : 0;
    const fmtLocal = (v: number) => {
      if (Math.abs(v) >= 1e9) return (v / 1e9).toFixed(2) + 'B';
      if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(2) + 'M';
      if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(2) + 'K';
      return v.toFixed(4);
    };
    parts.push(`Mean: ${fmtLocal(mean)}`);
    parts.push(`Std Dev: ${fmtLocal(Math.sqrt(variance))}`);
    parts.push(`Min: ${fmtLocal(Math.min(...valid))}`);
    parts.push(`Max: ${fmtLocal(Math.max(...valid))}`);
  }

  parts.push('');
  parts.push('Double-click to add');

  return parts.join('\n');
}

// ── Sparkline SVG Component ─────────────────────────────────

/** Renders a minimal SVG sparkline for a numeric column */
const Sparkline: FC<{ values: number[]; width?: number; height?: number; color?: string }> = ({
  values, width = 200, height = 36, color = 'var(--color-accent)',
}) => {
  const valid = values.filter((v) => !isNaN(v));
  if (valid.length < 2) return <span className="var-dual__sparkline-empty">Not enough data</span>;

  // Downsample to max ~100 points for performance
  const maxPts = 100;
  const step = Math.max(1, Math.floor(valid.length / maxPts));
  const sampled = step > 1 ? valid.filter((_, i) => i % step === 0) : valid;

  const min = Math.min(...sampled);
  const max = Math.max(...sampled);
  const range = max - min || 1;
  const pad = 1;

  const points = sampled.map((v, i) => {
    const x = pad + (i / (sampled.length - 1)) * (width - 2 * pad);
    const y = pad + (1 - (v - min) / range) * (height - 2 * pad);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const last = sampled[sampled.length - 1];
  const first = sampled[0];
  const trend = last >= first ? 'var(--color-positive)' : 'var(--color-negative)';

  return (
    <svg className="var-dual__sparkline-svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx={pad + ((sampled.length - 1) / (sampled.length - 1)) * (width - 2 * pad)} cy={pad + (1 - (last - min) / range) * (height - 2 * pad)} r="2" fill={trend} />
    </svg>
  );
};

/** Quick stats summary for a column */
function quickStats(values: number[]): { n: number; mean: string; std: string; min: string; max: string } {
  const valid = values.filter((v) => !isNaN(v));
  const n = valid.length;
  if (n === 0) return { n: 0, mean: '—', std: '—', min: '—', max: '—' };
  const mean = valid.reduce((s, v) => s + v, 0) / n;
  const variance = n > 1 ? valid.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
  const fmt = (v: number) => {
    if (Math.abs(v) >= 1e9) return (v / 1e9).toFixed(1) + 'B';
    if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return v.toFixed(2);
  };
  return { n, mean: fmt(mean), std: fmt(Math.sqrt(variance)), min: fmt(Math.min(...valid)), max: fmt(Math.max(...valid)) };
}

/** Short dataset label: "AAPL — Historical" → "AAPL·Hist" */
function shortDatasetName(name: string): string {
  const m = name.match(/^(\S+)\s*[—–-]\s*(.+)$/);
  if (m) {
    const sym = m[1];
    const type = m[2]
      .replace('Historical Prices', 'Hist')
      .replace('Financial Statements', 'Fin')
      .replace('Key Statistics', 'Stats')
      .replace('Analyst Estimates', 'Est')
      .replace('AV Time Series', 'AV-TS')
      .replace('Summary Data', 'Sum')
      .replace('Custom Datasets', 'Custom');
    return `${sym}·${type.slice(0, 8)}`;
  }
  return name.length > 16 ? name.slice(0, 14) + '…' : name;
}

const GROUPING_LABELS: Record<GroupingMode, string> = {
  dataset: 'Dataset',
  sector: 'Sector',
  industry: 'Industry',
  sourceType: 'Source Type',
};

const SOURCE_TYPE_LABELS: Record<string, string> = {
  stock: 'Stock Data',
  av: 'Alpha Vantage',
  dataset: 'Custom Dataset',
};

/** Top-level source-type folder labels (for browse mode) */
const SOURCE_FOLDER_LABELS: Record<string, string> = {
  stock: 'Stock Data',
  av: 'Alpha Vantage (API)',
  dataset: 'Custom Datasets',
  import: 'Imported Data',
};
const SOURCE_FOLDER_ICONS: Record<string, string> = {
  stock: '[~]',   // chart
  av: '[W]',       // globe
  dataset: '[D]', // data
  import: '[I]',  // inbox
};

// ── Main Component ──────────────────────────────────────────

export const CrossDatasetVariableSelector: FC<Props> = ({
  datasets,
  selectedKeys,
  onSelectionChange,
  primaryDatasetId,
  showRoles = false,
  maxSelection = 0,
  activeMethod,
  methodOptions,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedAvailable, setHighlightedAvailable] = useState<Set<VariableKey>>(new Set());
  const [highlightedSelected, setHighlightedSelected] = useState<Set<VariableKey>>(new Set());
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'grouped' | 'flat' | 'browse'>('browse');
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('dataset');
  const [showFilters, setShowFilters] = useState(false);
  const [expandedPreviews, setExpandedPreviews] = useState<Set<VariableKey>>(new Set());
  /**
   * Breadcrumb path for browse mode (multi-level navigation):
   *   []                       → root: show source-type folders (Stock Data, Alpha Vantage, …)
   *   ['stock']                → level 1: show symbol sub-folders (AAPL, MSFT, …)
   *   ['stock', 'AAPL']       → level 2: show category datasets (Historical, Financials, …)
   *   ['stock', 'AAPL', 'AAPL:historical']  → level 3: show variables inside that dataset
   *   ['av']                   → level 1: show AV datasets
   *   ['av', 'av:someId']     → level 2: show variables inside that AV dataset
   */
  const [browsePath, setBrowsePath] = useState<string[]>([]);

  // Filter state
  const [filterSourceType, setFilterSourceType] = useState<string>('');
  const [filterSector, setFilterSector] = useState<string>('');
  const [filterIndustry, setFilterIndustry] = useState<string>('');
  const [filterScale, setFilterScale] = useState<string>('');

  // Derive unique filter options from datasets
  const filterOptions = useMemo(() => {
    const sectors = new Set<string>();
    const industries = new Set<string>();
    const sourceTypes = new Set<string>();
    const scales = new Set<string>();
    for (const ds of datasets) {
      sourceTypes.add(ds.sourceType);
      if (ds.sector) sectors.add(ds.sector);
      if (ds.industry) industries.add(ds.industry);
      for (const col of ds.columns) {
        if (col.scale?.scaleLevel) scales.add(col.scale.scaleLevel);
      }
    }
    return {
      sectors: [...sectors].sort(),
      industries: [...industries].sort(),
      sourceTypes: [...sourceTypes].sort(),
      scales: [...scales].sort(),
    };
  }, [datasets]);

  // Active filter count for badge
  const activeFilterCount = [filterSourceType, filterSector, filterIndustry, filterScale].filter(Boolean).length;

  // Flat list of all variables across all datasets
  const allVariables = useMemo(() => {
    const vars: Array<{ key: VariableKey; col: AnalysisColumn; datasetId: string; datasetName: string; ds: AnalysisDataSet }> = [];
    for (const ds of datasets) {
      for (const col of ds.columns) {
        vars.push({
          key: makeVarKey(ds.id, col.id),
          col,
          datasetId: ds.id,
          datasetName: ds.name,
          ds,
        });
      }
    }
    return vars;
  }, [datasets]);

  // Available = not selected, filtered by search + filters
  const available = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return allVariables.filter((v) => {
      if (selectedKeys.has(v.key)) return false;
      // Text search
      if (term) {
        const matchLabel = v.col.label.toLowerCase().includes(term);
        const matchDataset = v.datasetName.toLowerCase().includes(term);
        const matchId = v.col.id.toLowerCase().includes(term);
        const matchSector = v.ds.sector?.toLowerCase().includes(term);
        const matchIndustry = v.ds.industry?.toLowerCase().includes(term);
        if (!matchLabel && !matchDataset && !matchId && !matchSector && !matchIndustry) return false;
      }
      // Source type filter
      if (filterSourceType && v.ds.sourceType !== filterSourceType) return false;
      // Sector filter
      if (filterSector && v.ds.sector !== filterSector) return false;
      // Industry filter
      if (filterIndustry && v.ds.industry !== filterIndustry) return false;
      // Scale level filter
      if (filterScale && (v.col.scale?.scaleLevel ?? 'ratio') !== filterScale) return false;
      return true;
    });
  }, [allVariables, selectedKeys, searchTerm, filterSourceType, filterSector, filterIndustry, filterScale]);

  // Group available variables by the current grouping mode
  const availableGrouped = useMemo(() => {
    type GroupEntry = { groupKey: string; groupLabel: string; vars: typeof available; rowCount: number; hasDates: boolean; isPrimary: boolean; metadata?: { sector?: string; industry?: string; sourceType?: string } };
    const groups = new Map<string, GroupEntry>();

    const getGroupKey = (v: typeof available[0]): { key: string; label: string } => {
      switch (groupingMode) {
        case 'sector':
          return { key: v.ds.sector || '__none__', label: v.ds.sector || 'No Sector' };
        case 'industry':
          return { key: v.ds.industry || '__none__', label: v.ds.industry || 'No Industry' };
        case 'sourceType':
          return { key: v.ds.sourceType, label: SOURCE_TYPE_LABELS[v.ds.sourceType] || v.ds.sourceType };
        default:
          return { key: v.datasetId, label: v.datasetName };
      }
    };

    for (const v of available) {
      const { key, label } = getGroupKey(v);
      if (!groups.has(key)) {
        const ds = datasets.find((d) => d.id === v.datasetId);
        groups.set(key, {
          groupKey: key,
          groupLabel: label,
          vars: [],
          rowCount: ds?.rowCount ?? 0,
          hasDates: !!(ds?.dates && ds.dates.length > 0),
          isPrimary: groupingMode === 'dataset' && v.datasetId === primaryDatasetId,
          metadata: { sector: v.ds.sector, industry: v.ds.industry, sourceType: v.ds.sourceType },
        });
      }
      const g = groups.get(key)!;
      g.vars.push(v);
      // For non-dataset grouping, aggregate row counts
      if (groupingMode !== 'dataset') {
        const ds = datasets.find((d) => d.id === v.datasetId);
        if (ds && ds.rowCount > g.rowCount) g.rowCount = ds.rowCount;
        if (ds?.dates && ds.dates.length > 0) g.hasDates = true;
      }
    }
    return [...groups.values()].sort((a, b) => {
      // Push "No Sector" / "No Industry" to end
      if (a.groupKey === '__none__') return 1;
      if (b.groupKey === '__none__') return -1;
      return a.groupLabel.localeCompare(b.groupLabel);
    });
  }, [available, datasets, groupingMode, primaryDatasetId]);

  // ── Browse mode: multi-level folder hierarchy ─────────────
  //
  // Level 0 (root):  Source-type folders (Stock Data, Alpha Vantage, Custom, Imported)
  // Level 1 (stock): Symbol sub-folders (AAPL, MSFT, …)
  //          (av/…):   Individual dataset items
  // Level 2 (stock): Category datasets (Historical Prices, Financial Statements, …)
  // Leaf:            Variables inside the selected dataset

  /** Items to show at the current browse level */
  interface BrowseFolder {
    id: string;
    label: string;
    icon: string;
    varCount: number;
    datasetCount: number;
    meta?: string;
  }

  const browseFolders = useMemo((): BrowseFolder[] => {
    const depth = browsePath.length;
    const term = searchTerm.toLowerCase();

    // ── Root: source type folders ──
    if (depth === 0) {
      const sourceTypes = new Set(available.map(v => v.ds.sourceType));
      return [...sourceTypes].map(st => {
        const dsOfType = available.filter(v => v.ds.sourceType === st);
        const uniqueDs = new Set(dsOfType.map(v => v.datasetId));
        return {
          id: st,
          label: SOURCE_FOLDER_LABELS[st] ?? st,
          icon: SOURCE_FOLDER_ICONS[st] ?? '\uD83D\uDCC1',
          varCount: dsOfType.length,
          datasetCount: uniqueDs.size,
          meta: `${uniqueDs.size} datasets`,
        };
      }).sort((a, b) => a.label.localeCompare(b.label));
    }

    const sourceType = browsePath[0];

    // ── Level 1 for 'stock': show unique symbols ──
    if (sourceType === 'stock' && depth === 1) {
      const stockVars = available.filter(v => v.ds.sourceType === 'stock');
      const symbolMap = new Map<string, { count: number; dsCount: number; sector?: string; name?: string }>();
      for (const v of stockVars) {
        const sym = v.ds.symbol ?? 'unknown';
        if (!symbolMap.has(sym)) {
          symbolMap.set(sym, { count: 0, dsCount: 0, sector: v.ds.sector, name: v.ds.stockName });
        }
        const entry = symbolMap.get(sym)!;
        entry.count++;
      }
      // Count unique datasets per symbol
      for (const sym of symbolMap.keys()) {
        const dsIds = new Set(stockVars.filter(v => v.ds.symbol === sym).map(v => v.datasetId));
        symbolMap.get(sym)!.dsCount = dsIds.size;
      }
      return [...symbolMap.entries()]
        .filter(([sym]) => !term || sym.toLowerCase().includes(term))
        .map(([sym, info]) => ({
          id: sym,
          label: info.name ? `${sym} — ${info.name}` : sym,
          icon: '\uD83D\uDCC1',
          varCount: info.count,
          datasetCount: info.dsCount,
          meta: [info.sector, `${info.dsCount} datasets`].filter(Boolean).join(' · '),
        }))
        .sort((a, b) => a.id.localeCompare(b.id));
    }

    // ── Level 2 for 'stock': show category datasets for a symbol ──
    if (sourceType === 'stock' && depth === 2) {
      const symbol = browsePath[1];
      const symbolVars = available.filter(v => v.ds.sourceType === 'stock' && v.ds.symbol === symbol);
      const dsMap = new Map<string, { name: string; varCount: number; rowCount: number; category: string }>();
      for (const v of symbolVars) {
        if (!dsMap.has(v.datasetId)) {
          dsMap.set(v.datasetId, {
            name: v.datasetName.replace(`${symbol} \u2014 `, ''),
            varCount: 0,
            rowCount: v.ds.rowCount,
            category: v.ds.category,
          });
        }
        dsMap.get(v.datasetId)!.varCount++;
      }
      return [...dsMap.entries()].map(([dsId, info]) => ({
        id: dsId,
        label: info.name,
        icon: '\uD83D\uDCC4',
        varCount: info.varCount,
        datasetCount: 0,
        meta: `${info.rowCount} rows · ${info.category}`,
      }));
    }

    // ── Level 1 for 'av', 'dataset', 'import': show individual datasets ──
    if (depth === 1) {
      const typeVars = available.filter(v => v.ds.sourceType === sourceType);
      const dsMap = new Map<string, { name: string; varCount: number; rowCount: number; category: string }>();
      for (const v of typeVars) {
        if (!dsMap.has(v.datasetId)) {
          dsMap.set(v.datasetId, {
            name: v.datasetName,
            varCount: 0,
            rowCount: v.ds.rowCount,
            category: v.ds.category,
          });
        }
        dsMap.get(v.datasetId)!.varCount++;
      }
      return [...dsMap.entries()]
        .filter(([, info]) => !term || info.name.toLowerCase().includes(term))
        .map(([dsId, info]) => ({
          id: dsId,
          label: info.name,
          icon: '\uD83D\uDCC4',
          varCount: info.varCount,
          datasetCount: 0,
          meta: `${info.rowCount} rows · ${info.category}`,
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
    }

    return [];
  }, [available, browsePath, searchTerm]);

  // Variables inside the currently browsed leaf dataset
  const browseVars = useMemo(() => {
    const depth = browsePath.length;
    const sourceType = browsePath[0];
    // Stock: depth 3 → dataset ID is browsePath[2]
    if (sourceType === 'stock' && depth === 3) {
      return available.filter(v => v.datasetId === browsePath[2]);
    }
    // AV / dataset / import: depth 2 → dataset ID is browsePath[1]
    if (sourceType !== 'stock' && depth === 2) {
      return available.filter(v => v.datasetId === browsePath[1]);
    }
    return [];
  }, [available, browsePath]);

  /** Are we at a leaf level where variables are shown? */
  const browseAtLeaf = useMemo(() => {
    const depth = browsePath.length;
    if (browsePath[0] === 'stock') return depth === 3;
    return depth === 2;
  }, [browsePath]);

  // Reset browse path when user starts typing in browse mode (adjust state during render)
  const [prevSearch, setPrevSearch] = useState(searchTerm);
  if (prevSearch !== searchTerm) {
    setPrevSearch(searchTerm);
    if (searchTerm && viewMode === 'browse' && browsePath.length > 0) {
      setBrowsePath([]);
    }
  }

  // Selected variables in Set insertion order (preserves reorder/promote)
  type AvailableVariable = (typeof allVariables)[number];
  const selectedVars = useMemo(() => {
    const lookup = new Map(allVariables.map((v) => [v.key, v]));
    return Array.from(selectedKeys)
      .map((key) => lookup.get(key))
      .filter((v): v is AvailableVariable => !!v);
  }, [allVariables, selectedKeys]);

  // Compatibility check
  const compatibilityInfo = useMemo(() => {
    if (selectedVars.length === 0) return null;
    const rowCounts = new Map<string, number>();
    for (const v of selectedVars) {
      const ds = datasets.find((d) => d.id === v.datasetId);
      if (ds) rowCounts.set(v.datasetId, ds.rowCount);
    }
    const uniqueDatasets = rowCounts.size;
    const uniqueRowCounts = new Set(rowCounts.values()).size;
    const hasDateAlignmentNeeded = uniqueDatasets > 1;
    return { uniqueDatasets, uniqueRowCounts, hasDateAlignmentNeeded, rowCounts: [...rowCounts.entries()] };
  }, [selectedVars, datasets]);

  // Move highlighted available → selected
  const moveRight = useCallback(() => {
    if (highlightedAvailable.size === 0) return;
    const next = new Set(selectedKeys);
    for (const key of highlightedAvailable) {
      if (maxSelection > 0 && next.size >= maxSelection) break;
      next.add(key);
    }
    onSelectionChange(next);
    setHighlightedAvailable(new Set());
  }, [highlightedAvailable, selectedKeys, onSelectionChange, maxSelection]);

  // Move highlighted selected → available
  const moveLeft = useCallback(() => {
    if (highlightedSelected.size === 0) return;
    const next = new Set(selectedKeys);
    for (const key of highlightedSelected) next.delete(key);
    onSelectionChange(next);
    setHighlightedSelected(new Set());
  }, [highlightedSelected, selectedKeys, onSelectionChange]);

  // Move all available → selected
  const moveAllRight = useCallback(() => {
    const next = new Set(selectedKeys);
    for (const v of available) {
      if (maxSelection > 0 && next.size >= maxSelection) break;
      next.add(v.key);
    }
    onSelectionChange(next);
    setHighlightedAvailable(new Set());
  }, [available, selectedKeys, onSelectionChange, maxSelection]);

  // Clear all selected
  const moveAllLeft = useCallback(() => {
    onSelectionChange(new Set());
    setHighlightedSelected(new Set());
  }, [onSelectionChange]);

  // ── Reorder helpers (promote / move up / move down) ──

  /** Promote a variable to position 0 (set as dependent) */
  const promoteToFirst = useCallback((key: VariableKey) => {
    const arr = [...selectedKeys];
    const idx = arr.indexOf(key);
    if (idx <= 0) return; // already first or not found
    arr.splice(idx, 1);
    arr.unshift(key);
    onSelectionChange(new Set(arr));
  }, [selectedKeys, onSelectionChange]);

  /** Move a variable one position up */
  const moveUp = useCallback((key: VariableKey) => {
    const arr = [...selectedKeys];
    const idx = arr.indexOf(key);
    if (idx <= 0) return;
    [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
    onSelectionChange(new Set(arr));
  }, [selectedKeys, onSelectionChange]);

  /** Move a variable one position down */
  const moveDown = useCallback((key: VariableKey) => {
    const arr = [...selectedKeys];
    const idx = arr.indexOf(key);
    if (idx < 0 || idx >= arr.length - 1) return;
    [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
    onSelectionChange(new Set(arr));
  }, [selectedKeys, onSelectionChange]);

  // Select all currently visible/matching available vars at once
  const selectAllMatching = useCallback(() => {
    const pool = viewMode === 'browse' && browseAtLeaf ? browseVars : available;
    if (pool.length === 0) return;
    const next = new Set(selectedKeys);
    for (const v of pool) {
      if (maxSelection > 0 && next.size >= maxSelection) break;
      next.add(v.key);
    }
    onSelectionChange(next);
  }, [viewMode, browseAtLeaf, browseVars, available, selectedKeys, onSelectionChange, maxSelection]);

  // Select all highlighted available variables
  const selectHighlighted = useCallback(() => {
    if (highlightedAvailable.size === 0) return;
    const next = new Set(selectedKeys);
    for (const key of highlightedAvailable) {
      if (maxSelection > 0 && next.size >= maxSelection) break;
      next.add(key);
    }
    onSelectionChange(next);
    setHighlightedAvailable(new Set());
  }, [highlightedAvailable, selectedKeys, onSelectionChange, maxSelection]);

  // Select all available EXCEPT highlighted ones ("Alle außer")
  const selectAllExceptHighlighted = useCallback(() => {
    if (highlightedAvailable.size === 0) return;
    const next = new Set(selectedKeys);
    for (const v of available) {
      if (highlightedAvailable.has(v.key)) continue;
      if (maxSelection > 0 && next.size >= maxSelection) break;
      next.add(v.key);
    }
    onSelectionChange(next);
    setHighlightedAvailable(new Set());
  }, [highlightedAvailable, available, selectedKeys, onSelectionChange, maxSelection]);

  // Select all variables with the same label across all datasets
  const selectAllByLabel = useCallback((label: string) => {
    const next = new Set(selectedKeys);
    for (const v of available) {
      if (v.col.label === label) {
        if (maxSelection > 0 && next.size >= maxSelection) break;
        next.add(v.key);
      }
    }
    onSelectionChange(next);
  }, [available, selectedKeys, onSelectionChange, maxSelection]);

  // Count how many datasets have a variable with the given label (for badge)
  const countByLabel = useCallback((label: string) => {
    return available.filter(v => v.col.label === label).length;
  }, [available]);

  // Toggle highlight
  const toggleHighlight = useCallback((key: VariableKey, side: 'left' | 'right', ctrlKey: boolean) => {
    const setter = side === 'left' ? setHighlightedAvailable : setHighlightedSelected;
    setter((prev) => {
      const next = ctrlKey ? new Set(prev) : new Set<VariableKey>();
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
    if (side === 'left') setHighlightedSelected(new Set());
    else setHighlightedAvailable(new Set());
  }, []);

  // Double-click to move instantly
  const doubleClickMove = useCallback((key: VariableKey, side: 'left' | 'right') => {
    if (side === 'left') {
      if (maxSelection > 0 && selectedKeys.size >= maxSelection) return;
      const next = new Set(selectedKeys);
      next.add(key);
      onSelectionChange(next);
    } else {
      const next = new Set(selectedKeys);
      next.delete(key);
      onSelectionChange(next);
    }
  }, [selectedKeys, onSelectionChange, maxSelection]);

  // Toggle group collapse
  const toggleGroupCollapse = useCallback((groupKey: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey); else next.add(groupKey);
      return next;
    });
  }, []);

  // Collapse / Expand all
  const collapseAll = useCallback(() => {
    setCollapsedGroups(new Set(availableGrouped.map((g) => g.groupKey)));
  }, [availableGrouped]);

  const expandAll = useCallback(() => {
    setCollapsedGroups(new Set());
  }, []);

  const allCollapsed = collapsedGroups.size > 0 && collapsedGroups.size >= availableGrouped.length;

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilterSourceType('');
    setFilterSector('');
    setFilterIndustry('');
    setFilterScale('');
  }, []);

  // Toggle sparkline preview for a selected variable
  const togglePreview = useCallback((key: VariableKey) => {
    setExpandedPreviews((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }, []);

  return (
    <div className="var-dual var-dual--cross">
      {/* ── Left: Available Variables ──── */}
      <div className="var-dual__panel">
        <div className="var-dual__panel-header">
          <span className="var-dual__panel-title">
            Available Variables
            <InfoTip title="Available Variables" text={STAT_INFO.variableSelectorGuide} />
            <InfoTip title="Symbol Legend" text={SYMBOL_LEGEND} />
          </span>
          <div className="var-dual__panel-actions">
            {/* Collapse/Expand All */}
            {viewMode === 'grouped' && (
              <button
                className="var-dual__view-toggle"
                onClick={allCollapsed ? expandAll : collapseAll}
                title={allCollapsed ? 'Expand all groups' : 'Collapse all groups'}
              >
                {allCollapsed ? '\u229E' : '\u229F'}
              </button>
            )}
            {/* Filter toggle */}
            <button
              className={`var-dual__view-toggle ${showFilters ? 'var-dual__view-toggle--active' : ''}`}
              onClick={() => setShowFilters(!showFilters)}
              title="Toggle filters"
            >
              &#x2315;
              {activeFilterCount > 0 && <span className="var-dual__filter-badge">{activeFilterCount}</span>}
            </button>
            {/* View mode buttons */}
            <button
              className={`var-dual__view-toggle ${viewMode === 'browse' ? 'var-dual__view-toggle--active' : ''}`}
              onClick={() => { setViewMode('browse'); setBrowsePath([]); }}
              title="Browse folders"
            >{'\uD83D\uDCC2'}</button>
            <button
              className={`var-dual__view-toggle ${viewMode === 'grouped' ? 'var-dual__view-toggle--active' : ''}`}
              onClick={() => setViewMode('grouped')}
              title="Group by dataset"
            >{'\u229E'}</button>
            <button
              className={`var-dual__view-toggle ${viewMode === 'flat' ? 'var-dual__view-toggle--active' : ''}`}
              onClick={() => setViewMode('flat')}
              title="Flat list"
            >{'\u2261'}</button>
          </div>
        </div>

        {/* ── Filter Bar ── */}
        {showFilters && (
          <div className="var-dual__filter-bar">
            <div className="var-dual__filter-row">
              {/* Source Type */}
              <select
                className="var-dual__filter-select"
                value={filterSourceType}
                onChange={(e) => setFilterSourceType(e.target.value)}
                title="Filter by source type"
              >
                <option value="">All Sources</option>
                {filterOptions.sourceTypes.map((st) => (
                  <option key={st} value={st}>{SOURCE_TYPE_LABELS[st] || st}</option>
                ))}
              </select>

              {/* Sector */}
              {filterOptions.sectors.length > 0 && (
                <select
                  className="var-dual__filter-select"
                  value={filterSector}
                  onChange={(e) => { setFilterSector(e.target.value); setFilterIndustry(''); }}
                  title="Filter by sector"
                >
                  <option value="">All Sectors</option>
                  {filterOptions.sectors.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              )}

              {/* Industry (drives from sector if set) */}
              {filterOptions.industries.length > 0 && (
                <select
                  className="var-dual__filter-select"
                  value={filterIndustry}
                  onChange={(e) => setFilterIndustry(e.target.value)}
                  title="Filter by industry"
                >
                  <option value="">All Industries</option>
                  {(filterSector
                    ? filterOptions.industries.filter((ind) =>
                        datasets.some((ds) => ds.sector === filterSector && ds.industry === ind))
                    : filterOptions.industries
                  ).map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              )}

              {/* Scale Level */}
              <select
                className="var-dual__filter-select"
                value={filterScale}
                onChange={(e) => setFilterScale(e.target.value)}
                title="Filter by scale level"
              >
                <option value="">All Scales</option>
                {filterOptions.scales.map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>

              {activeFilterCount > 0 && (
                <button className="var-dual__filter-clear" onClick={clearFilters} title="Clear all filters">
                  ✕
                </button>
              )}
            </div>

            {/* Grouping mode */}
            {viewMode === 'grouped' && (
              <div className="var-dual__filter-row var-dual__grouping-row">
                <span className="var-dual__grouping-label">Group by:</span>
                {(Object.keys(GROUPING_LABELS) as GroupingMode[]).map((mode) => (
                  <button
                    key={mode}
                    className={`var-dual__grouping-btn ${groupingMode === mode ? 'var-dual__grouping-btn--active' : ''}`}
                    onClick={() => { setGroupingMode(mode); setCollapsedGroups(new Set()); }}
                    disabled={mode === 'sector' && filterOptions.sectors.length === 0}
                    title={mode === 'sector' && filterOptions.sectors.length === 0 ? 'No sector data available' : `Group by ${GROUPING_LABELS[mode]}`}
                  >
                    {GROUPING_LABELS[mode]}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <input
          className="var-dual__search"
          type="text"
          placeholder="Search across all datasets..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        {/* ── Batch selection toolbar ── */}
        {(searchTerm || highlightedAvailable.size > 1) && (
          <div className="var-dual__batch-toolbar">
            {searchTerm && available.length > 0 && (
              <button
                className="var-dual__batch-btn"
                onClick={selectAllMatching}
                title={`Select all ${available.length} matching variables`}
              >
                {'\u2714'} Select All Matching ({available.length})
              </button>
            )}
            {highlightedAvailable.size > 1 && (
              <button
                className="var-dual__batch-btn"
                onClick={selectHighlighted}
                title={`Add ${highlightedAvailable.size} highlighted variables`}
              >
                {'\u25B6'} Add Highlighted ({highlightedAvailable.size})
              </button>
            )}
            {highlightedAvailable.size > 0 && available.length > highlightedAvailable.size && (
              <button
                className="var-dual__batch-btn var-dual__batch-btn--except"
                onClick={selectAllExceptHighlighted}
                title={`Alle außer ${highlightedAvailable.size} markierte hinzufügen`}
              >
                {'\u00AC'} Alle außer Markierte ({available.length - highlightedAvailable.size})
              </button>
            )}
          </div>
        )}

        {/* ── Browse breadcrumb ── */}
        {viewMode === 'browse' && browsePath.length > 0 && (
          <div className="var-dual__breadcrumb">
            <button className="var-dual__breadcrumb-btn" onClick={() => setBrowsePath([])}>
              {'\u2190'} Root
            </button>
            {browsePath.map((segment, idx) => {
              const isLast = idx === browsePath.length - 1;
              let segLabel = segment;
              if (idx === 0) {
                segLabel = SOURCE_FOLDER_LABELS[segment] ?? segment;
              } else if (idx === 1 && browsePath[0] === 'stock') {
                const ds = datasets.find(d => d.symbol === segment);
                segLabel = ds?.stockName ? `${segment} — ${ds.stockName}` : segment;
              } else {
                const ds = datasets.find(d => d.id === segment);
                segLabel = ds ? shortDatasetName(ds.name) : segment;
              }
              return (
                <span key={idx}>
                  <span className="var-dual__breadcrumb-sep">/</span>
                  {isLast ? (
                    <span className="var-dual__breadcrumb-current">{segLabel}</span>
                  ) : (
                    <button
                      className="var-dual__breadcrumb-btn"
                      onClick={() => setBrowsePath(browsePath.slice(0, idx + 1))}
                    >
                      {segLabel}
                    </button>
                  )}
                </span>
              );
            })}
            {browseAtLeaf && browseVars.length > 0 && (
              <button
                className="var-dual__batch-btn var-dual__batch-btn--sm"
                onClick={() => { selectAllMatching(); }}
                title={`Select all ${browseVars.length} variables from this folder`}
              >
                {'\u2714'} All ({browseVars.length})
              </button>
            )}
          </div>
        )}

        <div className="var-dual__list var-dual__list--scrollable">
          {viewMode === 'browse' ? (
            // ── Browse / folder view ──
            !browseAtLeaf ? (
              // Show sub-folders at current level
              <>
                {browseFolders.length > 0 ? browseFolders.map((folder) => (
                  <div
                    key={folder.id}
                    className="var-dual__folder"
                    onClick={() => setBrowsePath([...browsePath, folder.id])}
                    title={`${folder.label}\n${folder.varCount} variables${folder.datasetCount ? ` · ${folder.datasetCount} datasets` : ''}${folder.meta ? `\n${folder.meta}` : ''}`}
                  >
                    <span className="var-dual__folder-icon">{folder.icon}</span>
                    <div className="var-dual__folder-info">
                      <span className="var-dual__folder-name">{folder.label}</span>
                      <span className="var-dual__folder-meta">
                        {folder.varCount} vars{folder.datasetCount ? ` · ${folder.datasetCount} datasets` : ''}
                        {folder.meta && <span className="var-dual__folder-sector"> · {folder.meta}</span>}
                      </span>
                    </div>
                  </div>
                )) : (
                  <div className="var-dual__empty">
                    {searchTerm ? 'No matching items' : 'No datasets loaded'}
                  </div>
                )}
              </>
            ) : (
              // Leaf: show variables inside selected dataset
              browseVars.length > 0 ? browseVars.map((v) => {
                const si = getScaleIcon(v.col);
                const isHL = highlightedAvailable.has(v.key);
                const sameCount = countByLabel(v.col.label);
                return (
                  <div
                    key={v.key}
                    className={`var-dual__item ${isHL ? 'var-dual__item--highlight' : ''}`}
                    onClick={(e) => toggleHighlight(v.key, 'left', e.ctrlKey || e.metaKey)}
                    onDoubleClick={() => doubleClickMove(v.key, 'left')}
                    title={buildVarTooltip(v.col, v.datasetName, v.ds)}
                  >
                    <span className="var-dual__item-icon" style={{ color: si.color }} title={si.title}>{si.icon}</span>
                    <span className="var-dual__item-label">{v.col.label}</span>
                    <span className="var-dual__item-meta">
                      {v.col.validCount}
                      {v.col.missingCount > 0 && <span className="var-dual__item-missing">{v.col.missingCount}m</span>}
                    </span>
                    {sameCount > 1 && (
                      <button
                        className="var-dual__select-all-same"
                        onClick={(e) => { e.stopPropagation(); selectAllByLabel(v.col.label); }}
                        title={`Select "${v.col.label}" from all ${sameCount} datasets`}
                      >
                        +{sameCount}
                      </button>
                    )}
                    {isHL && <Sparkline values={v.col.values} width={60} height={18} />}
                  </div>
                );
              }) : (
                <div className="var-dual__empty">No available variables in this folder</div>
              )
            )
          ) : viewMode === 'grouped' ? (
            // ── Grouped view ──
            availableGrouped.map((group) => (
              <div key={group.groupKey} className="var-dual__dataset-group">
                <button
                  className={`var-dual__dataset-header ${group.isPrimary ? 'var-dual__dataset-header--primary' : ''}`}
                  onClick={() => toggleGroupCollapse(group.groupKey)}
                >
                  <span className="var-dual__dataset-chevron" style={{ transform: collapsedGroups.has(group.groupKey) ? 'rotate(-90deg)' : 'rotate(0deg)' }}>
                    {'\u25BE'}
                  </span>
                  <span className="var-dual__dataset-name">
                    {groupingMode === 'dataset' ? shortDatasetName(group.groupLabel) : group.groupLabel}
                  </span>
                  <span className="var-dual__dataset-meta">
                    {group.vars.length}v
                    {groupingMode === 'dataset' && <>{' \u00b7 '}{group.rowCount}r</>}
                    {group.hasDates && groupingMode === 'dataset' && <span title="Has date column for alignment"> {'\u2302'}</span>}
                    {groupingMode !== 'dataset' && group.metadata?.sector && (
                      <span className="var-dual__meta-tag" title={`Sector: ${group.metadata.sector}`}>
                        {group.metadata.sector.slice(0, 4)}
                      </span>
                    )}
                  </span>
                </button>
                {!collapsedGroups.has(group.groupKey) && (
                  <div className="var-dual__dataset-vars">
                    {group.vars.map((v) => {
                      const si = getScaleIcon(v.col);
                      const isHL = highlightedAvailable.has(v.key);
                      const sameCount = countByLabel(v.col.label);
                      return (
                        <div
                          key={v.key}
                          className={`var-dual__item ${isHL ? 'var-dual__item--highlight' : ''}`}
                          onClick={(e) => toggleHighlight(v.key, 'left', e.ctrlKey || e.metaKey)}
                          onDoubleClick={() => doubleClickMove(v.key, 'left')}
                          title={buildVarTooltip(v.col, v.datasetName, v.ds)}
                        >
                          <span className="var-dual__item-icon" style={{ color: si.color }} title={si.title}>{si.icon}</span>
                          <span className="var-dual__item-label">{v.col.label}</span>
                          {groupingMode !== 'dataset' && (
                            <span className="var-dual__item-source">{shortDatasetName(v.datasetName)}</span>
                          )}
                          <span className="var-dual__item-meta">
                            {v.col.validCount}
                            {v.col.missingCount > 0 && <span className="var-dual__item-missing">{v.col.missingCount}m</span>}
                          </span>
                          {sameCount > 1 && (
                            <button
                              className="var-dual__select-all-same"
                              onClick={(e) => { e.stopPropagation(); selectAllByLabel(v.col.label); }}
                              title={`Select "${v.col.label}" from all ${sameCount} datasets`}
                            >
                              +{sameCount}
                            </button>
                          )}
                          {isHL && <Sparkline values={v.col.values} width={60} height={18} />}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          ) : (
            // ── Flat list ──
            available.map((v) => {
              const si = getScaleIcon(v.col);
              const isHL = highlightedAvailable.has(v.key);
              const sameCount = countByLabel(v.col.label);
              return (
                <div
                  key={v.key}
                  className={`var-dual__item ${isHL ? 'var-dual__item--highlight' : ''}`}
                  onClick={(e) => toggleHighlight(v.key, 'left', e.ctrlKey || e.metaKey)}
                  onDoubleClick={() => doubleClickMove(v.key, 'left')}
                  title={buildVarTooltip(v.col, v.datasetName, v.ds)}
                >
                  <span className="var-dual__item-icon" style={{ color: si.color }} title={si.title}>{si.icon}</span>
                  <span className="var-dual__item-label">{v.col.label}</span>
                  <span className="var-dual__item-source">{shortDatasetName(v.datasetName)}</span>
                  {sameCount > 1 && (
                    <button
                      className="var-dual__select-all-same"
                      onClick={(e) => { e.stopPropagation(); selectAllByLabel(v.col.label); }}
                      title={`Select "${v.col.label}" from all ${sameCount} datasets`}
                    >
                      +{sameCount}
                    </button>
                  )}
                  {isHL && <Sparkline values={v.col.values} width={60} height={18} />}
                </div>
              );
            })
          )}
          {available.length === 0 && viewMode !== 'browse' && (
            <div className="var-dual__empty">
              {searchTerm || activeFilterCount > 0 ? 'No matching variables' : 'All variables selected'}
              {activeFilterCount > 0 && (
                <button className="var-dual__empty-clear" onClick={clearFilters}>Clear filters</button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Center: Arrow Buttons ──── */}
      <div className="var-dual__arrows">
        <button className="var-dual__arrow-btn" onClick={moveRight} disabled={highlightedAvailable.size === 0} title="Move selected right">{'\u25B6'}</button>
        <button className="var-dual__arrow-btn" onClick={moveLeft} disabled={highlightedSelected.size === 0} title="Move selected left">{'\u25C0'}</button>
        <button className="var-dual__arrow-btn var-dual__arrow-btn--small" onClick={moveAllRight} disabled={available.length === 0} title="Move all right">{'\u25B6\u25B6'}</button>
        <button className="var-dual__arrow-btn var-dual__arrow-btn--small" onClick={moveAllLeft} disabled={selectedVars.length === 0} title="Clear all">{'\u25C0\u25C0'}</button>
        <button className="var-dual__arrow-btn var-dual__arrow-btn--small var-dual__arrow-btn--except" onClick={selectAllExceptHighlighted} disabled={highlightedAvailable.size === 0} title="Alle außer markierte hinzufügen">{'\u00AC\u25B6'}</button>
      </div>

      {/* ── Right: Selected Variables with Preview ──── */}
      <div className="var-dual__panel">
        <div className="var-dual__panel-header">
          <span className="var-dual__panel-title">
            {showRoles ? 'Analysis Variables' : 'Selected Variables'}
            <InfoTip title="Selected Variables" text={STAT_INFO.variableSelectorGuide} />
          </span>
          <span className="var-dual__panel-count">{selectedVars.length}</span>
        </div>
        <div className="var-dual__list var-dual__list--scrollable">
          {selectedVars.map((v, idx) => {
            const si = getScaleIcon(v.col);
            const isHL = highlightedSelected.has(v.key);
            const isExpanded = expandedPreviews.has(v.key);
            const roleLabel = getRoleLabel(activeMethod, idx, selectedVars.length, methodOptions);
            const stats = isExpanded ? quickStats(v.col.values) : null;
            return (
              <div key={v.key} className="var-dual__selected-wrapper">
                <div
                  className={`var-dual__item ${isHL ? 'var-dual__item--highlight' : ''}`}
                  onClick={(e) => toggleHighlight(v.key, 'right', e.ctrlKey || e.metaKey)}
                  onDoubleClick={() => doubleClickMove(v.key, 'right')}
                  title={`${v.col.label} — ${v.datasetName}${v.ds.sector ? `\nSector: ${v.ds.sector}` : ''}\nClick ▸ for preview`}
                >
                  <button
                    className="var-dual__preview-toggle"
                    onClick={(e) => { e.stopPropagation(); togglePreview(v.key); }}
                    title={isExpanded ? 'Collapse preview' : 'Expand preview'}
                  >
                    {isExpanded ? '▾' : '▸'}
                  </button>
                  {roleLabel && <span className="var-dual__item-role">{roleLabel}</span>}
                  <span className="var-dual__item-icon" style={{ color: si.color }} title={si.title}>{si.icon}</span>
                  <span className="var-dual__item-label">{v.col.label}</span>
                  <span className="var-dual__item-source">{shortDatasetName(v.datasetName)}</span>
                  {/* ── Reorder controls ── */}
                  {selectedVars.length > 1 && (
                    <span className="var-dual__reorder" onClick={(e) => e.stopPropagation()}>
                      {idx > 0 && (
                        <button
                          className="var-dual__reorder-btn"
                          onClick={() => moveUp(v.key)}
                          title="Nach oben"
                        >{'\u25B2'}</button>
                      )}
                      {idx < selectedVars.length - 1 && (
                        <button
                          className="var-dual__reorder-btn"
                          onClick={() => moveDown(v.key)}
                          title="Nach unten"
                        >{'\u25BC'}</button>
                      )}
                      {idx > 0 && activeMethod && (
                        <button
                          className="var-dual__reorder-btn var-dual__reorder-btn--promote"
                          onClick={() => promoteToFirst(v.key)}
                          title="Als erste Variable setzen (Abh. / primaer)"
                        >{'\u21E7'}</button>
                      )}
                    </span>
                  )}
                </div>
                {isExpanded && (
                  <div className="var-dual__preview">
                    <Sparkline values={v.col.values} />
                    {stats && (
                      <div className="var-dual__preview-stats">
                        <span title="Count">n={stats.n}</span>
                        <span title="Mean">μ={stats.mean}</span>
                        <span title="Std Dev">σ={stats.std}</span>
                        <span title="Min">min={stats.min}</span>
                        <span title="Max">max={stats.max}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {selectedVars.length === 0 && (
            <div className="var-dual__empty">
              No variables selected — double-click or use arrows to add
            </div>
          )}
        </div>

        {/* ── Compatibility Info ── */}
        {compatibilityInfo && compatibilityInfo.uniqueDatasets > 1 && (
          <div className="var-dual__compat">
            <div className="var-dual__compat-header">
              <span className="var-dual__compat-icon">⚠</span>
              Cross-Dataset Merge
              <InfoTip title="Cross-Dataset Merge" text={STAT_INFO.crossDatasetMergeGuide} />
            </div>
            <div className="var-dual__compat-details">
              <span>{compatibilityInfo.uniqueDatasets} datasets</span>
              {compatibilityInfo.uniqueRowCounts > 1 && (
                <span className="var-dual__compat-warn">
                  Different row counts — date alignment will be applied
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
