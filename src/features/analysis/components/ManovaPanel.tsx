/* ============================================================
   MANOVA PANEL
   ============================================================
   Multivariate Analysis of Variance output: multivariate tests,
   univariate ANOVAs, and post-hoc comparisons.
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

export interface ManovaResult {
  dvLabels: string[];
  factor: string;
  groups: string[];
  n: number;
  multivariateTests: {
    name: string; // Pillai, Wilks, Hotelling, Roy
    value: number;
    f: number;
    hypDf: number;
    errDf: number;
    sig: number;
    etaSquared: number;
  }[];
  univariateTests: {
    dv: string;
    ssBetween: number;
    ssWithin: number;
    dfBetween: number;
    dfWithin: number;
    msBetween: number;
    msWithin: number;
    f: number;
    sig: number;
    etaSquared: number;
  }[];
  groupMeans: {
    group: string;
    means: number[];
    sds: number[];
    n: number;
  }[];
  generated_code?: string;
}

interface Props {
  result: ManovaResult;
}

export const ManovaPanel: FC<Props> = ({ result }) => {
  const { dvLabels, factor, multivariateTests, univariateTests, groupMeans, generated_code } = result;

  return (
    <div className="analysis-output__block">
      {/* Multivariate Tests */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Multivariate Tests — Factor: {factor}
          <InfoTip text={STAT_INFO.manovaGuide} title="MANOVA" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Test</th>
              <th>Value</th>
              <th>F</th>
              <th>Hyp. df</th>
              <th>Error df</th>
              <th>Sig.</th>
              <th>η²</th>
            </tr>
          </thead>
          <tbody>
            {multivariateTests.map((t) => (
              <tr key={t.name}>
                <td>
                  {t.name}
                  {t.name === "Pillai's Trace" && <InfoTip text={STAT_INFO.pillaisTrace} title="Pillai's Trace" />}
                  {t.name === "Wilks' Lambda" && <InfoTip text={STAT_INFO.wilksLambda} title="Wilks' Lambda" />}
                </td>
                <td className="num">{fmt(t.value, 3)}</td>
                <td className="num">{fmt(t.f, 3)}</td>
                <td className="num">{t.hypDf}</td>
                <td className="num">{fmt(t.errDf, 1)}</td>
                <td className="num">{fmtP(t.sig)}{t.sig < 0.01 ? ' **' : t.sig < 0.05 ? ' *' : ''}</td>
                <td className="num">{fmt(t.etaSquared, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Univariate ANOVAs */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Univariate Tests (Between-Subjects)</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>DV</th>
              <th>SS Between</th>
              <th>df</th>
              <th>MS</th>
              <th>F</th>
              <th>Sig.</th>
              <th>η²</th>
            </tr>
          </thead>
          <tbody>
            {univariateTests.map((u) => (
              <tr key={u.dv}>
                <td>{u.dv}</td>
                <td className="num">{fmt(u.ssBetween, 2)}</td>
                <td className="num">{u.dfBetween}</td>
                <td className="num">{fmt(u.msBetween, 3)}</td>
                <td className="num">{fmt(u.f, 3)}</td>
                <td className="num">{fmtP(u.sig)}{u.sig < 0.01 ? ' **' : u.sig < 0.05 ? ' *' : ''}</td>
                <td className="num">{fmt(u.etaSquared, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Group Means */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Descriptive Statistics by Group</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Group</th>
              <th>N</th>
              {dvLabels.map((dv) => <th key={dv}>{dv} (M ± SD)</th>)}
            </tr>
          </thead>
          <tbody>
            {groupMeans.map((g) => (
              <tr key={g.group}>
                <td>{g.group}</td>
                <td className="num">{g.n}</td>
                {g.means.map((m, i) => (
                  <td key={i} className="num">{fmt(m, 3)} ± {fmt(g.sds[i], 3)}</td>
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
