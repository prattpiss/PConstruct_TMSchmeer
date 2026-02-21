/* ============================================================
   HOLDERS TAB — Major holders, institutional, mutual funds
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockHolders } from '../../../../domain/stockData.types';
import { HoldersDonut, TopHoldersBar } from '../../charts';

export const HoldersTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);

  if (!selectedSymbol) return null;
  const holders = cache[selectedSymbol]?.holders as StockHolders | null | undefined;

  if (!holders) {
    return <div className="tab-empty">No holders data available.</div>;
  }

  return (
    <div className="holders-tab">
      {/* ── Ownership Donut Chart ──────────────────── */}
      <div className="holders-charts">
        <HoldersDonut holders={holders} />
        {holders.top_institutional_holders?.length > 0 && (
          <TopHoldersBar
            holders={holders.top_institutional_holders}
            title="Top Institutional Holders"
          />
        )}
      </div>

      {/* Major Holders KPIs */}
      <div className="holders-section">
        <h3 className="holders-section__title">Major Holders</h3>
        <div className="kv-grid">
          {Object.values(holders.major_holders).map((item) => (
            <div key={item.label} className="kv-grid__row">
              <span className="kv-grid__label">{item.label}</span>
              <span className="kv-grid__value mono">{item.display}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Top Institutional */}
      {holders.top_institutional_holders?.length > 0 && (
        <div className="holders-section">
          <h3 className="holders-section__title">Top Institutional Holders</h3>
          <div className="holders-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Holder</th>
                  <th className="text-right">Shares</th>
                  <th className="text-right">% Out</th>
                  <th className="text-right">Value</th>
                  <th className="text-right">Reported</th>
                </tr>
              </thead>
              <tbody>
                {holders.top_institutional_holders.map((h, i) => (
                  <tr key={i}>
                    <td>{h.holder}</td>
                    <td className="text-right mono">{h.shares_display}</td>
                    <td className="text-right mono">{h.percent_out_display}</td>
                    <td className="text-right mono">{h.value_display}</td>
                    <td className="text-right mono">{h.date_reported}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Mutual Fund Holders */}
      {holders.top_mutual_fund_holders?.length > 0 && (
        <div className="holders-section">
          <h3 className="holders-section__title">Top Mutual Fund Holders</h3>
          <div className="holders-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Holder</th>
                  <th className="text-right">Shares</th>
                  <th className="text-right">% Out</th>
                  <th className="text-right">Value</th>
                  <th className="text-right">Reported</th>
                </tr>
              </thead>
              <tbody>
                {holders.top_mutual_fund_holders.map((h, i) => (
                  <tr key={i}>
                    <td>{h.holder}</td>
                    <td className="text-right mono">{h.shares_display}</td>
                    <td className="text-right mono">{h.percent_out_display}</td>
                    <td className="text-right mono">{h.value_display}</td>
                    <td className="text-right mono">{h.date_reported}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
