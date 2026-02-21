/* ============================================================
   DESCRIPTIVE STATS PANEL
   ============================================================
   Renders summary statistics, histogram, boxplot, and
   distribution table for selected variables.
   ============================================================ */

import { type FC, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ScatterChart,
  Scatter,
  ReferenceArea,
  ReferenceLine,
} from 'recharts';
import type { DescriptiveResult, BoxplotData, HistogramBin } from '../engine/descriptiveStats';
import { InfoTip, STAT_INFO } from './InfoTip';

// ── Shared helpers ──────────────────────────────────────────

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) < 0.001 && v !== 0)) {
    return v.toExponential(digits - 1);
  }
  return v.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
};

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

// ── Props ───────────────────────────────────────────────────

interface Props {
  results: DescriptiveResult[];
  boxplotData: BoxplotData[];
}

// ── Main Panel ──────────────────────────────────────────────

export const DescriptiveStatsPanel: FC<Props> = ({ results, boxplotData }) => {
  const [activeResultIdx, setActiveResultIdx] = useState(0);
  const [varsCollapsed, setVarsCollapsed] = useState(false);
  const activeResult = results[activeResultIdx];
  const activeBoxplot = boxplotData[activeResultIdx];

  if (!activeResult) return null;

  return (
    <div className="desc-panel">
      {/* ── Variable Tabs (collapsible, compact) ────── */}
      {results.length > 1 && (
        <div className="desc-var-strip">
          <button
            className="desc-var-strip__toggle"
            onClick={() => setVarsCollapsed((v) => !v)}
            title={varsCollapsed ? 'Show variables' : 'Collapse variables'}
          >
            <span className="desc-var-strip__chevron" style={{ transform: varsCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)' }}>{'\u25BE'}</span>
            <span className="desc-var-strip__count">{results.length} Variables</span>
          </button>
          {!varsCollapsed && (
            <div className="desc-var-strip__pills">
              {results.map((r, i) => (
                <button
                  key={r.columnId}
                  onClick={() => setActiveResultIdx(i)}
                  className={`desc-var-strip__pill ${i === activeResultIdx ? 'desc-var-strip__pill--active' : ''}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Stats Cards ──────────────────── */}
      <div className="stats-card-grid">
        <StatCard label="Count" value={activeResult.count} digits={0} info={STAT_INFO.count} />
        <StatCard label="Missing" value={activeResult.missing} digits={0} sub={`${((activeResult.missing / (activeResult.count + activeResult.missing)) * 100).toFixed(1)}%`} info={STAT_INFO.missing} />
        <StatCard label="Mean" value={activeResult.mean} info={STAT_INFO.mean} />
        <StatCard label="Median" value={activeResult.median} info={STAT_INFO.median} />
        <StatCard label="Std Dev" value={activeResult.std} info={STAT_INFO.std} />
        <StatCard label="Variance" value={activeResult.variance} info={STAT_INFO.variance} />
        <StatCard label="Min" value={activeResult.min} info={STAT_INFO.min} />
        <StatCard label="Max" value={activeResult.max} info={STAT_INFO.max} />
        <StatCard label="Range" value={activeResult.range} info={STAT_INFO.range} />
        <StatCard label="Skewness" value={activeResult.skewness} info={STAT_INFO.skewness} />
        <StatCard label="Kurtosis" value={activeResult.kurtosis} info={STAT_INFO.kurtosis} />
        <StatCard label="CV" value={activeResult.cv} sub="Coeff. of Var." info={STAT_INFO.cv} />
        <StatCard label="SEM" value={activeResult.sem} sub="Std Error" info={STAT_INFO.sem} />
        <StatCard label="IQR" value={activeResult.iqr} info={STAT_INFO.iqr} />
        <StatCard label="Q1 (25%)" value={activeResult.percentiles.p25} info={STAT_INFO.q1} />
        <StatCard label="Q3 (75%)" value={activeResult.percentiles.p75} info={STAT_INFO.q3} />
      </div>

      {/* ── Charts Row ───────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)', marginTop: 'var(--space-md)' }}>
        {/* Histogram */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Distribution — {activeResult.label} <InfoTip text={STAT_INFO.histogram} /></div>
          <div className="analysis__chart-body">
            <HistogramChart bins={activeResult.histogram} color={CHART_COLORS[activeResultIdx % CHART_COLORS.length]} />
          </div>
        </div>

        {/* Boxplot */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Boxplot — {activeResult.label} <InfoTip text={STAT_INFO.boxplot} /></div>
          <div className="analysis__chart-body">
            <BoxplotChart data={activeBoxplot} color={CHART_COLORS[activeResultIdx % CHART_COLORS.length]} />
          </div>
        </div>
      </div>

      {/* ── Percentile Table ─────────────── */}
      <div style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Percentile Distribution</div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
            <table className="dist-table">
              <thead>
                <tr>
                  <th>Percentile</th>
                  <th>1%</th>
                  <th>5%</th>
                  <th>10%</th>
                  <th>25%</th>
                  <th>50%</th>
                  <th>75%</th>
                  <th>90%</th>
                  <th>95%</th>
                  <th>99%</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>{activeResult.label}</td>
                  <td>{fmt(activeResult.percentiles.p1)}</td>
                  <td>{fmt(activeResult.percentiles.p5)}</td>
                  <td>{fmt(activeResult.percentiles.p10)}</td>
                  <td>{fmt(activeResult.percentiles.p25)}</td>
                  <td style={{ fontWeight: 700, color: 'var(--color-accent)' }}>{fmt(activeResult.percentiles.p50)}</td>
                  <td>{fmt(activeResult.percentiles.p75)}</td>
                  <td>{fmt(activeResult.percentiles.p90)}</td>
                  <td>{fmt(activeResult.percentiles.p95)}</td>
                  <td>{fmt(activeResult.percentiles.p99)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Multi-Variable Comparison (SPSS Descriptives style: variables=rows, stats=columns) ────── */}
      {results.length > 1 && (
        <div style={{ marginTop: 'var(--space-md)' }}>
          <div className="analysis__chart-container">
            <div className="analysis__chart-title">Descriptive Statistics</div>
            <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
              <table className="dist-table dist-table--spss">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Variable</th>
                    <th>N</th>
                    <th>Missing</th>
                    <th>Mean</th>
                    <th>Median</th>
                    <th>Std. Dev.</th>
                    <th>Variance</th>
                    <th>Min</th>
                    <th>Max</th>
                    <th>Range</th>
                    <th>Skewness</th>
                    <th>Kurtosis</th>
                    <th>CV</th>
                    <th>SEM</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr
                      key={r.columnId}
                      className={r.columnId === activeResult.columnId ? 'dist-table__row--active' : ''}
                      onClick={() => setActiveResultIdx(results.indexOf(r))}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ textAlign: 'left', fontWeight: 600 }}>{r.label}</td>
                      <td>{fmt(r.count, 0)}</td>
                      <td>{fmt(r.missing, 0)}</td>
                      <td>{fmt(r.mean)}</td>
                      <td>{fmt(r.median)}</td>
                      <td>{fmt(r.std)}</td>
                      <td>{fmt(r.variance)}</td>
                      <td>{fmt(r.min)}</td>
                      <td>{fmt(r.max)}</td>
                      <td>{fmt(r.range)}</td>
                      <td>{fmt(r.skewness)}</td>
                      <td>{fmt(r.kurtosis)}</td>
                      <td>{fmt(r.cv)}</td>
                      <td>{fmt(r.sem)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ── StatCard ────────────────────────────────────────────────

const StatCard: FC<{ label: string; value: number; digits?: number; sub?: string; info?: string }> = ({
  label,
  value,
  digits = 4,
  sub,
  info,
}) => (
  <div className="stats-card">
    <div className="stats-card__label">
      {label}
      {info && <InfoTip text={info} placement="top" />}
    </div>
    <div className="stats-card__value">{fmt(value, digits)}</div>
    {sub && <div className="stats-card__sub">{sub}</div>}
  </div>
);

// ── Histogram Chart ─────────────────────────────────────────

const HistogramChart: FC<{ bins: HistogramBin[]; color: string }> = ({ bins, color }) => {
  if (bins.length === 0) return <div className="analysis__empty">No data</div>;

  const data = bins.map((b) => ({
    name: `${fmt(b.x0, 2)}–${fmt(b.x1, 2)}`,
    count: b.count,
    frequency: +(b.frequency * 100).toFixed(2),
  }));

  return (
    <BarChart width={420} height={240} data={data} margin={{ top: 8, right: 16, bottom: 24, left: 36 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
      <XAxis
        dataKey="name"
        tick={{ fontSize: 9, fill: 'var(--color-text-muted)' }}
        angle={-45}
        textAnchor="end"
        height={56}
      />
      <YAxis
        tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
        label={{ value: 'Count', angle: -90, position: 'insideLeft', fontSize: 10, fill: 'var(--color-text-muted)' }}
      />
      <Tooltip
        contentStyle={{
          background: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-sm)',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--color-text-primary)',
        }}
        formatter={(val?: number, name?: string) =>
          name === 'count' ? [val ?? 0, 'Count'] : [`${val ?? 0}%`, 'Frequency']
        }
      />
      <Bar dataKey="count" radius={[2, 2, 0, 0]}>
        {data.map((_, i) => (
          <Cell key={i} fill={color} fillOpacity={0.75} />
        ))}
      </Bar>
    </BarChart>
  );
};

// ── Boxplot Chart (custom with Recharts) ────────────────────

const BoxplotChart: FC<{ data: BoxplotData; color: string }> = ({ data, color }) => {
  if (!data) return <div className="analysis__empty">No data</div>;

  // We build a custom boxplot using ReferenceArea and ReferenceLine
  const padding = data.iqr * 0.5 || (Math.abs(data.max - data.min) * 0.1) || 1;
  const domainMin = Math.min(data.whiskerLow, ...data.outliers, data.min) - padding;
  const domainMax = Math.max(data.whiskerHigh, ...data.outliers, data.max) + padding;

  // Outlier scatter points
  const outlierData = data.outliers.map((v) => ({ x: 1, y: v }));

  return (
    <ScatterChart
      width={420}
      height={240}
      margin={{ top: 16, right: 16, bottom: 16, left: 48 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
      <XAxis
        type="number"
        dataKey="x"
        domain={[0, 2]}
        tick={false}
        axisLine={false}
        hide
      />
      <YAxis
        type="number"
        dataKey="y"
        domain={[domainMin, domainMax]}
        tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
        label={{ value: data.label, angle: -90, position: 'insideLeft', fontSize: 10, fill: 'var(--color-text-muted)' }}
      />

      {/* IQR box (Q1-Q3) */}
      <ReferenceArea
        x1={0.6}
        x2={1.4}
        y1={data.q1}
        y2={data.q3}
        fill={color}
        fillOpacity={0.2}
        stroke={color}
        strokeOpacity={0.8}
      />

      {/* Median line */}
      <ReferenceLine
        y={data.median}
        stroke={color}
        strokeWidth={2}
        segment={[{ x: 0.6, y: data.median }, { x: 1.4, y: data.median }]}
      />

      {/* Whisker lines */}
      <ReferenceLine
        y={data.whiskerLow}
        stroke={color}
        strokeWidth={1}
        strokeDasharray="4 2"
        segment={[{ x: 0.8, y: data.whiskerLow }, { x: 1.2, y: data.whiskerLow }]}
      />
      <ReferenceLine
        y={data.whiskerHigh}
        stroke={color}
        strokeWidth={1}
        strokeDasharray="4 2"
        segment={[{ x: 0.8, y: data.whiskerHigh }, { x: 1.2, y: data.whiskerHigh }]}
      />

      {/* Mean marker */}
      <ReferenceLine
        y={data.min}
        stroke="var(--color-text-muted)"
        strokeWidth={1}
        strokeDasharray="2 2"
      />

      {/* Outliers */}
      {outlierData.length > 0 && (
        <Scatter
          data={outlierData}
          fill="#ef4444"
          fillOpacity={0.7}
          shape="circle"
          legendType="none"
        />
      )}

      <Tooltip
        contentStyle={{
          background: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-sm)',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--color-text-primary)',
        }}
        formatter={(val?: number) => [fmt(val ?? 0), 'Value']}
      />
    </ScatterChart>
  );
};


