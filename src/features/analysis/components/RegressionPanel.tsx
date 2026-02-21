/* ============================================================
   REGRESSION PANEL
   ============================================================
   Renders OLS regression output: Model Summary, ANOVA table,
   Coefficients table, and residual diagnostics.
   SPSS-style output format.
   ============================================================ */

import { type FC } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import type { RegressionResult } from '../engine/regressionEngine';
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
  result: RegressionResult;
}

export const RegressionPanel: FC<Props> = ({ result }) => {
  const { modelSummary: ms, anova, coefficients, residuals } = result;

  if (result.nCases === 0) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for regression. Need at least {result.independentVars.length + 2} complete cases.</p>
      </div>
    );
  }

  return (
    <div className="regression-panel">
      {/* ── Model Summary ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">Model Summary</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th>R <InfoTip text={STAT_INFO.r} /></th>
                <th>R² <InfoTip text={STAT_INFO.rSquared} /></th>
                <th>Adj. R² <InfoTip text={STAT_INFO.adjRSquared} /></th>
                <th>Std. Error <InfoTip text={STAT_INFO.stdError} /></th>
                <th>Durbin-Watson <InfoTip text={STAT_INFO.durbinWatson} /></th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 700 }}>{fmt(ms.r, 3)}</td>
                <td style={{ fontWeight: 700 }}>{fmt(ms.rSquared, 3)}</td>
                <td>{fmt(ms.adjRSquared, 3)}</td>
                <td>{fmt(ms.stdError)}</td>
                <td>{fmt(result.durbinWatson, 3)}</td>
              </tr>
            </tbody>
          </table>
          <div className="regression-note">
            Dependent Variable: {result.dependentVar} · Predictors: {result.independentVars.join(', ')} · N = {result.nCases}
          </div>
        </div>
      </div>

      {/* ── ANOVA Table ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">ANOVA</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Source</th>
                <th>Sum of Squares <InfoTip text={STAT_INFO.ssRegression} /></th>
                <th>df</th>
                <th>Mean Square</th>
                <th>F <InfoTip text={STAT_INFO.fStatistic} /></th>
                <th>Sig.</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Regression</td>
                <td>{fmt(anova.ssRegression)}</td>
                <td>{anova.dfRegression}</td>
                <td>{fmt(anova.msRegression)}</td>
                <td style={{ fontWeight: 700 }}>{fmt(anova.f)}</td>
                <td style={{ fontWeight: 700, color: anova.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-negative)' }}>
                  {fmtP(anova.pValue)}
                </td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Residual</td>
                <td>{fmt(anova.ssResidual)}</td>
                <td>{anova.dfResidual}</td>
                <td>{fmt(anova.msResidual)}</td>
                <td></td>
                <td></td>
              </tr>
              <tr style={{ borderTop: '2px solid var(--color-border)' }}>
                <td style={{ textAlign: 'left', fontWeight: 700 }}>Total</td>
                <td>{fmt(anova.ssTotal)}</td>
                <td>{anova.dfTotal}</td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Coefficients Table ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Coefficients</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}></th>
                <th colSpan={2}>Unstandardized</th>
                <th>Standardized</th>
                <th></th>
                <th></th>
                <th colSpan={2}>95% CI for B</th>
              </tr>
              <tr>
                <th style={{ textAlign: 'left' }}>Variable</th>
                <th>B <InfoTip text={STAT_INFO.coefficientB} /></th>
                <th>Std. Error <InfoTip text={STAT_INFO.coefficientSE} /></th>
                <th>Beta <InfoTip text={STAT_INFO.coefficientBeta} /></th>
                <th>t <InfoTip text={STAT_INFO.coefficientT} /></th>
                <th>Sig. <InfoTip text={STAT_INFO.coefficientP} /></th>
                <th>Lower <InfoTip text={STAT_INFO.coefficientCI} /></th>
                <th>Upper</th>
              </tr>
            </thead>
            <tbody>
              {coefficients.map((coef) => (
                <tr key={coef.name}>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>{coef.name}</td>
                  <td style={{ fontWeight: 700 }}>{fmt(coef.b)}</td>
                  <td>{fmt(coef.se)}</td>
                  <td>{coef.name === '(Constant)' ? '' : fmt(coef.beta, 3)}</td>
                  <td>{fmt(coef.t, 3)}</td>
                  <td style={{ color: coef.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-text-muted)' }}>
                    {fmtP(coef.pValue)}
                    {coef.pValue < 0.01 ? ' **' : coef.pValue < 0.05 ? ' *' : ''}
                  </td>
                  <td>{fmt(coef.ciLower)}</td>
                  <td>{fmt(coef.ciUpper)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Residual Diagnostics ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)', marginTop: 'var(--space-md)' }}>
        {/* Residuals summary */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Residuals Statistics</div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
            <table className="dist-table">
              <thead><tr><th style={{ textAlign: 'left' }}></th><th>Value</th></tr></thead>
              <tbody>
                <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Minimum</td><td>{fmt(residuals.min)}</td></tr>
                <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Maximum</td><td>{fmt(residuals.max)}</td></tr>
                <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Mean</td><td>{fmt(residuals.mean)}</td></tr>
                <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Std. Deviation</td><td>{fmt(residuals.std)}</td></tr>
                <tr><td style={{ textAlign: 'left', fontWeight: 600 }}>Durbin-Watson</td><td>{fmt(result.durbinWatson, 3)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Scatter: Predicted vs Residual */}
        <div className="analysis__chart-container">
          <div className="analysis__chart-title">Residuals vs. Predicted <InfoTip text={STAT_INFO.residualsPlot} /></div>
          <div className="analysis__chart-body">
            <ResidualsPlot predicted={result.predicted} residuals={result.residualValues} />
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Residuals Plot ──────────────────────────────────────────

const ResidualsPlot: FC<{ predicted: number[]; residuals: number[] }> = ({ predicted, residuals }) => {
  if (predicted.length === 0) return <div className="analysis__empty">No data</div>;

  // Sample if too many points
  const maxPoints = 500;
  let data: { x: number; y: number }[];
  if (predicted.length <= maxPoints) {
    data = predicted.map((p, i) => ({ x: p, y: residuals[i] }));
  } else {
    const step = Math.ceil(predicted.length / maxPoints);
    data = [];
    for (let i = 0; i < predicted.length; i += step) {
      data.push({ x: predicted[i], y: residuals[i] });
    }
  }

  return (
    <ScatterChart width={400} height={220} margin={{ top: 8, right: 16, bottom: 24, left: 48 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
      <XAxis
        type="number" dataKey="x"
        tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
        label={{ value: 'Predicted', position: 'insideBottom', offset: -6, fontSize: 10, fill: 'var(--color-text-muted)' }}
      />
      <YAxis
        type="number" dataKey="y"
        tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
        label={{ value: 'Residual', angle: -90, position: 'insideLeft', fontSize: 10, fill: 'var(--color-text-muted)' }}
      />
      <Tooltip
        contentStyle={{ background: 'var(--color-bg-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--font-size-xs)' }}
        formatter={(val?: number, name?: string) => [fmt(val ?? 0), name === 'x' ? 'Predicted' : 'Residual']}
      />
      <Scatter data={data} fill="#3b82f6" fillOpacity={0.5} shape="circle" />
    </ScatterChart>
  );
};
