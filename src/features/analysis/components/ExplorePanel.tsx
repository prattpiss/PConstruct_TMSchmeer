/* ============================================================
   EXPLORE PANEL
   ============================================================
   SPSS Explore output: expanded descriptives, normality tests,
   extreme values, boxplot, histogram.
   ============================================================ */

import { type FC, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  ScatterChart, Scatter, ReferenceArea, ReferenceLine,
} from 'recharts';
import type { ExploreResult } from '../engine/exploreEngine';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) < 0.001 && v !== 0)) return v.toExponential(digits - 1);
  return v.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
};

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

interface Props {
  results: ExploreResult[];
}

export const ExplorePanel: FC<Props> = ({ results }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = results[activeIdx];

  if (!active) return null;

  const d = active.descriptives;
  const color = COLORS[activeIdx % COLORS.length];

  return (
    <div className="explore-panel">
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

      {/* ── Descriptives Table (SPSS-style) ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">Descriptives — {active.label}</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--explore">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th>Statistic</th>
                <th>Std. Error</th>
              </tr>
            </thead>
            <tbody>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Mean <InfoTip text={STAT_INFO.mean} /></td><td>{fmt(d.mean)}</td><td>{fmt(d.std / Math.sqrt(active.validN))}</td></tr>
              <tr className="explore-indent"><td style={{ textAlign: 'left', paddingLeft: 24 }}>95% CI Lower Bound <InfoTip text={STAT_INFO.meanCI} /></td><td>{fmt(d.meanCILower)}</td><td></td></tr>
              <tr className="explore-indent"><td style={{ textAlign: 'left', paddingLeft: 24 }}>95% CI Upper Bound</td><td>{fmt(d.meanCIUpper)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>5% Trimmed Mean <InfoTip text={STAT_INFO.trimmedMean5} /></td><td>{fmt(d.trimmedMean5)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Median</td><td>{fmt(d.median)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Variance</td><td>{fmt(d.variance)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Std. Deviation</td><td>{fmt(d.std)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Minimum</td><td>{fmt(d.min)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Maximum</td><td>{fmt(d.max)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Range</td><td>{fmt(d.range)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Interquartile Range</td><td>{fmt(d.iqr)}</td><td></td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Skewness <InfoTip text={STAT_INFO.skewness} /></td><td>{fmt(d.skewness)}</td><td>{fmt(d.skewnessSE)}</td></tr>
              <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Kurtosis <InfoTip text={STAT_INFO.kurtosis} /></td><td>{fmt(d.kurtosis)}</td><td>{fmt(d.kurtosisSE)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Normality Tests ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Tests of Normality — {active.label}</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Test</th>
                <th>Statistic</th>
                <th>df</th>
                <th>Sig.</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {active.normalityTests.map((test) => (
                <tr key={test.name}>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>{test.name}</td>
                  <td>{fmt(test.statistic)}</td>
                  <td>{test.df}</td>
                  <td style={{ color: test.rejectNormality ? 'var(--color-negative)' : 'var(--color-positive)' }}>
                    {fmtP(test.pValue)}
                  </td>
                  <td>
                    <span className={`explore-normality-badge ${test.rejectNormality ? 'explore-normality-badge--reject' : 'explore-normality-badge--accept'}`}>
                      {isNaN(test.pValue) ? 'N/A' : test.rejectNormality ? 'Non-normal' : 'Normal'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="explore-normality-note">
            H₀: Data follows a normal distribution. Reject at α = 0.05 if Sig. &lt; 0.05.
          </div>
        </div>
      </div>

      {/* ── Charts ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)', marginTop: 'var(--space-md)' }}>
        {/* Histogram with normal curve overlay indicator */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Histogram — {active.label} <InfoTip text={STAT_INFO.histogram} /></div>
          <div className="analysis__chart-body">
            <ExploreHistogram result={active} color={color} />
          </div>
        </div>

        {/* Boxplot */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Boxplot — {active.label} <InfoTip text={STAT_INFO.boxplot} /></div>
          <div className="analysis__chart-body">
            <ExploreBoxplot result={active} color={color} />
          </div>
        </div>
      </div>

      {/* ── Extreme Values ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)', marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">5 Lowest Values <InfoTip text={STAT_INFO.extremeValues} /></div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
            <table className="dist-table">
              <thead><tr><th>Case</th><th>Value</th></tr></thead>
              <tbody>
                {active.extremes.lowest.map((e) => (
                  <tr key={e.caseNumber}><td>{e.caseNumber}</td><td>{fmt(e.value)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">5 Highest Values</div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
            <table className="dist-table">
              <thead><tr><th>Case</th><th>Value</th></tr></thead>
              <tbody>
                {active.extremes.highest.map((e) => (
                  <tr key={e.caseNumber}><td>{e.caseNumber}</td><td>{fmt(e.value)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Percentile table */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Percentiles</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table">
            <thead>
              <tr>
                <th>5</th><th>10</th><th>25</th>
                <th style={{ fontWeight: 700, color: 'var(--color-accent)' }}>50</th>
                <th>75</th><th>90</th><th>95</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{fmt(active.percentiles.p5)}</td>
                <td>{fmt(active.percentiles.p10)}</td>
                <td>{fmt(active.percentiles.p25)}</td>
                <td style={{ fontWeight: 700 }}>{fmt(active.percentiles.p50)}</td>
                <td>{fmt(active.percentiles.p75)}</td>
                <td>{fmt(active.percentiles.p90)}</td>
                <td>{fmt(active.percentiles.p95)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-variable comparison */}
      {results.length > 1 && (
        <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
          <div className="analysis__chart-title">Summary Comparison</div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
            <table className="dist-table dist-table--spss">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Variable</th>
                  <th>N</th>
                  <th>Mean</th>
                  <th>Std.Dev</th>
                  <th>Min</th>
                  <th>Max</th>
                  <th>Skewness</th>
                  <th>Kurtosis</th>
                  <th>Normality</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => {
                  const jb = r.normalityTests.find((t) => t.name === 'Jarque-Bera');
                  return (
                    <tr
                      key={r.columnId}
                      className={r.columnId === active.columnId ? 'dist-table__row--active' : ''}
                      onClick={() => setActiveIdx(results.indexOf(r))}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ textAlign: 'left', fontWeight: 600 }}>{r.label}</td>
                      <td>{r.validN}</td>
                      <td>{fmt(r.descriptives.mean)}</td>
                      <td>{fmt(r.descriptives.std)}</td>
                      <td>{fmt(r.descriptives.min)}</td>
                      <td>{fmt(r.descriptives.max)}</td>
                      <td>{fmt(r.descriptives.skewness)}</td>
                      <td>{fmt(r.descriptives.kurtosis)}</td>
                      <td>
                        <span className={`explore-normality-badge ${jb?.rejectNormality ? 'explore-normality-badge--reject' : 'explore-normality-badge--accept'}`}>
                          {jb ? (jb.rejectNormality ? 'Non-normal' : 'Normal') : '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Helpers ──────────────────────────────────────────────────

const fmtP = (p: number): string => {
  if (isNaN(p)) return '—';
  if (p < 0.001) return '<.001';
  return p.toFixed(3);
};

// ── Histogram ───────────────────────────────────────────────

const ExploreHistogram: FC<{ result: ExploreResult; color: string }> = ({ result, color }) => {
  if (result.histogram.length === 0) return <div className="analysis__empty">No data</div>;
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

// ── Boxplot ─────────────────────────────────────────────────

const ExploreBoxplot: FC<{ result: ExploreResult; color: string }> = ({ result, color }) => {
  const bp = result.boxplot;
  const padding = bp.iqr * 0.5 || (Math.abs(bp.max - bp.min) * 0.1) || 1;
  const domainMin = Math.min(bp.whiskerLow, ...bp.outliers, bp.min) - padding;
  const domainMax = Math.max(bp.whiskerHigh, ...bp.outliers, bp.max) + padding;
  const outlierData = bp.outliers.map((v) => ({ x: 1, y: v }));

  return (
    <ScatterChart width={400} height={220} margin={{ top: 16, right: 16, bottom: 16, left: 48 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
      <XAxis type="number" dataKey="x" domain={[0, 2]} tick={false} axisLine={false} hide />
      <YAxis type="number" dataKey="y" domain={[domainMin, domainMax]}
        tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
        label={{ value: result.label, angle: -90, position: 'insideLeft', fontSize: 10, fill: 'var(--color-text-muted)' }}
      />
      <ReferenceArea x1={0.6} x2={1.4} y1={bp.q1} y2={bp.q3} fill={color} fillOpacity={0.2} stroke={color} strokeOpacity={0.8} />
      <ReferenceLine y={bp.median} stroke={color} strokeWidth={2} segment={[{ x: 0.6, y: bp.median }, { x: 1.4, y: bp.median }]} />
      <ReferenceLine y={bp.whiskerLow} stroke={color} strokeWidth={1} strokeDasharray="4 2" segment={[{ x: 0.8, y: bp.whiskerLow }, { x: 1.2, y: bp.whiskerLow }]} />
      <ReferenceLine y={bp.whiskerHigh} stroke={color} strokeWidth={1} strokeDasharray="4 2" segment={[{ x: 0.8, y: bp.whiskerHigh }, { x: 1.2, y: bp.whiskerHigh }]} />
      {outlierData.length > 0 && <Scatter data={outlierData} fill="#ef4444" fillOpacity={0.7} shape="circle" legendType="none" />}
      <Tooltip
        contentStyle={{ background: 'var(--color-bg-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--font-size-xs)' }}
        formatter={(val?: number) => [fmt(val ?? 0), 'Value']}
      />
    </ScatterChart>
  );
};
