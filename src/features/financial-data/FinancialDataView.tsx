/* ============================================================
   FINANCIAL DATA VIEW
   ============================================================
   Browse, search and inspect stored financial databases.
   Left: stock catalog. Right: detail view with sub-tabs.
   When an API source is active → shows the API explorer instead.
   ============================================================ */

import { type FC, useEffect } from 'react';
import { Panel } from '../../components';
import { useStockDataStore, useDataSourceStore, useAVDatasetStore } from '../../stores';
import { DataSourcePanel } from './components/DataSourcePanel';
import { StockCatalog } from './components/StockCatalog';
import { StockHeader } from './components/StockHeader';
import { StockSubTabs } from './components/StockSubTabs';
import { StockTabContent } from './components/StockTabContent';
import { AlphaVantageExplorer } from './components/AlphaVantageExplorer';
import { AVDatasetBrowser } from './components/AVDatasetBrowser';
import './FinancialDataView.css';

export const FinancialDataView: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const catalogLoading = useStockDataStore((s) => s.catalogLoading);
  const loadCatalog = useStockDataStore((s) => s.loadCatalog);
  const catalog = useStockDataStore((s) => s.catalog);

  // ── Active data source determines which UI to show ────
  const activeSource = useDataSourceStore((s) =>
    s.sources.find((src) => src.id === s.activeSourceId) ?? null,
  );
  const isApiSource = activeSource?.origin === 'api';

  // ── Saved AV dataset browsing ─────────────────────────
  const activeDatasetId = useAVDatasetStore((s) => s.activeDatasetId);
  const isBrowsingDataset = activeDatasetId !== null;

  useEffect(() => {
    if (catalog.length === 0 && !catalogLoading) {
      loadCatalog();
    }
  }, [catalog.length, catalogLoading, loadCatalog]);

  return (
    <div className="view-grid view-grid--financial-data">
      {/* ── Data Sources ──────────────────────────────── */}
      <Panel
        title="Data Sources"
        className="view-grid__sources"
        collapsible
        maximizable={false}
      >
        <DataSourcePanel />
      </Panel>

      {/* ── Content switches based on active source ─── */}
      {isBrowsingDataset ? (
        /* ── Saved Dataset: Browser ───────────────── */
        <div className="view-grid__catalog view-grid__preview av-explorer-fullspan">
          <AVDatasetBrowser />
        </div>
      ) : isApiSource ? (
        /* ── API Source: Alpha Vantage Explorer ────── */
        <div className="view-grid__catalog view-grid__preview av-explorer-fullspan">
          <AlphaVantageExplorer />
        </div>
      ) : (
        <>
          {/* ── Uploaded: Catalog + Detail ─────────── */}
          <Panel
            title="Data Catalog"
            subtitle={`${catalog.length} stocks`}
            className="view-grid__catalog"
            collapsible
            maximizable={false}
          >
            <StockCatalog />
          </Panel>

          <div className="view-grid__preview findata-detail">
            {selectedSymbol ? (
              <>
                <StockHeader />
                <StockSubTabs />
                <div className="findata-detail__content">
                  <StockTabContent />
                </div>
              </>
            ) : (
              <div className="findata-detail__empty">
                <span className="findata-detail__empty-icon">◆</span>
                <p>Select a stock from the catalog to view its data.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
