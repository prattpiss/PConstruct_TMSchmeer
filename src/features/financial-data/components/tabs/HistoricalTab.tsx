/* ============================================================
   HISTORICAL TAB — OHLCV price table
   ============================================================ */

import { type FC, useState } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockHistorical, HistoryData } from '../../../../domain/stockData.types';
import { PriceChart } from '../../charts';

const PAGE_SIZE = 50;

/** Normalize wrapped vs flat historical JSON */
function extractHistory(raw: StockHistorical): HistoryData | null {
  if ('data' in raw && Array.isArray(raw.data) && raw.data[0]?.filters?.history) {
    return raw.data[0].filters.history;
  }
  if ('filters' in raw && raw.filters && 'history' in raw.filters) {
    return (raw.filters as { history: HistoryData }).history;
  }
  return null;
}

export const HistoricalTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (!selectedSymbol) return null;
  const raw = cache[selectedSymbol]?.historical;

  if (!raw || typeof raw !== 'object') {
    return <div className="tab-empty">No historical data available.</div>;
  }

  const history = extractHistory(raw as StockHistorical);

  if (!history) {
    return <div className="tab-empty">No historical data available.</div>;
  }

  const rows = history.rows.filter((r) => r.close != null && r.close !== '');
  const visibleRows = rows.slice(0, visibleCount);

  return (
    <div className="historical-tab">
      {/* ── Price + Volume Chart ────────────────────── */}
      <PriceChart rows={rows} />

      <div className="historical-info">
        <span className="text-muted">{rows.length} trading days</span>
      </div>
      <div className="historical-table-wrap">
        <table className="data-table data-table--striped">
          <thead>
            <tr>
              <th>Date</th>
              <th className="text-right">Open</th>
              <th className="text-right">High</th>
              <th className="text-right">Low</th>
              <th className="text-right">Close</th>
              <th className="text-right">Adj Close</th>
              <th className="text-right">Volume</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, i) => (
              <tr key={i}>
                <td className="mono">{row.date}</td>
                <td className="text-right mono">{row.open}</td>
                <td className="text-right mono">{row.high}</td>
                <td className="text-right mono">{row.low}</td>
                <td className="text-right mono">{row.close}</td>
                <td className="text-right mono">{row.adj_close}</td>
                <td className="text-right mono">{row.volume}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {visibleCount < rows.length && (
        <button
          className="load-more-btn"
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
        >
          Load more ({rows.length - visibleCount} remaining)
        </button>
      )}
    </div>
  );
};
