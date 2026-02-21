/* ============================================================
   FACTOR ANALYSIS PANEL
   ============================================================
   EFA output: Bartlett's test, rotated loadings, communalities,
   uniqueness, and variance explained.
   ============================================================ */

import { type FC, useState } from 'react';
import { InfoTip, STAT_INFO } from './InfoTip';
import type { FactorAnalysisResult } from '../engine/factorAnalysisEngine';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

const fmtP = (p: number): string => {
  if (isNaN(p)) return '—';
  if (p < 0.001) return '<.001';
  return p.toFixed(3);
};

interface Props {
  result: FactorAnalysisResult;
}

export const FactorAnalysisPanel: FC<Props> = ({ result }) => {
  const { variables, n, nFactors, eigenvalues, rotatedLoadings, communalities, uniqueness, varianceExplained, cumulativeVariance, kmo, bartlettChi, bartlettDf, bartlettSig, generated_code } = result;
  const [showAllEigen, setShowAllEigen] = useState(false);

  if (n === 0 || nFactors === 0) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for Factor Analysis.</p>
      </div>
    );
  }

  const kmoLabel = kmo >= 0.9 ? 'Marvelous' : kmo >= 0.8 ? 'Meritorious' : kmo >= 0.7 ? 'Middling' : kmo >= 0.6 ? 'Mediocre' : kmo >= 0.5 ? 'Miserable' : 'Unacceptable';
  const kmoColor = kmo >= 0.7 ? 'var(--color-positive)' : kmo >= 0.5 ? 'var(--color-warning)' : 'var(--color-negative)';

  return (
    <div className="analysis-output__block">
      {/* KMO & Bartlett's Test */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Factor Analysis — KMO & Bartlett's Test
          <InfoTip text={STAT_INFO.factorAnalysisGuide} title="Factor Analysis" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Measure</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Kaiser-Meyer-Olkin (KMO)</td>
              <td className="num" style={{ color: kmoColor }}>{fmt(kmo, 3)} — {kmoLabel}</td>
            </tr>
            <tr>
              <td>Bartlett's χ²</td>
              <td className="num">{fmt(bartlettChi, 2)}</td>
            </tr>
            <tr>
              <td>df</td>
              <td className="num">{bartlettDf}</td>
            </tr>
            <tr>
              <td>Sig.</td>
              <td className="num" style={{ color: bartlettSig < 0.05 ? 'var(--color-positive)' : 'var(--color-negative)' }}>
                {fmtP(bartlettSig)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Initial Eigenvalues */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Initial Eigenvalues</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Factor</th>
              <th>Eigenvalue</th>
              <th>Kaiser</th>
            </tr>
          </thead>
          <tbody>
            {(showAllEigen ? eigenvalues : eigenvalues.slice(0, Math.max(nFactors + 2, 5))).map((ev, i) => (
              <tr key={i} style={{ fontWeight: ev >= 1 ? 600 : 400, opacity: ev >= 1 ? 1 : 0.6 }}>
                <td className="num">{i + 1}</td>
                <td className="num">{fmt(ev, 3)}</td>
                <td>{ev >= 1 ? '[+] Extract' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {eigenvalues.length > nFactors + 2 && (
          <button className="analysis-output__toggle" onClick={() => setShowAllEigen(!showAllEigen)}>
            {showAllEigen ? `Show top ${nFactors + 2}` : `Show all ${eigenvalues.length}`}
          </button>
        )}
        <p style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 4 }}>
          Factors extracted: {nFactors} (eigenvalue {'>'} 1 criterion)
        </p>
      </div>

      {/* Rotated Factor Loadings */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Rotated Factor Loading Matrix (Varimax)</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Variable</th>
              {Array.from({ length: nFactors }, (_, i) => (
                <th key={i}>Factor {i + 1}</th>
              ))}
              <th>Communality</th>
              <th>Uniqueness</th>
            </tr>
          </thead>
          <tbody>
            {variables.map((v, j) => (
              <tr key={j}>
                <td>{v}</td>
                {rotatedLoadings[j]?.map((l, f) => {
                  const absL = Math.abs(l);
                  const color = absL >= 0.7 ? 'var(--color-positive)' : absL >= 0.4 ? 'var(--color-accent)' : 'var(--color-text-muted)';
                  return (
                    <td key={f} className="num" style={{ color, fontWeight: absL >= 0.4 ? 600 : 400 }}>
                      {fmt(l, 3)}
                    </td>
                  );
                })}
                <td className="num">{fmt(communalities[j], 3)}</td>
                <td className="num">{fmt(uniqueness[j], 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Variance Explained by Rotated Factors */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Variance Explained (Rotated)</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Factor</th>
              <th>% Variance</th>
              <th>Cumulative %</th>
            </tr>
          </thead>
          <tbody>
            {varianceExplained.map((ve, i) => (
              <tr key={i}>
                <td className="num">{i + 1}</td>
                <td className="num">{fmt(ve, 2)}%</td>
                <td className="num">{fmt(cumulativeVariance[i], 2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Generated Code */}
      {generated_code && (
        <details className="analysis-output__code-block">
          <summary>Generated Code</summary>
          <pre><code>{generated_code}</code></pre>
        </details>
      )}
    </div>
  );
};
