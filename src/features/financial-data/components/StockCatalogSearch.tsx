/* ============================================================
   STOCK CATALOG — Search Bar
   ============================================================
   Full-text search across symbol, name, sector, industry.
   Keyboard-first: auto-focus, Escape to clear.
   ============================================================ */

import { type FC, useRef, useEffect, useCallback } from 'react';

interface StockCatalogSearchProps {
  query: string;
  onChange: (query: string) => void;
  resultCount: number;
  totalCount: number;
}

export const StockCatalogSearch: FC<StockCatalogSearchProps> = ({
  query,
  onChange,
  resultCount,
  totalCount,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Escape to clear
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onChange('');
        inputRef.current?.blur();
      }
    },
    [onChange],
  );

  const isFiltered = query.length > 0;

  return (
    <div className="catalog-search">
      <div className="catalog-search__input-wrap">
        <span className="catalog-search__icon">⌕</span>
        <input
          ref={inputRef}
          className="catalog-search__input"
          type="text"
          placeholder="Search symbol, name, sector…"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
        />
        {isFiltered && (
          <button
            className="catalog-search__clear"
            onClick={() => onChange('')}
            title="Clear search (Esc)"
          >
            ✕
          </button>
        )}
      </div>
      {isFiltered && (
        <span className="catalog-search__count">
          {resultCount} / {totalCount}
        </span>
      )}
    </div>
  );
};
