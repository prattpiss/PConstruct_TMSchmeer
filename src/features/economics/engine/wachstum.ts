/* ============================================================
   WACHSTUMSTHEORIE — Engine
   Solow-Swan, Augmented Solow (MRW), AK, Convergence, TFP
   ============================================================ */

import type { EconToolResult, EconResultChart } from '../types';

export function computeSolowSwan(p: Record<string, unknown>): EconToolResult {
  const s = Number(p.savingsRate ?? 0.2);
  const n = Number(p.popGrowth ?? 0.01);
  const delta = Number(p.depreciation ?? 0.05);
  const alpha = Number(p.alpha ?? 0.33);
  const A = Number(p.A ?? 1);
  const T = Number(p.horizon ?? 50);
  const k0 = Number(p.k0 ?? 1);

  // Steady state: k* = (sA/(n+δ))^(1/(1-α))
  const kStar = Math.pow((s * A) / (n + delta), 1 / (1 - alpha));
  const yStar = A * Math.pow(kStar, alpha);
  const cStar = (1 - s) * yStar;
  const iStar = s * yStar;

  // Golden rule: α*A*k^(α-1) = n + δ → k_gold = (αA/(n+δ))^(1/(1-α))
  const kGold = Math.pow((alpha * A) / (n + delta), 1 / (1 - alpha));
  const yGold = A * Math.pow(kGold, alpha);
  const cGold = yGold - (n + delta) * kGold;

  // Transition dynamics
  const kPath: { x: number; y: number }[] = [];
  const yPath: { x: number; y: number }[] = [];
  let k = k0;
  for (let t = 0; t <= T; t++) {
    const y = A * Math.pow(k, alpha);
    kPath.push({ x: t, y: k });
    yPath.push({ x: t, y });
    const kDot = s * y - (n + delta) * k;
    k = k + kDot;
    if (k < 0) k = 0.001;
  }

  const charts: EconResultChart[] = [{
    type: 'line',
    title: 'Solow Transition Dynamics',
    titleDe: 'Solow Übergangsdynamiken',
    xLabel: 'Time', yLabel: 'Capital per worker (k)',
    series: [{ label: 'k(t)', data: kPath }],
  }];

  return {
    toolId: 'econ-35',
    toolLabel: 'Solow-Swan Model',
    toolLabelDe: 'Solow-Swan-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'k*', value: kStar.toFixed(4), color: 'positive' },
      { label: 'y*', value: yStar.toFixed(4), color: 'positive' },
      { label: 'c*', value: cStar.toFixed(4), color: 'neutral' },
      { label: 'k_gold', value: kGold.toFixed(4), color: 'neutral' },
      { label: 'c_gold', value: cGold.toFixed(4), color: 'positive' },
    ],
    tables: [{
      title: 'Solow Steady State',
      headers: ['Variable', 'Steady State', 'Golden Rule'],
      rows: [
        ['k*', Number(kStar.toFixed(4)), Number(kGold.toFixed(4))],
        ['y*', Number(yStar.toFixed(4)), Number(yGold.toFixed(4))],
        ['c*', Number(cStar.toFixed(4)), Number(cGold.toFixed(4))],
        ['i*', Number(iStar.toFixed(4)), Number(((n + delta) * kGold).toFixed(4))],
        ['s needed for gold', `${(alpha).toFixed(2)}`, `${alpha.toFixed(2)}`],
      ],
      align: ['l', 'r', 'r'],
    }],
    charts,
    formula: `k^* = \\left(\\frac{sA}{n+\\delta}\\right)^{\\frac{1}{1-\\alpha}} = ${kStar.toFixed(4)}`,
  };
}

export function computeAugmentedSolow(p: Record<string, unknown>): EconToolResult {
  const s = Number(p.savingsRate ?? 0.2);
  const sH = Number(p.humanCapRate ?? 0.1);
  const n = Number(p.popGrowth ?? 0.01);
  const g = Number(p.techGrowth ?? 0.02);
  const delta = Number(p.depreciation ?? 0.05);
  const alpha = Number(p.alpha ?? 0.33);
  const beta = Number(p.beta ?? 0.33);

  // MRW: k* and h* in augmented Solow
  // k* = [s^(1-β) * sH^β / (n+g+δ)]^(1/(1-α-β))
  const denom = n + g + delta;
  const kStar = Math.pow(Math.pow(s, 1 - beta) * Math.pow(sH, beta) / denom, 1 / (1 - alpha - beta));
  const hStar = Math.pow(Math.pow(s, alpha) * Math.pow(sH, 1 - alpha) / denom, 1 / (1 - alpha - beta));
  const yStar = Math.pow(kStar, alpha) * Math.pow(hStar, beta);
  const lnYStar = Math.log(yStar);
  const convergenceSpeed = (1 - alpha - beta) * (n + g + delta);

  return {
    toolId: 'econ-36',
    toolLabel: 'Augmented Solow (MRW)',
    toolLabelDe: 'Augmented Solow (MRW)',
    timestamp: Date.now(),
    kpis: [
      { label: 'y*', value: yStar.toFixed(4), color: 'positive' },
      { label: 'ln(y*)', value: lnYStar.toFixed(4), color: 'neutral' },
      { label: 'λ (convergence)', value: convergenceSpeed.toFixed(4), color: 'neutral' },
      { label: 'Half-life (yrs)', value: (Math.log(2) / convergenceSpeed).toFixed(1), color: 'neutral' },
    ],
    tables: [{
      title: 'Mankiw-Romer-Weil Model',
      headers: ['Variable', 'Value'],
      rows: [
        ['k*', Number(kStar.toFixed(4))],
        ['h*', Number(hStar.toFixed(4))],
        ['y*', Number(yStar.toFixed(4))],
        ['Convergence speed λ', Number(convergenceSpeed.toFixed(4))],
        ['Half-life', `${(Math.log(2) / convergenceSpeed).toFixed(1)} years`],
        ['α (physical cap.)', alpha],
        ['β (human cap.)', beta],
      ],
      align: ['l', 'r'],
    }],
    formula: `\\ln y^* = \\frac{\\alpha}{1-\\alpha-\\beta}\\ln s + \\frac{\\beta}{1-\\alpha-\\beta}\\ln s_H - \\frac{\\alpha+\\beta}{1-\\alpha-\\beta}\\ln(n+g+\\delta)`,
  };
}

export function computeAKModel(p: Record<string, unknown>): EconToolResult {
  const A = Number(p.A ?? 0.3);
  const s = Number(p.savingsRate ?? 0.2);
  const delta = Number(p.depreciation ?? 0.05);
  const n = Number(p.popGrowth ?? 0.01);
  const k0 = Number(p.k0 ?? 10);
  const T = Number(p.horizon ?? 30);

  const growthRate = s * A - delta - n;

  const kPath: { x: number; y: number }[] = [];
  const yPath: { x: number; y: number }[] = [];
  let k = k0;
  for (let t = 0; t <= T; t++) {
    kPath.push({ x: t, y: k });
    yPath.push({ x: t, y: A * k });
    k = k * (1 + growthRate);
  }

  return {
    toolId: 'econ-37',
    toolLabel: 'AK Model',
    toolLabelDe: 'AK-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'Growth rate', labelDe: 'Wachstumsrate', value: `${(growthRate * 100).toFixed(2)}%`, color: growthRate > 0 ? 'positive' : 'negative' },
      { label: 'A', value: A.toFixed(3), color: 'neutral' },
      { label: 'No convergence', labelDe: 'Keine Konvergenz', value: 'Endogenous growth', color: 'warning' },
    ],
    tables: [{
      title: 'AK Growth Model',
      headers: ['Parameter', 'Value'],
      rows: [
        ['A', A],
        ['s', s],
        ['δ', delta],
        ['n', n],
        ['g = sA - δ - n', `${(growthRate * 100).toFixed(2)}%`],
      ],
      align: ['l', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Output Path Y(t)',
      xLabel: 'Time', yLabel: 'Y',
      series: [{ label: 'Y = Ak', data: yPath }],
    }],
    formula: `g = sA - \\delta - n = ${s} \\cdot ${A} - ${delta} - ${n} = ${(growthRate * 100).toFixed(2)}\\%`,
  };
}

export function computeConvergenceAnalysis(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const initialVar = String(_p.initialGDP ?? '');
  const growthVar = String(_p.growthRate ?? '');
  const initial = data[initialVar] ?? [];
  const growth = data[growthVar] ?? [];
  const n = Math.min(initial.length, growth.length);

  // Unconditional: regress growth on ln(initial GDP)
  const logInit = initial.slice(0, n).map(v => Math.log(Math.max(v, 0.001)));
  const meanX = logInit.reduce((s, v) => s + v, 0) / Math.max(n, 1);
  const meanY = growth.slice(0, n).reduce((s, v) => s + v, 0) / Math.max(n, 1);

  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (logInit[i] - meanX) * (growth[i] - meanY);
    den += (logInit[i] - meanX) ** 2;
  }
  const beta = den > 0 ? num / den : 0;
  const converges = beta < 0;

  const scatterData = Array.from({ length: n }, (_, i) => ({ x: logInit[i], y: growth[i] }));

  return {
    toolId: 'econ-38',
    toolLabel: 'Convergence Analysis',
    toolLabelDe: 'Konvergenzanalyse',
    timestamp: Date.now(),
    kpis: [
      { label: 'β-convergence', value: beta.toFixed(6), color: converges ? 'positive' : 'warning' },
      { label: 'Converges?', value: converges ? 'Yes (β < 0)' : 'No (β ≥ 0)', color: converges ? 'positive' : 'negative' },
      { label: 'Speed λ', value: converges ? (-Math.log(1 + beta)).toFixed(4) : 'N/A', color: 'neutral' },
    ],
    charts: [{
      type: 'scatter',
      title: 'β-Convergence',
      xLabel: 'ln(Initial GDP)', yLabel: 'Growth rate',
      series: [{ label: 'Countries', data: scatterData }],
    }],
    formula: `g_{i,t} = \\alpha + \\beta \\ln(y_{i,0}) + \\epsilon_i, \\quad \\hat{\\beta} = ${beta.toFixed(6)}`,
  };
}

export function computeTotalFactorProductivity(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const gdpVar = String(_p.gdpVar ?? '');
  const capitalVar = String(_p.capitalVar ?? '');
  const laborVar = String(_p.laborVar ?? '');
  const alpha = Number(_p.alpha ?? 0.33);

  const gdp = data[gdpVar] ?? [];
  const capital = data[capitalVar] ?? [];
  const labor = data[laborVar] ?? [];
  const n = Math.min(gdp.length, capital.length, labor.length);

  const tfpSeries: { x: number; y: number }[] = [];
  const tfpGrowth: (string | number)[][] = [];

  for (let i = 0; i < n; i++) {
    const tfp = capital[i] > 0 && labor[i] > 0
      ? gdp[i] / (Math.pow(capital[i], alpha) * Math.pow(labor[i], 1 - alpha))
      : 0;
    tfpSeries.push({ x: i, y: tfp });
    if (i > 0 && tfpSeries[i - 1].y > 0) {
      const gTFP = (tfp - tfpSeries[i - 1].y) / tfpSeries[i - 1].y;
      tfpGrowth.push([`${i - 1}→${i}`, Number(gTFP.toFixed(6))]);
    }
  }

  const avgTFPGrowth = tfpGrowth.length > 0
    ? tfpGrowth.reduce((s, r) => s + Number(r[1]), 0) / tfpGrowth.length
    : 0;

  return {
    toolId: 'econ-39',
    toolLabel: 'Total Factor Productivity',
    toolLabelDe: 'Totale Faktorproduktivität',
    timestamp: Date.now(),
    kpis: [
      { label: 'Avg TFP growth', value: `${(avgTFPGrowth * 100).toFixed(3)}%`, color: avgTFPGrowth > 0 ? 'positive' : 'negative' },
      { label: 'Latest TFP', value: tfpSeries.length > 0 ? tfpSeries[tfpSeries.length - 1].y.toFixed(4) : 'N/A', color: 'neutral' },
    ],
    charts: [{
      type: 'line',
      title: 'TFP Over Time (Solow Residual)',
      xLabel: 'Period', yLabel: 'TFP',
      series: [{ label: 'TFP', data: tfpSeries }],
    }],
    formula: `TFP = \\frac{Y}{K^\\alpha L^{1-\\alpha}}`,
  };
}
