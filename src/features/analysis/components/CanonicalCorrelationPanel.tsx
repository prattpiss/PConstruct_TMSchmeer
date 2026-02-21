/* ============================================================
   CANONICAL CORRELATION PANEL
   ============================================================
   Canonical correlation analysis output: canonical correlations,
   variates, weights, and redundancy analysis.
   ============================================================ */

import { type FC } from 'react';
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

export interface CanonicalCorrelationResult {
  set1Labels: string[];
  set2Labels: string[];
  n: number;
  canonicalCorrelations: number[];
  eigenvalues: number[];
  wilksLambdas: number[];
  fValues: number[];
  dfHyp: number[];
  dfErr: number[];
  sigValues: number[];
  set1Weights: number[][]; // [variate][variable]
  set2Weights: number[][]; // [variate][variable]
  redundancySet1: number[]; // variance explained in set1 by set2 canonical variates
  redundancySet2: number[]; // variance explained in set2 by set1 canonical variates
  generated_code?: string;
}

interface Props {
  result: CanonicalCorrelationResult;
}

export const CanonicalCorrelationPanel: FC<Props> = ({ result }) => {
  const { set1Labels, set2Labels, n, canonicalCorrelations, wilksLambdas, fValues, dfHyp, dfErr, sigValues, set1Weights, set2Weights, generated_code } = result;

  const nPairs = canonicalCorrelations.length;

  return (
    <div className="analysis-output__block">
      {/* Summary */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Canonical Correlation Analysis (N = {n})
          <InfoTip text={STAT_INFO.canonicalCorrelationGuide} title="Canonical Correlation" />
        </h4>
        <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: '0 0 8px' }}>
          Set 1: {set1Labels.join(', ')} | Set 2: {set2Labels.join(', ')}
        </p>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Variate Pair</th>
              <th>Rc</th>
              <th>Rc²</th>
              <th>Eigenvalue</th>
              <th>Wilks' Λ</th>
              <th>F</th>
              <th>Hyp df</th>
              <th>Err df</th>
              <th>Sig.</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: nPairs }, (_, i) => (
              <tr key={i}>
                <td className="num">{i + 1}</td>
                <td className="num" style={{ fontWeight: 600 }}>{fmt(canonicalCorrelations[i], 3)}</td>
                <td className="num">{fmt(canonicalCorrelations[i] ** 2, 3)}</td>
                <td className="num">{fmt(result.eigenvalues[i], 3)}</td>
                <td className="num">{fmt(wilksLambdas[i], 3)}</td>
                <td className="num">{fmt(fValues[i], 3)}</td>
                <td className="num">{dfHyp[i]}</td>
                <td className="num">{fmt(dfErr[i], 1)}</td>
                <td className="num">{fmtP(sigValues[i])}{sigValues[i] < 0.01 ? ' **' : sigValues[i] < 0.05 ? ' *' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Canonical Weights — Set 1 */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Canonical Weights — Set 1</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Variable</th>
              {Array.from({ length: nPairs }, (_, i) => <th key={i}>Variate {i + 1}</th>)}
            </tr>
          </thead>
          <tbody>
            {set1Labels.map((l, vi) => (
              <tr key={l}>
                <td>{l}</td>
                {Array.from({ length: nPairs }, (_, fi) => (
                  <td key={fi} className="num" style={{ fontWeight: Math.abs(set1Weights[fi]?.[vi] ?? 0) > 0.4 ? 600 : 400 }}>
                    {fmt(set1Weights[fi]?.[vi] ?? 0, 3)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Canonical Weights — Set 2 */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Canonical Weights — Set 2</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Variable</th>
              {Array.from({ length: nPairs }, (_, i) => <th key={i}>Variate {i + 1}</th>)}
            </tr>
          </thead>
          <tbody>
            {set2Labels.map((l, vi) => (
              <tr key={l}>
                <td>{l}</td>
                {Array.from({ length: nPairs }, (_, fi) => (
                  <td key={fi} className="num" style={{ fontWeight: Math.abs(set2Weights[fi]?.[vi] ?? 0) > 0.4 ? 600 : 400 }}>
                    {fmt(set2Weights[fi]?.[vi] ?? 0, 3)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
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
