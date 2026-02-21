/* ============================================================
   ANALYSIS CHARTS
   ============================================================
   1. EPS Trend — grouped bar chart
   2. Recommendation Trend — stacked bar
   3. Growth Estimates — horizontal bar (company vs S&P 500)
   ============================================================ */

import { type FC, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend, ReferenceLine,
} from 'recharts';
import type { AnalysisMatrix, GrowthEstimate } from '../../../domain/stockData.types';
import { getSemanticColors, getChartColors, tooltipStyle } from './chartUtils';

/* ── EPS Trend Chart ─────────────────────────────────────── */

interface EpsTrendChartProps {
  epsTrend: AnalysisMatrix;
}

export const EpsTrendChart: FC<EpsTrendChartProps> = ({ epsTrend }) => {
  const data = useMemo(() => {
    const metrics = Object.keys(epsTrend);
    if (metrics.length === 0) return [];
    const periods = Object.keys(epsTrend[metrics[0]]);

    return periods.map((period) => {
      const entry: Record<string, string | number | null> = { period };
      for (const metric of metrics) {
        entry[metric] = epsTrend[metric][period];
      }
      return entry;
    });
  }, [epsTrend]);

  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  if (data.length === 0) return null;
  const metrics = Object.keys(epsTrend);

  return (
    <div className="chart-container chart-container--eps">
      <h4 className="chart-title">EPS Trend</h4>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '60'} />
          <XAxis
            dataKey="period"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            tick={{ fill: semantic.textMuted, fontSize: 11 }}
            axisLine={{ stroke: semantic.border }}
            width={45}
          />
          <Tooltip
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Legend wrapperStyle={{ fontSize: 10, color: semantic.textMuted }} />
          <ReferenceLine y={0} stroke={semantic.border} />
          {metrics.map((metric, i) => (
            <Bar
              key={metric}
              dataKey={metric}
              name={metric.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              fill={colors[i % colors.length]}
              radius={[2, 2, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ── Growth Estimates Chart ──────────────────────────────── */

interface GrowthChartProps {
  growthEstimates: Record<string, GrowthEstimate>;
}

export const GrowthChart: FC<GrowthChartProps> = ({ growthEstimates }) => {
  const data = useMemo(() =>
    Object.entries(growthEstimates).map(([period, vals]) => ({
      period: period.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      company: vals.company,
      sp500: vals.sp500,
    })),
  [growthEstimates]);

  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  if (data.length === 0) return null;

  return (
    <div className="chart-container chart-container--growth">
      <h4 className="chart-title">Growth Estimates</h4>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '60'} />
          <XAxis
            dataKey="period"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fill: semantic.textMuted, fontSize: 11 }}
            axisLine={{ stroke: semantic.border }}
            width={50}
          />
          <Tooltip
            formatter={(val) => `${val}%`}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: semantic.textMuted }} />
          <ReferenceLine y={0} stroke={semantic.border} />
          <Bar dataKey="company" name="Company" fill={colors[0]} radius={[2, 2, 0, 0]} />
          <Bar dataKey="sp500" name="S&P 500" fill={colors[2]} radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ── Recommendation Trend ────────────────────────────────── */

interface RecommendationChartProps {
  recommendations: Record<string, unknown>;
}

export const RecommendationChart: FC<RecommendationChartProps> = ({ recommendations }) => {
  const data = useMemo(() => {
    const entries = Object.entries(recommendations);
    if (entries.length === 0) return [];

    // recommendation_trend: { period: { strong_buy, buy, hold, sell, strong_sell } }
    return entries.map(([period, vals]) => {
      const v = vals as Record<string, number>;
      return {
        period: period.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        strongBuy: v.strong_buy ?? 0,
        buy: v.buy ?? 0,
        hold: v.hold ?? 0,
        sell: v.sell ?? 0,
        strongSell: v.strong_sell ?? 0,
      };
    });
  }, [recommendations]);

  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  if (data.length === 0) return null;

  const COLORS = {
    strongBuy: '#16a34a',
    buy: '#4ade80',
    hold: '#fbbf24',
    sell: '#f87171',
    strongSell: '#dc2626',
  };

  return (
    <div className="chart-container chart-container--recommendation">
      <h4 className="chart-title">Analyst Recommendations</h4>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '60'} />
          <XAxis
            dataKey="period"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            tick={{ fill: semantic.textMuted, fontSize: 11 }}
            axisLine={{ stroke: semantic.border }}
            width={30}
          />
          <Tooltip
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Legend wrapperStyle={{ fontSize: 10, color: semantic.textMuted }} />
          <Bar dataKey="strongBuy" name="Strong Buy" stackId="rec" fill={COLORS.strongBuy} />
          <Bar dataKey="buy" name="Buy" stackId="rec" fill={COLORS.buy} />
          <Bar dataKey="hold" name="Hold" stackId="rec" fill={COLORS.hold} />
          <Bar dataKey="sell" name="Sell" stackId="rec" fill={COLORS.sell} />
          <Bar dataKey="strongSell" name="Strong Sell" stackId="rec" fill={COLORS.strongSell} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
