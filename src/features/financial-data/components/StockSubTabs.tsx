/* ============================================================
   STOCK SUB-TABS — tab bar switching between data views
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../stores';
import type { StockSubTab } from '../../../domain/stockData.types';

const TAB_LABELS: Record<StockSubTab, string> = {
  overview: 'Overview',
  summary: 'Summary',
  profile: 'Profile',
  charting: 'Charting',
  statistics: 'Statistics',
  financials: 'Financials',
  holders: 'Holders',
  analysis: 'Analysis',
  historical: 'Historical',
  options: 'Options',
};

export const StockSubTabs: FC = () => {
  const activeSubTab = useStockDataStore((s) => s.activeSubTab);
  const setSubTab = useStockDataStore((s) => s.setSubTab);
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const catalog = useStockDataStore((s) => s.catalog);

  const entry = catalog.find((e) => e.symbol === selectedSymbol);
  const availableTabs = entry?.availableTabs ?? ['summary'];

  return (
    <nav className="stock-subtabs">
      {availableTabs.map((tab) => (
        <button
          key={tab}
          className={`stock-subtabs__btn ${
            activeSubTab === tab ? 'stock-subtabs__btn--active' : ''
          }`}
          onClick={() => setSubTab(tab)}
        >
          {TAB_LABELS[tab]}
        </button>
      ))}
    </nav>
  );
};
