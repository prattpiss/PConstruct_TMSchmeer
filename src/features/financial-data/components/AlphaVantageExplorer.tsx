/* ============================================================
   ALPHA VANTAGE EXPLORER — Main Interface
   ============================================================
   Replaces Stock Catalog + Detail when AV source is active.
   Layout:  Catalog area → Search + Endpoint picker
            Preview area → Data Viewer with results
   ============================================================ */

import { type FC, useState, useCallback } from 'react';
import { useAlphaVantageStore } from '../../../stores/alphaVantage/alphaVantageStore';
import { AVSymbolSearch } from './AVSymbolSearch';
import { AVEndpointPicker } from './AVEndpointPicker';
import { AVDataViewer } from './AVDataViewer';
import type { AVEndpointInfo } from '../../../domain/alphaVantage.types';

/** Currently fetched result to display */
export interface AVFetchResult {
  endpoint: AVEndpointInfo;
  symbol: string;
  params: Record<string, string>;
  data: unknown;
  fetchedAt: string;
}

export const AlphaVantageExplorer: FC = () => {
  const connectionStatus = useAlphaVantageStore((s) => s.connectionStatus);

  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [activeResult, setActiveResult] = useState<AVFetchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFetch = useCallback(
    (result: AVFetchResult) => {
      setActiveResult(result);
      setError('');
    },
    [],
  );

  const handleError = useCallback((msg: string) => {
    setError(msg);
    setLoading(false);
  }, []);

  if (connectionStatus !== 'connected') {
    return (
      <div className="av-explorer av-explorer--disconnected">
        <div className="av-explorer__empty">
          <span className="av-explorer__empty-icon">◆</span>
          <h3 className="av-explorer__empty-title">Alpha Vantage</h3>
          <p className="av-explorer__empty-text">
            Enter your API key in the Data Sources panel and press <strong>Connect</strong> to start fetching data.
          </p>
          <a
            className="av-explorer__get-key"
            href="https://www.alphavantage.co/support/#api-key"
            target="_blank"
            rel="noopener noreferrer"
          >
            Get free API key →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="av-explorer">
      {/* ── Search + Endpoint Picker (Catalog area) ─── */}
      <div className="av-explorer__sidebar">
        <AVSymbolSearch
          selectedSymbol={selectedSymbol}
          onSelect={setSelectedSymbol}
        />
        <AVEndpointPicker
          symbol={selectedSymbol}
          onFetch={handleFetch}
          onError={handleError}
          onLoadingChange={setLoading}
        />
      </div>

      {/* ── Data Viewer (Preview area) ────────────────── */}
      <div className="av-explorer__main">
        {loading && (
          <div className="av-explorer__loading">
            <div className="av-explorer__loading-bar" />
            <span>Fetching data…</span>
          </div>
        )}

        {error && (
          <div className="av-explorer__error">
            <span className="av-explorer__error-icon">!</span>
            <span>{error}</span>
          </div>
        )}

        {activeResult && !loading ? (
          <AVDataViewer result={activeResult} />
        ) : !loading && !error ? (
          <div className="av-explorer__placeholder">
            <span className="av-explorer__placeholder-icon">∷</span>
            <p>Search for a symbol and select an endpoint to fetch data.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
};
