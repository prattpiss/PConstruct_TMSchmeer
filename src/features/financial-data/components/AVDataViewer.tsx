/* ============================================================
   AV DATA VIEWER
   ============================================================
   Renders fetched Alpha Vantage data in structured tables.
   Handles:
     • Time Series → sortable date-keyed OHLCV table
     • Company Overview → key-value grid
     • Financial statements → tabular annual/quarterly reports
     • Economic/Commodity → date-value list
     • Generic JSON → formatted code block
     • Save to Dataset → persist in IndexedDB
   ============================================================ */

import { type FC, useMemo, useState, useCallback } from 'react';
import type { AVFetchResult } from './AlphaVantageExplorer';
import { useAVDatasetStore } from '../../../stores/avDataset/avDatasetStore';
import { formatBytes, estimateJsonSize } from '../../../domain/avDataset.types';

// ── View modes ──────────────────────────────────────────────

type ViewMode = 'table' | 'json';

export const AVDataViewer: FC<{ result: AVFetchResult }> = ({ result }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  const { endpoint, symbol, fetchedAt, data } = result;
  const dataSize = useMemo(() => estimateJsonSize(data), [data]);

  return (
    <div className="av-viewer">
      {/* Header */}
      <div className="av-viewer__header">
        <div className="av-viewer__title-row">
          <h3 className="av-viewer__title">
            {endpoint.label}
          </h3>
          {symbol && symbol !== '—' && (
            <span className="av-viewer__symbol mono">{symbol}</span>
          )}
          {endpoint.tier === 'premium' && (
            <span className="av-viewer__premium">PREMIUM</span>
          )}
        </div>
        <div className="av-viewer__meta-row">
          <span className="av-viewer__meta">
            Fetched {new Date(fetchedAt).toLocaleTimeString()} · {formatBytes(dataSize)}
          </span>
          <div className="av-viewer__actions">
            {/* Save Button */}
            <button
              className={`av-viewer__save-btn ${
                saveStatus === 'saved' ? 'av-viewer__save-btn--saved' : ''
              }`}
              onClick={() => setShowSaveDialog(true)}
              disabled={saveStatus === 'saving'}
            >
              {saveStatus === 'idle' && 'Save'}
              {saveStatus === 'saving' && 'Saving…'}
              {saveStatus === 'saved' && 'Saved'}
              {saveStatus === 'error' && 'Retry'}
            </button>

            {/* View Toggle */}
            <div className="av-viewer__view-toggle">
              <button
                className={`av-viewer__toggle-btn ${viewMode === 'table' ? 'av-viewer__toggle-btn--active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                Table
              </button>
              <button
                className={`av-viewer__toggle-btn ${viewMode === 'json' ? 'av-viewer__toggle-btn--active' : ''}`}
                onClick={() => setViewMode('json')}
              >
                JSON
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <SaveDialog
          result={result}
          onSaved={() => { setSaveStatus('saved'); setShowSaveDialog(false); }}
          onError={() => { setSaveStatus('error'); setShowSaveDialog(false); }}
          onCancel={() => setShowSaveDialog(false)}
        />
      )}

      {/* Body */}
      <div className="av-viewer__body">
        {viewMode === 'json' ? (
          <pre className="av-viewer__json">{JSON.stringify(data, null, 2)}</pre>
        ) : (
          <SmartTable data={data} endpoint={endpoint} />
        )}
      </div>
    </div>
  );
};

// ── Save Dialog ─────────────────────────────────────────────

const SaveDialog: FC<{
  result: AVFetchResult;
  onSaved: () => void;
  onError: () => void;
  onCancel: () => void;
}> = ({ result, onSaved, onError, onCancel }) => {
  const datasets = useAVDatasetStore((s) => s.datasets);
  const saveResult = useAVDatasetStore((s) => s.saveResult);
  const saving = useAVDatasetStore((s) => s.saving);

  const [mode, setMode] = useState<'existing' | 'new'>(datasets.length > 0 ? 'existing' : 'new');
  const [selectedDatasetId, setSelectedDatasetId] = useState(datasets[0]?.id ?? '');
  const [newName, setNewName] = useState(
    `Alpha Vantage — ${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
  );

  const handleSave = useCallback(async () => {
    try {
      await saveResult(
        {
          endpointFunction: result.endpoint.function,
          endpointLabel: result.endpoint.label,
          category: result.endpoint.category,
          tier: result.endpoint.tier,
          symbol: result.symbol,
          params: result.params,
          data: result.data,
          fetchedAt: result.fetchedAt,
        },
        mode === 'existing' ? selectedDatasetId : undefined,
        mode === 'new' ? newName : undefined,
      );
      onSaved();
    } catch {
      onError();
    }
  }, [saveResult, result, mode, selectedDatasetId, newName, onSaved, onError]);

  return (
    <div className="av-save-dialog">
      <div className="av-save-dialog__backdrop" onClick={onCancel} />
      <div className="av-save-dialog__panel">
        <h4 className="av-save-dialog__title">Save to Dataset</h4>
        <p className="av-save-dialog__desc">
          <strong>{result.endpoint.label}</strong>
          {result.symbol && result.symbol !== '—' ? ` — ${result.symbol}` : ''}
        </p>

        {/* Mode Toggle */}
        {datasets.length > 0 && (
          <div className="av-save-dialog__mode-toggle">
            <button
              className={`av-save-dialog__mode-btn ${mode === 'existing' ? 'av-save-dialog__mode-btn--active' : ''}`}
              onClick={() => setMode('existing')}
            >
              Add to Existing
            </button>
            <button
              className={`av-save-dialog__mode-btn ${mode === 'new' ? 'av-save-dialog__mode-btn--active' : ''}`}
              onClick={() => setMode('new')}
            >
              New Dataset
            </button>
          </div>
        )}

        {/* Existing Dataset Selector */}
        {mode === 'existing' && datasets.length > 0 && (
          <select
            className="av-save-dialog__select"
            value={selectedDatasetId}
            onChange={(e) => setSelectedDatasetId(e.target.value)}
          >
            {datasets.map((ds) => (
              <option key={ds.id} value={ds.id}>
                {ds.name} ({ds.entryCount} entries · {ds.symbols.length} symbols)
              </option>
            ))}
          </select>
        )}

        {/* New Dataset Name */}
        {mode === 'new' && (
          <input
            className="av-save-dialog__input"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Dataset name…"
            autoFocus
          />
        )}

        {/* Actions */}
        <div className="av-save-dialog__actions">
          <button
            className="av-save-dialog__btn av-save-dialog__btn--cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="av-save-dialog__btn av-save-dialog__btn--save"
            onClick={handleSave}
            disabled={saving || (mode === 'new' && !newName.trim())}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Smart Table ─────────────────────────────────────────────
// Automatically detects the data shape and renders appropriately.

const SmartTable: FC<{ data: unknown; endpoint: { function: string; category: string } }> = ({
  data,
}) => {
  const parsed = useMemo(() => parseData(data), [data]);

  if (!parsed || parsed.rows.length === 0) {
    return (
      <div className="av-viewer__empty">
        <p>No tabular data found. Switch to JSON view to inspect raw response.</p>
      </div>
    );
  }

  return (
    <div className="av-viewer__table-wrap">
      <table className="av-viewer__table">
        <thead>
          <tr>
            {parsed.columns.map((col) => (
              <th
                key={col.key}
                className={`av-viewer__th ${col.align === 'right' ? 'av-viewer__th--right' : ''}`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {parsed.rows.map((row, i) => (
            <tr key={i} className="av-viewer__tr">
              {parsed.columns.map((col) => (
                <td
                  key={col.key}
                  className={`av-viewer__td ${col.align === 'right' ? 'av-viewer__td--right mono' : ''}`}
                >
                  {formatCell(row[col.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// ── Data Parsing ────────────────────────────────────────────

interface Column {
  key: string;
  label: string;
  align: 'left' | 'right';
}

interface ParsedTable {
  columns: Column[];
  rows: Record<string, string>[];
}

function parseData(
  data: unknown,
): ParsedTable | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Record<string, unknown>;

  // ── Time Series (Daily/Weekly/Monthly) ────────────
  const tsKeys = Object.keys(obj).filter((k) =>
    k.includes('Time Series') || k.includes('Weekly') || k.includes('Monthly'),
  );
  if (tsKeys.length > 0) {
    const series = obj[tsKeys[0]] as Record<string, Record<string, string>>;
    if (!series) return null;
    const dates = Object.keys(series).sort().reverse();
    const columns: Column[] = [
      { key: 'date', label: 'Date', align: 'left' },
      { key: 'open', label: 'Open', align: 'right' },
      { key: 'high', label: 'High', align: 'right' },
      { key: 'low', label: 'Low', align: 'right' },
      { key: 'close', label: 'Close', align: 'right' },
      { key: 'volume', label: 'Volume', align: 'right' },
    ];
    const rows = dates.map((date) => {
      const entry = series[date];
      return {
        date,
        open: entry['1. open'] ?? '',
        high: entry['2. high'] ?? '',
        low: entry['3. low'] ?? '',
        close: entry['4. close'] ?? entry['5. adjusted close'] ?? '',
        volume: entry['5. volume'] ?? entry['6. volume'] ?? '',
      };
    });
    return { columns, rows };
  }

  // ── Global Quote ──────────────────────────────────
  if (obj['Global Quote']) {
    const quote = obj['Global Quote'] as Record<string, string>;
    const columns: Column[] = [
      { key: 'field', label: 'Field', align: 'left' },
      { key: 'value', label: 'Value', align: 'right' },
    ];
    const rows = Object.entries(quote).map(([k, v]) => ({
      field: k.replace(/^\d+\.\s*/, ''),
      value: String(v),
    }));
    return { columns, rows };
  }

  // ── Company Overview (key-value) ──────────────────
  if (obj['Symbol'] && obj['AssetType'] && obj['Name']) {
    const columns: Column[] = [
      { key: 'field', label: 'Metric', align: 'left' },
      { key: 'value', label: 'Value', align: 'right' },
    ];
    const rows = Object.entries(obj)
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => ({ field: k, value: String(v) }));
    return { columns, rows };
  }

  // ── Financial Statements (annual/quarterly reports) ──
  if (obj['annualReports'] || obj['quarterlyReports']) {
    const reports = (obj['annualReports'] ?? obj['quarterlyReports']) as Record<string, string>[];
    if (!reports || reports.length === 0) return null;
    const allKeys = Object.keys(reports[0]);
    const columns: Column[] = allKeys.map((k) => ({
      key: k,
      label: k.replace(/([A-Z])/g, ' $1').trim(),
      align: k === 'fiscalDateEnding' || k === 'reportedCurrency' ? 'left' as const : 'right' as const,
    }));
    const rows = reports.map((r) => ({ ...r }));
    return { columns, rows };
  }

  // ── Earnings ──────────────────────────────────────
  if (obj['annualEarnings'] || obj['quarterlyEarnings']) {
    const earnings = (obj['quarterlyEarnings'] ?? obj['annualEarnings']) as Record<string, string>[];
    if (!earnings || earnings.length === 0) return null;
    const allKeys = Object.keys(earnings[0]);
    const columns: Column[] = allKeys.map((k) => ({
      key: k,
      label: k.replace(/([A-Z])/g, ' $1').trim(),
      align: k.includes('Date') ? 'left' as const : 'right' as const,
    }));
    const rows = earnings.map((e) => ({ ...e }));
    return { columns, rows };
  }

  // ── Economic / Commodity (date-value array) ───────
  if (obj['data'] && Array.isArray(obj['data'])) {
    const items = obj['data'] as Array<{ date: string; value: string }>;
    if (items.length === 0) return null;
    const columns: Column[] = [
      { key: 'date', label: 'Date', align: 'left' },
      { key: 'value', label: obj['name'] ? String(obj['name']) : 'Value', align: 'right' },
    ];
    const rows = items.map((item) => ({
      date: item.date,
      value: item.value,
    }));
    return { columns, rows };
  }

  // ── News Sentiment (feed) ─────────────────────────
  if (obj['feed'] && Array.isArray(obj['feed'])) {
    const feed = obj['feed'] as Array<Record<string, unknown>>;
    if (feed.length === 0) return null;
    const columns: Column[] = [
      { key: 'time', label: 'Published', align: 'left' },
      { key: 'title', label: 'Title', align: 'left' },
      { key: 'source', label: 'Source', align: 'left' },
      { key: 'sentiment', label: 'Sentiment', align: 'right' },
    ];
    const rows = feed.map((item) => ({
      time: String(item.time_published ?? '').replace('T', ' ').slice(0, 16),
      title: String(item.title ?? ''),
      source: String(item.source ?? ''),
      sentiment: String(item.overall_sentiment_label ?? ''),
    }));
    return { columns, rows };
  }

  // ── Technical Indicators ──────────────────────────
  const techKey = Object.keys(obj).find((k) => k.startsWith('Technical Analysis'));
  if (techKey) {
    const analysis = obj[techKey] as Record<string, Record<string, string>>;
    const dates = Object.keys(analysis).sort().reverse();
    if (dates.length === 0) return null;
    const valueKeys = Object.keys(analysis[dates[0]]);
    const columns: Column[] = [
      { key: 'date', label: 'Date', align: 'left' },
      ...valueKeys.map((k) => ({ key: k, label: k, align: 'right' as const })),
    ];
    const rows = dates.map((date) => ({
      date,
      ...analysis[date],
    }));
    return { columns, rows };
  }

  // ── Search Results ────────────────────────────────
  if (obj['bestMatches'] && Array.isArray(obj['bestMatches'])) {
    const matches = obj['bestMatches'] as Record<string, string>[];
    const columns: Column[] = [
      { key: 'symbol', label: 'Symbol', align: 'left' },
      { key: 'name', label: 'Name', align: 'left' },
      { key: 'type', label: 'Type', align: 'left' },
      { key: 'region', label: 'Region', align: 'left' },
      { key: 'currency', label: 'Currency', align: 'left' },
    ];
    const rows = matches.map((m) => ({
      symbol: m['1. symbol'] ?? '',
      name: m['2. name'] ?? '',
      type: m['3. type'] ?? '',
      region: m['4. region'] ?? '',
      currency: m['8. currency'] ?? '',
    }));
    return { columns, rows };
  }

  return null;
}

// ── Cell formatting ─────────────────────────────────────────

function formatCell(value: string | undefined): string {
  if (!value || value === 'None' || value === 'null') return '—';
  // If it's a number, format it
  const num = Number(value);
  if (!isNaN(num) && value.trim() !== '') {
    if (Math.abs(num) >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`;
    if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
    if (Math.abs(num) >= 1_000) return num.toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (Number.isInteger(num)) return num.toLocaleString('en-US');
    return num.toFixed(4);
  }
  return value;
}
