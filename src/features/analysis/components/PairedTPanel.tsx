/* ============================================================
   PAIRED-SAMPLES T-TEST PANEL
   ============================================================
   SPSS-style output: Paired Samples Statistics +
   Paired Samples Correlations + Paired Samples Test.
   ============================================================ */

import { type FC } from 'react';
import type { PairedTSummary } from '../engine/pairedTTestEngine';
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
  result: PairedTSummary;
}

export const PairedTPanel: FC<Props> = ({ result }) => {
  const { confidenceLevel, results } = result;
  const ciPct = Math.round(confidenceLevel * 100);

  if (results.length === 0) {
    return <div className="analysis__empty"><p>Need at least 2 variables (paired in order).</p></div>;
  }

  return (
    <div className="ttest-panel">
      {results.map((pair, idx) => (
        <div key={idx} style={{ marginBottom: 'var(--space-lg)' }}>
          {/* ── Paired Samples Statistics ── */}
          <div className="analysis__chart-container">
            <div className="analysis__chart-title">Paired Samples Statistics</div>
            <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
              <table className="dist-table dist-table--spss">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Pair</th>
                    <th style={{ textAlign: 'left' }}>Variable</th>
                    <th>Mean</th>
                    <th>N</th>
                    <th>Std. Deviation</th>
                    <th>Std. Error Mean</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td rowSpan={2} style={{ textAlign: 'left', fontWeight: 600 }}>Pair {idx + 1}</td>
                    <td style={{ textAlign: 'left' }}>{pair.descriptives[0].label}</td>
                    <td>{fmt(pair.descriptives[0].mean)}</td>
                    <td>{pair.descriptives[0].n}</td>
                    <td>{fmt(pair.descriptives[0].std)}</td>
                    <td>{fmt(pair.descriptives[0].sem)}</td>
                  </tr>
                  <tr>
                    <td style={{ textAlign: 'left' }}>{pair.descriptives[1].label}</td>
                    <td>{fmt(pair.descriptives[1].mean)}</td>
                    <td>{pair.descriptives[1].n}</td>
                    <td>{fmt(pair.descriptives[1].std)}</td>
                    <td>{fmt(pair.descriptives[1].sem)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Paired Samples Correlations ── */}
          <div className="analysis__chart-container" style={{ marginTop: 'var(--space-sm)' }}>
            <div className="analysis__chart-title">Paired Samples Correlations</div>
            <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
              <table className="dist-table dist-table--spss">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}></th>
                    <th>N</th>
                    <th>Correlation</th>
                    <th>Sig.</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ textAlign: 'left', fontWeight: 600 }}>{pair.pairLabel}</td>
                    <td>{pair.descriptives[0].n}</td>
                    <td>{fmt(pair.correlation.r, 3)}</td>
                    <td className={pair.correlation.pValue < 0.05 ? 'ttest-sig' : ''}>{fmtP(pair.correlation.pValue)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Paired Samples Test ── */}
          <div className="analysis__chart-container" style={{ marginTop: 'var(--space-sm)' }}>
            <div className="analysis__chart-title">
              Paired Samples Test
              <InfoTip title="Paired Samples Test" text={STAT_INFO.pairedTGuide} />
            </div>
            <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
              <table className="dist-table dist-table--spss">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}></th>
                    <th>Mean</th>
                    <th>Std. Dev.</th>
                    <th>S.E. Mean</th>
                    <th colSpan={2}>{ciPct}% CI of the Difference</th>
                    <th>t</th>
                    <th>df</th>
                    <th>Sig. (2-tailed)</th>
                    <th>Cohen&apos;s d</th>
                  </tr>
                  <tr>
                    <th></th>
                    <th></th>
                    <th></th>
                    <th></th>
                    <th>Lower</th>
                    <th>Upper</th>
                    <th></th>
                    <th></th>
                    <th></th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ textAlign: 'left', fontWeight: 600 }}>{pair.pairLabel}</td>
                    <td>{fmt(pair.test.meanDiff)}</td>
                    <td>{fmt(pair.test.stdDiff)}</td>
                    <td>{fmt(pair.test.semDiff)}</td>
                    <td>{fmt(pair.test.ciLower)}</td>
                    <td>{fmt(pair.test.ciUpper)}</td>
                    <td>{fmt(pair.test.t, 3)}</td>
                    <td>{pair.test.df}</td>
                    <td className={pair.test.significant ? 'ttest-sig' : ''}>{fmtP(pair.test.pValue)}</td>
                    <td>{fmt(pair.test.cohensD, 3)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Significance annotation */}
              {pair.test.significant && (
                <div className="ttest-sig-note">
                  ★ The mean difference is significant at the {(1 - confidenceLevel).toFixed(2)} level.
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
