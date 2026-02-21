/* ============================================================
   SUMMARY TAB — Valuation Measures + Financial Highlights
   ============================================================ */

import { type FC, type ReactNode } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockSummary, StockHistorical, HistoryData } from '../../../../domain/stockData.types';
import { PriceSparkline, VolumeSparkline } from '../../charts';

/** Extract historical rows from either wrapped or flat format.
 *  Filters out non-trading rows (dividends, stock splits) that lack OHLCV data. */
function extractRows(raw: StockHistorical): import('../../../../domain/stockData.types').HistoricalRow[] {
  let rows: import('../../../../domain/stockData.types').HistoricalRow[] = [];
  if ('data' in raw && Array.isArray(raw.data) && raw.data[0]?.filters?.history) {
    rows = raw.data[0].filters.history.rows;
  } else if ('filters' in raw && raw.filters && 'history' in raw.filters) {
    rows = (raw.filters as { history: HistoryData }).history.rows;
  }
  // Dividend / stock-split rows have no close or volume — drop them
  return rows.filter((r) => r.close != null && r.close !== '');
}

export const SummaryTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);

  if (!selectedSymbol) return null;
  const summary = cache[selectedSymbol]?.summary as StockSummary | null | undefined;

  if (!summary) {
    return <div className="tab-empty">No summary data available.</div>;
  }

  const sections = summary.sections;

  // Get historical data for sparklines
  const histRaw = cache[selectedSymbol]?.historical;
  const histRows = (histRaw && typeof histRaw === 'object')
    ? extractRows(histRaw as StockHistorical)
    : [];

  return (
    <div className="summary-tab">
      {/* ── Sparkline Overview ─────────────────────────── */}
      {histRows.length > 0 && (
        <div className="summary-sparklines">
          <PriceSparkline rows={histRows} days={60} />
          <VolumeSparkline rows={histRows} days={30} />
        </div>
      )}

      {/* Valuation Measures */}
      {sections.valuation_measures && (
        <div className="summary-section">
          <h3 className="summary-section__title">{sections.valuation_measures.name}</h3>
          <div className="kv-grid">
            {Object.values(sections.valuation_measures.data).map((item) => (
              <div key={item.label} className="kv-grid__row">
                <span className="kv-grid__label">{item.label}</span>
                <span className="kv-grid__value mono">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Financial Highlights */}
      {sections.financial_highlights && (
        <div className="summary-section">
          <h3 className="summary-section__title">{sections.financial_highlights.name}</h3>
          <div className="kv-grid">
            {Object.values(sections.financial_highlights.data).map((item) => (
              <div key={item.label} className="kv-grid__row">
                <span className="kv-grid__label">{item.label}</span>
                <span className="kv-grid__value mono">{colorizeValue(item.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

function colorizeValue(val: string): ReactNode {
  // Highlight percentages with semantic colors
  if (val.endsWith('%')) {
    const num = parseFloat(val);
    if (!isNaN(num)) {
      const cls = num > 0 ? 'val--positive' : num < 0 ? 'val--negative' : '';
      return <span className={cls}>{val}</span>;
    }
  }
  return <>{val}</>;
}
