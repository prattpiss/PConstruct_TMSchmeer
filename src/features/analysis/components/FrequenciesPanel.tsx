/* ============================================================
   FREQUENCIES PANEL
   ============================================================
   Renders frequency tables, histograms, and summary statistics
   for selected variables. SPSS-style output.
   ============================================================ */

import { type FC, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts';
import type { FrequencyResult } from '../engine/frequenciesEngine';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) < 0.001 && v !== 0)) return v.toExponential(digits - 1);
  return v.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
};

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

interface Props {
  results: FrequencyResult[];
}

export const FrequenciesPanel: FC<Props> = ({ results }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = results[activeIdx];

  if (!active) return null;

  return (
    <div className="freq-panel">
      {/* Variable tabs */}
      {results.length > 1 && (
        <div className="desc-var-strip">
          <div className="desc-var-strip__pills">
            {results.map((r, i) => (
              <button
                key={r.columnId}
                onClick={() => setActiveIdx(i)}
                className={`desc-var-strip__pill ${i === activeIdx ? 'desc-var-strip__pill--active' : ''}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Statistics summary */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">Statistics — {active.label}</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table">
            <tbody>
              <tr><td style={{ fontWeight: 600, textAlign: 'left', width: 140 }}>N Valid <InfoTip text={STAT_INFO.count} /></td><td>{active.validN}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>N Missing <InfoTip text={STAT_INFO.missing} /></td><td>{active.missing}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>Mean <InfoTip text={STAT_INFO.mean} /></td><td>{fmt(active.mean)}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>Median <InfoTip text={STAT_INFO.median} /></td><td>{fmt(active.median)}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>Mode <InfoTip text={STAT_INFO.mode} /></td><td>{fmt(active.mode)}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>Std. Deviation <InfoTip text={STAT_INFO.std} /></td><td>{fmt(active.std)}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>Minimum</td><td>{fmt(active.min)}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>Maximum</td><td>{fmt(active.max)}</td></tr>
              <tr><td style={{ fontWeight: 600, textAlign: 'left' }}>Distinct Values <InfoTip text={STAT_INFO.distinctValues} /></td><td>{active.distinctValues}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Frequency Table */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">
          {active.isBinned ? 'Frequency Distribution (binned)' : 'Frequency Table'} — {active.label}
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Value</th>
                <th>Frequency <InfoTip text={STAT_INFO.frequency} /></th>
                <th>Percent <InfoTip text={STAT_INFO.percent} /></th>
                <th>Valid Percent <InfoTip text={STAT_INFO.validPercent} /></th>
                <th>Cumulative % <InfoTip text={STAT_INFO.cumulativePercent} /></th>
              </tr>
            </thead>
            <tbody>
              {active.table.slice(0, 50).map((row, i) => (
                <tr key={i}>
                  <td style={{ textAlign: 'left', fontFamily: 'var(--font-mono)', fontSize: 'var(--font-size-xs)' }}>
                    {row.value}
                  </td>
                  <td>{row.frequency}</td>
                  <td>{row.percent.toFixed(1)}</td>
                  <td>{row.validPercent.toFixed(1)}</td>
                  <td>{row.cumulativePercent.toFixed(1)}</td>
                </tr>
              ))}
              {active.table.length > 50 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                    ({active.table.length - 50} more rows not shown)
                  </td>
                </tr>
              )}
              {/* Total row */}
              <tr style={{ fontWeight: 700, borderTop: '2px solid var(--color-border)' }}>
                <td style={{ textAlign: 'left' }}>Total</td>
                <td>{active.totalN}</td>
                <td>100.0</td>
                <td>100.0</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)', marginTop: 'var(--space-md)' }}>
        {/* Histogram */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Histogram — {active.label} <InfoTip text={STAT_INFO.histogram} /></div>
          <div className="analysis__chart-body">
            <FrequencyHistogram result={active} colorIdx={activeIdx} />
          </div>
        </div>

        {/* Percentile Table */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Percentiles — {active.label}</div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
            <table className="dist-table">
              <thead>
                <tr>
                  <th>Percentile</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>5</td><td>{fmt(active.percentiles.p5)}</td></tr>
                <tr><td>10</td><td>{fmt(active.percentiles.p10)}</td></tr>
                <tr><td>25 (Q1)</td><td>{fmt(active.percentiles.p25)}</td></tr>
                <tr><td style={{ fontWeight: 700, color: 'var(--color-accent)' }}>50 (Median)</td><td style={{ fontWeight: 700 }}>{fmt(active.percentiles.p50)}</td></tr>
                <tr><td>75 (Q3)</td><td>{fmt(active.percentiles.p75)}</td></tr>
                <tr><td>90</td><td>{fmt(active.percentiles.p90)}</td></tr>
                <tr><td>95</td><td>{fmt(active.percentiles.p95)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Histogram Chart ─────────────────────────────────────────

const FrequencyHistogram: FC<{ result: FrequencyResult; colorIdx: number }> = ({ result, colorIdx }) => {
  if (result.histogram.length === 0) return <div className="analysis__empty">No data</div>;

  const color = COLORS[colorIdx % COLORS.length];
  const data = result.histogram.map((b) => ({
    name: `${fmt(b.x0, 2)}–${fmt(b.x1, 2)}`,
    count: b.count,
  }));

  return (
    <BarChart width={400} height={220} data={data} margin={{ top: 8, right: 16, bottom: 24, left: 36 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
      <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'var(--color-text-muted)' }} angle={-45} textAnchor="end" height={56} />
      <YAxis tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }} />
      <Tooltip
        contentStyle={{ background: 'var(--color-bg-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--font-size-xs)' }}
        formatter={(val?: number) => [val ?? 0, 'Count']}
      />
      <Bar dataKey="count" radius={[2, 2, 0, 0]}>
        {data.map((_, i) => <Cell key={i} fill={color} fillOpacity={0.75} />)}
      </Bar>
    </BarChart>
  );
};
