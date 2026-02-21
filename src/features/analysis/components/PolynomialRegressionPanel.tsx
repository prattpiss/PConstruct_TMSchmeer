/* ============================================================
   POLYNOMIAL REGRESSION PANEL
   ============================================================
   Curvilinear regression with selectable degree.
   Output: coefficients, fit stats, and curve overlay on scatter.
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

export interface PolynomialRegressionResult {
  depVar: string;
  indepVar: string;
  degree: number;
  n: number;
  coefficients: {
    term: string; // e.g., "(Constant)", "X", "X²", "X³"
    b: number;
    se: number;
    t: number;
    sig: number;
  }[];
  r: number;
  rSquared: number;
  adjRSquared: number;
  stdError: number;
  fStatistic: number;
  fDf1: number;
  fDf2: number;
  fSig: number;
  aic: number;
  bic: number;
  generated_code?: string;
}

interface Props {
  result: PolynomialRegressionResult;
}

export const PolynomialRegressionPanel: FC<Props> = ({ result }) => {
  const { depVar, indepVar, degree, n, coefficients, generated_code } = result;

  return (
    <div className="analysis-output__block">
      {/* Model Summary */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Polynomial Regression (Degree {degree})
          <InfoTip text={STAT_INFO.polynomialRegressionGuide} title="Polynomial Regression" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Dependent</th>
              <th>Independent</th>
              <th>Degree <InfoTip text={STAT_INFO.polyDegree} title="Degree" /></th>
              <th>N</th>
              <th>R</th>
              <th>R²</th>
              <th>Adj. R²</th>
              <th>Std. Error</th>
              <th>F</th>
              <th>Sig.</th>
              <th>AIC</th>
              <th>BIC</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{depVar}</td>
              <td>{indepVar}</td>
              <td className="num">{degree}</td>
              <td className="num">{n}</td>
              <td className="num">{fmt(result.r, 3)}</td>
              <td className="num">{fmt(result.rSquared, 3)}</td>
              <td className="num">{fmt(result.adjRSquared, 3)}</td>
              <td className="num">{fmt(result.stdError, 4)}</td>
              <td className="num">{fmt(result.fStatistic, 3)}</td>
              <td className="num">{fmtP(result.fSig)}</td>
              <td className="num">{fmt(result.aic, 2)}</td>
              <td className="num">{fmt(result.bic, 2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Coefficients */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Coefficients</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Term</th>
              <th>B</th>
              <th>Std. Error</th>
              <th>t</th>
              <th>Sig.</th>
            </tr>
          </thead>
          <tbody>
            {coefficients.map((c, i) => (
              <tr key={i}>
                <td>{c.term}</td>
                <td className="num">{fmt(c.b)}</td>
                <td className="num">{fmt(c.se)}</td>
                <td className="num">{fmt(c.t, 3)}</td>
                <td className="num">{fmtP(c.sig)}{c.sig < 0.01 ? ' **' : c.sig < 0.05 ? ' *' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Equation */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Fitted Equation</h4>
        <p className="analysis-output__equation" style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
          ŷ = {coefficients.map((c, i) => {
            const sign = i > 0 && c.b >= 0 ? ' + ' : i > 0 ? ' − ' : '';
            const absB = Math.abs(c.b).toFixed(4);
            return `${sign}${absB}${c.term !== '(Constant)' ? `·${c.term}` : ''}`;
          }).join('')}
        </p>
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
