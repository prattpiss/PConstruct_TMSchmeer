/* ============================================================
   RISIKOMANAGEMENT — Engine
   VaR, CVaR, Sharpe, Sortino, MaxDD, Beta, TE, Calmar
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeValueAtRisk(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const returnVar = String(_p.returnVar ?? '');
  const confidence = Number(_p.confidence ?? 0.95);
  const method = String(_p.method ?? 'historical');
  const returns = [...(data[returnVar] ?? [])].sort((a, b) => a - b);
  const n = returns.length;

  let var95 = 0;
  if (method === 'historical') {
    const idx = Math.floor(n * (1 - confidence));
    var95 = returns[idx] ?? 0;
  } else {
    // Parametric (Normal)
    const mean = returns.reduce((s, v) => s + v, 0) / n;
    const sd = Math.sqrt(returns.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
    const z = confidence === 0.99 ? 2.326 : confidence === 0.95 ? 1.645 : 1.282;
    var95 = mean - z * sd;
  }

  // CVaR = E[R | R < VaR]
  const tailReturns = returns.filter(r => r <= var95);
  const cvar = tailReturns.length > 0 ? tailReturns.reduce((s, v) => s + v, 0) / tailReturns.length : var95;

  return {
    toolId: 'econ-72',
    toolLabel: 'Value at Risk (VaR)',
    toolLabelDe: 'Value at Risk (VaR)',
    timestamp: Date.now(),
    kpis: [
      { label: `VaR (${(confidence * 100).toFixed(0)}%)`, value: `${(var95 * 100).toFixed(4)}%`, color: 'negative' },
      { label: 'CVaR / ES', value: `${(cvar * 100).toFixed(4)}%`, color: 'negative' },
      { label: 'Method', value: method, color: 'neutral' },
    ],
    tables: [{
      title: 'Risk Measures',
      headers: ['Measure', 'Value'],
      rows: [
        [`VaR ${(confidence * 100).toFixed(0)}%`, `${(var95 * 100).toFixed(4)}%`],
        ['CVaR (Expected Shortfall)', `${(cvar * 100).toFixed(4)}%`],
        ['Worst return', `${(returns[0] * 100).toFixed(4)}%`],
        ['Tail observations', tailReturns.length],
        ['N total', n],
      ],
      align: ['l', 'r'],
    }],
    formula: `VaR_{${(confidence * 100).toFixed(0)}\\%} = ${(var95 * 100).toFixed(4)}\\%`,
  };
}

export function computeCVaR(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const result = computeValueAtRisk(_p, data);
  return { ...result, toolId: 'econ-73', toolLabel: 'Conditional VaR', toolLabelDe: 'Conditional VaR (ES)' };
}

export function computeSharpeRatio(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const returnVar = String(_p.returnVar ?? '');
  const rf = Number(_p.rf ?? 0);
  const annualize = Number(_p.periodsPerYear ?? 12);
  const returns = data[returnVar] ?? [];
  const n = returns.length;

  const mean = returns.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(returns.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
  const sharpe = sd > 0 ? (mean - rf) / sd : 0;
  const sharpeAnn = sharpe * Math.sqrt(annualize);

  return {
    toolId: 'econ-74',
    toolLabel: 'Sharpe Ratio',
    toolLabelDe: 'Sharpe Ratio',
    timestamp: Date.now(),
    kpis: [
      { label: 'Sharpe (period)', value: sharpe.toFixed(4), color: sharpe > 0 ? 'positive' : 'negative' },
      { label: 'Sharpe (ann.)', value: sharpeAnn.toFixed(4), color: sharpeAnn > 1 ? 'positive' : sharpeAnn > 0 ? 'neutral' : 'negative' },
      { label: 'Mean return', value: `${(mean * 100).toFixed(4)}%`, color: mean > 0 ? 'positive' : 'negative' },
      { label: 'σ', value: `${(sd * 100).toFixed(4)}%`, color: 'neutral' },
    ],
    formula: `SR = \\frac{\\bar{R} - R_f}{\\sigma} = \\frac{${(mean * 100).toFixed(4)}\\%-${(rf * 100).toFixed(2)}\\%}{${(sd * 100).toFixed(4)}\\%} = ${sharpe.toFixed(4)}`,
  };
}

export function computeSortinoRatio(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const returnVar = String(_p.returnVar ?? '');
  const rf = Number(_p.rf ?? 0);
  const mar = Number(_p.mar ?? rf);
  const returns = data[returnVar] ?? [];
  const n = returns.length;

  const mean = returns.reduce((s, v) => s + v, 0) / n;
  const downside = returns.filter(r => r < mar);
  const downsideDev = Math.sqrt(downside.reduce((s, v) => s + (v - mar) ** 2, 0) / Math.max(n, 1));
  const sortino = downsideDev > 0 ? (mean - mar) / downsideDev : 0;

  return {
    toolId: 'econ-75',
    toolLabel: 'Sortino Ratio',
    toolLabelDe: 'Sortino-Ratio',
    timestamp: Date.now(),
    kpis: [
      { label: 'Sortino', value: sortino.toFixed(4), color: sortino > 1 ? 'positive' : sortino > 0 ? 'neutral' : 'negative' },
      { label: 'Downside dev.', value: `${(downsideDev * 100).toFixed(4)}%`, color: 'neutral' },
      { label: '% negative', value: `${(downside.length / n * 100).toFixed(1)}%`, color: 'neutral' },
    ],
    formula: `Sortino = \\frac{\\bar{R} - MAR}{\\sigma_d} = ${sortino.toFixed(4)}`,
  };
}

export function computeMaxDrawdown(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const returnVar = String(_p.returnVar ?? '');
  const returns = data[returnVar] ?? [];
  const n = returns.length;

  // Build cumulative wealth
  let wealth = 1;
  let peak = 1;
  let maxDD = 0;
  let ddStart = 0, ddEnd = 0, peakIdx = 0;
  const wealthPath: { x: number; y: number }[] = [{ x: 0, y: 1 }];
  const ddPath: { x: number; y: number }[] = [{ x: 0, y: 0 }];

  for (let i = 0; i < n; i++) {
    wealth *= (1 + returns[i]);
    wealthPath.push({ x: i + 1, y: wealth });
    if (wealth > peak) { peak = wealth; peakIdx = i + 1; }
    const dd = (peak - wealth) / peak;
    ddPath.push({ x: i + 1, y: -dd * 100 });
    if (dd > maxDD) { maxDD = dd; ddStart = peakIdx; ddEnd = i + 1; }
  }

  return {
    toolId: 'econ-76',
    toolLabel: 'Maximum Drawdown',
    toolLabelDe: 'Maximum Drawdown',
    timestamp: Date.now(),
    kpis: [
      { label: 'Max Drawdown', value: `${(maxDD * 100).toFixed(2)}%`, color: maxDD > 0.2 ? 'negative' : 'warning' },
      { label: 'Peak→Trough', value: `${ddStart}→${ddEnd}`, color: 'neutral' },
      { label: 'Total return', value: `${((wealth - 1) * 100).toFixed(2)}%`, color: wealth > 1 ? 'positive' : 'negative' },
    ],
    charts: [{
      type: 'line',
      title: 'Drawdown',
      xLabel: 'Period', yLabel: 'Drawdown (%)',
      series: [{ label: 'Drawdown', data: ddPath, color: 'var(--color-negative)' }],
    }],
    formula: `MDD = \\max_t \\frac{Peak_t - Value_t}{Peak_t} = ${(maxDD * 100).toFixed(2)}\\%`,
  };
}

export function computeBetaAnalysis(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const assetVar = String(_p.assetVar ?? '');
  const mktVar = String(_p.marketVar ?? '');
  const R = data[assetVar] ?? [];
  const M = data[mktVar] ?? [];
  const n = Math.min(R.length, M.length);

  const meanR = R.slice(0, n).reduce((s, v) => s + v, 0) / n;
  const meanM = M.slice(0, n).reduce((s, v) => s + v, 0) / n;
  let covRM = 0, varM = 0;
  for (let i = 0; i < n; i++) {
    covRM += (R[i] - meanR) * (M[i] - meanM);
    varM += (M[i] - meanM) ** 2;
  }
  const beta = varM > 0 ? covRM / varM : 0;

  return {
    toolId: 'econ-77',
    toolLabel: 'Beta Analysis',
    toolLabelDe: 'Beta-Analyse',
    timestamp: Date.now(),
    kpis: [
      { label: 'β', value: beta.toFixed(4), color: beta > 1 ? 'warning' : 'neutral' },
      { label: 'Type', value: beta > 1.2 ? 'Aggressive' : beta > 0.8 ? 'Normal' : beta > 0 ? 'Defensive' : 'Contrarian', color: 'neutral' },
    ],
    formula: `\\beta = \\frac{Cov(R_i, R_m)}{Var(R_m)} = ${beta.toFixed(4)}`,
  };
}

export function computeTrackingError(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const portfolioVar = String(_p.portfolioVar ?? '');
  const benchVar = String(_p.benchmarkVar ?? '');
  const R = data[portfolioVar] ?? [];
  const B = data[benchVar] ?? [];
  const n = Math.min(R.length, B.length);

  const active = R.slice(0, n).map((v, i) => v - B[i]);
  const meanAct = active.reduce((s, v) => s + v, 0) / n;
  const te = Math.sqrt(active.reduce((s, v) => s + (v - meanAct) ** 2, 0) / (n - 1));

  return {
    toolId: 'econ-78',
    toolLabel: 'Tracking Error',
    toolLabelDe: 'Tracking Error',
    timestamp: Date.now(),
    kpis: [
      { label: 'TE (period)', value: `${(te * 100).toFixed(4)}%`, color: te > 0.05 ? 'warning' : 'neutral' },
      { label: 'TE (ann.)', value: `${(te * Math.sqrt(12) * 100).toFixed(4)}%`, color: 'neutral' },
      { label: 'Mean active R', value: `${(meanAct * 100).toFixed(4)}%`, color: meanAct > 0 ? 'positive' : 'negative' },
    ],
    formula: `TE = \\sigma(R_p - R_b) = ${(te * 100).toFixed(4)}\\%`,
  };
}

export function computeCalmarRatio(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const returnVar = String(_p.returnVar ?? '');
  const returns = data[returnVar] ?? [];
  const n = returns.length;

  const annReturn = returns.reduce((s, v) => s + v, 0) / n * 12;
  let wealth = 1, peak = 1, maxDD = 0;
  for (let i = 0; i < n; i++) {
    wealth *= (1 + returns[i]);
    if (wealth > peak) peak = wealth;
    const dd = (peak - wealth) / peak;
    if (dd > maxDD) maxDD = dd;
  }
  const calmar = maxDD > 0 ? annReturn / maxDD : 0;

  return {
    toolId: 'econ-79',
    toolLabel: 'Calmar Ratio',
    toolLabelDe: 'Calmar Ratio',
    timestamp: Date.now(),
    kpis: [
      { label: 'Calmar', value: calmar.toFixed(4), color: calmar > 1 ? 'positive' : calmar > 0 ? 'neutral' : 'negative' },
      { label: 'Ann. return', value: `${(annReturn * 100).toFixed(2)}%`, color: 'neutral' },
      { label: 'Max DD', value: `${(maxDD * 100).toFixed(2)}%`, color: 'negative' },
    ],
    formula: `Calmar = \\frac{R_{ann}}{MDD} = \\frac{${(annReturn * 100).toFixed(2)}\\%}{${(maxDD * 100).toFixed(2)}\\%} = ${calmar.toFixed(4)}`,
  };
}
