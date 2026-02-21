/* ============================================================
   SETTINGS VIEW
   ============================================================
   Central configuration UI.
   All settings write to the same stores that quick actions use.
   Easily extendable: add a new Panel section = new setting group.
   ============================================================ */

import { type FC, useState, useCallback, useEffect } from 'react';
import { Panel } from '../../components';
import { useThemeStore } from '../../stores';

import * as avStorage from '../../services/avStorage/avStorageService';
import { formatBytes } from '../../domain/avDataset.types';
import './SettingsView.css';

const THEMES = [
  { id: 'bloomberg-dark', label: 'Bloomberg Dark' },
  { id: 'light', label: 'Light' },
] as const;

const DENSITIES = [
  { id: 'compact', label: 'Compact', desc: 'High density, small controls' },
  { id: 'comfortable', label: 'Comfortable', desc: 'Balanced (default)' },
  { id: 'spacious', label: 'Spacious', desc: 'Relaxed, larger spacing' },
] as const;

const VIEWPORT_MODES = [
  { id: 'fixed', label: 'Fixed', desc: 'Panels fill screen exactly — no scrolling' },
  { id: 'scrollable', label: 'Scrollable', desc: 'Panels grow naturally — page scrolls' },
] as const;

export const SettingsView: FC = () => {
  const themeId = useThemeStore((s) => s.themeId);
  const setTheme = useThemeStore((s) => s.setTheme);
  const density = useThemeStore((s) => s.density);
  const setDensity = useThemeStore((s) => s.setDensity);
  const fontSize = useThemeStore((s) => s.fontSize);
  const setFontSize = useThemeStore((s) => s.setFontSize);
  const viewportMode = useThemeStore((s) => s.viewportMode);
  const setViewportMode = useThemeStore((s) => s.setViewportMode);

  return (
    <div className="view-grid view-grid--settings">
      {/* ── Appearance ──────────────────────────────────── */}
      <Panel
        title="Appearance"
        subtitle="Theme, density, font size"
        className="view-grid__appearance"
        collapsible
        maximizable={false}
      >
        <div className="settings-section">
          {/* Theme */}
          <div className="settings-row">
            <label className="settings-label">Theme</label>
            <div className="settings-options">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  className={`settings-option ${themeId === t.id ? 'settings-option--active' : ''}`}
                  onClick={() => setTheme(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Density */}
          <div className="settings-row">
            <label className="settings-label">Density</label>
            <div className="settings-options">
              {DENSITIES.map((d) => (
                <button
                  key={d.id}
                  className={`settings-option ${density === d.id ? 'settings-option--active' : ''}`}
                  onClick={() => setDensity(d.id)}
                  title={d.desc}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Font Size */}
          <div className="settings-row">
            <label className="settings-label">Font Size</label>
            <div className="settings-control">
              <input
                type="range"
                min={11}
                max={16}
                step={1}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="settings-slider"
              />
              <span className="settings-value mono">{fontSize}px</span>
            </div>
          </div>

          {/* Viewport Mode */}
          <div className="settings-row">
            <label className="settings-label">Viewport</label>
            <div className="settings-options">
              {VIEWPORT_MODES.map((v) => (
                <button
                  key={v.id}
                  className={`settings-option ${viewportMode === v.id ? 'settings-option--active' : ''}`}
                  onClick={() => setViewportMode(v.id)}
                  title={v.desc}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      {/* ── Ticker Tape ───────────────────────────────── */}
      <TickerTapeSettings />

      {/* ── Chart Settings ────────────────────────────── */}
      <ChartSettings />

      {/* ── Data Display (placeholder for later) ────────── */}
      <Panel
        title="Data Display"
        subtitle="Numbers, dates, formatting"
        className="view-grid__data-display"
        collapsible
        defaultCollapsed
        maximizable={false}
        empty
        emptyMessage="Decimal places, separators, date format — coming soon."
      >
        <div />
      </Panel>

      {/* ── Workspace (placeholder for later) ───────────── */}
      <Panel
        title="Workspace"
        subtitle="Layout, persistence, defaults"
        className="view-grid__workspace"
        collapsible
        defaultCollapsed
        maximizable={false}
        empty
        emptyMessage="Default layout, session restore, local data persistence — coming soon."
      >
        <div />
      </Panel>

      {/* ── Database Storage ────────────────────────────── */}
      <DatabaseStoragePanel />

      {/* ── Keyboard Shortcuts (placeholder for later) ──── */}
      <Panel
        title="Keyboard Shortcuts"
        className="view-grid__shortcuts"
        collapsible
        defaultCollapsed
        maximizable={false}
        empty
        emptyMessage="Shortcut overview and customization — coming soon."
      >
        <div />
      </Panel>
    </div>
  );
};

// ── Ticker Tape Settings Sub-Component ──────────────────────

const TickerTapeSettings: FC = () => {
  const tickerVisible = useThemeStore((s) => s.tickerTapeVisible);
  const setTickerVisible = useThemeStore((s) => s.setTickerTapeVisible);
  const tickerSymbols = useThemeStore((s) => s.tickerSymbols);
  const setTickerSymbols = useThemeStore((s) => s.setTickerSymbols);
  const resetTickerSymbols = useThemeStore((s) => s.resetTickerSymbols);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const startEditing = useCallback(() => {
    setDraft(tickerSymbols.join(', '));
    setEditing(true);
  }, [tickerSymbols]);

  const saveSymbols = useCallback(() => {
    const parsed = draft
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (parsed.length > 0) {
      setTickerSymbols(parsed);
    }
    setEditing(false);
  }, [draft, setTickerSymbols]);

  const cancelEditing = useCallback(() => {
    setEditing(false);
  }, []);

  const handleReset = useCallback(() => {
    resetTickerSymbols();
    setEditing(false);
  }, [resetTickerSymbols]);

  return (
    <Panel
      title="Ticker Tape"
      subtitle="Live market data strip"
      className="view-grid__ticker-settings"
      collapsible
      maximizable={false}
    >
      <div className="settings-section">
        {/* Visibility Toggle */}
        <div className="settings-row">
          <label className="settings-label">Show Ticker</label>
          <div className="settings-options">
            <button
              className={`settings-option ${tickerVisible ? 'settings-option--active' : ''}`}
              onClick={() => setTickerVisible(true)}
            >
              On
            </button>
            <button
              className={`settings-option ${!tickerVisible ? 'settings-option--active' : ''}`}
              onClick={() => setTickerVisible(false)}
            >
              Off
            </button>
          </div>
        </div>

        {/* Symbol Count */}
        <div className="settings-row">
          <label className="settings-label">Symbols</label>
          <div className="settings-control">
            <span className="settings-value mono">{tickerSymbols.length} active</span>
            {!editing && (
              <button className="settings-option" onClick={startEditing}>
                Edit
              </button>
            )}
          </div>
        </div>

        {/* Symbol Editor */}
        {editing && (
          <div className="ticker-symbol-editor">
            <textarea
              className="ticker-symbol-editor__input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={6}
              placeholder="NASDAQ:AAPL, NASDAQ:MSFT, BITSTAMP:BTCUSD, ..."
              spellCheck={false}
            />
            <p className="ticker-symbol-editor__hint">
              Comma- or newline-separated. Format: EXCHANGE:SYMBOL
            </p>
            <div className="ticker-symbol-editor__actions">
              <button className="settings-option" onClick={handleReset}>
                Reset Default
              </button>
              <button className="settings-option" onClick={cancelEditing}>
                Cancel
              </button>
              <button className="settings-option settings-option--active" onClick={saveSymbols}>
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
};

// ── Chart Settings Sub-Component ────────────────────────────

const INTERVALS = [
  { value: '1', label: '1m' },
  { value: '5', label: '5m' },
  { value: '15', label: '15m' },
  { value: '30', label: '30m' },
  { value: '60', label: '1H' },
  { value: '240', label: '4H' },
  { value: 'D', label: '1D' },
  { value: 'W', label: '1W' },
  { value: 'M', label: '1M' },
] as const;

const AVAILABLE_STUDIES = [
  { value: 'STD;MACD', label: 'MACD' },
  { value: 'STD;RSI', label: 'RSI' },
  { value: 'STD;Bollinger_Bands', label: 'Bollinger Bands' },
  { value: 'STD;EMA', label: 'EMA' },
  { value: 'STD;SMA', label: 'SMA' },
  { value: 'STD;Stochastic', label: 'Stochastic' },
  { value: 'STD;Average_True_Range', label: 'ATR' },
  { value: 'STD;VWAP', label: 'VWAP' },
  { value: 'STD;Ichimoku', label: 'Ichimoku' },
] as const;

const TIMEZONES = [
  { value: 'Europe/Berlin', label: 'Berlin (CET)' },
  { value: 'America/New_York', label: 'New York (EST)' },
  { value: 'America/Chicago', label: 'Chicago (CST)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong (HKT)' },
  { value: 'Etc/UTC', label: 'UTC' },
] as const;

const ChartSettings: FC = () => {
  const chartConfig = useThemeStore((s) => s.chartConfig);
  const setChartConfig = useThemeStore((s) => s.setChartConfig);
  const resetChartConfig = useThemeStore((s) => s.resetChartConfig);

  const [editingWatchlist, setEditingWatchlist] = useState(false);
  const [watchlistDraft, setWatchlistDraft] = useState('');
  const [editingCompare, setEditingCompare] = useState(false);
  const [compareDraft, setCompareDraft] = useState('');

  // Watchlist editing
  const startEditWatchlist = useCallback(() => {
    setWatchlistDraft(chartConfig.watchlist.join(', '));
    setEditingWatchlist(true);
  }, [chartConfig.watchlist]);

  const saveWatchlist = useCallback(() => {
    const parsed = watchlistDraft.split(/[,\n]+/).map((s) => s.trim()).filter((s) => s.length > 0);
    setChartConfig({ watchlist: parsed });
    setEditingWatchlist(false);
  }, [watchlistDraft, setChartConfig]);

  // Compare symbols editing
  const startEditCompare = useCallback(() => {
    setCompareDraft(chartConfig.compareSymbols.map((c) => c.symbol).join(', '));
    setEditingCompare(true);
  }, [chartConfig.compareSymbols]);

  const saveCompare = useCallback(() => {
    const parsed = compareDraft.split(/[,\n]+/).map((s) => s.trim()).filter((s) => s.length > 0);
    setChartConfig({
      compareSymbols: parsed.map((sym) => ({ symbol: sym, position: 'SameScale' })),
    });
    setEditingCompare(false);
  }, [compareDraft, setChartConfig]);

  // Study toggle
  const toggleStudy = useCallback(
    (study: string) => {
      const current = chartConfig.studies;
      const updated = current.includes(study)
        ? current.filter((s) => s !== study)
        : [...current, study];
      setChartConfig({ studies: updated });
    },
    [chartConfig.studies, setChartConfig],
  );

  return (
    <Panel
      title="Chart Settings"
      subtitle="TradingView Advanced Chart configuration"
      className="view-grid__chart-settings"
      collapsible
      maximizable={false}
    >
      <div className="settings-section">
        {/* Default Symbol */}
        <div className="settings-row">
          <label className="settings-label">Symbol</label>
          <div className="settings-control">
            <input
              type="text"
              className="settings-input"
              value={chartConfig.symbol}
              onChange={(e) => setChartConfig({ symbol: e.target.value.toUpperCase() })}
              placeholder="NASDAQ:AAPL"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Interval */}
        <div className="settings-row">
          <label className="settings-label">Interval</label>
          <div className="settings-options settings-options--wrap">
            {INTERVALS.map((iv) => (
              <button
                key={iv.value}
                className={`settings-option ${chartConfig.interval === iv.value ? 'settings-option--active' : ''}`}
                onClick={() => setChartConfig({ interval: iv.value })}
              >
                {iv.label}
              </button>
            ))}
          </div>
        </div>

        {/* Timezone */}
        <div className="settings-row">
          <label className="settings-label">Timezone</label>
          <div className="settings-control">
            <select
              className="settings-select"
              value={chartConfig.timezone}
              onChange={(e) => setChartConfig({ timezone: e.target.value })}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>{tz.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Background Color */}
        <div className="settings-row">
          <label className="settings-label">Background</label>
          <div className="settings-control">
            <input
              type="text"
              className="settings-input settings-input--color"
              value={chartConfig.backgroundColor}
              onChange={(e) => setChartConfig({ backgroundColor: e.target.value })}
              spellCheck={false}
            />
          </div>
        </div>

        {/* Grid Color */}
        <div className="settings-row">
          <label className="settings-label">Grid Color</label>
          <div className="settings-control">
            <input
              type="text"
              className="settings-input settings-input--color"
              value={chartConfig.gridColor}
              onChange={(e) => setChartConfig({ gridColor: e.target.value })}
              spellCheck={false}
            />
          </div>
        </div>

        {/* Studies / Indicators */}
        <div className="settings-row settings-row--top">
          <label className="settings-label">Indicators</label>
          <div className="settings-options settings-options--wrap">
            {AVAILABLE_STUDIES.map((study) => (
              <button
                key={study.value}
                className={`settings-option ${chartConfig.studies.includes(study.value) ? 'settings-option--active' : ''}`}
                onClick={() => toggleStudy(study.value)}
              >
                {study.label}
              </button>
            ))}
          </div>
        </div>

        {/* Watchlist */}
        <div className="settings-row settings-row--top">
          <label className="settings-label">Watchlist</label>
          <div className="settings-control settings-control--column">
            <div className="settings-control">
              <span className="settings-value mono">{chartConfig.watchlist.length} symbols</span>
              {!editingWatchlist && (
                <button className="settings-option" onClick={startEditWatchlist}>Edit</button>
              )}
            </div>
            {editingWatchlist && (
              <div className="ticker-symbol-editor">
                <textarea
                  className="ticker-symbol-editor__input"
                  value={watchlistDraft}
                  onChange={(e) => setWatchlistDraft(e.target.value)}
                  rows={3}
                  placeholder="BITSTAMP:BTCUSD, NASDAQ:TSLA, ..."
                  spellCheck={false}
                />
                <div className="ticker-symbol-editor__actions">
                  <button className="settings-option" onClick={() => setEditingWatchlist(false)}>Cancel</button>
                  <button className="settings-option settings-option--active" onClick={saveWatchlist}>Apply</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Compare Symbols */}
        <div className="settings-row settings-row--top">
          <label className="settings-label">Compare</label>
          <div className="settings-control settings-control--column">
            <div className="settings-control">
              <span className="settings-value mono">{chartConfig.compareSymbols.length} symbols</span>
              {!editingCompare && (
                <button className="settings-option" onClick={startEditCompare}>Edit</button>
              )}
            </div>
            {editingCompare && (
              <div className="ticker-symbol-editor">
                <textarea
                  className="ticker-symbol-editor__input"
                  value={compareDraft}
                  onChange={(e) => setCompareDraft(e.target.value)}
                  rows={3}
                  placeholder="NASDAQ:MSTR, NASDAQ:COIN, ..."
                  spellCheck={false}
                />
                <div className="ticker-symbol-editor__actions">
                  <button className="settings-option" onClick={() => setEditingCompare(false)}>Cancel</button>
                  <button className="settings-option settings-option--active" onClick={saveCompare}>Apply</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Reset */}
        <div className="settings-row">
          <label className="settings-label"></label>
          <div className="settings-control">
            <button className="settings-option" onClick={resetChartConfig}>
              Reset All Chart Settings
            </button>
          </div>
        </div>
      </div>
    </Panel>
  );
};

// ── Database Storage Panel ──────────────────────────────────

const DatabaseStoragePanel: FC = () => {
  const [dbInfo, setDbInfo] = useState<{
    dbName: string;
    version: number;
    datasetCount: number;
    entryCount: number;
    folderCount: number;
    estimatedSizeBytes: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const loadInfo = useCallback(async () => {
    setLoading(true);
    try {
      const info = await avStorage.getDatabaseInfo();
      setDbInfo(info);
    } catch (err) {
      console.error('Failed to load DB info:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    avStorage.getDatabaseInfo().then(info => {
      if (!cancelled) { setDbInfo(info); }
    }).catch(err => console.error('Failed to load DB info:', err));
    return () => { cancelled = true; };
  }, []);

  const handleClearDatabase = useCallback(async () => {
    try {
      await avStorage.clearDatabase();
      setDbInfo(null);
      setConfirmClear(false);
      // Reload info to show empty state
      await loadInfo();
    } catch (err) {
      console.error('Failed to clear DB:', err);
    }
  }, [loadInfo]);

  return (
    <Panel
      title="Database Storage"
      subtitle="IndexedDB — local browser storage"
      className="view-grid__database"
      collapsible
      maximizable={false}
    >
      <div className="settings-section">
        {loading && !dbInfo ? (
          <div className="settings-row">
            <span className="settings-label">Loading…</span>
          </div>
        ) : dbInfo ? (
          <>
            <div className="settings-row">
              <label className="settings-label">Database</label>
              <div className="settings-control">
                <span className="settings-value mono">{dbInfo.dbName}</span>
              </div>
            </div>
            <div className="settings-row">
              <label className="settings-label">Version</label>
              <div className="settings-control">
                <span className="settings-value mono">v{dbInfo.version}</span>
              </div>
            </div>
            <div className="settings-row">
              <label className="settings-label">Datasets</label>
              <div className="settings-control">
                <span className="settings-value mono">{dbInfo.datasetCount}</span>
              </div>
            </div>
            <div className="settings-row">
              <label className="settings-label">Entries</label>
              <div className="settings-control">
                <span className="settings-value mono">{dbInfo.entryCount}</span>
              </div>
            </div>
            <div className="settings-row">
              <label className="settings-label">Folders</label>
              <div className="settings-control">
                <span className="settings-value mono">{dbInfo.folderCount}</span>
              </div>
            </div>
            <div className="settings-row">
              <label className="settings-label">Size (est.)</label>
              <div className="settings-control">
                <span className="settings-value mono">{formatBytes(dbInfo.estimatedSizeBytes)}</span>
              </div>
            </div>
            <div className="settings-row">
              <label className="settings-label">Location</label>
              <div className="settings-control settings-control--column">
                <span className="settings-value" style={{ fontSize: '11px', textAlign: 'right' }}>
                  Browser IndexedDB (DevTools → Application → IndexedDB)
                </span>
              </div>
            </div>
            <div className="settings-row">
              <label className="settings-label"></label>
              <div className="settings-control" style={{ gap: '8px' }}>
                <button className="settings-option" onClick={loadInfo}>
                  Refresh
                </button>
                {confirmClear ? (
                  <>
                    <span style={{ fontSize: '11px', color: 'var(--color-danger, #f44)' }}>
                      Delete all data?
                    </span>
                    <button
                      className="settings-option"
                      style={{ color: 'var(--color-danger, #f44)', borderColor: 'var(--color-danger, #f44)' }}
                      onClick={handleClearDatabase}
                    >
                      Yes, Delete
                    </button>
                    <button className="settings-option" onClick={() => setConfirmClear(false)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button className="settings-option" onClick={() => setConfirmClear(true)}>
                    Clear Database
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="settings-row">
            <span className="settings-label">No database found</span>
          </div>
        )}

        <div className="settings-row">
          <label className="settings-label">API Keys</label>
          <div className="settings-control settings-control--column">
            <span className="settings-value" style={{ fontSize: '11px', textAlign: 'right' }}>
              Persisted in localStorage (survives reload)
            </span>
          </div>
        </div>
      </div>
    </Panel>
  );
};
