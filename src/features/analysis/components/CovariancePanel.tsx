/* ============================================================
   COVARIANCE MATRIX PANEL
   ============================================================
   Displays the variance-covariance matrix with variances on
   the diagonal — core input for portfolio optimization.
   ============================================================ */

import { type FC } from 'react';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 6): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

export interface CovarianceResult {
  labels: string[];
  matrix: number[][];
  n: number;
  generated_code?: string;
}

interface Props {
  result: CovarianceResult;
}

export const CovariancePanel: FC<Props> = ({ result }) => {
  const { labels, matrix, n, generated_code } = result;

  if (n === 0 || matrix.length === 0) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for covariance matrix. Need at least 2 complete cases.</p>
      </div>
    );
  }

  // Find max absolute off-diagonal value for color scaling
  let maxAbsCov = 0;
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix[i].length; j++) {
      if (i !== j) maxAbsCov = Math.max(maxAbsCov, Math.abs(matrix[i][j]));
    }
  }

  function covColor(v: number, isDiag: boolean): string {
    if (isDiag) return 'rgba(96, 165, 250, 0.08)';
    if (maxAbsCov === 0) return 'transparent';
    const intensity = Math.min(Math.abs(v) / maxAbsCov, 1);
    const alpha = (intensity * 0.4).toFixed(2);
    return v > 0 ? `rgba(59, 130, 246, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
  }

  return (
    <div className="analysis-output__block">
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Variance-Covariance Matrix (N = {n})
          <InfoTip text={STAT_INFO.covarianceGuide} title="Covariance Matrix" />
        </h4>
        <div className="analysis-output__scroll">
          <table className="analysis-output__table analysis-output__table--matrix">
            <thead>
              <tr>
                <th></th>
                {labels.map((l) => <th key={l}>{l}</th>)}
              </tr>
            </thead>
            <tbody>
              {labels.map((rowL, i) => (
                <tr key={rowL}>
                  <td className="analysis-output__row-header">{rowL}</td>
                  {labels.map((_, j) => {
                    const val = matrix[i][j];
                    const isDiag = i === j;
                    return (
                      <td
                        key={j}
                        className="num"
                        style={{ background: covColor(val, isDiag), fontWeight: isDiag ? 600 : 400 }}
                        title={isDiag ? `Var(${rowL})` : `Cov(${rowL}, ${labels[j]})`}
                      >
                        {fmt(val, isDiag ? 6 : 6)}
                        {isDiag && <InfoTip text={STAT_INFO.covValue} title={`Var(${rowL})`} />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {generated_code && (
        <details className="analysis-output__code-block">
          <summary>Generated Code</summary>
          <pre><code>{generated_code}</code></pre>
        </details>
      )}
    </div>
  );
};
