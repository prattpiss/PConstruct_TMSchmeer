/* ============================================================
   PARTIAL CORRELATION PANEL
   ============================================================
   SPSS-style output: Partial correlation matrix with
   significance stars + zero-order comparison matrix.
   ============================================================ */

import { type FC, useState } from 'react';
import type { PartialCorrelationResult } from '../engine/partialCorrelationEngine';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

const fmtP = (p: number): string => {
  if (isNaN(p)) return '—';
  if (p < 0.001) return '<.001';
  return p.toFixed(3);
};

/** Color for correlation value */
function corrColor(r: number): string {
  if (isNaN(r)) return 'transparent';
  const absR = Math.min(Math.abs(r), 1);
  const alpha = (absR * 0.6).toFixed(2);
  if (r > 0) return `rgba(59, 130, 246, ${alpha})`;
  if (r < 0) return `rgba(239, 68, 68, ${alpha})`;
  return 'transparent';
}

/** Diverging color for difference values (partial - zero-order).
 *  Positive diff = green (controlling increased r), negative diff = orange (controlling decreased r) */
function diffColor(d: number): string {
  if (isNaN(d)) return 'transparent';
  const absD = Math.min(Math.abs(d), 1);
  const alpha = (absD * 0.8).toFixed(2);
  if (d > 0.001) return `rgba(34, 197, 94, ${alpha})`;
  if (d < -0.001) return `rgba(249, 115, 22, ${alpha})`;
  return 'transparent';
}

interface Props {
  result: PartialCorrelationResult;
}

export const PartialCorrelationPanel: FC<Props> = ({ result }) => {
  const [showZeroOrder, setShowZeroOrder] = useState(true);
  const [showPValues, setShowPValues] = useState(true);
  const [showDF, setShowDF] = useState(false);
  const [showDifference, setShowDifference] = useState(false);

  const { labels, controlLabels, nCases, matrix, zeroOrderMatrix } = result;

  if (nCases === 0 || matrix.length === 0) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for partial correlation. Need at least {labels.length + controlLabels.length + 2} complete cases.</p>
      </div>
    );
  }

  return (
    <div className="partial-corr-panel">
      {/* ── Header ── */}
      <div className="corr-panel__header">
        <span className="corr-panel__method">
          Partial Correlations
          <InfoTip title="Partial Correlation" text={STAT_INFO.partialCorrGuide} />
        </span>
        <div className="corr-panel__toggles">
          <label className="corr-panel__toggle">
            <input type="checkbox" checked={showPValues} onChange={() => setShowPValues((v) => !v)} />
            <span>p-values</span>
          </label>
          <label className="corr-panel__toggle">
            <input type="checkbox" checked={showDF} onChange={() => setShowDF((v) => !v)} />
            <span>df</span>
          </label>
          {zeroOrderMatrix.length > 0 && (
            <label className="corr-panel__toggle">
              <input type="checkbox" checked={showZeroOrder} onChange={() => setShowZeroOrder((v) => !v)} />
              <span>Zero-order</span>
            </label>
          )}
          {zeroOrderMatrix.length > 0 && (
            <label className="corr-panel__toggle">
              <input type="checkbox" checked={showDifference} onChange={() => setShowDifference((v) => !v)} />
              <span>Difference</span>
            </label>
          )}
        </div>
      </div>

      {/* ── Control Variables Info ── */}
      <div className="regression-note" style={{ marginBottom: 'var(--space-sm)' }}>
        Controlling for: <strong>{controlLabels.join(', ')}</strong> · N = {nCases}
      </div>

      {/* ── Partial Correlation Matrix ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">
          Partial Correlations (controlling for {controlLabels.join(', ')})
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--corr">
            <thead>
              <tr>
                <th></th>
                <th></th>
                {labels.map((l) => (
                  <th key={l} className="corr-col-header">{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((rowLabel, i) => (
                <PartialCorrRow
                  key={rowLabel}
                  rowLabel={rowLabel}
                  rowIdx={i}
                  matrix={matrix}
                  k={labels.length}
                  showPValues={showPValues}
                  showDF={showDF}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Zero-order (bivariate) comparison ── */}
      {showZeroOrder && zeroOrderMatrix.length > 0 && (
        <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
          <div className="analysis__chart-title">
            Zero-Order Correlations (without controls)
            <InfoTip title="Zero-Order Correlation" text={STAT_INFO.zeroOrderCorr} />
          </div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
            <table className="dist-table dist-table--corr">
              <thead>
                <tr>
                  <th></th>
                  <th></th>
                  {labels.map((l) => (
                    <th key={l} className="corr-col-header">{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {labels.map((rowLabel, i) => (
                  <PartialCorrRow
                    key={rowLabel}
                    rowLabel={rowLabel}
                    rowIdx={i}
                    matrix={zeroOrderMatrix}
                    k={labels.length}
                    showPValues={showPValues}
                    showDF={showDF}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Difference Heatmap (partial - zero-order) ── */}
      {showDifference && zeroOrderMatrix.length > 0 && matrix.length > 0 && (
        <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
          <div className="analysis__chart-title">
            Difference: Partial − Zero-Order
            <InfoTip title="Correlation Difference" text="Shows how much each correlation changes when controlling for confounders. Green = controlling increased the magnitude, Orange = controlling decreased it (confounding effect removed)." />
          </div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
            <table className="dist-table dist-table--corr">
              <thead>
                <tr>
                  <th></th>
                  {labels.map((l) => (
                    <th key={l} className="corr-col-header">{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {labels.map((rowLabel, i) => (
                  <tr key={rowLabel}>
                    <td className="corr-row-header" style={{ textAlign: 'left', fontWeight: 600 }}>{rowLabel}</td>
                    {labels.map((_, j) => {
                      if (i === j) return <td key={j} className="corr-cell" style={{ background: 'transparent', fontWeight: 700 }}>—</td>;
                      const diff = matrix[i][j].r - zeroOrderMatrix[i][j].r;
                      return (
                        <td
                          key={j}
                          className="corr-cell"
                          style={{
                            background: diffColor(diff),
                            fontFamily: 'var(--font-mono)',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                          title={`Partial: ${fmt(matrix[i][j].r, 3)}, Zero-order: ${fmt(zeroOrderMatrix[i][j].r, 3)}`}
                        >
                          {diff > 0 ? '+' : ''}{fmt(diff, 3)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Legend ── */}
      <div className="corr-panel__legend">
        <span>** p &lt; 0.01</span>
        <span>* p &lt; 0.05</span>
        <span className="corr-panel__legend-color">
          <span style={{ display: 'inline-block', width: 12, height: 12, background: 'rgba(59, 130, 246, 0.4)', borderRadius: 2, marginRight: 4 }} />
          Positive
        </span>
        <span className="corr-panel__legend-color">
          <span style={{ display: 'inline-block', width: 12, height: 12, background: 'rgba(239, 68, 68, 0.4)', borderRadius: 2, marginRight: 4 }} />
          Negative
        </span>
        {showDifference && (
          <>
            <span className="corr-panel__legend-color">
              <span style={{ display: 'inline-block', width: 12, height: 12, background: 'rgba(34, 197, 94, 0.5)', borderRadius: 2, marginRight: 4 }} />
              Diff +
            </span>
            <span className="corr-panel__legend-color">
              <span style={{ display: 'inline-block', width: 12, height: 12, background: 'rgba(249, 115, 22, 0.5)', borderRadius: 2, marginRight: 4 }} />
              Diff −
            </span>
          </>
        )}
      </div>
    </div>
  );
};

// ── Row Component ───────────────────────────────────────────

import type { PartialCorrelationEntry } from '../engine/partialCorrelationEngine';

const PartialCorrRow: FC<{
  rowLabel: string;
  rowIdx: number;
  matrix: PartialCorrelationEntry[][];
  k: number;
  showPValues: boolean;
  showDF: boolean;
}> = ({ rowLabel, rowIdx, matrix, k, showPValues, showDF }) => {
  const subRows: { label: string; cells: React.ReactNode[] }[] = [];

  // r row
  const rCells = [];
  for (let j = 0; j < k; j++) {
    const entry = matrix[rowIdx][j];
    const r = entry.r;
    const stars = rowIdx === j ? '' : entry.sig01 ? '**' : entry.sig05 ? '*' : '';
    rCells.push(
      <td
        key={j}
        className="corr-cell"
        style={{ background: corrColor(r), fontWeight: rowIdx === j ? 700 : 400 }}
      >
        {fmt(r, 3)}{stars}
      </td>,
    );
  }
  subRows.push({ label: 'Correlation', cells: rCells });

  // p-value row
  if (showPValues) {
    const pCells = [];
    for (let j = 0; j < k; j++) {
      const entry = matrix[rowIdx][j];
      pCells.push(
        <td key={j} className="corr-cell corr-cell--secondary">
          {rowIdx === j ? '' : fmtP(entry.pValue)}
        </td>,
      );
    }
    subRows.push({ label: 'Sig. (2-tailed)', cells: pCells });
  }

  // df row
  if (showDF) {
    const dfCells = [];
    for (let j = 0; j < k; j++) {
      const entry = matrix[rowIdx][j];
      dfCells.push(
        <td key={j} className="corr-cell corr-cell--secondary">
          {rowIdx === j ? '' : entry.df}
        </td>,
      );
    }
    subRows.push({ label: 'df', cells: dfCells });
  }

  return (
    <>
      {subRows.map((sr, si) => (
        <tr key={si}>
          {si === 0 && (
            <td
              className="corr-row-header"
              rowSpan={subRows.length}
              style={{ textAlign: 'left', fontWeight: 600 }}
            >
              {rowLabel}
            </td>
          )}
          <td className="corr-subrow-label">{sr.label}</td>
          {sr.cells}
        </tr>
      ))}
    </>
  );
};
