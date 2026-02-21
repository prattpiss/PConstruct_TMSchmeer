/* ============================================================
   AV SYMBOL SEARCH
   ============================================================
   Typeahead search bar that queries Alpha Vantage SYMBOL_SEARCH.
   Shows results as a dropdown list. Selecting → sets symbol.
   ============================================================ */

import { type FC, useState, useCallback, useRef, useEffect } from 'react';
import { useAlphaVantageStore } from '../../../stores/alphaVantage/alphaVantageStore';
import { searchSymbol } from '../../../services/alphaVantage/alphaVantageAdapter';
import type { AVSearchMatch } from '../../../domain/alphaVantage.types';

interface Props {
  selectedSymbol: string;
  onSelect: (symbol: string) => void;
}

export const AVSymbolSearch: FC<Props> = ({ selectedSymbol, onSelect }) => {
  const config = useAlphaVantageStore((s) => s.config);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AVSearchMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const doSearch = useCallback(
    async (keywords: string) => {
      if (!keywords.trim() || keywords.trim().length < 1) {
        setResults([]);
        return;
      }
      setSearching(true);
      try {
        const resp = await searchSymbol(config, keywords.trim());
        setResults(resp.bestMatches ?? []);
        setShowDropdown(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    },
    [config],
  );

  const handleInput = useCallback(
    (value: string) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => doSearch(value), 600);
    },
    [doSearch],
  );

  const handleSelect = useCallback(
    (match: AVSearchMatch) => {
      const symbol = match['1. symbol'];
      setQuery(symbol);
      onSelect(symbol);
      setShowDropdown(false);
    },
    [onSelect],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        // If user types a symbol and presses Enter directly
        if (query.trim()) {
          onSelect(query.trim().toUpperCase());
          setShowDropdown(false);
        }
      }
      if (e.key === 'Escape') {
        setShowDropdown(false);
      }
    },
    [query, onSelect],
  );

  return (
    <div className="av-search" ref={wrapperRef}>
      <label className="av-search__label">Symbol</label>
      <div className="av-search__input-row">
        <input
          type="text"
          className="av-search__input"
          placeholder="Search ticker… (e.g. AAPL)"
          value={query}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => results.length > 0 && setShowDropdown(true)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
        />
        {searching && <span className="av-search__spinner" />}
      </div>

      {selectedSymbol && (
        <div className="av-search__selected">
          <span className="av-search__selected-icon">✓</span>
          <span className="av-search__selected-symbol">{selectedSymbol}</span>
        </div>
      )}

      {/* Dropdown Results */}
      {showDropdown && results.length > 0 && (
        <ul className="av-search__dropdown">
          {results.map((match, i) => (
            <li key={`${match['1. symbol']}-${i}`}>
              <button
                className="av-search__result"
                onClick={() => handleSelect(match)}
              >
                <span className="av-search__result-symbol">
                  {match['1. symbol']}
                </span>
                <span className="av-search__result-name">
                  {match['2. name']}
                </span>
                <span className="av-search__result-meta">
                  {match['3. type']} · {match['4. region']} · {match['8. currency']}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
