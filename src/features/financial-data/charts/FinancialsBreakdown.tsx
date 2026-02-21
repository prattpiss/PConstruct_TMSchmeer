/* ============================================================
   FINANCIALS BREAKDOWN CHARTS
   ============================================================
   Interactive donut/pie charts showing composition of
   Balance Sheet, Income Statement, and Cash Flow items.
   Drillable: click a segment to expand into children.
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  Tooltip, Legend,
} from 'recharts';
import type { FinancialRow, FinancialStatement } from '../../../domain/stockData.types';
import {
  getChartColors, getSemanticColors, tooltipStyle,
  formatAxisValue, parseDisplayNumber,
} from './chartUtils';

// ── Types ────────────────────────────────────────────────────

interface Segment {
  name: string;
  value: number;       // absolute
  rawValue: number;     // signed
  children: FinancialRow[];
}

interface BreakdownDonutProps {
  statement: FinancialStatement;
  /** Which date column to visualize (default: latest non-TTM) */
  date?: string;
  /** Row labels to search for top-level segments */
  rootLabel: string;
  /** Optional title */
  title?: string;
}

// ── Helpers ──────────────────────────────────────────────────

function findRowByLabel(rows: FinancialRow[], ...candidates: string[]): FinancialRow | null {
  for (const c of candidates) {
    const lower = c.toLowerCase();
    const found = rows.find((r) => r.label.toLowerCase().includes(lower));
    if (found) return found;
  }
  return null;
}

function rowToSegments(children: FinancialRow[], date: string): Segment[] {
  return children
    .map((child) => {
      const raw = parseDisplayNumber(child.periods[date] ?? '0');
      return {
        name: child.label,
        value: Math.abs(raw),
        rawValue: raw,
        children: child.children,
      };
    })
    .filter((s) => s.value > 0);
}

/** Custom label on donut */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const renderLabel = (entry: any) => {
  const { cx, cy, midAngle, outerRadius, percent, name } = entry;
  if (percent < 0.05) return null; // skip tiny slices
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 18;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x} y={y}
      fill="var(--color-text-secondary, #a3a3a3)"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontSize={10}
    >
      {name.length > 22 ? name.slice(0, 20) + '…' : name}
    </text>
  );
};

// ── Component ────────────────────────────────────────────────

export const BreakdownDonut: FC<BreakdownDonutProps> = ({
  statement, date, rootLabel, title,
}) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  // Resolve target date
  const targetDate = useMemo(() => {
    if (date) return date;
    const dates = statement.dates.filter((d) => d !== 'TTM');
    return dates[0] ?? '';
  }, [statement, date]);

  // Find root row
  const rootRow = useMemo(
    () => findRowByLabel(statement.rows_flat, rootLabel),
    [statement, rootLabel],
  );

  // Build initial segments from root children
  const initialSegments = useMemo(() => {
    if (!rootRow || rootRow.children.length === 0) return [];
    return rowToSegments(rootRow.children, targetDate);
  }, [rootRow, targetDate]);

  // Drill state: null = top level, otherwise drilled segment
  const [drillStack, setDrillStack] = useState<Segment[]>([]);
  const [prevSegments, setPrevSegments] = useState(initialSegments);

  // Reset drill when statement/date changes (React-recommended pattern)
  if (prevSegments !== initialSegments) {
    setPrevSegments(initialSegments);
    setDrillStack([]);
  }

  const currentSegments = initialSegments;

  // Active data = drilled or top-level
  const activeSegments = useMemo(() => {
    if (drillStack.length === 0) return currentSegments;
    const top = drillStack[drillStack.length - 1];
    return rowToSegments(top.children, targetDate);
  }, [drillStack, currentSegments, targetDate]);

  const drillInto = useCallback((seg: Segment) => {
    if (seg.children.length > 0) {
      setDrillStack((prev) => [...prev, seg]);
    }
  }, []);

  const drillBack = useCallback(() => {
    setDrillStack((prev) => prev.slice(0, -1));
  }, []);

  if (!rootRow || activeSegments.length === 0) return null;

  const total = activeSegments.reduce((sum, s) => sum + s.value, 0);
  const breadcrumb = drillStack.length > 0
    ? drillStack.map((s) => s.name).join(' › ')
    : rootRow.label;

  return (
    <div className="chart-container chart-container--breakdown">
      <div className="breakdown-header">
        <h4 className="chart-title">{title ?? rootRow.label} — {targetDate}</h4>
        {drillStack.length > 0 && (
          <button className="breakdown-back" onClick={drillBack}>
            ← Back
          </button>
        )}
      </div>
      {drillStack.length > 0 && (
        <span className="breakdown-breadcrumb">{breadcrumb}</span>
      )}
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={activeSegments}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={95}
            paddingAngle={2}
            label={renderLabel}
            labelLine={false}
            onClick={(_: unknown, idx: number) => drillInto(activeSegments[idx])}
            style={{ cursor: 'pointer' }}
            isAnimationActive={false}
          >
            {activeSegments.map((seg, i) => (
              <Cell
                key={seg.name}
                fill={seg.rawValue < 0 ? semantic.negative : colors[i % colors.length]}
                stroke={semantic.bgSurface}
                strokeWidth={1}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(val) => formatAxisValue(Number(val))}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Legend
            wrapperStyle={{ fontSize: 10, color: semantic.textMuted }}
            formatter={(value: string) =>
              value.length > 28 ? value.slice(0, 26) + '…' : value
            }
          />
          {/* Center label */}
          <text
            x="50%" y="48%"
            textAnchor="middle"
            dominantBaseline="central"
            fill={semantic.text}
            fontSize={14}
            fontWeight={600}
            fontFamily="var(--font-mono, monospace)"
          >
            {formatAxisValue(total)}
          </text>
          <text
            x="50%" y="56%"
            textAnchor="middle"
            dominantBaseline="central"
            fill={semantic.textMuted}
            fontSize={9}
          >
            Total
          </text>
        </PieChart>
      </ResponsiveContainer>
      {activeSegments.some((s) => s.children.length > 0) && (
        <p className="breakdown-hint">Click a segment to drill down</p>
      )}
    </div>
  );
};

// ── Pre-configured Breakdowns ────────────────────────────────

interface StatementBreakdownProps {
  statement: FinancialStatement;
  date?: string;
}

/** Balance Sheet: Total Assets breakdown */
export const AssetsBreakdown: FC<StatementBreakdownProps> = (props) => (
  <BreakdownDonut {...props} rootLabel="total assets" title="Assets Composition" />
);

/** Balance Sheet: Total Liabilities breakdown */
export const LiabilitiesBreakdown: FC<StatementBreakdownProps> = (props) => (
  <BreakdownDonut {...props} rootLabel="total liabilities" title="Liabilities Composition" />
);

/** Cash Flow: Operating / Investing / Financing breakdown */
export const CashFlowBreakdown: FC<{ statement: FinancialStatement; date?: string }> = ({
  statement, date,
}) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  const targetDate = useMemo(() => {
    if (date) return date;
    const dates = statement.dates.filter((d) => d !== 'TTM');
    return dates[0] ?? '';
  }, [statement, date]);

  const data = useMemo(() => {
    const search = [
      { labels: ['operating cash flow'], name: 'Operating' },
      { labels: ['investing cash flow'], name: 'Investing' },
      { labels: ['financing cash flow'], name: 'Financing' },
    ];
    return search
      .map(({ labels, name }) => {
        const row = findRowByLabel(statement.rows_flat, ...labels);
        if (!row) return null;
        const raw = parseDisplayNumber(row.periods[targetDate] ?? '0');
        return { name, value: Math.abs(raw), rawValue: raw };
      })
      .filter(Boolean) as Array<{ name: string; value: number; rawValue: number }>;
  }, [statement, targetDate]);

  if (data.length === 0) return null;

  return (
    <div className="chart-container chart-container--breakdown">
      <h4 className="chart-title">Cash Flow Composition — {targetDate}</h4>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={45}
            outerRadius={80}
            paddingAngle={3}
            isAnimationActive={false}
          >
            {data.map((d, i) => (
              <Cell
                key={d.name}
                fill={d.rawValue < 0 ? semantic.negative : colors[i % colors.length]}
                stroke={semantic.bgSurface}
                strokeWidth={1}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(val, name) => {
              const item = data.find((d) => d.name === String(name));
              const sign = item && item.rawValue < 0 ? '-' : '';
              return `${sign}${formatAxisValue(Number(val))}`;
            }}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, color: semantic.textMuted }}
            formatter={(value: string) => {
              const item = data.find((d) => d.name === value);
              const sign = item && item.rawValue < 0 ? '▼ ' : '▲ ';
              return sign + value;
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

/** Income Statement: Revenue → Costs → Margins bar composition */
export const IncomeComposition: FC<StatementBreakdownProps> = ({ statement, date }) => {
  const colors = getChartColors();
  const semantic = getSemanticColors();
  const tt = tooltipStyle();

  const targetDate = useMemo(() => {
    if (date) return date;
    const dates = statement.dates.filter((d) => d !== 'TTM');
    return dates[0] ?? '';
  }, [statement, date]);

  const data = useMemo(() => {
    const items = [
      { labels: ['cost of revenue', 'cost of goods'], name: 'Cost of Revenue' },
      { labels: ['gross profit'], name: 'Gross Profit' },
      { labels: ['operating expense', 'operating expenses'], name: 'Operating Exp.' },
      { labels: ['operating income'], name: 'Operating Income' },
      { labels: ['tax provision'], name: 'Tax' },
      { labels: ['net income common'], name: 'Net Income' },
    ];
    return items
      .map(({ labels, name }) => {
        const row = findRowByLabel(statement.rows_flat, ...labels);
        if (!row) return null;
        const raw = parseDisplayNumber(row.periods[targetDate] ?? '0');
        return { name, value: Math.abs(raw), rawValue: raw };
      })
      .filter(Boolean) as Array<{ name: string; value: number; rawValue: number }>;
  }, [statement, targetDate]);

  if (data.length === 0) return null;

  return (
    <div className="chart-container chart-container--breakdown">
      <h4 className="chart-title">Income Composition — {targetDate}</h4>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={45}
            outerRadius={80}
            paddingAngle={2}
            isAnimationActive={false}
          >
            {data.map((d, i) => (
              <Cell
                key={d.name}
                fill={d.rawValue < 0 ? semantic.negative : colors[i % colors.length]}
                stroke={semantic.bgSurface}
                strokeWidth={1}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(val) => formatAxisValue(Number(val))}
            contentStyle={tt.contentStyle}
            itemStyle={tt.itemStyle}
            labelStyle={tt.labelStyle}
          />
          <Legend wrapperStyle={{ fontSize: 10, color: semantic.textMuted }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};
