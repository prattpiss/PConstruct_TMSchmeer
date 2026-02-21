/* ============================================================
   REVENUE / PROFIT BAR CHART
   ============================================================
   Grouped bar chart showing Revenue vs Net Income over years.
   Extracted from the Income Statement rows.
   ============================================================ */

import { type FC, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend, Cell, ReferenceLine,
} from 'recharts';
import type { FinancialStatement } from '../../../domain/stockData.types';
import { getSemanticColors, getChartColors, formatAxisValue, parseDisplayNumber, tooltipStyle } from './chartUtils';

interface RevenueChartProps {
  statement: FinancialStatement;
}

/** Find a row by partial label match (case-insensitive) */
function findRow(statement: FinancialStatement, ...candidates: string[]) {
  const rows = statement.rows_flat;
  for (const candidate of candidates) {
    const lower = candidate.toLowerCase();
    const found = rows.find((r) => r.label.toLowerCase().includes(lower));
    if (found) return found;
  }
  return null;
}

export const RevenueChart: FC<RevenueChartProps> = ({ statement }) => {
  const data = useMemo(() => {
    const revenueRow = findRow(statement, 'total revenue', 'revenue');
    const netIncomeRow = findRow(statement, 'net income', 'net profit');
    const opIncomeRow = findRow(statement, 'operating income', 'operating profit');

    if (!revenueRow) return [];

    // dates = ["TTM", "12/31/2024", ...] — skip TTM
    const dates = statement.dates.filter((d) => d !== 'TTM');

    return dates.map((date) => ({
      date: date.length > 6 ? date.slice(0, date.lastIndexOf('/')) : date,
      revenue: parseDisplayNumber(revenueRow.periods[date] ?? '0'),
      netIncome: netIncomeRow ? parseDisplayNumber(netIncomeRow.periods[date] ?? '0') : 0,
      opIncome: opIncomeRow ? parseDisplayNumber(opIncomeRow.periods[date] ?? '0') : 0,
    })).reverse(); // oldest first
  }, [statement]);

  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  if (data.length === 0) return null;

  return (
    <div className="chart-container chart-container--revenue">
      <h4 className="chart-title">Revenue vs. Net Income</h4>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '60'} />
          <XAxis
            dataKey="date"
            tick={{ fill: semantic.textMuted, fontSize: 11 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            tickFormatter={formatAxisValue}
            tick={{ fill: semantic.textMuted, fontSize: 11 }}
            axisLine={{ stroke: semantic.border }}
            width={55}
          />
          <Tooltip
            formatter={(val) => formatAxisValue(Number(val))}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: semantic.textMuted }}
          />
          <ReferenceLine y={0} stroke={semantic.border} />
          <Bar dataKey="revenue" name="Revenue" fill={colors[0]} radius={[2, 2, 0, 0]} />
          <Bar dataKey="netIncome" name="Net Income" radius={[2, 2, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.netIncome >= 0 ? semantic.positive : semantic.negative} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ============================================================
   WATERFALL CHART — Income Statement Breakdown
   ============================================================ */

interface WaterfallChartProps {
  statement: FinancialStatement;
  /** Which date column to visualize (default: latest non-TTM) */
  date?: string;
}

interface WaterfallItem {
  name: string;
  value: number;
  cumulative: number;
  isTotal: boolean;
}

export const WaterfallChart: FC<WaterfallChartProps> = ({ statement, date }) => {
  const { items, targetDate } = useMemo(() => {
    const dates = statement.dates.filter((d) => d !== 'TTM');
    const targetDate = date ?? dates[0] ?? '';
    if (!targetDate) return { items: [], targetDate: '' };

    // Find key rows for waterfall
    const rowLabels = [
      { search: ['total revenue', 'revenue'], label: 'Revenue', isTotal: false },
      { search: ['cost of revenue', 'cost of goods'], label: 'Cost of Revenue', isTotal: false },
      { search: ['gross profit'], label: 'Gross Profit', isTotal: true },
      { search: ['operating expense', 'operating expenses'], label: 'Op. Expenses', isTotal: false },
      { search: ['operating income'], label: 'Op. Income', isTotal: true },
      { search: ['net income'], label: 'Net Income', isTotal: true },
    ];

    const items: WaterfallItem[] = [];
    let cumulative = 0;

    for (const { search, label, isTotal } of rowLabels) {
      const row = findRow(statement, ...search);
      if (!row) continue;
      const value = parseDisplayNumber(row.periods[targetDate] ?? '0');
      if (isTotal) {
        cumulative = value;
        items.push({ name: label, value, cumulative: value, isTotal: true });
      } else {
        items.push({ name: label, value, cumulative, isTotal: false });
        cumulative += value;
      }
    }

    return { items, targetDate };
  }, [statement, date]);

  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  if (items.length === 0) return null;

  // Build stacked bar data for waterfall effect
  const waterfallData = items.map((item) => {
    if (item.isTotal) {
      return {
        name: item.name,
        base: 0,
        value: item.value,
        fill: item.value >= 0 ? semantic.accent : semantic.negative,
      };
    }
    const base = item.value >= 0 ? item.cumulative : item.cumulative + item.value;
    return {
      name: item.name,
      base: Math.min(base, base + item.value),
      value: Math.abs(item.value),
      fill: item.value >= 0 ? semantic.positive : semantic.negative,
    };
  });

  return (
    <div className="chart-container chart-container--waterfall">
      <h4 className="chart-title">Income Waterfall — {targetDate}</h4>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={waterfallData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={semantic.border + '60'} />
          <XAxis
            dataKey="name"
            tick={{ fill: semantic.textMuted, fontSize: 10 }}
            axisLine={{ stroke: semantic.border }}
          />
          <YAxis
            tickFormatter={formatAxisValue}
            tick={{ fill: semantic.textMuted, fontSize: 11 }}
            axisLine={{ stroke: semantic.border }}
            width={55}
          />
          <Tooltip
            formatter={(val) => formatAxisValue(Number(val))}
            contentStyle={tt.contentStyle}
            labelStyle={tt.labelStyle}
          />
          <ReferenceLine y={0} stroke={semantic.border} />
          {/* Invisible base */}
          <Bar dataKey="base" stackId="waterfall" fill="transparent" />
          {/* Visible value */}
          <Bar dataKey="value" stackId="waterfall" radius={[2, 2, 0, 0]}>
            {waterfallData.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
