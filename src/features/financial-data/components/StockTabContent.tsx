/* ============================================================
   STOCK TAB CONTENT — renders active sub-tab component
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../stores';
import { OverviewTab } from './tabs/OverviewTab';
import { SummaryTab } from './tabs/SummaryTab';
import { ProfileTab } from './tabs/ProfileTab';
import { ChartingTab } from './tabs/ChartingTab';
import { StatisticsTab } from './tabs/StatisticsTab';
import { FinancialsTab } from './tabs/FinancialsTab';
import { HoldersTab } from './tabs/HoldersTab';
import { AnalysisTab } from './tabs/AnalysisTab';
import { HistoricalTab } from './tabs/HistoricalTab';
import { OptionsTab } from './tabs/OptionsTab';

export const StockTabContent: FC = () => {
  const activeSubTab = useStockDataStore((s) => s.activeSubTab);
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const fileLoading = useStockDataStore((s) => s.fileLoading);

  if (!selectedSymbol) return null;

  const loadKey = `${selectedSymbol}:${activeSubTab}`;
  const isLoading = fileLoading[loadKey];

  if (isLoading) {
    return <div className="tab-loading">Loading {activeSubTab}…</div>;
  }

  switch (activeSubTab) {
    case 'overview':    return <OverviewTab />;
    case 'summary':     return <SummaryTab />;
    case 'profile':     return <ProfileTab />;
    case 'charting':    return <ChartingTab />;
    case 'statistics':  return <StatisticsTab />;
    case 'financials':  return <FinancialsTab />;
    case 'holders':     return <HoldersTab />;
    case 'analysis':    return <AnalysisTab />;
    case 'historical':  return <HistoricalTab />;
    case 'options':     return <OptionsTab />;
    default:            return null;
  }
};
