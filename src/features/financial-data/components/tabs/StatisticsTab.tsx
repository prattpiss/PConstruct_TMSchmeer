/* ============================================================
   STATISTICS TAB — Key statistics grouped by category
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockStatistics, StatsTimeseries } from '../../../../domain/stockData.types';
import {
  ValuationTimeseriesChart, ProfitabilityRadar,
  FinancialSnapshotDonut, ShareStatsBar, DividendChart,
} from '../../charts';

function isTimeseries(item: { value?: string; timeseries?: unknown }): item is StatsTimeseries {
  return 'timeseries' in item;
}

export const StatisticsTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);

  if (!selectedSymbol) return null;
  const stats = cache[selectedSymbol]?.statistics as StockStatistics | null | undefined;

  if (!stats) {
    return <div className="tab-empty">No statistics data available.</div>;
  }

  // Pre-extract sections for chart components
  const valuationTS = stats.sections.valuation_timeseries;
  const profitSec = stats.sections.profitability;
  const mgmtSec = stats.sections.management_effectiveness;
  const incomeSec = stats.sections.income_statement;
  const balanceSec = stats.sections.balance_sheet;
  const cashFlowSec = stats.sections.cash_flow_statement;
  const shareSec = stats.sections.share_statistics;
  const dividendSec = stats.sections.dividends_splits;

  return (
    <div className="statistics-tab">
      {/* ── Visual Charts Section ─────────────────────── */}
      <div className="stats-charts-grid">
        {valuationTS && valuationTS.category === 'timeseries' && (
          <ValuationTimeseriesChart section={valuationTS} />
        )}
        <ProfitabilityRadar profitability={profitSec} effectiveness={mgmtSec} />
        <FinancialSnapshotDonut
          incomeSection={incomeSec}
          balanceSection={balanceSec}
          cashFlowSection={cashFlowSec}
        />
        {shareSec && <ShareStatsBar section={shareSec} />}
        {dividendSec && <DividendChart section={dividendSec} />}
      </div>

      {/* ── Data Tables ───────────────────────────────── */}
      {Object.entries(stats.sections).map(([key, section]) => (
        <div key={key} className="stats-section">
          <h3 className="stats-section__title">{section.name}</h3>

          {/* Timeseries table */}
          {section.category === 'timeseries' ? (
            <TimeseriesTable data={section.data as Record<string, StatsTimeseries>} />
          ) : (
            <div className="kv-grid">
              {Object.values(section.data).map((item) => {
                if (isTimeseries(item)) {
                  return (
                    <div key={item.label} className="kv-grid__row">
                      <span className="kv-grid__label">{item.label}</span>
                      <span className="kv-grid__value mono">{item.timeseries.current ?? '—'}</span>
                    </div>
                  );
                }
                return (
                  <div key={item.label} className="kv-grid__row">
                    <span className="kv-grid__label">{item.label}</span>
                    <span className="kv-grid__value mono">{item.value}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

/** Render a valuation timeseries as a proper table */
const TimeseriesTable: FC<{ data: Record<string, StatsTimeseries> }> = ({ data }) => {
  const entries = Object.values(data);
  if (entries.length === 0) return null;

  // Get period columns from the first entry
  const periods = Object.keys(entries[0].timeseries);

  return (
    <div className="stats-ts-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Metric</th>
            {periods.map((p) => (
              <th key={p} className="text-right">{p === 'current' ? 'Current' : p}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((item) => (
            <tr key={item.label}>
              <td>{item.label}</td>
              {periods.map((p) => (
                <td key={p} className="text-right mono">
                  {item.timeseries[p] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
