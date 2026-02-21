/* ============================================================
   DATA MAPPING INSPECTOR — Variable Alignment & Plausibility
   ============================================================
   Opens as an overlay panel when user clicks "Inspect Mapping".
   Shows selected variables side-by-side:
     - Combined data table (scrollable)
     - Overlay line chart (Recharts)
     - Date range trimming (custom start/end)
     - Normalization options (raw, z-score, min-max, percent change)
     - Plausibility diagnostics (coverage, overlap, warnings)
     - Frequency & scale mismatch detection
     - Quick stats comparison table
   ============================================================ */

import { type FC, useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Brush, ReferenceLine,
} from 'recharts';
import type { AnalysisColumn, AnalysisDataSet } from '../hooks/useAnalysisData';
import { mergeSelectedVariables, type FillStrategy, FILL_STRATEGY_LABELS } from '../engine/crossDatasetMerge';
import { parseVarKey, type VariableKey } from '../variableKey';

// ── Types ───────────────────────────────────────────────────

type NormMode = 'raw' | 'z-score' | 'min-max' | 'pct-change' | 'log';
type InspectorTab = 'chart' | 'table' | 'diagnostics';

interface Props {
  datasets: AnalysisDataSet[];
  selectedKeys: Set<VariableKey>;
  fillStrategy: FillStrategy;
  onFillStrategyChange: (fs: FillStrategy) => void;
  onClose: () => void;
  /** Callback to trim the selection's date range */
  onApplyTrim?: (startDate: string, endDate: string) => void;
}

// ── Color palette for variable lines ─────────────────────────

const VAR_COLORS = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6',
  '#06b6d4', '#ec4899', '#14b8a6', '#f97316', '#6366f1',
  '#84cc16', '#e11d48', '#0ea5e9', '#a855f7',
];

// ── Normalization functions ──────────────────────────────────

function zScore(values: number[]): number[] {
  const valid = values.filter((v) => isFinite(v));
  if (valid.length === 0) return values.map(() => NaN);
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  const variance = valid.reduce((s, v) => s + (v - mean) ** 2, 0) / valid.length;
  const std = Math.sqrt(variance) || 1;
  return values.map((v) => isFinite(v) ? (v - mean) / std : NaN);
}

function minMax(values: number[]): number[] {
  const valid = values.filter((v) => isFinite(v));
  if (valid.length === 0) return values.map(() => NaN);
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const range = max - min || 1;
  return values.map((v) => isFinite(v) ? (v - min) / range : NaN);
}

function pctChange(values: number[]): number[] {
  const result: number[] = [NaN];
  for (let i = 1; i < values.length; i++) {
    const prev = values[i - 1];
    const curr = values[i];
    if (isFinite(prev) && isFinite(curr) && prev !== 0) {
      result.push((curr - prev) / Math.abs(prev));
    } else {
      result.push(NaN);
    }
  }
  return result;
}

function logTransform(values: number[]): number[] {
  return values.map((v) => isFinite(v) && v > 0 ? Math.log(v) : NaN);
}

function applyNorm(values: number[], mode: NormMode): number[] {
  switch (mode) {
    case 'z-score': return zScore(values);
    case 'min-max': return minMax(values);
    case 'pct-change': return pctChange(values);
    case 'log': return logTransform(values);
    default: return values;
  }
}

// ── Quick stat helpers ──────────────────────────────────────

function computeQuickStats(values: number[]) {
  const valid = values.filter((v) => isFinite(v));
  const n = valid.length;
  if (n === 0) return { n: 0, mean: NaN, std: NaN, min: NaN, max: NaN, median: NaN, missing: values.length, missingPct: 100, cv: NaN };
  const mean = valid.reduce((a, b) => a + b, 0) / n;
  const variance = valid.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const std = Math.sqrt(variance);
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const missing = values.length - n;
  return {
    n,
    mean,
    std,
    min: Math.min(...valid),
    max: Math.max(...valid),
    median,
    missing,
    missingPct: (missing / values.length) * 100,
    cv: mean !== 0 ? (std / Math.abs(mean)) * 100 : NaN,
  };
}

function fmtNum(v: number, decimals = 4): string {
  if (!isFinite(v)) return '—';
  if (Math.abs(v) >= 1e9) return v.toExponential(2);
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  return v.toFixed(decimals);
}

// ── Plausibility check engine ────────────────────────────────

interface DiagnosticItem {
  level: 'ok' | 'warn' | 'error' | 'info';
  category: string;
  message: string;
  suggestion?: string;
}

function runDiagnostics(
  columns: AnalysisColumn[],
  dates: string[] | undefined,
  _mergeStrategy: string,
  mergeMessages: string[],
): DiagnosticItem[] {
  const items: DiagnosticItem[] = [];

  if (columns.length === 0) {
    items.push({ level: 'error', category: 'Selection', message: 'Keine Variablen ausgewählt.' });
    return items;
  }

  // 1. Row count check
  const rowCounts = new Set(columns.map((c) => c.values.length));
  if (rowCounts.size > 1) {
    items.push({
      level: 'error',
      category: 'Alignment',
      message: `Variablen haben unterschiedliche Längen: ${[...rowCounts].join(', ')} Zeilen.`,
      suggestion: 'Verwende Date-Alignment oder trimme die Daten auf einen gemeinsamen Zeitraum.',
    });
  }

  const rowCount = columns[0].values.length;

  // 2. Sample size adequacy
  if (rowCount < 30) {
    items.push({
      level: 'warn',
      category: 'Stichprobengröße',
      message: `Nur ${rowCount} Datenpunkte — statistische Tests haben geringe Aussagekraft.`,
      suggestion: 'Für robuste Ergebnisse werden mindestens 30 Beobachtungen empfohlen.',
    });
  } else if (rowCount >= 30 && rowCount < 100) {
    items.push({
      level: 'info',
      category: 'Stichprobengröße',
      message: `${rowCount} Datenpunkte — akzeptabel für die meisten Analysen.`,
    });
  } else {
    items.push({
      level: 'ok',
      category: 'Stichprobengröße',
      message: `${rowCount} Datenpunkte — gute Stichprobengröße.`,
    });
  }

  // 3. Missing values per variable
  for (const col of columns) {
    const stats = computeQuickStats(col.values);
    if (stats.missingPct > 50) {
      items.push({
        level: 'error',
        category: 'Fehlende Werte',
        message: `"${col.label}": ${stats.missingPct.toFixed(0)}% fehlende Werte (${stats.missing}/${col.values.length}).`,
        suggestion: 'Erwäge diese Variable zu entfernen oder eine Fill-Strategie anzuwenden.',
      });
    } else if (stats.missingPct > 10) {
      items.push({
        level: 'warn',
        category: 'Fehlende Werte',
        message: `"${col.label}": ${stats.missingPct.toFixed(1)}% fehlende Werte (${stats.missing}/${col.values.length}).`,
        suggestion: 'Forward-Fill oder Interpolation kann helfen. Prüfe den Einfluss auf die Analyse.',
      });
    } else if (stats.missing > 0) {
      items.push({
        level: 'info',
        category: 'Fehlende Werte',
        message: `"${col.label}": ${stats.missing} fehlende Werte (${stats.missingPct.toFixed(1)}%).`,
      });
    }
  }

  // 4. Scale mismatch detection
  if (columns.length >= 2) {
    const magnitudes = columns.map((c) => {
      const stats = computeQuickStats(c.values);
      return { label: c.label, max: Math.abs(stats.max), min: Math.abs(stats.min), mean: Math.abs(stats.mean) };
    }).filter((m) => isFinite(m.mean));

    if (magnitudes.length >= 2) {
      const maxMean = Math.max(...magnitudes.map((m) => m.mean));
      const minMean = Math.min(...magnitudes.filter((m) => m.mean > 0).map((m) => m.mean));
      if (minMean > 0 && maxMean / minMean > 1000) {
        items.push({
          level: 'warn',
          category: 'Skalenunterschied',
          message: `Große Skalenunterschiede: Mittelwerte von ${fmtNum(minMean)} bis ${fmtNum(maxMean)} (Faktor ${(maxMean / minMean).toFixed(0)}x).`,
          suggestion: 'Verwende Z-Score oder Min-Max-Normalisierung im Chart, um die Variablen vergleichbar zu machen.',
        });
      }
    }
  }

  // 5. Constant / zero-variance detection
  for (const col of columns) {
    const stats = computeQuickStats(col.values);
    if (stats.n >= 2 && stats.std === 0) {
      items.push({
        level: 'error',
        category: 'Konstante Variable',
        message: `"${col.label}" hat keine Varianz (alle Werte = ${fmtNum(stats.mean)}). Korrelation/Regression nicht möglich.`,
        suggestion: 'Entferne diese Variable aus der Analyse.',
      });
    }
  }

  // 6. Date range info
  if (dates && dates.length > 0) {
    const first = dates[0];
    const last = dates[dates.length - 1];
    items.push({
      level: 'info',
      category: 'Zeitraum',
      message: `Daten von ${first} bis ${last} (${dates.length} Zeitpunkte).`,
    });
  }

  // 6b. Cross-sectional (no-dates) data detection
  if (mergeMessages.some((m) => m.includes('Konstante') || m.includes('Mixed Merge'))) {
    items.push({
      level: 'info',
      category: 'Querschnittsdaten',
      message: 'Einige Datasets haben keine Zeitachse (z.B. Sektor-Kennzahlen). Deren Werte werden als Konstante über alle Zeitpunkte wiederholt.',
      suggestion: 'Das ist korrekt für Snapshot-Daten wie Revenue, Market Cap etc. Für Zeitreihen-Analysen nur Zeitreihen-Variablen verwenden.',
    });
  }

  // 7. Pairwise correlation preview (for 2+ vars)
  if (columns.length >= 2 && columns.length <= 6) {
    for (let i = 0; i < columns.length; i++) {
      for (let j = i + 1; j < columns.length; j++) {
        const xs = columns[i].values;
        const ys = columns[j].values;
        const pairs: [number, number][] = [];
        for (let k = 0; k < Math.min(xs.length, ys.length); k++) {
          if (isFinite(xs[k]) && isFinite(ys[k])) pairs.push([xs[k], ys[k]]);
        }
        if (pairs.length < 3) {
          items.push({
            level: 'warn',
            category: 'Paarweise Überlappung',
            message: `"${columns[i].label}" × "${columns[j].label}": Nur ${pairs.length} gemeinsame Werte — zu wenig für Korrelation.`,
          });
        } else {
          const n = pairs.length;
          const mx = pairs.reduce((s, p) => s + p[0], 0) / n;
          const my = pairs.reduce((s, p) => s + p[1], 0) / n;
          let sxy = 0, sxx = 0, syy = 0;
          for (const [x, y] of pairs) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
          const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
          if (isFinite(r)) {
            const absR = Math.abs(r);
            const strength = absR >= 0.8 ? 'stark' : absR >= 0.5 ? 'moderat' : absR >= 0.3 ? 'schwach' : 'sehr schwach';
            items.push({
              level: absR >= 0.5 ? 'ok' : 'info',
              category: 'Korrelation',
              message: `"${columns[i].label}" × "${columns[j].label}": r = ${r.toFixed(3)} (${strength}, n=${n}).`,
            });
          }
        }
      }
    }
  }

  // 8. Merge strategy info
  if (mergeMessages.length > 0) {
    for (const msg of mergeMessages) {
      const isWarn = msg.includes('\u26a0') || msg.includes('dropped') || msg.includes('Truncat');
      items.push({
        level: isWarn ? 'warn' : 'info',
        category: 'Merge',
        message: msg,
      });
    }
  }

  return items;
}

// ── Norm mode labels ─────────────────────────────────────────

const NORM_LABELS: Record<NormMode, { label: string; desc: string }> = {
  raw:        { label: 'Rohwerte',          desc: 'Keine Transformation — originale Werte' },
  'z-score':  { label: 'Z-Score',           desc: 'Standardisierung: (x - μ) / σ — Mittelwert = 0, Std = 1' },
  'min-max':  { label: 'Min-Max [0,1]',     desc: 'Skaliert auf [0, 1]: (x - min) / (max - min)' },
  'pct-change': { label: '% Veränderung',   desc: 'Prozentuale Veränderung zum Vorzeitraum: (x_t - x_{t-1}) / |x_{t-1}|' },
  log:        { label: 'Log',               desc: 'Natürlicher Logarithmus: ln(x). Nur für positive Werte.' },
};

// ── Main Component ──────────────────────────────────────────

export const DataMappingInspector: FC<Props> = ({
  datasets,
  selectedKeys,
  fillStrategy,
  onFillStrategyChange,
  onClose,
  onApplyTrim,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('chart');
  const [normMode, setNormMode] = useState<NormMode>('raw');
  const [trimStart, setTrimStart] = useState('');
  const [trimEnd, setTrimEnd] = useState('');
  const [hiddenVars, setHiddenVars] = useState<Set<number>>(new Set());
  const [tableMaxRows, setTableMaxRows] = useState(200);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Merge data
  const mergedData = useMemo(
    () => mergeSelectedVariables(selectedKeys, datasets, fillStrategy),
    [selectedKeys, datasets, fillStrategy],
  );

  const { columns, dates } = mergedData;

  // Date range info
  const dateRange = useMemo(() => {
    if (!dates || dates.length === 0) return null;
    return { first: dates[0], last: dates[dates.length - 1], count: dates.length };
  }, [dates]);

  // Find per-dataset date ranges for overlap display
  const perDatasetRanges = useMemo(() => {
    const byDs = new Map<string, { name: string; first: string; last: string; count: number }>();
    for (const key of selectedKeys) {
      const { datasetId } = parseVarKey(key);
      if (byDs.has(datasetId)) continue;
      const ds = datasets.find((d) => d.id === datasetId);
      if (!ds?.dates?.length) continue;
      byDs.set(datasetId, {
        name: ds.name,
        first: ds.dates[0],
        last: ds.dates[ds.dates.length - 1],
        count: ds.dates.length,
      });
    }
    return [...byDs.values()];
  }, [selectedKeys, datasets]);

  // Trimmed data
  const trimmedIndices = useMemo(() => {
    if (!dates || dates.length === 0) return null;
    let startIdx = 0;
    let endIdx = dates.length - 1;
    if (trimStart) {
      const idx = dates.findIndex((d) => d >= trimStart);
      if (idx >= 0) startIdx = idx;
    }
    if (trimEnd) {
      for (let i = dates.length - 1; i >= 0; i--) {
        if (dates[i] <= trimEnd) { endIdx = i; break; }
      }
    }
    if (startIdx > endIdx) return null;
    return { start: startIdx, end: endIdx, count: endIdx - startIdx + 1 };
  }, [dates, trimStart, trimEnd]);

  // Active columns (after trim + norm)
  const displayColumns = useMemo(() => {
    return columns.map((col) => {
      let vals = col.values;
      // Trim
      if (trimmedIndices) {
        vals = vals.slice(trimmedIndices.start, trimmedIndices.end + 1);
      }
      // Normalize
      vals = applyNorm(vals, normMode);
      return { ...col, values: vals };
    });
  }, [columns, trimmedIndices, normMode]);

  const displayDates = useMemo(() => {
    if (!dates) return undefined;
    if (trimmedIndices) return dates.slice(trimmedIndices.start, trimmedIndices.end + 1);
    return dates;
  }, [dates, trimmedIndices]);

  const rowCount = displayColumns.length > 0 ? displayColumns[0].values.length : 0;

  // Chart data
  const chartData = useMemo(() => {
    const data: Array<Record<string, number | string>> = [];
    for (let i = 0; i < rowCount; i++) {
      const row: Record<string, number | string> = {};
      if (displayDates) row['date'] = displayDates[i];
      else row['index'] = i;
      displayColumns.forEach((col, ci) => {
        if (!hiddenVars.has(ci)) {
          row[col.label] = isFinite(col.values[i]) ? col.values[i] : NaN;
        }
      });
      data.push(row);
    }
    return data;
  }, [displayColumns, displayDates, rowCount, hiddenVars]);

  // Quick stats for each column
  const quickStats = useMemo(
    () => displayColumns.map((col) => computeQuickStats(col.values)),
    [displayColumns],
  );

  // Diagnostics
  const diagnostics = useMemo(
    () => runDiagnostics(columns, dates, mergedData.strategy, mergedData.messages),
    [columns, dates, mergedData.strategy, mergedData.messages],
  );

  // Handlers
  const toggleVarVisibility = useCallback((idx: number) => {
    setHiddenVars((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  }, []);

  const handleApplyTrim = useCallback(() => {
    if (onApplyTrim && trimStart && trimEnd) {
      onApplyTrim(trimStart, trimEnd);
    }
  }, [onApplyTrim, trimStart, trimEnd]);

  const handleResetTrim = useCallback(() => {
    setTrimStart('');
    setTrimEnd('');
  }, []);

  // Auto-suggest: if large scale differences, suggest z-score
  const autoSuggest = useMemo(() => {
    if (columns.length < 2) return null;
    const means = columns.map((c) => computeQuickStats(c.values).mean).filter(isFinite);
    if (means.length < 2) return null;
    const maxM = Math.max(...means.map(Math.abs));
    const minM = Math.min(...means.filter((m) => Math.abs(m) > 0).map(Math.abs));
    if (minM > 0 && maxM / minM > 100 && normMode === 'raw') {
      return 'Tipp: Die Variablen haben sehr unterschiedliche Skalen. Verwende Z-Score oder Min-Max um sie im Chart vergleichbar zu machen.';
    }
    return null;
  }, [columns, normMode]);

  // Close on ESC
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Diagnostic counters
  const diagCounts = useMemo(() => {
    const counts = { ok: 0, info: 0, warn: 0, error: 0 };
    for (const d of diagnostics) counts[d.level]++;
    return counts;
  }, [diagnostics]);

  return (
    <div className="dmi__overlay" ref={overlayRef}>
      <div className="dmi__panel">
        {/* Header */}
        <div className="dmi__header">
          <h2 className="dmi__title">Data Mapping Inspector</h2>
          <span className="dmi__subtitle">
            {columns.length} Variablen · {rowCount} Zeilen
            {dateRange && ` · ${dateRange.first} bis ${dateRange.last}`}
          </span>
          <div className="dmi__header-actions">
            {diagCounts.error > 0 && (
              <span className="dmi__diag-badge dmi__diag-badge--error" title="Fehler">
                {diagCounts.error}
              </span>
            )}
            {diagCounts.warn > 0 && (
              <span className="dmi__diag-badge dmi__diag-badge--warn" title="Warnungen">
                {diagCounts.warn}
              </span>
            )}
            <button className="dmi__close-btn" onClick={onClose} title="Schließen (Esc)">
              &#x2715;
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="dmi__toolbar">
          {/* Tabs */}
          <div className="dmi__tabs">
            {(['chart', 'table', 'diagnostics'] as InspectorTab[]).map((tab) => (
              <button
                key={tab}
                className={`dmi__tab ${activeTab === tab ? 'dmi__tab--active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'chart' ? 'Chart' : tab === 'table' ? 'Datentabelle' : `Diagnostik (${diagnostics.length})`}
              </button>
            ))}
          </div>

          {/* Normalization */}
          <div className="dmi__tool-group">
            <label className="dmi__tool-label">Transformation:</label>
            <select
              className="dmi__tool-select"
              value={normMode}
              onChange={(e) => setNormMode(e.target.value as NormMode)}
              title={NORM_LABELS[normMode].desc}
            >
              {(Object.keys(NORM_LABELS) as NormMode[]).map((m) => (
                <option key={m} value={m}>{NORM_LABELS[m].label}</option>
              ))}
            </select>
          </div>

          {/* Fill Strategy */}
          <div className="dmi__tool-group">
            <label className="dmi__tool-label">Merge:</label>
            <select
              className="dmi__tool-select"
              value={fillStrategy}
              onChange={(e) => onFillStrategyChange(e.target.value as FillStrategy)}
              title={FILL_STRATEGY_LABELS[fillStrategy].description}
            >
              {(Object.keys(FILL_STRATEGY_LABELS) as FillStrategy[]).map((fs) => (
                <option key={fs} value={fs}>{FILL_STRATEGY_LABELS[fs].label}</option>
              ))}
            </select>
            <span className="dmi__merge-status" title={mergedData.strategy}>
              → {mergedData.rowCount} Zeilen ({mergedData.strategy})
            </span>
          </div>

          {/* Date Trim */}
          {dateRange && (
            <div className="dmi__tool-group">
              <label className="dmi__tool-label">Zeitraum:</label>
              <input
                type="date"
                className="dmi__tool-date"
                value={trimStart || dateRange.first}
                min={dateRange.first}
                max={dateRange.last}
                onChange={(e) => setTrimStart(e.target.value)}
                title="Startdatum"
              />
              <span className="dmi__tool-sep">—</span>
              <input
                type="date"
                className="dmi__tool-date"
                value={trimEnd || dateRange.last}
                min={dateRange.first}
                max={dateRange.last}
                onChange={(e) => setTrimEnd(e.target.value)}
                title="Enddatum"
              />
              {(trimStart || trimEnd) && (
                <>
                  <button className="dmi__tool-btn" onClick={handleResetTrim} title="Trim zurücksetzen">
                    &#x21BA;
                  </button>
                  {onApplyTrim && (
                    <button className="dmi__tool-btn dmi__tool-btn--primary" onClick={handleApplyTrim} title="Trim anwenden">
                      Anwenden
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Auto-suggestion banner */}
        {autoSuggest && (
          <div className="dmi__suggestion">
            <span className="dmi__suggestion-icon">&#x1F4A1;</span>
            {autoSuggest}
            <button className="dmi__suggestion-action" onClick={() => setNormMode('z-score')}>
              Z-Score anwenden
            </button>
          </div>
        )}

        {/* Content */}
        <div className="dmi__content">
          {columns.length === 0 ? (
            <div className="dmi__empty">Keine Variablen ausgewählt. Wähle mindestens 2 Variablen im Variable Selector aus.</div>
          ) : activeTab === 'chart' ? (
            /* ── Chart View ── */
            <div className="dmi__chart-area">
              {/* Variable Legend with toggles */}
              <div className="dmi__var-legend">
                {displayColumns.map((col, idx) => (
                  <button
                    key={col.id}
                    className={`dmi__var-tag ${hiddenVars.has(idx) ? 'dmi__var-tag--hidden' : ''}`}
                    style={{ borderColor: VAR_COLORS[idx % VAR_COLORS.length] }}
                    onClick={() => toggleVarVisibility(idx)}
                    title={`${col.label} (${col.source}) — Klicken zum ${hiddenVars.has(idx) ? 'Einblenden' : 'Ausblenden'}`}
                  >
                    <span className="dmi__var-dot" style={{ background: hiddenVars.has(idx) ? 'transparent' : VAR_COLORS[idx % VAR_COLORS.length] }} />
                    {col.label}
                    <span className="dmi__var-src">{col.source}</span>
                  </button>
                ))}
              </div>

              {/* Per-dataset date range bars */}
              {perDatasetRanges.length > 1 && (
                <div className="dmi__range-bars">
                  <div className="dmi__range-bars-label">Datenabdeckung:</div>
                  {perDatasetRanges.map((r) => {
                    const totalFirst = dateRange?.first ?? r.first;
                    const totalLast = dateRange?.last ?? r.last;
                    const totalRange = new Date(totalLast).getTime() - new Date(totalFirst).getTime() || 1;
                    const startPct = ((new Date(r.first).getTime() - new Date(totalFirst).getTime()) / totalRange) * 100;
                    const widthPct = ((new Date(r.last).getTime() - new Date(r.first).getTime()) / totalRange) * 100;
                    return (
                      <div key={r.name} className="dmi__range-bar-row">
                        <span className="dmi__range-bar-name" title={r.name}>{r.name.split(/\s*[—–-]\s*/)[0]}</span>
                        <div className="dmi__range-bar-track">
                          <div
                            className="dmi__range-bar-fill"
                            style={{ left: `${Math.max(0, startPct)}%`, width: `${Math.min(100, widthPct)}%` }}
                          />
                        </div>
                        <span className="dmi__range-bar-dates">{r.first} — {r.last} ({r.count})</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Recharts Line Chart */}
              <div className="dmi__chart-wrap">
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={chartData} margin={{ top: 10, right: 30, bottom: 30, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey={displayDates ? 'date' : 'index'}
                      tick={{ fill: 'var(--color-text-muted)', fontSize: 9 }}
                      tickFormatter={displayDates ? (v: string) => v.slice(5) : undefined}
                    />
                    <YAxis
                      tick={{ fill: 'var(--color-text-muted)', fontSize: 9 }}
                      tickFormatter={(v: number) => fmtNum(v, 2)}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--color-bg-secondary)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 10,
                        color: 'var(--color-text-primary)',
                      }}
                      formatter={(value) => typeof value === 'number' && isFinite(value) ? fmtNum(value) : '—'}
                    />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    {displayColumns.map((col, idx) => !hiddenVars.has(idx) && (
                      <Line
                        key={col.id}
                        type="monotone"
                        dataKey={col.label}
                        stroke={VAR_COLORS[idx % VAR_COLORS.length]}
                        dot={false}
                        strokeWidth={1.5}
                        connectNulls={false}
                      />
                    ))}
                    {normMode === 'z-score' && (
                      <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="4 4" />
                    )}
                    {rowCount > 100 && (
                      <Brush
                        dataKey={displayDates ? 'date' : 'index'}
                        height={24}
                        stroke="var(--color-accent)"
                        fill="var(--color-bg-tertiary)"
                        tickFormatter={displayDates ? (v: string) => v.slice(5) : undefined}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Quick Stats Comparison Table */}
              <div className="dmi__stats-table-wrap">
                <table className="dmi__stats-table">
                  <thead>
                    <tr>
                      <th>Variable</th>
                      <th>n</th>
                      <th>Missing</th>
                      <th>Mean</th>
                      <th>Std</th>
                      <th>Min</th>
                      <th>Median</th>
                      <th>Max</th>
                      <th>CV%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayColumns.map((col, idx) => {
                      const s = quickStats[idx];
                      return (
                        <tr key={col.id} style={{ borderLeft: `3px solid ${VAR_COLORS[idx % VAR_COLORS.length]}` }}>
                          <td className="dmi__stats-var-name">{col.label}</td>
                          <td className="dmi__stats-num">{s.n}</td>
                          <td className={`dmi__stats-num ${s.missingPct > 10 ? 'dmi__stats-num--warn' : ''}`}>
                            {s.missing} ({s.missingPct.toFixed(0)}%)
                          </td>
                          <td className="dmi__stats-num">{fmtNum(s.mean)}</td>
                          <td className="dmi__stats-num">{fmtNum(s.std)}</td>
                          <td className="dmi__stats-num">{fmtNum(s.min)}</td>
                          <td className="dmi__stats-num">{fmtNum(s.median)}</td>
                          <td className="dmi__stats-num">{fmtNum(s.max)}</td>
                          <td className="dmi__stats-num">{isFinite(s.cv) ? `${s.cv.toFixed(1)}%` : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          ) : activeTab === 'table' ? (
            /* ── Data Table View ── */
            <div className="dmi__table-area">
              <div className="dmi__table-info">
                Zeige {Math.min(tableMaxRows, rowCount)} von {rowCount} Zeilen
                {rowCount > tableMaxRows && (
                  <button className="dmi__tool-btn" onClick={() => setTableMaxRows((m) => m + 200)}>
                    +200 Zeilen laden
                  </button>
                )}
                {rowCount > tableMaxRows && (
                  <button className="dmi__tool-btn" onClick={() => setTableMaxRows(rowCount)}>
                    Alle laden ({rowCount})
                  </button>
                )}
              </div>
              <div className="dmi__table-scroll">
                <table className="dmi__data-table">
                  <thead>
                    <tr>
                      <th className="dmi__data-th dmi__data-th--idx">#</th>
                      {displayDates && <th className="dmi__data-th dmi__data-th--date">Date</th>}
                      {displayColumns.map((col, idx) => (
                        <th
                          key={col.id}
                          className="dmi__data-th"
                          style={{ borderBottom: `2px solid ${VAR_COLORS[idx % VAR_COLORS.length]}` }}
                          title={`${col.label} (${col.source})`}
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: Math.min(tableMaxRows, rowCount) }, (_, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'dmi__data-row--even' : ''}>
                        <td className="dmi__data-td dmi__data-td--idx">{i + 1}</td>
                        {displayDates && <td className="dmi__data-td dmi__data-td--date">{displayDates[i]}</td>}
                        {displayColumns.map((col) => {
                          const v = col.values[i];
                          return (
                            <td
                              key={col.id}
                              className={`dmi__data-td ${!isFinite(v) ? 'dmi__data-td--missing' : ''}`}
                            >
                              {isFinite(v) ? fmtNum(v) : ''}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          ) : (
            /* ── Diagnostics View ── */
            <div className="dmi__diag-area">
              {/* Summary bar */}
              <div className="dmi__diag-summary">
                {diagCounts.error > 0 && <span className="dmi__diag-pill dmi__diag-pill--error">{diagCounts.error} Fehler</span>}
                {diagCounts.warn > 0 && <span className="dmi__diag-pill dmi__diag-pill--warn">{diagCounts.warn} Warnungen</span>}
                {diagCounts.info > 0 && <span className="dmi__diag-pill dmi__diag-pill--info">{diagCounts.info} Info</span>}
                {diagCounts.ok > 0 && <span className="dmi__diag-pill dmi__diag-pill--ok">{diagCounts.ok} OK</span>}
              </div>

              {/* Diagnostic items */}
              <div className="dmi__diag-list">
                {diagnostics.map((d, i) => (
                  <div key={i} className={`dmi__diag-item dmi__diag-item--${d.level}`}>
                    <span className="dmi__diag-icon">
                      {d.level === 'error' ? '\u2716' : d.level === 'warn' ? '\u26a0' : d.level === 'ok' ? '\u2714' : '\u24D8'}
                    </span>
                    <div className="dmi__diag-body">
                      <span className="dmi__diag-cat">{d.category}</span>
                      <span className="dmi__diag-msg">{d.message}</span>
                      {d.suggestion && (
                        <span className="dmi__diag-hint">{d.suggestion}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
