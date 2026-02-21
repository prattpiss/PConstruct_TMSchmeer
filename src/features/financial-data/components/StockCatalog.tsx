/* ============================================================
   STOCK CATALOG — left panel listing all available stocks
   ============================================================
   Now includes:
     • Full-text search bar (symbol, name, sector, industry)
     • Collapsible filter panel (sector, industry, mcap, tabs, sort)
     • Filtered + sorted stock list
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import { useStockDataStore } from '../../../stores';
import { StockCatalogSearch } from './StockCatalogSearch';
import { StockCatalogFilters } from './StockCatalogFilters';
import {
  applyFilters,
  activeFilterCount,
  DEFAULT_FILTERS,
  type CatalogFilters,
} from './stockCatalogFilterLogic';

export const StockCatalog: FC = () => {
  const catalog = useStockDataStore((s) => s.catalog);
  const catalogLoading = useStockDataStore((s) => s.catalogLoading);
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const selectStock = useStockDataStore((s) => s.selectStock);

  // ── Local search + filter state ───────────────────
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // ── Derive filtered results ───────────────────────
  const filtered = useMemo(
    () => applyFilters(catalog, query, filters),
    [catalog, query, filters],
  );

  const isFiltered = query.length > 0 || activeFilterCount(filters) > 0;

  const handleSelectStock = useCallback(
    (symbol: string) => { selectStock(symbol); },
    [selectStock],
  );

  if (catalogLoading) {
    return <div className="catalog-loading">Loading catalog…</div>;
  }

  if (catalog.length === 0) {
    return <div className="catalog-empty">No stocks available.</div>;
  }

  return (
    <div className="stock-catalog-container">
      {/* ── Search Bar ───────────────────────────────── */}
      <StockCatalogSearch
        query={query}
        onChange={setQuery}
        resultCount={filtered.length}
        totalCount={catalog.length}
      />

      {/* ── Filters ──────────────────────────────────── */}
      <StockCatalogFilters
        catalog={catalog}
        filters={filters}
        onChange={setFilters}
        open={filtersOpen}
        onToggle={() => setFiltersOpen((v) => !v)}
      />

      {/* ── Stock List ───────────────────────────────── */}
      <ul className="stock-catalog">
        {filtered.length === 0 ? (
          <li className="catalog-no-results">
            <span className="catalog-no-results__icon">—</span>
            <p className="catalog-no-results__text">
              No stocks match your search.
            </p>
            {isFiltered && (
              <button
                className="catalog-no-results__reset"
                onClick={() => { setQuery(''); setFilters(DEFAULT_FILTERS); }}
              >
                Reset all
              </button>
            )}
          </li>
        ) : (
          filtered.map((entry) => (
            <li key={entry.symbol}>
              <button
                className={`stock-catalog__item ${
                  selectedSymbol === entry.symbol ? 'stock-catalog__item--active' : ''
                }`}
                onClick={() => handleSelectStock(entry.symbol)}
              >
                <div className="stock-catalog__primary">
                  <span className="stock-catalog__symbol">{entry.symbol}</span>
                  <span className="stock-catalog__mcap mono">{entry.marketCap}</span>
                </div>
                <div className="stock-catalog__secondary">
                  <span className="stock-catalog__name">{entry.name}</span>
                </div>
                <div className="stock-catalog__tertiary">
                  <span className="stock-catalog__sector">{entry.sector}</span>
                  <span className="stock-catalog__dot">·</span>
                  <span className="stock-catalog__industry">{entry.industry}</span>
                </div>
                <div className="stock-catalog__tabs-row">
                  {entry.availableTabs.map((tab) => (
                    <span key={tab} className="stock-catalog__tab-badge">{tab}</span>
                  ))}
                </div>
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
};
