/* ============================================================
   KRUSKAL-WALLIS H PANEL
   ============================================================
   SPSS-style output: Ranks table + Test Statistics table.
   ============================================================ */

import { type FC } from 'react';
import type { KruskalWallisResult } from '../engine/kruskalWallisEngine';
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
  result: KruskalWallisResult;
}

export const KruskalWallisPanel: FC<Props> = ({ result }) => {
  const { variable, groupVariable, groups, totalN, h, df, pValue, etaSquaredH, significant } = result;

  if (groups.length === 0) {
    return (
      <div className="analysis__empty">
        <p>Need at least 2 groups for Kruskal-Wallis test.</p>
      </div>
    );
  }

  return (
    <div className="ttest-panel">
      {/* ── Ranks ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">Ranks</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th style={{ textAlign: 'left' }}>{groupVariable}</th>
                <th>N</th>
                <th>Mean Rank</th>
                <th>Median</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g, idx) => (
                <tr key={g.groupValue}>
                  {idx === 0 && (
                    <td rowSpan={groups.length + 1} style={{ textAlign: 'left', fontWeight: 600 }}>
                      {variable}
                    </td>
                  )}
                  <td style={{ textAlign: 'left' }}>{g.group}</td>
                  <td>{g.n}</td>
                  <td>{fmt(g.meanRank, 2)}</td>
                  <td>{fmt(g.median)}</td>
                </tr>
              ))}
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
          <span style={{ fontWeight: 400, fontSize: 'var(--font-size-xs)', marginLeft: 'var(--space-sm)', color: 'var(--color-text-muted)' }}>
            (Kruskal-Wallis H)
          </span>
          <InfoTip title="Kruskal-Wallis H Test" text={STAT_INFO.kruskalWallisGuide} />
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
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Kruskal-Wallis H</td>
                <td>{fmt(h, 3)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>df</td>
                <td>{df}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Asymp. Sig.</td>
                <td className={significant ? 'ttest-sig' : ''}>{fmtP(pValue)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>η²(H) Effect Size</td>
                <td>{fmt(etaSquaredH, 4)}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ fontSize: 'var(--font-size-xxs, 10px)', color: 'var(--color-text-muted)', marginTop: 'var(--space-xs)' }}>
            Grouping Variable: {groupVariable}
          </div>

          {significant && (
            <div className="ttest-sig-note">
              ★ Significant at the 0.05 level — at least one group distribution differs.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
