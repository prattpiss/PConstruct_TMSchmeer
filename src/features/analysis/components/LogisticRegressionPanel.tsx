/* ============================================================
   LOGISTIC REGRESSION PANEL
   ============================================================
   Binary logistic regression output: coefficients, odds ratios,
   Wald tests, model fit, and classification table.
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

export interface LogisticRegressionResult {
  depVar: string;
  predictors: string[];
  n: number;
  nEvents: number;
  coefficients: {
    name: string;
    b: number;
    se: number;
    wald: number;
    df: number;
    sig: number;
    expB: number; // odds ratio
    expBLower: number;
    expBUpper: number;
  }[];
  modelFit: {
    logLikelihood: number;
    logLikelihoodNull: number;
    chiSquare: number;
    chiSquareDf: number;
    chiSquareSig: number;
    mcFaddenR2: number;
    nagelkerkeR2: number;
    coxSnellR2: number;
  };
  classification: {
    observed0: number;
    observed1: number;
    predicted00: number;
    predicted01: number;
    predicted10: number;
    predicted11: number;
    sensitivity: number;
    specificity: number;
    accuracy: number;
  };
  generated_code?: string;
}

interface Props {
  result: LogisticRegressionResult;
}

export const LogisticRegressionPanel: FC<Props> = ({ result }) => {
  const { depVar, n, coefficients, modelFit, classification, generated_code } = result;

  return (
    <div className="analysis-output__block">
      {/* Model Summary */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Model Summary — Logistic Regression
          <InfoTip text={STAT_INFO.logisticRegressionGuide} title="Logistic Regression" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Dep. Variable</th>
              <th>N</th>
              <th>Events</th>
              <th>−2LL</th>
              <th>χ²</th>
              <th>df</th>
              <th>Sig.</th>
              <th>McFadden R²</th>
              <th>Nagelkerke R²</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{depVar}</td>
              <td className="num">{n}</td>
              <td className="num">{result.nEvents}</td>
              <td className="num">{fmt(modelFit.logLikelihood, 2)}</td>
              <td className="num">{fmt(modelFit.chiSquare, 3)}</td>
              <td className="num">{modelFit.chiSquareDf}</td>
              <td className="num">{fmtP(modelFit.chiSquareSig)}</td>
              <td className="num">{fmt(modelFit.mcFaddenR2, 3)} <InfoTip text={STAT_INFO.logitPseudoR2} title="Pseudo R²" /></td>
              <td className="num">{fmt(modelFit.nagelkerkeR2, 3)}</td>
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
              <th>Predictor</th>
              <th>B</th>
              <th>SE</th>
              <th>Wald</th>
              <th>df</th>
              <th>Sig.</th>
              <th>Exp(B) <InfoTip text={STAT_INFO.logitOddsRatio} title="Odds Ratio" /></th>
              <th>95% CI Lower</th>
              <th>95% CI Upper</th>
            </tr>
          </thead>
          <tbody>
            {coefficients.map((c, i) => (
              <tr key={i}>
                <td>{c.name}</td>
                <td className="num">{fmt(c.b)}</td>
                <td className="num">{fmt(c.se)}</td>
                <td className="num">{fmt(c.wald, 3)}</td>
                <td className="num">{c.df}</td>
                <td className="num">{fmtP(c.sig)}{c.sig < 0.01 ? ' **' : c.sig < 0.05 ? ' *' : ''}</td>
                <td className="num" style={{ fontWeight: 600 }}>{fmt(c.expB, 3)}</td>
                <td className="num">{fmt(c.expBLower, 3)}</td>
                <td className="num">{fmt(c.expBUpper, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Classification Table */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Classification Table <InfoTip text={STAT_INFO.logitClassification} title="Classification" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th></th>
              <th>Predicted 0</th>
              <th>Predicted 1</th>
              <th>% Correct</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Observed 0</td>
              <td className="num">{classification.predicted00}</td>
              <td className="num">{classification.predicted01}</td>
              <td className="num">{fmt(classification.specificity * 100, 1)}%</td>
            </tr>
            <tr>
              <td>Observed 1</td>
              <td className="num">{classification.predicted10}</td>
              <td className="num">{classification.predicted11}</td>
              <td className="num">{fmt(classification.sensitivity * 100, 1)}%</td>
            </tr>
            <tr style={{ fontWeight: 600 }}>
              <td>Overall</td>
              <td></td>
              <td></td>
              <td className="num">{fmt(classification.accuracy * 100, 1)}%</td>
            </tr>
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
