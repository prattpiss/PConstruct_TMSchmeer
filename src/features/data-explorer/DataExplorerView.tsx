/* ============================================================
   DATA EXPLORER VIEW
   ============================================================
   Primary interface for viewing, importing, and managing
   time series data. Spreadsheet-like navigation.
   ============================================================ */

import { type FC, useCallback } from 'react';
import { Panel } from '../../components';
import { useDataStore } from '../../stores';
import { generateMockDataSet } from './mockDataAdapter';
import { DataGrid } from './DataGrid';
import './DataExplorerView.css';

export const DataExplorerView: FC = () => {
  const dataSets = useDataStore((s) => s.dataSets);
  const activeDataSetId = useDataStore((s) => s.activeDataSetId);
  const loadDataSet = useDataStore((s) => s.loadDataSet);
  const setActiveDataSet = useDataStore((s) => s.setActiveDataSet);

  const activeDs = activeDataSetId ? dataSets[activeDataSetId] : null;

  const handleLoadMock = useCallback(() => {
    const ds = generateMockDataSet();
    loadDataSet(ds);
    setActiveDataSet(ds.id);
  }, [loadDataSet, setActiveDataSet]);

  // Compute quick stats for the active dataset
  const quickStats = activeDs ? computeQuickStats(activeDs) : null;

  // Selected column metadata (first column as default for now)
  const selectedColMeta = activeDs
    ? activeDs.series[0]?.schema.columns[0] ?? null
    : null;

  return (
    <div className="view-grid view-grid--data-explorer">
      <Panel
        title="Data Grid"
        subtitle={activeDs ? `${activeDs.name} — ${activeDs.series.length} series` : 'No data'}
        headerActions={[
          { icon: '⟳', label: 'Refresh', onClick: handleLoadMock },
          { icon: '+', label: 'Load Mock Data', onClick: handleLoadMock },
        ]}
        className="view-grid__main"
        scrollable
        empty={!activeDs}
        emptyMessage="Click + to load mock data, or drag & drop CSV/Excel."
      >
        {activeDs && <DataGrid dataSet={activeDs} />}
      </Panel>

      <Panel
        title="Variable Metadata"
        subtitle="First-class citizens"
        className="view-grid__sidebar"
        empty={!selectedColMeta}
        emptyMessage="Load data and select a column to view metadata."
      >
        {selectedColMeta && (
          <div className="metadata-list">
            <MetadataRow label="Column" value={selectedColMeta.label} />
            <MetadataRow label="Scale" value={selectedColMeta.scaleLevel} />
            <MetadataRow label="Type" value={selectedColMeta.dataType} />
            <MetadataRow label="Decimals" value={String(selectedColMeta.decimals ?? '—')} />
            <MetadataRow label="Currency" value={selectedColMeta.currency ?? '—'} />
            <MetadataRow label="Unit" value={selectedColMeta.unit ?? '—'} />
          </div>
        )}
      </Panel>

      <Panel
        title="Quick Statistics"
        className="view-grid__bottom"
        empty={!quickStats}
        emptyMessage="Load data to see descriptive statistics."
      >
        {quickStats && (
          <div className="quick-stats">
            {quickStats.map((stat) => (
              <div key={stat.label} className="quick-stats__item">
                <span className="quick-stats__label">{stat.label}</span>
                <span className="quick-stats__value mono">{stat.value}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
};

// ── Helper Components ───────────────────────────────────────

const MetadataRow: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="metadata-row">
    <span className="metadata-row__label">{label}</span>
    <span className="metadata-row__value">{value}</span>
  </div>
);

// ── Quick Stats Calculator ──────────────────────────────────

import type { DataSet } from '../../domain';

function computeQuickStats(ds: DataSet): Array<{ label: string; value: string }> {
  const firstSeries = ds.series[0];
  if (!firstSeries || firstSeries.data.length === 0) return [];

  const priceCol = firstSeries.schema.columns.find((c) => c.dataType === 'price');
  if (!priceCol) return [];

  const values = firstSeries.data
    .map((dp) => dp.values[priceCol.id])
    .filter((v): v is number => v !== null && v !== undefined);

  if (values.length === 0) return [];

  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const last = values[n - 1];
  const first = values[0];
  const totalReturn = ((last - first) / first) * 100;

  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (n - 1);
  const stdDev = Math.sqrt(variance);

  return [
    { label: `${priceCol.label} — Observations`, value: String(n) },
    { label: 'Mean', value: mean.toFixed(2) },
    { label: 'Std Dev', value: stdDev.toFixed(2) },
    { label: 'Min', value: min.toFixed(2) },
    { label: 'Max', value: max.toFixed(2) },
    { label: 'Last', value: last.toFixed(2) },
    { label: 'Total Return', value: `${totalReturn.toFixed(2)}%` },
  ];
}
