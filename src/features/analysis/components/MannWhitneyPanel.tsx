/* ============================================================
   MANN-WHITNEY U PANEL
   ============================================================
   SPSS-style output: Rank table + Test Statistics table.
   ============================================================ */

import { type FC } from 'react';
import type { MannWhitneyResult } from '../engine/mannWhitneyEngine';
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
  result: MannWhitneyResult;
}

export const MannWhitneyPanel: FC<Props> = ({ result }) => {
  const { variable, groupVariable, group1, group2, u, w, z, pValue, effectR, significant } = result;

  if (isNaN(group1.meanRank) || isNaN(group2.meanRank)) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data. Each group requires at least 1 valid case.</p>
      </div>
    );
  }

  const totalN = group1.n + group2.n;

  return (
    <div className="ttest-panel">
      {/* ── Ranks ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">Ranks</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>{variable}</th>
                <th style={{ textAlign: 'left' }}>{groupVariable}</th>
                <th>N</th>
                <th>Mean Rank</th>
                <th>Sum of Ranks</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td rowSpan={3} style={{ textAlign: 'left', fontWeight: 600 }}>{variable}</td>
                <td style={{ textAlign: 'left' }}>{group1.group}</td>
                <td>{group1.n}</td>
                <td>{fmt(group1.meanRank, 2)}</td>
                <td>{fmt(group1.sumRanks, 1)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left' }}>{group2.group}</td>
                <td>{group2.n}</td>
                <td>{fmt(group2.meanRank, 2)}</td>
                <td>{fmt(group2.sumRanks, 1)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Total</td>
                <td>{totalN}</td>
                <td></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Test Statistics ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">
          Test Statistics
          <InfoTip title="Mann-Whitney U Test" text={STAT_INFO.mannWhitneyGuide} />
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th>{variable}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Mann-Whitney U</td>
                <td>{fmt(u, 1)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Wilcoxon W</td>
                <td>{fmt(w, 1)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Z</td>
                <td>{fmt(z, 3)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Asymp. Sig. (2-tailed)</td>
                <td className={significant ? 'ttest-sig' : ''}>{fmtP(pValue)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Effect Size (r)</td>
                <td>{fmt(effectR, 3)}</td>
              </tr>
            </tbody>
          </table>

          {significant && (
            <div className="ttest-sig-note">
              ★ Significant at the 0.05 level — the two group distributions differ.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
