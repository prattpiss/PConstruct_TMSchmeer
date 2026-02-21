/* ============================================================
   ANALYSIS TAB — Earnings/Revenue estimates, EPS trend, growth
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockAnalysis, AnalysisSections } from '../../../../domain/stockData.types';
import { EpsTrendChart, GrowthChart, RecommendationChart } from '../../charts';

/** Normalize wrapped vs flat analysis JSON */
function extractSections(raw: StockAnalysis): AnalysisSections | null {
  if ('data' in raw && Array.isArray(raw.data) && raw.data[0]?.sections) {
    return raw.data[0].sections;
  }
  if ('sections' in raw && raw.sections) {
    return raw.sections;
  }
  return null;
}

export const AnalysisTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);

  if (!selectedSymbol) return null;
  const raw = cache[selectedSymbol]?.analysis;

  if (!raw || typeof raw !== 'object') {
    return <div className="tab-empty">No analysis data available.</div>;
  }

  const sections = extractSections(raw as StockAnalysis);

  if (!sections) {
    return <div className="tab-empty">No analysis data available.</div>;
  }

  return (
    <div className="analysis-tab">
      {/* ── Visual Charts ────────────────────────── */}
      <div className="analysis-charts">
        {sections.eps_trend && <EpsTrendChart epsTrend={sections.eps_trend} />}
        {sections.growth_estimates && <GrowthChart growthEstimates={sections.growth_estimates} />}
        {sections.recommendation_trend && <RecommendationChart recommendations={sections.recommendation_trend} />}
      </div>

      {/* Earnings Estimate */}
      <MatrixSection title="Earnings Estimate" data={sections.earnings_estimate} />
      {/* Revenue Estimate */}
      <MatrixSection title="Revenue Estimate" data={sections.revenue_estimate} />
      {/* Earnings History */}
      <MatrixSection title="Earnings History" data={sections.earnings_history} />
      {/* EPS Trend */}
      <MatrixSection title="EPS Trend" data={sections.eps_trend} />
      {/* EPS Revisions */}
      <MatrixSection title="EPS Revisions" data={sections.eps_revisions} />

      {/* Growth Estimates */}
      {sections.growth_estimates && (
        <div className="analysis-section">
          <h3 className="analysis-section__title">Growth Estimates</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Period</th>
                <th className="text-right">Company</th>
                <th className="text-right">S&P 500</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(sections.growth_estimates).map(([period, vals]) => (
                <tr key={period}>
                  <td>{formatPeriodKey(period)}</td>
                  <td className="text-right mono">{vals.company}%</td>
                  <td className="text-right mono">{vals.sp500}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/** Render a metric × period matrix table */
const MatrixSection: FC<{
  title: string;
  data: Record<string, Record<string, number | null>> | undefined;
}> = ({ title, data }) => {
  if (!data) return null;

  const metrics = Object.keys(data);
  if (metrics.length === 0) return null;

  // Periods from first metric
  const periods = Object.keys(data[metrics[0]]);

  return (
    <div className="analysis-section">
      <h3 className="analysis-section__title">{title}</h3>
      <div className="analysis-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Metric</th>
              {periods.map((p) => (
                <th key={p} className="text-right">{p}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.map((metric) => (
              <tr key={metric}>
                <td>{formatMetricKey(metric)}</td>
                {periods.map((p) => {
                  const val = data[metric][p];
                  return (
                    <td key={p} className="text-right mono">
                      {val !== null && val !== undefined ? formatNumber(val) : '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

function formatMetricKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatPeriodKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatNumber(n: number): string {
  if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
