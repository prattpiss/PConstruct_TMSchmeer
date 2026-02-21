/* ============================================================
   STATISTICS CHARTS
   ============================================================
   Visualizations for the Statistics tab:
   - Valuation timeseries line chart
   - Financial metrics gauge/bar comparisons
   - Share statistics overview bars
   ============================================================ */

import { type FC, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  ResponsiveContainer, CartesianGrid, Legend, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts';
import type { StatsSection, StatsTimeseries } from '../../../domain/stockData.types';
import {
  getChartColors, getSemanticColors, tooltipStyle,
  formatAxisValue, parseDisplayNumber,
} from './chartUtils';

// ── Valuation Timeseries Multi-Metric Bar Chart ──────────────

interface ValuationTimeseriesChartProps {
  section: StatsSection;
}

export const ValuationTimeseriesChart: FC<ValuationTimeseriesChartProps> = ({ section }) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  const { data, metrics } = useMemo(() => {
    const entries = Object.values(section.data) as StatsTimeseries[];
    if (entries.length === 0) return { data: [], metrics: [] };

    // Pick a few key metrics to visualize
    const keyMetrics = entries.filter((e) =>
      /trailing.*p.e|forward.*p.e|peg.*ratio|price.*sales|price.*book/i.test(e.label),
    );
    const metricsToShow = keyMetrics.length > 0 ? keyMetrics.slice(0, 5) : entries.slice(0, 5);

    // Get period columns from first entry
    const periods = Object.keys(metricsToShow[0].timeseries).filter((p) => p !== 'current');

    // Build data: one entry per period
    const data = periods.map((period) => {
      const row: Record<string, string | number> = {
        period: period.replace(/_/g, '/'),
      };
      metricsToShow.forEach((m) => {
        row[m.label] = parseDisplayNumber(m.timeseries[period] ?? '0');
      });
      return row;
    }).reverse(); // oldest first

    return {
      data,
      metrics: metricsToShow.map((m) => m.label),
    };
  }, [section]);

  if (data.length === 0) return null;

  return (
    <div className="chart-container chart-container--valuation-ts">
      <h4 className="chart-title">Valuation Measures Over Time</h4>
      <ResponsiveContainer width="100%" height={240}>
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
          {metrics.map((m, i) => (
            <Bar
              key={m}
              dataKey={m}
              fill={colors[i % colors.length]}
              radius={[2, 2, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

// ── Profitability & Effectiveness Radar ──────────────────────

interface ProfitabilityRadarProps {
  profitability: StatsSection | undefined;
  effectiveness: StatsSection | undefined;
}

export const ProfitabilityRadar: FC<ProfitabilityRadarProps> = ({
  profitability, effectiveness,
}) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  const data = useMemo(() => {
    const items: Array<{ metric: string; value: number }> = [];

    const addSection = (sec: StatsSection | undefined) => {
      if (!sec) return;
      Object.values(sec.data).forEach((item) => {
        if ('value' in item && item.value) {
          const val = parseFloat(item.value.replace(/%/g, '').replace(/,/g, ''));
          if (!isNaN(val)) {
            items.push({
              metric: item.label.replace(/\s*\(ttm\)/i, '').replace(/\s*\(mrq\)/i, ''),
              value: val,
            });
          }
        }
      });
    };

    addSection(profitability);
    addSection(effectiveness);
    return items;
  }, [profitability, effectiveness]);

  if (data.length < 3) return null;

  return (
    <div className="chart-container chart-container--radar">
      <h4 className="chart-title">Profitability & Effectiveness</h4>
      <ResponsiveContainer width="100%" height={260}>
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke={semantic.border + '80'} />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fill: semantic.textMuted, fontSize: 9 }}
          />
          <PolarRadiusAxis
            tick={{ fill: semantic.textMuted, fontSize: 9 }}
            axisLine={false}
          />
          <Tooltip
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
            formatter={(val) => `${Number(val).toFixed(2)}%`}
          />
          <Radar
            name="Value"
            dataKey="value"
            stroke={colors[0]}
            fill={colors[0]}
            fillOpacity={0.25}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

// ── Financial Snapshot Donut ─────────────────────────────────

interface FinancialSnapshotProps {
  incomeSection: StatsSection | undefined;
  balanceSection: StatsSection | undefined;
  cashFlowSection: StatsSection | undefined;
}

export const FinancialSnapshotDonut: FC<FinancialSnapshotProps> = ({
  incomeSection, balanceSection, cashFlowSection,
}) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  const data = useMemo(() => {
    const items: Array<{ name: string; value: number; rawValue: number }> = [];

    const extractItems = (sec: StatsSection | undefined) => {
      if (!sec) return;
      Object.values(sec.data).forEach((item) => {
        if ('value' in item && item.value && item.value !== '--') {
          const parsed = parseDisplayNumber(item.value);
          if (parsed !== 0) {
            items.push({
              name: item.label
                .replace(/\s*\(ttm\)/i, '')
                .replace(/\s*\(mrq\)/i, '')
                .replace(/\s*\d+$/g, ''),
              value: Math.abs(parsed),
              rawValue: parsed,
            });
          }
        }
      });
    };

    extractItems(incomeSection);
    extractItems(balanceSection);
    extractItems(cashFlowSection);

    // Sort by absolute value, take top 8
    return items.sort((a, b) => b.value - a.value).slice(0, 8);
  }, [incomeSection, balanceSection, cashFlowSection]);

  if (data.length === 0) return null;

  return (
    <div className="chart-container chart-container--snapshot">
      <h4 className="chart-title">Key Financial Metrics</h4>
      <ResponsiveContainer width="100%" height={Math.max(180, data.length * 30)}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '40'} horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={formatAxisValue}
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
            width={130}
          />
          <Tooltip
            formatter={(val) => formatAxisValue(Number(val))}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Bar dataKey="value" radius={[0, 3, 3, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell
                key={d.name}
                fill={d.rawValue < 0 ? semantic.negative : colors[i % colors.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

// ── Share Statistics Horizontal Bars ─────────────────────────

interface ShareStatsBarProps {
  section: StatsSection;
}

export const ShareStatsBar: FC<ShareStatsBarProps> = ({ section }) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  const data = useMemo(() => {
    return Object.values(section.data)
      .filter((item) => 'value' in item && item.value && item.value !== '--')
      .map((item) => {
        const val = 'value' in item ? item.value : '';
        return {
          name: item.label
            .replace(/\s*\d+$/g, '')
            .replace(/\s*\(mrq\)/i, '')
            .replace(/\s*\(ttm\)/i, ''),
          value: parseDisplayNumber(val ?? '0'),
          display: val,
        };
      })
      .filter((d) => d.value > 0)
      .slice(0, 8);
  }, [section]);

  if (data.length === 0) return null;

  return (
    <div className="chart-container chart-container--share-stats">
      <h4 className="chart-title">{section.name}</h4>
      <ResponsiveContainer width="100%" height={Math.max(160, data.length * 32)}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '40'} horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={formatAxisValue}
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
            width={120}
          />
          <Tooltip
            formatter={(val) => formatAxisValue(Number(val))}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Bar dataKey="value" radius={[0, 3, 3, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

// ── Dividends & Splits Bar Chart ────────────────────────────

interface DividendChartProps {
  section: StatsSection;
}

export const DividendChart: FC<DividendChartProps> = ({ section }) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  const data = useMemo(() => {
    return Object.values(section.data)
      .filter((item) => 'value' in item && item.value && item.value !== '--')
      .map((item) => {
        const val = 'value' in item ? item.value : '';
        const num = parseFloat((val ?? '0').replace(/%/g, '').replace(/,/g, ''));
        return {
          name: item.label.replace(/\s*\d+$/g, ''),
          value: isNaN(num) ? 0 : Math.abs(num),
          display: val ?? '',
        };
      })
      .filter((d) => d.value > 0)
      .slice(0, 8);
  }, [section]);

  if (data.length < 2) return null;

  return (
    <div className="chart-container chart-container--dividend">
      <h4 className="chart-title">{section.name}</h4>
      <ResponsiveContainer width="100%" height={Math.max(140, data.length * 28)}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '40'} horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
            width={150}
          />
          <Tooltip
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Bar dataKey="value" radius={[0, 3, 3, 0]} isAnimationActive={false}>
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
