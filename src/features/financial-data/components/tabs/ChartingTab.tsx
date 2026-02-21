/* ============================================================
   CHARTING TAB — TradingView chart container (placeholder)
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../../stores';

export const ChartingTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);

  return (
    <div className="tradingview-container tradingview-container--charting">
      <div className="tradingview-container__placeholder">
        <div className="tradingview-container__icon">◩</div>
        <h3 className="tradingview-container__title">Charting — {selectedSymbol}</h3>
        <p className="tradingview-container__desc">
          TradingView chart container. Paste Advanced Chart embed code here
          to display interactive price charts with technical indicators.
        </p>
        <div className="tradingview-container__embed">
          {/* TradingView Advanced Chart embed code will be injected here */}
        </div>
      </div>
    </div>
  );
};
