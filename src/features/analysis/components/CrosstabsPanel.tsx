/* ============================================================
   CROSSTABS PANEL
   ============================================================
   SPSS-style output: Cross-tabulation grid + Chi-square tests +
   Symmetric Measures (Cramér's V, Phi, Contingency C).
   ============================================================ */

import { type FC, useState } from 'react';
import type { CrosstabResult } from '../engine/crosstabsEngine';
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

const fmtPct = (v: number): string => {
  if (isNaN(v)) return '—';
  return v.toFixed(1) + '%';
};

interface Props {
  result: CrosstabResult;
}

type CellDisplay = 'count' | 'expected' | 'rowPct' | 'colPct' | 'totalPct' | 'residual';

export const CrosstabsPanel: FC<Props> = ({ result }) => {
  const [cellDisplay, setCellDisplay] = useState<Set<CellDisplay>>(new Set(['count', 'expected', 'rowPct']));

  const { rowVar, colVar, colLabels, rows, colTotals, grandTotal, chiSquare, measures } = result;

  if (grandTotal === 0 || rows.length < 2) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for crosstabulation. Need at least 2×2 table with 4+ cases.</p>
      </div>
    );
  }

  const toggleDisplay = (d: CellDisplay) => {
    setCellDisplay((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d); else next.add(d);
      return next;
    });
  };

  return (
    <div className="crosstabs-panel">
      {/* ── Display options ── */}
      <div className="crosstabs-panel__options">
        <span className="crosstabs-panel__options-label">Show:</span>
        {(['count', 'expected', 'rowPct', 'colPct', 'totalPct', 'residual'] as CellDisplay[]).map((d) => (
          <label key={d} className="corr-panel__toggle">
            <input type="checkbox" checked={cellDisplay.has(d)} onChange={() => toggleDisplay(d)} />
            <span>{{
              count: 'Count',
              expected: 'Expected',
              rowPct: 'Row %',
              colPct: 'Col %',
              totalPct: 'Total %',
              residual: 'Adj. Residual',
            }[d]}</span>
          </label>
        ))}
      </div>

      {/* ── Cross-tabulation Table ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">
          {rowVar} × {colVar} Crosstabulation
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th style={{ textAlign: 'left' }}></th>
                {colLabels.map((cl) => (
                  <th key={cl}>{cl}</th>
                ))}
                <th style={{ fontWeight: 700 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const subRowCount = [...cellDisplay].length;
                return [...cellDisplay].map((d, si) => (
                  <tr key={`${row.label}-${d}`}>
                    {si === 0 && (
                      <td
                        style={{ textAlign: 'left', fontWeight: 600, verticalAlign: 'top' }}
                        rowSpan={subRowCount}
                      >
                        {row.label}
                      </td>
                    )}
                    <td style={{ textAlign: 'left', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                      {{
                        count: 'Count',
                        expected: 'Expected',
                        rowPct: '% Row',
                        colPct: '% Column',
                        totalPct: '% Total',
                        residual: 'Adj. Residual',
                      }[d]}
                    </td>
                    {row.cells.map((cell, ci) => {
                      const val = d === 'count' ? String(cell.count)
                        : d === 'expected' ? fmt(cell.expected, 1)
                        : d === 'rowPct' ? fmtPct(cell.rowPct)
                        : d === 'colPct' ? fmtPct(cell.colPct)
                        : d === 'totalPct' ? fmtPct(cell.totalPct)
                        : fmt(cell.adjResidual, 1);
                      const highlight = d === 'residual' && Math.abs(cell.adjResidual) > 1.96;
                      return (
                        <td
                          key={ci}
                          style={{
                            fontWeight: d === 'count' ? 700 : 400,
                            color: highlight
                              ? (cell.adjResidual > 0 ? 'var(--color-positive)' : 'var(--color-negative)')
                              : undefined,
                          }}
                        >
                          {val}
                        </td>
                      );
                    })}
                    {/* Row total */}
                    <td style={{ fontWeight: d === 'count' ? 700 : 400 }}>
                      {d === 'count' ? row.total
                        : d === 'expected' ? fmt(row.total, 1)
                        : d === 'rowPct' ? '100.0%'
                        : d === 'colPct' ? ''
                        : d === 'totalPct' ? fmtPct((row.total / grandTotal) * 100)
                        : ''}
                    </td>
                  </tr>
                ));
              })}
              {/* Column totals row */}
              <tr style={{ borderTop: '2px solid var(--color-border)', fontWeight: 700 }}>
                <td style={{ textAlign: 'left' }}>Total</td>
                <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Count</td>
                {colTotals.map((ct, i) => (
                  <td key={i}>{ct}</td>
                ))}
                <td>{grandTotal}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Chi-Square Tests ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">
          Chi-Square Tests
          <InfoTip title="Chi-Square Tests" text={STAT_INFO.chiSquared} />
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Test</th>
                <th>Value</th>
                <th>df</th>
                <th>Asymptotic Sig. (2-sided)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Pearson Chi-Square</td>
                <td style={{ fontWeight: 700 }}>{fmt(chiSquare.chiSquared, 3)}</td>
                <td>{chiSquare.df}</td>
                <td style={{
                  fontWeight: 700,
                  color: chiSquare.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-text-muted)',
                }}>
                  {fmtP(chiSquare.pValue)}
                  {chiSquare.pValue < 0.01 ? ' **' : chiSquare.pValue < 0.05 ? ' *' : ''}
                </td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Likelihood Ratio</td>
                <td>{fmt(chiSquare.likelihoodRatio, 3)}</td>
                <td>{chiSquare.df}</td>
                <td>{fmtP(chiSquare.lrPValue)}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Linear-by-Linear Association</td>
                <td>{fmt(chiSquare.linearByLinear, 3)}</td>
                <td>1</td>
                <td>{fmtP(chiSquare.linearByLinearP)}</td>
              </tr>
              <tr style={{ borderTop: '1px solid var(--color-border)' }}>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>N of Valid Cases</td>
                <td>{chiSquare.nCases}</td>
                <td></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Symmetric Measures ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">
          Symmetric Measures
          <InfoTip title="Symmetric Measures" text={STAT_INFO.crosstabsGuide} />
        </div>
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
                  Phi <InfoTip title="Phi Coefficient" text={STAT_INFO.phi} />
                </td>
                <td style={{ fontWeight: 700 }}>{fmt(measures.phi, 3)}</td>
                <td style={{ color: 'var(--color-text-muted)' }}>
                  {Math.abs(measures.phi) >= 0.5 ? 'Strong' : Math.abs(measures.phi) >= 0.3 ? 'Moderate' : 'Weak'}
                </td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>
                  Cramér's V <InfoTip title="Cramér's V" text={STAT_INFO.cramersV} />
                </td>
                <td style={{ fontWeight: 700 }}>{fmt(measures.cramersV, 3)}</td>
                <td style={{ color: 'var(--color-text-muted)' }}>
                  {measures.cramersV >= 0.5 ? 'Large' : measures.cramersV >= 0.3 ? 'Medium' : measures.cramersV >= 0.1 ? 'Small' : 'Negligible'}
                </td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>
                  Contingency Coefficient C
                </td>
                <td style={{ fontWeight: 700 }}>{fmt(measures.contingencyC, 3)}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
          <div className="regression-note" style={{ marginTop: 'var(--space-xs)' }}>
            N of Valid Cases: {grandTotal}
          </div>
        </div>
      </div>
    </div>
  );
};
