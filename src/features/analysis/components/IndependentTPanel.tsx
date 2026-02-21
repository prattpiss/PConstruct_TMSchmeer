/* ============================================================
   INDEPENDENT SAMPLES T-TEST PANEL
   ============================================================
   SPSS-style output: Group Statistics table + Levene's Test +
   Independent Samples Test table (Equal & Unequal variances).
   ============================================================ */

import { type FC } from 'react';
import type { IndependentTResult } from '../engine/independentTTestEngine';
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
  result: IndependentTResult;
}

export const IndependentTPanel: FC<Props> = ({ result }) => {
  const { variable, groupVariable, group1, group2, levene, equalVar, unequalVar, cohensD } = result;

  if (isNaN(group1.mean) || isNaN(group2.mean)) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data. Each group requires at least 2 valid cases.</p>
      </div>
    );
  }

  return (
    <div className="ttest-panel">
      {/* ── Group Statistics ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">Group Statistics</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>{groupVariable}</th>
                <th>N</th>
                <th>Mean</th>
                <th>Std. Deviation</th>
                <th>Std. Error Mean</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>{group1.group}</td>
                <td>{group1.n}</td>
                <td>{fmt(group1.mean)}</td>
                <td>{fmt(group1.std)}</td>
                <td>{fmt(group1.sem)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>{group2.group}</td>
                <td>{group2.n}</td>
                <td>{fmt(group2.mean)}</td>
                <td>{fmt(group2.std)}</td>
                <td>{fmt(group2.sem)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Independent Samples Test ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">
          Independent Samples Test
          <span style={{ fontWeight: 400, fontSize: 'var(--font-size-xs)', marginLeft: 'var(--space-sm)', color: 'var(--color-text-muted)' }}>
            {variable}
          </span>
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th colSpan={2}>
                  Levene's Test <InfoTip title="Levene's Test" text={STAT_INFO.leveneTest} />
                </th>
                <th colSpan={5}>t-test for Equality of Means</th>
                <th colSpan={2}>95% CI of Difference</th>
              </tr>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th>F</th>
                <th>Sig.</th>
                <th>t</th>
                <th>df</th>
                <th>Sig. (2-tailed)</th>
                <th>Mean Diff.</th>
                <th>SE Diff.</th>
                <th>Lower</th>
                <th>Upper</th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1: Equal variances assumed */}
              <tr style={{ background: levene.equalVariances ? 'var(--color-bg-highlight, rgba(59,130,246,0.05))' : undefined }}>
                <td style={{ textAlign: 'left', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  Equal var. assumed
                  {levene.equalVariances && <span style={{ marginLeft: 4, color: 'var(--color-action)' }}>✓</span>}
                </td>
                <td>{fmt(levene.f, 3)}</td>
                <td style={{ color: levene.pValue < 0.05 ? 'var(--color-negative)' : 'var(--color-text-muted)' }}>
                  {fmtP(levene.pValue)}
                </td>
                <td style={{ fontWeight: 700 }}>{fmt(equalVar.t, 3)}</td>
                <td>{equalVar.df}</td>
                <td style={{
                  fontWeight: 700,
                  color: equalVar.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-text-muted)',
                }}>
                  {fmtP(equalVar.pValue)}
                  {equalVar.pValue < 0.01 ? ' **' : equalVar.pValue < 0.05 ? ' *' : ''}
                </td>
                <td>{fmt(equalVar.meanDifference)}</td>
                <td>{fmt(equalVar.seDifference)}</td>
                <td>{fmt(equalVar.ciLower)}</td>
                <td>{fmt(equalVar.ciUpper)}</td>
              </tr>
              {/* Row 2: Equal variances NOT assumed (Welch) */}
              <tr style={{ background: !levene.equalVariances ? 'var(--color-bg-highlight, rgba(59,130,246,0.05))' : undefined }}>
                <td style={{ textAlign: 'left', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  Equal var. not assumed
                  {!levene.equalVariances && <span style={{ marginLeft: 4, color: 'var(--color-action)' }}>✓</span>}
                </td>
                <td></td>
                <td></td>
                <td style={{ fontWeight: 700 }}>{fmt(unequalVar.t, 3)}</td>
                <td>{fmt(unequalVar.df, 1)}</td>
                <td style={{
                  fontWeight: 700,
                  color: unequalVar.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-text-muted)',
                }}>
                  {fmtP(unequalVar.pValue)}
                  {unequalVar.pValue < 0.01 ? ' **' : unequalVar.pValue < 0.05 ? ' *' : ''}
                </td>
                <td>{fmt(unequalVar.meanDifference)}</td>
                <td>{fmt(unequalVar.seDifference)}</td>
                <td>{fmt(unequalVar.ciLower)}</td>
                <td>{fmt(unequalVar.ciUpper)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Effect Size ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Effect Size</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Measure</th>
                <th>Value</th>
                <th>Interpretation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>
                  Cohen's d <InfoTip title="Cohen's d" text={STAT_INFO.cohensD} />
                </td>
                <td style={{ fontWeight: 700 }}>{fmt(cohensD, 3)}</td>
                <td style={{ color: cohensD >= 0.5 ? 'var(--color-warning)' : 'var(--color-text-muted)' }}>
                  {cohensD >= 0.8 ? 'Large' : cohensD >= 0.5 ? 'Medium' : cohensD >= 0.2 ? 'Small' : 'Negligible'}
                </td>
              </tr>
            </tbody>
          </table>
          <div className="regression-note" style={{ marginTop: 'var(--space-xs)' }}>
            {levene.equalVariances
              ? 'Levene\'s test: Equal variances assumed (p > .05). Pooled t-test recommended.'
              : 'Levene\'s test: Equal variances NOT assumed (p ≤ .05). Welch\'s t-test recommended (highlighted).'}
          </div>
        </div>
      </div>
    </div>
  );
};
