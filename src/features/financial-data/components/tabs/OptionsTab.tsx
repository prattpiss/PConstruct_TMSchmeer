/* ============================================================
   OPTIONS TAB — Options chain (calls + puts)
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockOptions, OptionContract } from '../../../../domain/stockData.types';

export const OptionsTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);

  if (!selectedSymbol) return null;
  const options = cache[selectedSymbol]?.options as StockOptions | null | undefined;

  if (!options?.expiration_date) {
    return <div className="tab-empty">No options data available for this stock.</div>;
  }

  const { date_text, calls, puts } = options.expiration_date;

  return (
    <div className="options-tab">
      <div className="options-header">
        <span className="options-header__label">Expiration:</span>
        <span className="options-header__date mono">{date_text}</span>
      </div>

      {/* Calls */}
      {calls?.length > 0 && (
        <div className="options-section">
          <h3 className="options-section__title">Calls</h3>
          <OptionsTable contracts={calls} />
        </div>
      )}

      {/* Puts */}
      {puts?.length > 0 && (
        <div className="options-section">
          <h3 className="options-section__title">Puts</h3>
          <OptionsTable contracts={puts} />
        </div>
      )}
    </div>
  );
};

const OptionsTable: FC<{ contracts: OptionContract[] }> = ({ contracts }) => (
  <div className="options-table-wrap">
    <table className="data-table data-table--options">
      <thead>
        <tr>
          <th>Contract</th>
          <th className="text-right">Strike</th>
          <th className="text-right">Last</th>
          <th className="text-right">Bid</th>
          <th className="text-right">Ask</th>
          <th className="text-right">Chg</th>
          <th className="text-right">% Chg</th>
          <th className="text-right">Vol</th>
          <th className="text-right">OI</th>
          <th className="text-right">IV</th>
          <th>ITM</th>
        </tr>
      </thead>
      <tbody>
        {contracts.map((c, i) => (
          <tr key={i} className={c.in_the_money ? 'options-row--itm' : ''}>
            <td className="mono text-xs">{c.contract_name}</td>
            <td className="text-right mono">{c.strike.toFixed(2)}</td>
            <td className="text-right mono">{c.last_price.toFixed(2)}</td>
            <td className="text-right mono">{c.bid.toFixed(2)}</td>
            <td className="text-right mono">{c.ask.toFixed(2)}</td>
            <td className={`text-right mono ${c.change > 0 ? 'val--positive' : c.change < 0 ? 'val--negative' : ''}`}>
              {c.change.toFixed(2)}
            </td>
            <td className={`text-right mono ${c.percent_change > 0 ? 'val--positive' : c.percent_change < 0 ? 'val--negative' : ''}`}>
              {c.percent_change.toFixed(2)}%
            </td>
            <td className="text-right mono">{c.volume ?? '—'}</td>
            <td className="text-right mono">{c.open_interest}</td>
            <td className="text-right mono">{c.implied_volatility.toFixed(2)}%</td>
            <td>{c.in_the_money ? '✓' : ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
