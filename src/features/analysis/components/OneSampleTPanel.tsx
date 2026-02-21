/* ============================================================
   ONE-SAMPLE T-TEST PANEL
   ============================================================
   SPSS-style output: Descriptive Statistics table +
   One-Sample Test table with CI for mean difference.
   ============================================================ */

import { type FC } from 'react';
import type { OneSampleTSummary } from '../engine/tTestEngine';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) < 0.001 && v !== 0)) return v.toExponential(digits - 1);
  return v.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
};

const fmtP = (p: number): string => {
  if (isNaN(p)) return '—';
  if (p < 0.001) return '<.001';
  return p.toFixed(3);
};

interface Props {
  result: OneSampleTSummary;
}

export const OneSampleTPanel: FC<Props> = ({ result }) => {
  const { testValue, confidenceLevel, results } = result;
  const ciPct = Math.round(confidenceLevel * 100);

  if (results.length === 0) {
    return <div className="analysis__empty"><p>No variables to analyze.</p></div>;
  }

  return (
    <div className="ttest-panel">
      {/* ── One-Sample Statistics ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">One-Sample Statistics</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Variable</th>
                <th>N</th>
                <th>Mean</th>
                <th>Std. Deviation</th>
                <th>Std. Error Mean</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.variableId}>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>{r.variable}</td>
                  <td>{r.n}</td>
                  <td>{fmt(r.mean)}</td>
                  <td>{fmt(r.std)}</td>
                  <td>{fmt(r.sem)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── One-Sample Test ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">
          One-Sample Test
          <span style={{ fontWeight: 400, fontSize: 'var(--font-size-xs)', marginLeft: 'var(--space-sm)', color: 'var(--color-text-muted)' }}>
            Test Value = {testValue}
          </span>
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th>t <InfoTip title="t-Statistic" text={STAT_INFO.tStatistic} /></th>
                <th>df</th>
                <th>Sig. (2-tailed) <InfoTip title="Significance (p-value)" text={STAT_INFO.pValue} /></th>
                <th>Mean Difference</th>
                <th colSpan={2}>{ciPct}% CI of the Difference</th>
              </tr>
              <tr>
                <th style={{ textAlign: 'left' }}>Variable</th>
                <th></th>
                <th></th>
                <th></th>
                <th></th>
                <th>Lower</th>
                <th>Upper</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.variableId}>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>{r.variable}</td>
                  <td style={{ fontWeight: 700 }}>{fmt(r.t, 3)}</td>
                  <td>{r.df}</td>
                  <td style={{
                    fontWeight: 700,
                    color: r.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-text-muted)',
                  }}>
                    {fmtP(r.pValue)}
                    {r.pValue < 0.01 ? ' **' : r.pValue < 0.05 ? ' *' : ''}
                  </td>
                  <td>{fmt(r.meanDifference)}</td>
                  <td>{fmt(r.ciLower)}</td>
                  <td>{fmt(r.ciUpper)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Effect Sizes ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Effect Sizes</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Variable</th>
                <th>Cohen's d <InfoTip title="Cohen's d" text={STAT_INFO.cohensD} /></th>
                <th>Interpretation</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const interp = r.cohensD >= 0.8 ? 'Large' : r.cohensD >= 0.5 ? 'Medium' : r.cohensD >= 0.2 ? 'Small' : 'Negligible';
                return (
                  <tr key={r.variableId}>
                    <td style={{ textAlign: 'left', fontWeight: 600 }}>{r.variable}</td>
                    <td style={{ fontWeight: 700 }}>{fmt(r.cohensD, 3)}</td>
                    <td style={{ color: r.cohensD >= 0.5 ? 'var(--color-warning)' : 'var(--color-text-muted)' }}>{interp}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
