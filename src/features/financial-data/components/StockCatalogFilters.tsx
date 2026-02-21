/* ============================================================
   STOCK CATALOG — Collapsible Filter Panel (Extended)
   ============================================================
   Extensive, accordion-style filter groups derived from
   summary.json + profile.json + statistics.json:

     1.  Sort           — field + direction
     2.  Sector         — checkbox multi-select
     3.  Industry       — checkbox multi-select (context-aware)
     4.  Country        — checkbox multi-select
     5.  Market Cap     — range buckets
     6.  Valuation      — P/E, P/B, P/S, PEG, EV/EBITDA ranges
     7.  Profitability  — margins, ROA, ROE ranges
     8.  Growth         — revenue & earnings growth ranges
     9.  Dividends      — yield, payout, has-dividend toggle
    10.  Financial Health — debt/equity, current ratio, cash
    11.  Trading        — beta, 52w change, MA proximity
    12.  Ownership      — insider %, institutional %, short interest
    13.  Size           — employees, revenue buckets
    14.  Data Coverage  — which sub-tabs are available

   All filters use AND logic (additive).
   Range filters use optional min/max inputs.
   Each section is independently collapsible.
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import type { StockCatalogEntry, StockCatalogMetrics, StockSubTab } from '../../../domain/stockData.types';
import {
  type RangeFilter,
  type CatalogFilters,
  type SortField,
  SORT_OPTIONS,
  DEFAULT_FILTERS,
  MARKET_CAP_BUCKETS,
  TAB_LABELS,
  classifyMarketCap,
  isRangeActive,
  activeFilterCount,
} from './stockCatalogFilterLogic';

// Re-export types (type-only re-exports don't break Fast Refresh)
export type { RangeFilter, CatalogFilters, SortField } from './stockCatalogFilterLogic';

// ── Component ───────────────────────────────────────────────

interface StockCatalogFiltersProps {
  catalog: StockCatalogEntry[];
  filters: CatalogFilters;
  onChange: (filters: CatalogFilters) => void;
  open: boolean;
  onToggle: () => void;
}

export const StockCatalogFilters: FC<StockCatalogFiltersProps> = ({
  catalog,
  filters,
  onChange,
  open,
  onToggle,
}) => {
  // ── Derive available options from catalog ─────────

  const sectors = useMemo(() => countValues(catalog, (e) => e.sector || '—'), [catalog]);
  const industries = useMemo(() => {
    const filtered = filters.sectors.size > 0
      ? catalog.filter((e) => filters.sectors.has(e.sector))
      : catalog;
    return countValues(filtered, (e) => e.industry || '—');
  }, [catalog, filters.sectors]);
  const countries = useMemo(() => countValues(catalog, (e) => e.metrics.country || '—'), [catalog]);

  const mcapDistribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of catalog) {
      const bucket = classifyMarketCap(e.metrics.marketCapNum);
      map.set(bucket, (map.get(bucket) ?? 0) + 1);
    }
    return map;
  }, [catalog]);

  const tabCounts = useMemo(() => {
    const map = new Map<StockSubTab, number>();
    for (const tab of Object.keys(TAB_LABELS) as StockSubTab[]) {
      map.set(tab, catalog.filter((e) => e.availableTabs.includes(tab)).length);
    }
    return map;
  }, [catalog]);

  // ── Metric range summaries for display hints ──────
  const metricRanges = useMemo(() => computeMetricRanges(catalog), [catalog]);

  // ── Toggle helpers ────────────────────────────────

  const toggleSet = useCallback(
    <K extends 'sectors' | 'industries' | 'countries' | 'marketCapBuckets' | 'requiredTabs'>(
      key: K, value: string,
    ) => {
      const updated = new Set(filters[key] as Set<string>);
      if (updated.has(value)) updated.delete(value);
      else updated.add(value);
      onChange({ ...filters, [key]: updated });
    },
    [filters, onChange],
  );

  const setRange = useCallback(
    (key: keyof CatalogFilters, field: 'min' | 'max', value: string) => {
      const current = filters[key] as RangeFilter;
      onChange({ ...filters, [key]: { ...current, [field]: value } });
    },
    [filters, onChange],
  );

  const clearAll = useCallback(() => onChange({ ...DEFAULT_FILTERS }), [onChange]);

  const activeCount = activeFilterCount(filters);

  return (
    <div className="catalog-filters">
      {/* ── Toggle Button ──────────────────────────── */}
      <button className="catalog-filters__toggle" onClick={onToggle}>
        <span className="catalog-filters__toggle-icon">{open ? '▾' : '▸'}</span>
        <span className="catalog-filters__toggle-label">Filters & Screening</span>
        {activeCount > 0 && (
          <span className="catalog-filters__badge">{activeCount}</span>
        )}
        {activeCount > 0 && (
          <button
            className="catalog-filters__clear-all"
            onClick={(e) => { e.stopPropagation(); clearAll(); }}
          >
            Reset
          </button>
        )}
      </button>

      {/* ── Collapsible Body ───────────────────────── */}
      {open && (
        <div className="catalog-filters__body">

          {/* ── 1. Sort ──────────────────────────── */}
          <FilterSection title="Sort" defaultOpen>
            <div className="catalog-filters__sort-row">
              <select
                className="catalog-filters__select"
                value={filters.sortBy}
                onChange={(e) => onChange({ ...filters, sortBy: e.target.value as SortField })}
              >
                {groupedSortOptions().map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <button
                className="catalog-filters__dir-btn"
                onClick={() => onChange({ ...filters, sortDir: filters.sortDir === 'asc' ? 'desc' : 'asc' })}
                title={filters.sortDir === 'asc' ? 'Ascending' : 'Descending'}
              >
                {filters.sortDir === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </FilterSection>

          {/* ── 2. Sector ────────────────────────── */}
          <FilterSection title="Sector" count={filters.sectors.size} defaultOpen>
            <CheckboxGroup items={sectors} selected={filters.sectors}
              onToggle={(v) => toggleSet('sectors', v)} />
          </FilterSection>

          {/* ── 3. Industry ──────────────────────── */}
          <FilterSection title="Industry" count={filters.industries.size}>
            <CheckboxGroup items={industries} selected={filters.industries}
              onToggle={(v) => toggleSet('industries', v)} />
          </FilterSection>

          {/* ── 4. Country ───────────────────────── */}
          <FilterSection title="Country / Region" count={filters.countries.size}>
            <CheckboxGroup items={countries} selected={filters.countries}
              onToggle={(v) => toggleSet('countries', v)} />
          </FilterSection>

          {/* ── 5. Market Cap ────────────────────── */}
          <FilterSection title="Market Cap" count={filters.marketCapBuckets.size}>
            {MARKET_CAP_BUCKETS.map((bucket) => {
              const count = mcapDistribution.get(bucket.id) ?? 0;
              if (count === 0) return null;
              return (
                <label key={bucket.id} className="catalog-filters__checkbox">
                  <input type="checkbox" checked={filters.marketCapBuckets.has(bucket.id)}
                    onChange={() => toggleSet('marketCapBuckets', bucket.id)} />
                  <span className="catalog-filters__checkbox-label">{bucket.label}</span>
                  <span className="catalog-filters__checkbox-count">{count}</span>
                </label>
              );
            })}
          </FilterSection>

          {/* ── 6. Valuation ─────────────────────── */}
          <FilterSection title="Valuation"
            count={countActiveRanges(filters, ['trailingPE', 'forwardPE', 'pegRatio', 'priceBook', 'priceSales', 'evEbitda'])}>
            <RangeInput label="Trailing P/E" filterKey="trailingPE"
              range={filters.trailingPE} onSet={setRange} hint={metricRanges.trailingPE} />
            <RangeInput label="Forward P/E" filterKey="forwardPE"
              range={filters.forwardPE} onSet={setRange} hint={metricRanges.forwardPE} />
            <RangeInput label="PEG Ratio" filterKey="pegRatio"
              range={filters.pegRatio} onSet={setRange} hint={metricRanges.pegRatio} />
            <RangeInput label="Price/Book" filterKey="priceBook"
              range={filters.priceBook} onSet={setRange} hint={metricRanges.priceBook} />
            <RangeInput label="Price/Sales" filterKey="priceSales"
              range={filters.priceSales} onSet={setRange} hint={metricRanges.priceSales} />
            <RangeInput label="EV/EBITDA" filterKey="evEbitda"
              range={filters.evEbitda} onSet={setRange} hint={metricRanges.evEbitda} />
          </FilterSection>

          {/* ── 7. Profitability ──────────────────── */}
          <FilterSection title="Profitability"
            count={countActiveRanges(filters, ['profitMargin', 'operatingMargin', 'returnOnAssets', 'returnOnEquity'])}>
            <RangeInput label="Profit Margin %" filterKey="profitMargin"
              range={filters.profitMargin} onSet={setRange} hint={metricRanges.profitMargin} />
            <RangeInput label="Operating Margin %" filterKey="operatingMargin"
              range={filters.operatingMargin} onSet={setRange} hint={metricRanges.operatingMargin} />
            <RangeInput label="ROA %" filterKey="returnOnAssets"
              range={filters.returnOnAssets} onSet={setRange} hint={metricRanges.returnOnAssets} />
            <RangeInput label="ROE %" filterKey="returnOnEquity"
              range={filters.returnOnEquity} onSet={setRange} hint={metricRanges.returnOnEquity} />
          </FilterSection>

          {/* ── 8. Growth ────────────────────────── */}
          <FilterSection title="Growth"
            count={countActiveRanges(filters, ['revenueGrowthQoQ', 'earningsGrowthQoQ'])}>
            <RangeInput label="Revenue Growth QoQ %" filterKey="revenueGrowthQoQ"
              range={filters.revenueGrowthQoQ} onSet={setRange} hint={metricRanges.revenueGrowthQoQ} />
            <RangeInput label="Earnings Growth QoQ %" filterKey="earningsGrowthQoQ"
              range={filters.earningsGrowthQoQ} onSet={setRange} hint={metricRanges.earningsGrowthQoQ} />
          </FilterSection>

          {/* ── 9. Dividends ─────────────────────── */}
          <FilterSection title="Dividends & Splits"
            count={(filters.hasDividend !== 'any' ? 1 : 0) + countActiveRanges(filters, ['dividendYield', 'payoutRatio'])}>
            <div className="catalog-filters__toggle-group">
              <span className="catalog-filters__toggle-group-label">Pays Dividend</span>
              <select className="catalog-filters__mini-select"
                value={filters.hasDividend}
                onChange={(e) => onChange({ ...filters, hasDividend: e.target.value as 'any' | 'yes' | 'no' })}>
                <option value="any">Any</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <RangeInput label="Dividend Yield %" filterKey="dividendYield"
              range={filters.dividendYield} onSet={setRange} hint={metricRanges.dividendYield} />
            <RangeInput label="Payout Ratio %" filterKey="payoutRatio"
              range={filters.payoutRatio} onSet={setRange} hint={metricRanges.payoutRatio} />
          </FilterSection>

          {/* ── 10. Financial Health ──────────────── */}
          <FilterSection title="Financial Health"
            count={countActiveRanges(filters, ['debtToEquity', 'currentRatio'])}>
            <RangeInput label="Debt/Equity %" filterKey="debtToEquity"
              range={filters.debtToEquity} onSet={setRange} hint={metricRanges.debtToEquity} />
            <RangeInput label="Current Ratio" filterKey="currentRatio"
              range={filters.currentRatio} onSet={setRange} hint={metricRanges.currentRatio} />
          </FilterSection>

          {/* ── 11. Trading ──────────────────────── */}
          <FilterSection title="Trading & Volatility"
            count={countActiveRanges(filters, ['beta', 'fiftyTwoWeekChange'])}>
            <RangeInput label="Beta (5Y)" filterKey="beta"
              range={filters.beta} onSet={setRange} hint={metricRanges.beta} />
            <RangeInput label="52-Week Change %" filterKey="fiftyTwoWeekChange"
              range={filters.fiftyTwoWeekChange} onSet={setRange} hint={metricRanges.fiftyTwoWeekChange} />
          </FilterSection>

          {/* ── 12. Ownership ────────────────────── */}
          <FilterSection title="Ownership & Short Interest"
            count={countActiveRanges(filters, ['heldByInsiders', 'heldByInstitutions', 'shortPercentFloat'])}>
            <RangeInput label="Insider %" filterKey="heldByInsiders"
              range={filters.heldByInsiders} onSet={setRange} hint={metricRanges.heldByInsiders} />
            <RangeInput label="Institutional %" filterKey="heldByInstitutions"
              range={filters.heldByInstitutions} onSet={setRange} hint={metricRanges.heldByInstitutions} />
            <RangeInput label="Short % of Float" filterKey="shortPercentFloat"
              range={filters.shortPercentFloat} onSet={setRange} hint={metricRanges.shortPercentFloat} />
          </FilterSection>

          {/* ── 13. Size ─────────────────────────── */}
          <FilterSection title="Company Size"
            count={countActiveRanges(filters, ['employees'])}>
            <RangeInput label="Employees" filterKey="employees"
              range={filters.employees} onSet={setRange} hint={metricRanges.employees} />
          </FilterSection>

          {/* ── 14. Data Coverage ─────────────────── */}
          <FilterSection title="Data Coverage" count={filters.requiredTabs.size}>
            {(Object.keys(TAB_LABELS) as StockSubTab[]).map((tab) => (
              <label key={tab} className="catalog-filters__checkbox">
                <input type="checkbox" checked={filters.requiredTabs.has(tab)}
                  onChange={() => toggleSet('requiredTabs', tab)} />
                <span className="catalog-filters__checkbox-label">{TAB_LABELS[tab]}</span>
                <span className="catalog-filters__checkbox-count">
                  {tabCounts.get(tab) ?? 0}/{catalog.length}
                </span>
              </label>
            ))}
          </FilterSection>

        </div>
      )}
    </div>
  );
};

// ── Helper: count occurrences ───────────────────────────────

function countValues(
  entries: StockCatalogEntry[],
  accessor: (e: StockCatalogEntry) => string,
): [string, number][] {
  const map = new Map<string, number>();
  for (const e of entries) {
    const v = accessor(e);
    map.set(v, (map.get(v) ?? 0) + 1);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function groupedSortOptions() {
  const groups = new Map<string, typeof SORT_OPTIONS>();
  for (const opt of SORT_OPTIONS) {
    if (!groups.has(opt.group)) groups.set(opt.group, []);
    groups.get(opt.group)!.push(opt);
  }
  return [...groups.entries()].map(([label, options]) => ({ label, options }));
}

function countActiveRanges(filters: CatalogFilters, keys: (keyof CatalogFilters)[]): number {
  return keys.filter((k) => isRangeActive(filters[k] as RangeFilter)).length;
}

// ── Metric range summary (min/max across catalog) ───────────

interface MetricHint { min: number; max: number; available: number }

function computeMetricRanges(catalog: StockCatalogEntry[]): Record<string, MetricHint> {
  const keys: Array<{ key: string; accessor: (m: StockCatalogMetrics) => number }> = [
    { key: 'trailingPE', accessor: (m) => m.trailingPE },
    { key: 'forwardPE', accessor: (m) => m.forwardPE },
    { key: 'pegRatio', accessor: (m) => m.pegRatio },
    { key: 'priceBook', accessor: (m) => m.priceBook },
    { key: 'priceSales', accessor: (m) => m.priceSales },
    { key: 'evEbitda', accessor: (m) => m.evEbitda },
    { key: 'profitMargin', accessor: (m) => m.profitMargin },
    { key: 'operatingMargin', accessor: (m) => m.operatingMargin },
    { key: 'returnOnAssets', accessor: (m) => m.returnOnAssets },
    { key: 'returnOnEquity', accessor: (m) => m.returnOnEquity },
    { key: 'revenueGrowthQoQ', accessor: (m) => m.revenueGrowthQoQ },
    { key: 'earningsGrowthQoQ', accessor: (m) => m.earningsGrowthQoQ },
    { key: 'dividendYield', accessor: (m) => m.dividendYield },
    { key: 'payoutRatio', accessor: (m) => m.payoutRatio },
    { key: 'debtToEquity', accessor: (m) => m.debtToEquity },
    { key: 'currentRatio', accessor: (m) => m.currentRatio },
    { key: 'beta', accessor: (m) => m.beta },
    { key: 'fiftyTwoWeekChange', accessor: (m) => m.fiftyTwoWeekChange },
    { key: 'heldByInsiders', accessor: (m) => m.heldByInsiders },
    { key: 'heldByInstitutions', accessor: (m) => m.heldByInstitutions },
    { key: 'shortPercentFloat', accessor: (m) => m.shortPercentFloat },
    { key: 'employees', accessor: (m) => m.employees },
  ];

  const result: Record<string, MetricHint> = {};
  for (const { key, accessor } of keys) {
    const vals = catalog.map((e) => accessor(e.metrics)).filter((v) => !isNaN(v));
    result[key] = {
      min: vals.length > 0 ? Math.min(...vals) : 0,
      max: vals.length > 0 ? Math.max(...vals) : 0,
      available: vals.length,
    };
  }
  return result;
}

// ── Reusable: Collapsible Filter Section ────────────────────

const FilterSection: FC<{
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, count, defaultOpen = false, children }) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="filter-section">
      <button className="filter-section__header" onClick={() => setOpen(!open)}>
        <span className="filter-section__chevron">{open ? '▾' : '▸'}</span>
        <span className="filter-section__title">{title}</span>
        {count !== undefined && count > 0 && (
          <span className="filter-section__badge">{count}</span>
        )}
      </button>
      {open && <div className="filter-section__content">{children}</div>}
    </div>
  );
};

// ── Reusable: Checkbox Group ────────────────────────────────

const CheckboxGroup: FC<{
  items: [string, number][];
  selected: Set<string>;
  onToggle: (value: string) => void;
}> = ({ items, selected, onToggle }) => {
  if (items.length === 0) {
    return <p className="catalog-filters__empty-section">No options available</p>;
  }
  return (
    <>
      {items.map(([value, count]) => (
        <label key={value} className="catalog-filters__checkbox">
          <input type="checkbox" checked={selected.has(value)} onChange={() => onToggle(value)} />
          <span className="catalog-filters__checkbox-label">{value}</span>
          <span className="catalog-filters__checkbox-count">{count}</span>
        </label>
      ))}
    </>
  );
};

// ── Reusable: Range Input ───────────────────────────────────

const RangeInput: FC<{
  label: string;
  filterKey: keyof CatalogFilters;
  range: RangeFilter;
  onSet: (key: keyof CatalogFilters, field: 'min' | 'max', value: string) => void;
  hint?: MetricHint;
}> = ({ label, filterKey, range, onSet, hint }) => {
  const active = isRangeActive(range);

  return (
    <div className={`catalog-filters__range ${active ? 'catalog-filters__range--active' : ''}`}>
      <div className="catalog-filters__range-header">
        <span className="catalog-filters__range-label">{label}</span>
        {hint && hint.available > 0 && (
          <span className="catalog-filters__range-hint">
            {formatHint(hint.min)}–{formatHint(hint.max)} ({hint.available})
          </span>
        )}
      </div>
      <div className="catalog-filters__range-inputs">
        <input
          className="catalog-filters__range-input"
          type="text"
          inputMode="decimal"
          placeholder="Min"
          value={range.min}
          onChange={(e) => onSet(filterKey, 'min', e.target.value)}
        />
        <span className="catalog-filters__range-sep">–</span>
        <input
          className="catalog-filters__range-input"
          type="text"
          inputMode="decimal"
          placeholder="Max"
          value={range.max}
          onChange={(e) => onSet(filterKey, 'max', e.target.value)}
        />
      </div>
    </div>
  );
};

function formatHint(num: number): string {
  if (Math.abs(num) >= 1e12) return `${(num / 1e12).toFixed(1)}T`;
  if (Math.abs(num) >= 1e9) return `${(num / 1e9).toFixed(1)}B`;
  if (Math.abs(num) >= 1e6) return `${(num / 1e6).toFixed(1)}M`;
  if (Math.abs(num) >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
  if (Number.isInteger(num)) return String(num);
  return num.toFixed(2);
}
