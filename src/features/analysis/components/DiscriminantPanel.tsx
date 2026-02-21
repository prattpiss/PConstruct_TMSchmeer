/* ============================================================
   DISCRIMINANT ANALYSIS PANEL
   ============================================================
   Linear Discriminant Analysis output: discriminant functions,
   classification results, and structure matrix.
   ============================================================ */

import { type FC, useState } from 'react';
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

export interface DiscriminantResult {
  predictors: string[];
  groupVar: string;
  groups: string[];
  n: number;
  functions: {
    functionNo: number;
    eigenvalue: number;
    variancePercent: number;
    cumulativePercent: number;
    canonicalCorrelation: number;
  }[];
  wilksTests: {
    testOfFunctions: string; // "1 through 2", "2"
    wilksLambda: number;
    chiSquare: number;
    df: number;
    sig: number;
  }[];
  structureMatrix: number[][]; // [predictor][function]
  standardizedCoefficients: number[][]; // [predictor][function]
  classificationResults: {
    group: string;
    nActual: number;
    predicted: Record<string, number>; // group -> count
    accuracy: number;
  }[];
  overallAccuracy: number;
  generated_code?: string;
}

interface Props {
  result: DiscriminantResult;
}

export const DiscriminantPanel: FC<Props> = ({ result }) => {
  const { predictors, groupVar, groups, functions, wilksTests, structureMatrix, standardizedCoefficients, classificationResults, overallAccuracy, generated_code } = result;
  const [showStructure, setShowStructure] = useState(true);

  return (
    <div className="analysis-output__block">
      {/* Eigenvalues */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Discriminant Analysis — Group: {groupVar} ({groups.length} groups)
          <InfoTip text={STAT_INFO.discriminantAnalysisGuide} title="Discriminant Analysis" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Function</th>
              <th>Eigenvalue</th>
              <th>% of Variance</th>
              <th>Cumulative %</th>
              <th>Canonical R</th>
            </tr>
          </thead>
          <tbody>
            {functions.map((f) => (
              <tr key={f.functionNo}>
                <td className="num">{f.functionNo}</td>
                <td className="num">{fmt(f.eigenvalue, 3)}</td>
                <td className="num">{fmt(f.variancePercent, 1)}%</td>
                <td className="num">{fmt(f.cumulativePercent, 1)}%</td>
                <td className="num">{fmt(f.canonicalCorrelation, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Wilks' Lambda Tests */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Wilks' Lambda</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Test of Function(s)</th>
              <th>Wilks' Λ</th>
              <th>χ²</th>
              <th>df</th>
              <th>Sig.</th>
            </tr>
          </thead>
          <tbody>
            {wilksTests.map((w, i) => (
              <tr key={i}>
                <td>{w.testOfFunctions}</td>
                <td className="num">{fmt(w.wilksLambda, 3)}</td>
                <td className="num">{fmt(w.chiSquare, 3)}</td>
                <td className="num">{w.df}</td>
                <td className="num">{fmtP(w.sig)}{w.sig < 0.01 ? ' **' : w.sig < 0.05 ? ' *' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Structure Matrix / Standardized Coefficients */}
      <div className="analysis-output__section">
        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
          <button
            className={`analysis-recommender__tab ${showStructure ? 'analysis-recommender__tab--active' : ''}`}
            onClick={() => setShowStructure(true)}
            type="button"
          >Structure Matrix</button>
          <button
            className={`analysis-recommender__tab ${!showStructure ? 'analysis-recommender__tab--active' : ''}`}
            onClick={() => setShowStructure(false)}
            type="button"
          >Std. Coefficients</button>
        </div>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Predictor</th>
              {functions.map((f) => <th key={f.functionNo}>Function {f.functionNo}</th>)}
            </tr>
          </thead>
          <tbody>
            {predictors.map((p, pi) => {
              const vals = showStructure ? structureMatrix[pi] : standardizedCoefficients[pi];
              return (
                <tr key={p}>
                  <td>{p}</td>
                  {vals.map((v, fi) => (
                    <td key={fi} className="num" style={{ fontWeight: Math.abs(v) > 0.4 ? 600 : 400 }}>
                      {fmt(v, 3)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Classification Results */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Classification Results</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Actual Group</th>
              <th>N</th>
              {groups.map((g) => <th key={g}>Pred: {g}</th>)}
              <th>Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {classificationResults.map((cr) => (
              <tr key={cr.group}>
                <td>{cr.group}</td>
                <td className="num">{cr.nActual}</td>
                {groups.map((g) => (
                  <td key={g} className="num">{cr.predicted[g] ?? 0}</td>
                ))}
                <td className="num" style={{ fontWeight: 600 }}>{fmt(cr.accuracy * 100, 1)}%</td>
              </tr>
            ))}
            <tr style={{ fontWeight: 700 }}>
              <td>Overall</td>
              <td></td>
              {groups.map((g) => <td key={g}></td>)}
              <td className="num">{fmt(overallAccuracy * 100, 1)}%</td>
            </tr>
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
