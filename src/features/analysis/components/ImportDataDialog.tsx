/* ============================================================
   IMPORT DATA DIALOG
   ============================================================
   Modal overlay for importing data into the analysis workspace.

   Three tabs:
     1. Datei hochladen — CSV, JSON, TSV file upload via PapaParse
     2. API abrufen     — Pull data from Alpha Vantage endpoints
     3. Scraping        — Placeholder (disabled)

   Imported data is converted to AnalysisDataSet and injected
   into the useAnalysisData hook via useDataStore.
   ============================================================ */

import { type FC, useState, useCallback, useRef, useMemo } from 'react';
import Papa from 'papaparse';
import type { AnalysisDataSet, DataFrequency } from '../hooks/useAnalysisData';
import { useAlphaVantageStore, useAVDatasetStore } from '../../../stores';
import {
  getTimeSeriesDaily,
  getTimeSeriesWeekly,
  getTimeSeriesMonthly,
  getIncomeStatement,
  getBalanceSheet,
  getCashFlow,
  getEarnings,
  getCompanyOverview,
  getRealGDP,
  getInflation,
  getCPI,
  getFederalFundsRate,
  getTreasuryYield,
  getUnemployment,
  getCrudeOilWTI,
  getCrudeOilBrent,
  getNaturalGas,
  getRemainingRequests,
  type AVConfig,
} from '../../../services/alphaVantage/alphaVantageAdapter';

// ── Types ───────────────────────────────────────────────────

type ImportTab = 'file' | 'api' | 'scraping';

interface Props {
  /** Close the dialog */
  onClose: () => void;
  /** Callback when data is successfully imported */
  onImport: (dataset: AnalysisDataSet) => void;
}

// ── AV Endpoint Definitions ────────────────────────────────

interface AVEndpointDef {
  id: string;
  label: string;
  category: 'timeseries' | 'fundamentals' | 'economic' | 'commodities';
  needsSymbol: boolean;
  frequency: DataFrequency;
  description: string;
  /** The function to call */
  fetch: (config: AVConfig, symbol: string) => Promise<unknown>;
}

const AV_ENDPOINTS: AVEndpointDef[] = [
  // Time Series
  { id: 'ts-daily', label: 'Time Series (Daily)', category: 'timeseries', needsSymbol: true, frequency: 'daily', description: 'Daily OHLCV price data', fetch: (c, s) => getTimeSeriesDaily(c, s, 'full') },
  { id: 'ts-weekly', label: 'Time Series (Weekly)', category: 'timeseries', needsSymbol: true, frequency: 'weekly', description: 'Weekly OHLCV price data', fetch: (c, s) => getTimeSeriesWeekly(c, s) },
  { id: 'ts-monthly', label: 'Time Series (Monthly)', category: 'timeseries', needsSymbol: true, frequency: 'monthly', description: 'Monthly OHLCV price data', fetch: (c, s) => getTimeSeriesMonthly(c, s) },
  // Fundamentals
  { id: 'overview', label: 'Company Overview', category: 'fundamentals', needsSymbol: true, frequency: 'snapshot', description: 'Key financial metrics and company info', fetch: (c, s) => getCompanyOverview(c, s) },
  { id: 'income', label: 'Income Statement', category: 'fundamentals', needsSymbol: true, frequency: 'quarterly', description: 'Quarterly & annual income statements', fetch: (c, s) => getIncomeStatement(c, s) },
  { id: 'balance', label: 'Balance Sheet', category: 'fundamentals', needsSymbol: true, frequency: 'quarterly', description: 'Quarterly & annual balance sheet', fetch: (c, s) => getBalanceSheet(c, s) },
  { id: 'cashflow', label: 'Cash Flow', category: 'fundamentals', needsSymbol: true, frequency: 'quarterly', description: 'Quarterly & annual cash flow statements', fetch: (c, s) => getCashFlow(c, s) },
  { id: 'earnings', label: 'Earnings', category: 'fundamentals', needsSymbol: true, frequency: 'quarterly', description: 'Quarterly & annual earnings', fetch: (c, s) => getEarnings(c, s) },
  // Economic Indicators
  { id: 'gdp', label: 'Real GDP', category: 'economic', needsSymbol: false, frequency: 'annual', description: 'Real GDP (annual)', fetch: (c) => getRealGDP(c, 'annual') },
  { id: 'gdp-q', label: 'Real GDP (Quarterly)', category: 'economic', needsSymbol: false, frequency: 'quarterly', description: 'Real GDP (quarterly)', fetch: (c) => getRealGDP(c, 'quarterly') },
  { id: 'inflation', label: 'Inflation', category: 'economic', needsSymbol: false, frequency: 'annual', description: 'Annual inflation rate', fetch: (c) => getInflation(c) },
  { id: 'cpi', label: 'CPI', category: 'economic', needsSymbol: false, frequency: 'monthly', description: 'Consumer Price Index (monthly)', fetch: (c) => getCPI(c, 'monthly') },
  { id: 'fed-rate', label: 'Federal Funds Rate', category: 'economic', needsSymbol: false, frequency: 'monthly', description: 'Federal funds rate (monthly)', fetch: (c) => getFederalFundsRate(c, 'monthly') },
  { id: 'treasury', label: 'Treasury Yield (10Y)', category: 'economic', needsSymbol: false, frequency: 'monthly', description: '10-year treasury yield (monthly)', fetch: (c) => getTreasuryYield(c, 'monthly', '10year') },
  { id: 'unemployment', label: 'Unemployment', category: 'economic', needsSymbol: false, frequency: 'monthly', description: 'Unemployment rate', fetch: (c) => getUnemployment(c) },
  // Commodities
  { id: 'wti', label: 'Crude Oil (WTI)', category: 'commodities', needsSymbol: false, frequency: 'monthly', description: 'WTI crude oil price (monthly)', fetch: (c) => getCrudeOilWTI(c, 'monthly') },
  { id: 'brent', label: 'Crude Oil (Brent)', category: 'commodities', needsSymbol: false, frequency: 'monthly', description: 'Brent crude oil price (monthly)', fetch: (c) => getCrudeOilBrent(c, 'monthly') },
  { id: 'natgas', label: 'Natural Gas', category: 'commodities', needsSymbol: false, frequency: 'monthly', description: 'Henry Hub natural gas price (monthly)', fetch: (c) => getNaturalGas(c, 'monthly') },
];

const ENDPOINT_CATEGORIES = [
  { key: 'timeseries', label: 'Time Series' },
  { key: 'fundamentals', label: 'Fundamentals' },
  { key: 'economic', label: 'Economic Indicators' },
  { key: 'commodities', label: 'Commodities' },
] as const;

const FREQ_LABELS: Record<DataFrequency, string> = {
  daily: 'Täglich',
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
  quarterly: 'Quartalsweise',
  annual: 'Jährlich',
  snapshot: 'Snapshot',
  unknown: 'Unbekannt',
};

// ── Helpers ─────────────────────────────────────────────────

function parseNum(val: unknown): number {
  if (val === null || val === undefined || val === '' || val === '-' || val === 'N/A' || val === '--' || val === '\u2014') return NaN;
  if (typeof val === 'number') return isFinite(val) ? val : NaN;
  const s = String(val).replace(/[,%$€£¥]/g, '').replace(/\s/g, '').trim();
  if (s === '' || s === '-') return NaN;
  // Handle "1,234.56" or "1.234,56"
  const dotCount = (s.match(/\./g) || []).length;
  const commaCount = (s.match(/,/g) || []).length;
  let cleaned = s;
  if (commaCount === 1 && dotCount === 0) {
    // Likely German: "1234,56"
    cleaned = s.replace(',', '.');
  } else if (commaCount > 0 && dotCount <= 1) {
    // "1,234.56" → remove comma as thousands sep
    cleaned = s.replace(/,/g, '');
  }
  const n = parseFloat(cleaned);
  return isFinite(n) ? n : NaN;
}

function detectDateCol(headers: string[]): number {
  // Look for common date column names
  const datePatterns = /^(date|datum|zeit|time|timestamp|period|year|jahr|monat|month|quarter|quartal)$/i;
  const idx = headers.findIndex((h) => datePatterns.test(h.trim()));
  if (idx >= 0) return idx;
  // First column is often a date column
  return -1;
}

function detectFrequency(dates: string[]): DataFrequency {
  if (dates.length < 2) return 'unknown';
  const sorted = [...dates].sort();
  const diffs: number[] = [];
  for (let i = 1; i < Math.min(sorted.length, 20); i++) {
    const d1 = new Date(sorted[i - 1]).getTime();
    const d2 = new Date(sorted[i]).getTime();
    if (!isNaN(d1) && !isNaN(d2)) diffs.push(Math.abs(d2 - d1));
  }
  if (diffs.length === 0) return 'unknown';
  const medianDiff = diffs.sort((a, b) => a - b)[Math.floor(diffs.length / 2)];
  const days = medianDiff / (1000 * 60 * 60 * 24);
  if (days <= 2) return 'daily';
  if (days <= 10) return 'weekly';
  if (days <= 45) return 'monthly';
  if (days <= 120) return 'quarterly';
  return 'annual';
}

// ── File Import Tab ─────────────────────────────────────────

const FileImportTab: FC<{ onImport: (ds: AnalysisDataSet) => void }> = ({ onImport }) => {
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ headers: string[]; rows: string[][]; totalRows: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [datasetName, setDatasetName] = useState('');
  const [dateColIdx, setDateColIdx] = useState<number>(-1);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const rawDataRef = useRef<string[][] | null>(null);

  const handleFile = useCallback((file: File) => {
    setError(null);
    setFileName(file.name);
    setDatasetName(file.name.replace(/\.\w+$/, ''));

    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'json') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const json = JSON.parse(e.target?.result as string);
          // Try to convert JSON to tabular format
          let rows: Record<string, unknown>[];
          if (Array.isArray(json)) {
            rows = json;
          } else if (typeof json === 'object') {
            // Try common patterns: { data: [...] }, { results: [...] }
            const arrKey = Object.keys(json).find((k) => Array.isArray(json[k]));
            rows = arrKey ? json[arrKey] : [json];
          } else {
            setError('JSON muss ein Array oder Objekt mit Array-Eigenschaft sein');
            return;
          }
          if (rows.length === 0) { setError('Keine Daten gefunden'); return; }
          const headers = Object.keys(rows[0] as Record<string, unknown>);
          const dataRows = rows.map((r) => headers.map((h) => String((r as Record<string, unknown>)[h] ?? '')));
          rawDataRef.current = dataRows;
          const autoDate = detectDateCol(headers);
          setDateColIdx(autoDate);
          setPreview({ headers, rows: dataRows.slice(0, 10), totalRows: dataRows.length });
        } catch {
          setError('Ungültiges JSON-Format');
        }
      };
      reader.readAsText(file);
    } else {
      // CSV / TSV via PapaParse
      Papa.parse(file, {
        skipEmptyLines: true,
        complete: (result) => {
          const data = result.data as string[][];
          if (data.length < 2) { setError('Datei enthält keine Daten'); return; }
          const headers = data[0];
          const rows = data.slice(1);
          rawDataRef.current = rows;
          const autoDate = detectDateCol(headers);
          setDateColIdx(autoDate);
          setPreview({ headers, rows: rows.slice(0, 10), totalRows: rows.length });
        },
        error: (err) => { setError(`Parse-Fehler: ${err.message}`); },
      });
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleImport = useCallback(() => {
    if (!preview || !rawDataRef.current) return;
    setImporting(true);

    const { headers } = preview;
    const rows = rawDataRef.current;
    const columns: AnalysisDataSet['columns'] = [];
    const dates: string[] = [];

    for (let ci = 0; ci < headers.length; ci++) {
      if (ci === dateColIdx) {
        // Parse as dates
        for (const row of rows) {
          dates.push(row[ci] ?? '');
        }
        continue;
      }
      const vals = rows.map((row) => parseNum(row[ci]));
      const validCount = vals.filter((v) => !isNaN(v)).length;
      // Only include columns with at least some numeric data
      if (validCount === 0) continue;
      columns.push({
        id: `import:${headers[ci]}`,
        label: headers[ci],
        values: vals,
        validCount,
        missingCount: vals.length - validCount,
        source: datasetName || fileName || 'Import',
        scale: { scaleLevel: 'ratio', dataType: 'custom', confidence: 0.7, reason: 'File import — assumed ratio' },
      });
    }

    if (columns.length === 0) {
      setError('Keine numerischen Spalten gefunden');
      setImporting(false);
      return;
    }

    const freq = dates.length > 0 ? detectFrequency(dates) : 'unknown';

    const dataset: AnalysisDataSet = {
      id: `import:${Date.now()}`,
      name: datasetName || fileName || 'Imported Data',
      rowCount: rows.length,
      columns,
      dates: dates.length > 0 ? dates : undefined,
      sourceType: 'import',
      category: 'dataset',
      frequency: freq,
    };

    onImport(dataset);
    setImporting(false);
  }, [preview, dateColIdx, datasetName, fileName, onImport]);

  return (
    <div className="idi__file-tab">
      {/* Drop Zone */}
      <div
        className={`idi__dropzone ${dragOver ? 'idi__dropzone--active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.tsv,.json,.txt"
          style={{ display: 'none' }}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />
        <div className="idi__dropzone-icon">{'\u{1F4C4}'}</div>
        <div className="idi__dropzone-text">
          {fileName
            ? <><strong>{fileName}</strong> geladen</>
            : <>Datei hierher ziehen oder <strong>klicken</strong></>
          }
        </div>
        <div className="idi__dropzone-hint">CSV, TSV, JSON • max. 100 MB</div>
      </div>

      {error && <div className="idi__error">{error}</div>}

      {/* Preview */}
      {preview && (
        <div className="idi__preview">
          <div className="idi__preview-header">
            <span className="idi__preview-info">
              {preview.totalRows} Zeilen • {preview.headers.length} Spalten
            </span>
          </div>

          {/* Options */}
          <div className="idi__options">
            <label className="idi__option-label">
              Dataset-Name:
              <input
                type="text"
                className="idi__option-input"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                placeholder="Name für den Datensatz..."
              />
            </label>
            <label className="idi__option-label">
              Datums-Spalte:
              <select
                className="idi__option-select"
                value={dateColIdx}
                onChange={(e) => setDateColIdx(parseInt(e.target.value, 10))}
              >
                <option value={-1}>Keine</option>
                {preview.headers.map((h, i) => (
                  <option key={i} value={i}>{h}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Preview Table */}
          <div className="idi__preview-table-wrap">
            <table className="idi__preview-table">
              <thead>
                <tr>
                  <th className="idi__preview-th idi__preview-th--row">#</th>
                  {preview.headers.map((h, i) => (
                    <th
                      key={i}
                      className={`idi__preview-th ${i === dateColIdx ? 'idi__preview-th--date' : ''}`}
                    >
                      {h}
                      {i === dateColIdx && <span className="idi__preview-badge">Date</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row, ri) => (
                  <tr key={ri}>
                    <td className="idi__preview-td idi__preview-td--row">{ri + 1}</td>
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`idi__preview-td ${ci === dateColIdx ? 'idi__preview-td--date' : ''}`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.totalRows > 10 && (
            <div className="idi__preview-more">
              ... und {preview.totalRows - 10} weitere Zeilen
            </div>
          )}

          <button
            className="idi__import-btn"
            onClick={handleImport}
            disabled={importing}
          >
            {importing ? 'Importiere...' : `Importieren (${preview.headers.length - (dateColIdx >= 0 ? 1 : 0)} Variablen)`}
          </button>
        </div>
      )}
    </div>
  );
};

// ── API Import Tab ──────────────────────────────────────────

const APIImportTab: FC<{ onImport: (ds: AnalysisDataSet) => void }> = ({ onImport }) => {
  const avConfig = useAlphaVantageStore((s) => s.config);
  const saveResult = useAVDatasetStore((s) => s.saveResult);

  const [selectedEndpoint, setSelectedEndpoint] = useState<string>('ts-daily');
  const [symbol, setSymbol] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [expandedCat, setExpandedCat] = useState<Set<string>>(new Set(['timeseries']));

  const remaining = getRemainingRequests();
  const hasKey = !!avConfig.apiKey;

  const endpoint = useMemo(() => AV_ENDPOINTS.find((e) => e.id === selectedEndpoint), [selectedEndpoint]);

  const toggleCat = useCallback((cat: string) => {
    setExpandedCat((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat); else next.add(cat);
      return next;
    });
  }, []);

  const handleFetch = useCallback(async () => {
    if (!endpoint || !hasKey) return;
    if (endpoint.needsSymbol && !symbol.trim()) {
      setError('Bitte Symbol eingeben (z.B. AAPL, MSFT)');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const data = await endpoint.fetch(avConfig, symbol.trim().toUpperCase());

      // Save to AV dataset store (IndexedDB)
      await saveResult({
        endpointFunction: endpoint.id,
        endpointLabel: endpoint.label,
        category: endpoint.category,
        tier: avConfig.tier,
        symbol: endpoint.needsSymbol ? symbol.trim().toUpperCase() : '',
        params: { endpoint: endpoint.id },
        data,
        fetchedAt: new Date().toISOString(),
      });

      // Parse the response into an AnalysisDataSet for immediate use
      const dataset = parseAVResponse(data, endpoint, symbol.trim().toUpperCase());
      if (dataset) {
        onImport(dataset);
        setSuccess(`${endpoint.label}${endpoint.needsSymbol ? ` (${symbol.toUpperCase()})` : ''} erfolgreich geladen — ${dataset.rowCount} Zeilen, ${dataset.columns.length} Variablen`);
      } else {
        setSuccess('Daten gespeichert, aber keine numerischen Spalten extrahiert');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler beim API-Abruf');
    } finally {
      setLoading(false);
    }
  }, [endpoint, avConfig, symbol, hasKey, saveResult, onImport]);

  return (
    <div className="idi__api-tab">
      {/* API Key Status */}
      <div className={`idi__api-status ${hasKey ? 'idi__api-status--ok' : 'idi__api-status--warn'}`}>
        <span className="idi__api-status-icon">{hasKey ? '\u2705' : '\u26a0\ufe0f'}</span>
        <span>
          {hasKey
            ? `API Key konfiguriert • ${remaining} Requests verbleibend`
            : 'Kein API Key konfiguriert — bitte unter Einstellungen hinterlegen'
          }
        </span>
      </div>

      <div className="idi__api-layout">
        {/* Endpoint Selector */}
        <div className="idi__api-endpoints">
          <div className="idi__api-endpoints-header">Endpoint auswählen</div>
          {ENDPOINT_CATEGORIES.map((cat) => (
            <div key={cat.key} className="idi__api-cat">
              <button
                className="idi__api-cat-btn"
                onClick={() => toggleCat(cat.key)}
              >
                <span className="idi__api-cat-chevron" style={{ transform: expandedCat.has(cat.key) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
                  {'\u25be'}
                </span>
                {cat.label}
                <span className="idi__api-cat-count">
                  {AV_ENDPOINTS.filter((e) => e.category === cat.key).length}
                </span>
              </button>
              {expandedCat.has(cat.key) && (
                <div className="idi__api-cat-items">
                  {AV_ENDPOINTS.filter((e) => e.category === cat.key).map((ep) => (
                    <button
                      key={ep.id}
                      className={`idi__api-ep-btn ${selectedEndpoint === ep.id ? 'idi__api-ep-btn--active' : ''}`}
                      onClick={() => setSelectedEndpoint(ep.id)}
                      title={ep.description}
                    >
                      <span className="idi__api-ep-label">{ep.label}</span>
                      <span className="idi__api-ep-freq">{FREQ_LABELS[ep.frequency]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Fetch Panel */}
        <div className="idi__api-fetch">
          {endpoint && (
            <>
              <div className="idi__api-fetch-header">
                <strong>{endpoint.label}</strong>
                <span className="idi__api-fetch-freq">{FREQ_LABELS[endpoint.frequency]}</span>
              </div>
              <p className="idi__api-fetch-desc">{endpoint.description}</p>

              {endpoint.needsSymbol && (
                <label className="idi__option-label">
                  Symbol:
                  <input
                    type="text"
                    className="idi__option-input"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value)}
                    placeholder="z.B. AAPL, MSFT, TSLA"
                    onKeyDown={(e) => { if (e.key === 'Enter') handleFetch(); }}
                  />
                </label>
              )}

              {error && <div className="idi__error">{error}</div>}
              {success && <div className="idi__success">{success}</div>}

              <button
                className="idi__import-btn"
                onClick={handleFetch}
                disabled={loading || !hasKey}
              >
                {loading ? 'Lade Daten...' : `Abrufen (${remaining} verbleibend)`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ── AV Response Parser ──────────────────────────────────────

function parseAVResponse(data: unknown, endpoint: AVEndpointDef, symbol: string): AnalysisDataSet | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Record<string, unknown>;

  // Time series pattern: { "Meta Data": {...}, "Time Series (...)": { date: { field: val } } }
  const tsKey = Object.keys(obj).find((k) => /time series|technical|monthly|weekly/i.test(k));
  if (tsKey && typeof obj[tsKey] === 'object' && obj[tsKey] !== null) {
    const tsData = obj[tsKey] as Record<string, Record<string, string>>;
    const sortedDates = Object.keys(tsData).sort();
    if (sortedDates.length === 0) return null;
    const dates = sortedDates;
    const firstEntry = tsData[sortedDates[0]];
    const colKeys = Object.keys(firstEntry ?? {});
    const columns: AnalysisDataSet['columns'] = colKeys.map((ck) => {
      const label = ck.replace(/^\d+\.\s*/, '');
      const vals = sortedDates.map((d) => parseNum(tsData[d]?.[ck]));
      const validCount = vals.filter((v) => !isNaN(v)).length;
      return {
        id: `import-av:${endpoint.id}:${ck}`,
        label,
        values: vals,
        validCount,
        missingCount: vals.length - validCount,
        source: `AV ${endpoint.label}`,
        scale: { scaleLevel: 'ratio' as const, dataType: 'custom' as const, confidence: 1, reason: 'AV time series' },
      };
    }).filter((c) => c.validCount > 0);
    if (columns.length === 0) return null;
    return {
      id: `import-av:${endpoint.id}:${symbol}:${Date.now()}`,
      name: `AV — ${endpoint.label} (${symbol || 'global'})`,
      rowCount: sortedDates.length,
      columns,
      dates,
      sourceType: 'import',
      category: 'av-timeseries',
      frequency: endpoint.frequency,
      symbol: symbol || undefined,
    };
  }

  // Fundamentals pattern: { annualReports: [...], quarterlyReports: [...] }
  const arrKeys = Object.keys(obj).filter((k) => Array.isArray(obj[k]));
  if (arrKeys.length > 0) {
    const columns: AnalysisDataSet['columns'] = [];
    const allDates: string[] = [];
    for (const arrKey of arrKeys) {
      const arr = obj[arrKey] as Array<Record<string, string>>;
      if (arr.length === 0) continue;
      const dateKey = Object.keys(arr[0]).find((k) => /date|fiscal/i.test(k));
      if (dateKey && allDates.length === 0) {
        allDates.push(...arr.map((r) => r[dateKey] ?? ''));
      }
      for (const field of Object.keys(arr[0])) {
        if (/date|fiscal|currency|report/i.test(field)) continue;
        const vals = arr.map((r) => parseNum(r[field]));
        const validCount = vals.filter((v) => !isNaN(v)).length;
        if (validCount === 0) continue;
        const label = field.replace(/([A-Z])/g, ' $1').trim();
        columns.push({
          id: `import-av:${endpoint.id}:${arrKey}:${field}`,
          label: `${label} (${arrKey})`,
          values: vals,
          validCount,
          missingCount: vals.length - validCount,
          source: `AV ${endpoint.label}`,
          scale: { scaleLevel: 'ratio' as const, dataType: 'custom' as const, confidence: 0.9, reason: 'AV fundamentals' },
        });
      }
    }
    if (columns.length > 0) {
      return {
        id: `import-av:${endpoint.id}:${symbol}:${Date.now()}`,
        name: `AV — ${endpoint.label} (${symbol || 'global'})`,
        rowCount: allDates.length || Math.max(...columns.map((c) => c.values.length)),
        columns,
        dates: allDates.length > 0 ? allDates : undefined,
        sourceType: 'import',
        category: 'av-fundamentals',
        frequency: endpoint.frequency,
        symbol: symbol || undefined,
      };
    }
  }

  // Economic indicator pattern: { "data": [{ "date": "...", "value": "..." }] }
  if (Array.isArray(obj.data)) {
    const rows = obj.data as Array<{ date?: string; value?: string }>;
    const dates = rows.map((r) => r.date ?? '');
    const vals = rows.map((r) => parseNum(r.value));
    const validCount = vals.filter((v) => !isNaN(v)).length;
    if (validCount > 0) {
      const name = typeof obj.name === 'string' ? obj.name : endpoint.label;
      return {
        id: `import-av:${endpoint.id}:${Date.now()}`,
        name: `AV — ${name}`,
        rowCount: rows.length,
        columns: [{
          id: `import-av:${endpoint.id}:value`,
          label: name,
          values: vals,
          validCount,
          missingCount: vals.length - validCount,
          source: `AV ${endpoint.label}`,
          scale: { scaleLevel: 'ratio' as const, dataType: 'custom' as const, confidence: 1, reason: 'AV economic indicator' },
        }],
        dates,
        sourceType: 'import',
        category: 'av-economic',
        frequency: endpoint.frequency,
      };
    }
  }

  // Company overview pattern: flat key-value object
  const numericEntries: Array<{ key: string; val: number }> = [];
  for (const [key, val] of Object.entries(obj)) {
    if (typeof val === 'string' || typeof val === 'number') {
      const n = parseNum(val);
      if (!isNaN(n)) numericEntries.push({ key, val: n });
    }
  }
  if (numericEntries.length > 0) {
    const columns: AnalysisDataSet['columns'] = numericEntries.map((e) => ({
      id: `import-av:${endpoint.id}:${e.key}`,
      label: e.key.replace(/([A-Z])/g, ' $1').trim(),
      values: [e.val],
      validCount: 1,
      missingCount: 0,
      source: `AV ${endpoint.label}`,
      scale: { scaleLevel: 'ratio' as const, dataType: 'custom' as const, confidence: 0.8, reason: 'AV overview' },
    }));
    return {
      id: `import-av:${endpoint.id}:${symbol}:${Date.now()}`,
      name: `AV — ${endpoint.label} (${symbol})`,
      rowCount: 1,
      columns,
      sourceType: 'import',
      category: 'av-fundamentals',
      frequency: 'snapshot',
      symbol,
    };
  }

  return null;
}

// ── Scraping Tab (Placeholder) ──────────────────────────────

const ScrapingTab: FC = () => (
  <div className="idi__scraping-tab">
    <div className="idi__scraping-icon">{'\u{1F6A7}'}</div>
    <h3 className="idi__scraping-title">Web Scraping</h3>
    <p className="idi__scraping-desc">
      Scraping-Funktionalität wird in einer zukünftigen Version hinzugefügt.
      Verwenden Sie den <strong>API</strong>-Tab, um Daten von Alpha Vantage abzurufen,
      oder laden Sie Daten als <strong>CSV/JSON</strong>-Datei hoch.
    </p>
    <div className="idi__scraping-planned">
      <div className="idi__scraping-planned-title">Geplante Features:</div>
      <ul className="idi__scraping-planned-list">
        <li>Yahoo Finance Scraping</li>
        <li>FRED Economic Data</li>
        <li>ECB Statistical Data Warehouse</li>
        <li>Custom URL Scraping</li>
        <li>Scheduled Data Updates</li>
      </ul>
    </div>
  </div>
);

// ── Main Component ──────────────────────────────────────────

export const ImportDataDialog: FC<Props> = ({ onClose, onImport }) => {
  const [activeTab, setActiveTab] = useState<ImportTab>('file');

  const tabs: Array<{ id: ImportTab; label: string; icon: string; disabled?: boolean }> = [
    { id: 'file', label: 'Datei hochladen', icon: '\u{1F4C2}' },
    { id: 'api', label: 'API abrufen', icon: '\u{1F310}' },
    { id: 'scraping', label: 'Web Scraping', icon: '\u{1F577}\ufe0f', disabled: true },
  ];

  return (
    <div className="idi__overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="idi__dialog">
        {/* Header */}
        <div className="idi__header">
          <h2 className="idi__title">Daten importieren</h2>
          <button className="idi__close-btn" onClick={onClose} title="Schließen">{'\u2715'}</button>
        </div>

        {/* Tab Bar */}
        <div className="idi__tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`idi__tab ${activeTab === tab.id ? 'idi__tab--active' : ''} ${tab.disabled ? 'idi__tab--disabled' : ''}`}
              onClick={() => !tab.disabled && setActiveTab(tab.id)}
              disabled={tab.disabled}
            >
              <span className="idi__tab-icon">{tab.icon}</span>
              <span className="idi__tab-label">{tab.label}</span>
              {tab.disabled && <span className="idi__tab-badge">Soon</span>}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="idi__content">
          {activeTab === 'file' && <FileImportTab onImport={onImport} />}
          {activeTab === 'api' && <APIImportTab onImport={onImport} />}
          {activeTab === 'scraping' && <ScrapingTab />}
        </div>
      </div>
    </div>
  );
};
