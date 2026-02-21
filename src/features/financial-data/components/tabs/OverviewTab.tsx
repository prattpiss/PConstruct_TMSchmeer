/* ============================================================
   OVERVIEW TAB — TradingView widget container (placeholder)
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../../stores';

export const OverviewTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);

  return (
    <div className="tradingview-container tradingview-container--overview">
      <div className="tradingview-container__placeholder">
        <div className="tradingview-container__icon">◈</div>
        <h3 className="tradingview-container__title">Overview — {selectedSymbol}</h3>
        <p className="tradingview-container__desc">
          TradingView widget container. Paste embed code here to display
          company overview, fundamentals, and market data widgets.
        </p>
        <div className="tradingview-container__embed">
          {/* TradingView embed code will be injected here */}
        </div>
      </div>
    </div>
  );
};
