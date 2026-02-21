/* ============================================================
   MAIN CONTENT — routes views based on active navigation
   ============================================================ */

import { type FC } from 'react';
import { useUIStore, useThemeStore } from '../../stores';
import { OverviewView } from '../../features/overview/OverviewView';
import { DataExplorerView } from '../../features/data-explorer/DataExplorerView';
import { FinancialDataView } from '../../features/financial-data/FinancialDataView';
import { ChartingView } from '../../features/charting/ChartingView';
import { DataScraperView } from '../../features/data-scraper/DataScraperView';
import { AnalysisDashboardView } from '../../features/analysis/AnalysisDashboardView';
import { DatasetInspectorView } from '../../features/dataset-inspector/DatasetInspectorView';
import { PortfolioBuilderView } from '../../features/portfolio/PortfolioBuilderView';
import { ReportingView } from '../../features/reporting/ReportingView';
import { SettingsView } from '../../features/settings/SettingsView';
import './MainContent.css';

export const MainContent: FC = () => {
  const activeView = useUIStore((s) => s.activeView);
  const viewportMode = useThemeStore((s) => s.viewportMode);

  const renderView = () => {
    switch (activeView) {
      case 'overview':
        return <OverviewView />;
      case 'data-explorer':
        return <DataExplorerView />;
      case 'financial-data':
        return <FinancialDataView />;
      case 'charting':
        return <ChartingView />;
      case 'data-scraper':
        return <DataScraperView />;
      case 'analysis-dashboard':
        return <AnalysisDashboardView />;
      case 'dataset-inspector':
        return <DatasetInspectorView />;
      case 'portfolio-builder':
        return <PortfolioBuilderView />;
      case 'reporting':
        return <ReportingView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <main className={`main main--viewport-${viewportMode}`}>
      {renderView()}
    </main>
  );
};
