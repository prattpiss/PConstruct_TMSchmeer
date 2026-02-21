/* ============================================================
   RISIKO- & ENTSCHEIDUNGSTHEORIE — Engine
   Expected Utility, Arrow-Pratt, Certainty Equivalent,
   Risk Premium, Stochastic Dominance
   ============================================================ */

import type { EconToolResult } from '../types';

// Utility function helpers
function utilityFn(type: string, gamma: number, w: number): number {
  if (type === 'cara') return -Math.exp(-gamma * w);
  if (type === 'crra') return gamma === 1 ? Math.log(w) : Math.pow(w, 1 - gamma) / (1 - gamma);
  // quadratic
  return w - (gamma / 2) * w * w;
}

function utilityDerivative(type: string, gamma: number, w: number): number {
  if (type === 'cara') return gamma * Math.exp(-gamma * w);
  if (type === 'crra') return Math.pow(w, -gamma);
  return 1 - gamma * w;
}

function utilitySecondDerivative(type: string, gamma: number, w: number): number {
  if (type === 'cara') return -gamma * gamma * Math.exp(-gamma * w);
  if (type === 'crra') return -gamma * Math.pow(w, -gamma - 1);
  return -gamma;
}

export function computeExpectedUtility(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const utilFunc = String(p.utilFunc ?? 'crra');
  const gamma = Number(p.gamma ?? 2);
  const wealth = Number(p.wealth ?? 100);
  const payoffs = data[String(p.payoffVar ?? '')] ?? [];
  const probs = data[String(p.probVar ?? '')] ?? [];

  let eu = 0, ew = 0;
  const n = payoffs.length;
  if (n > 0 && probs.length === n) {
    for (let i = 0; i < n; i++) {
      eu += probs[i] * utilityFn(utilFunc, gamma, wealth + payoffs[i]);
      ew += probs[i] * payoffs[i];
    }
  } else if (n > 0) {
    // Equal probability
    for (let i = 0; i < n; i++) {
      eu += utilityFn(utilFunc, gamma, wealth + payoffs[i]) / n;
      ew += payoffs[i] / n;
    }
  } else {
    eu = utilityFn(utilFunc, gamma, wealth);
    ew = wealth;
  }

  const uWealth = utilityFn(utilFunc, gamma, wealth);

  return {
    toolId: 'econ-23',
    toolLabel: 'Expected Utility',
    toolLabelDe: 'Erwartungsnutzentheorie',
    timestamp: Date.now(),
    kpis: [
      { label: 'E[U(W+X)]', value: eu.toFixed(6), color: 'neutral' },
      { label: 'U(W)', value: uWealth.toFixed(6), color: 'neutral' },
      { label: 'E[X]', value: ew.toFixed(4), color: ew >= 0 ? 'positive' : 'negative' },
      { label: 'Accept gamble?', value: eu >= uWealth ? 'Yes' : 'No', color: eu >= uWealth ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'Expected Utility Analysis',
      headers: ['Metric', 'Value'],
      rows: [
        ['Utility function', utilFunc.toUpperCase()],
        ['γ (risk aversion)', gamma],
        ['Initial wealth W', wealth],
        ['E[U(W+X)]', Number(eu.toFixed(6))],
        ['U(W)', Number(uWealth.toFixed(6))],
        ['E[X]', Number(ew.toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    formula: `EU = E[u(W+X)] = ${eu.toFixed(6)}`,
  };
}

export function computeArrowPratt(p: Record<string, unknown>): EconToolResult {
  const raType = String(p.raType ?? 'crra');
  const gamma = Number(p.gamma ?? 2);
  const wealth = Number(p.wealth ?? 100);

  let ara = 0, rra = 0;
  const utilType = raType.includes('ara') || raType === 'cara' || raType === 'dara' || raType === 'iara' ? 'cara' : 'crra';

  const uPrime = utilityDerivative(utilType, gamma, wealth);
  const uDoublePrime = utilitySecondDerivative(utilType, gamma, wealth);

  ara = uPrime !== 0 ? -uDoublePrime / uPrime : 0;
  rra = ara * wealth;

  // Classify
  const araType = raType.includes('cara') ? 'Constant' : raType.includes('dara') ? 'Decreasing' : raType.includes('iara') ? 'Increasing' : 'N/A';
  const rraType = raType.includes('crra') ? 'Constant' : raType.includes('drra') ? 'Decreasing' : raType.includes('irra') ? 'Increasing' : 'N/A';

  // ARA as function of wealth
  const araData: { x: number; y: number }[] = [];
  for (let w = 10; w <= wealth * 3; w += 5) {
    const up = utilityDerivative(utilType, gamma, w);
    const upp = utilitySecondDerivative(utilType, gamma, w);
    if (up !== 0) araData.push({ x: w, y: -upp / up });
  }

  return {
    toolId: 'econ-24',
    toolLabel: 'Arrow-Pratt Risk Measures',
    toolLabelDe: 'Risikoaversionsmaße (Arrow-Pratt)',
    timestamp: Date.now(),
    kpis: [
      { label: 'ARA(W)', value: ara.toFixed(6), color: 'neutral' },
      { label: 'RRA(W)', value: rra.toFixed(6), color: 'neutral' },
      { label: 'ARA type', value: araType, color: 'neutral' },
      { label: 'RRA type', value: rraType, color: 'neutral' },
    ],
    tables: [{
      title: 'Risk Aversion Measures',
      headers: ['Measure', 'Value'],
      rows: [
        ['γ', gamma],
        ['Wealth W', wealth],
        ["u'(W)", Number(uPrime.toFixed(6))],
        ["u''(W)", Number(uDoublePrime.toFixed(6))],
        ['ARA(W) = -u\'\'/u\'', Number(ara.toFixed(6))],
        ['RRA(W) = W · ARA(W)', Number(rra.toFixed(6))],
      ],
      align: ['l', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'ARA as function of wealth',
      xLabel: 'Wealth W', yLabel: 'ARA(W)',
      series: [{ label: 'ARA(W)', data: araData }],
    }],
    formula: `ARA(W) = -\\frac{u''(W)}{u'(W)} = ${ara.toFixed(6)}, \\quad RRA(W) = W \\cdot ARA(W) = ${rra.toFixed(6)}`,
  };
}

export function computeCertaintyEquivalent(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const utilFunc = String(p.utilFunc ?? 'crra');
  const gamma = Number(p.gamma ?? 2);
  const payoffs = data[String(p.payoffVar ?? '')] ?? [];
  const n = payoffs.length;

  // E[U(X)]
  let eu = 0;
  for (let i = 0; i < n; i++) {
    eu += utilityFn(utilFunc, gamma, Math.max(payoffs[i], 0.001)) / n;
  }

  // CE: u(CE) = E[U(X)] → invert
  let ce = 0;
  if (utilFunc === 'cara') {
    ce = -Math.log(-eu) / gamma;
  } else if (utilFunc === 'crra') {
    ce = gamma === 1 ? Math.exp(eu) : Math.pow(eu * (1 - gamma), 1 / (1 - gamma));
  } else {
    // Quadratic: solve quadratic
    const disc = 1 - 2 * gamma * eu;
    ce = disc >= 0 ? (1 - Math.sqrt(disc)) / gamma : 0;
  }

  const ew = payoffs.reduce((s, v) => s + v, 0) / Math.max(n, 1);
  const riskPremium = ew - ce;

  return {
    toolId: 'econ-25',
    toolLabel: 'Certainty Equivalent',
    toolLabelDe: 'Sicherheitsäquivalent',
    timestamp: Date.now(),
    kpis: [
      { label: 'CE', value: ce.toFixed(4), color: 'neutral' },
      { label: 'E[W]', value: ew.toFixed(4), color: 'neutral' },
      { label: 'Risk Premium', labelDe: 'Risikoprämie', value: riskPremium.toFixed(4), color: riskPremium > 0 ? 'warning' : 'positive' },
    ],
    tables: [{
      title: 'Certainty Equivalent',
      headers: ['Metric', 'Value'],
      rows: [
        ['E[U(X)]', Number(eu.toFixed(6))],
        ['CE', Number(ce.toFixed(4))],
        ['E[X]', Number(ew.toFixed(4))],
        ['Risk premium π', Number(riskPremium.toFixed(4))],
        ['Risk attitude', riskPremium > 0 ? 'Risk averse' : riskPremium < 0 ? 'Risk loving' : 'Risk neutral'],
      ],
      align: ['l', 'r'],
    }],
    formula: `CE: u(CE) = E[u(X)] \\Rightarrow CE = ${ce.toFixed(4)}, \\quad \\pi = E[X] - CE = ${riskPremium.toFixed(4)}`,
  };
}

export function computeRiskPremium(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  // Essentially identical to CE but focused on π
  const result = computeCertaintyEquivalent(p, data);
  return { ...result, toolId: 'econ-26', toolLabel: 'Risk Premium', toolLabelDe: 'Risikoprämie' };
}

export function computeStochasticDominance(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const var1 = String(_p.returnVar1 ?? '');
  const var2 = String(_p.returnVar2 ?? '');
  const r1 = [...(data[var1] ?? [])].sort((a, b) => a - b);
  const r2 = [...(data[var2] ?? [])].sort((a, b) => a - b);

  // FSD: F1(x) ≤ F2(x) for all x → 1 dominates 2
  // SSD: ∫F1(x)dx ≤ ∫F2(x)dx for all x
  const points = 100;
  const allVals = [...r1, ...r2];
  const minV = Math.min(...allVals);
  const maxV = Math.max(...allVals);
  const step = (maxV - minV) / points;

  let fsd1dom2 = true, fsd2dom1 = true;
  let ssd1dom2 = true, ssd2dom1 = true;
  let cumInt1 = 0, cumInt2 = 0;

  for (let i = 0; i <= points; i++) {
    const x = minV + i * step;
    const f1 = r1.filter(v => v <= x).length / r1.length;
    const f2 = r2.filter(v => v <= x).length / r2.length;
    if (f1 > f2) fsd1dom2 = false;
    if (f2 > f1) fsd2dom1 = false;
    cumInt1 += f1 * step;
    cumInt2 += f2 * step;
    if (cumInt1 > cumInt2 + 1e-10) ssd1dom2 = false;
    if (cumInt2 > cumInt1 + 1e-10) ssd2dom1 = false;
  }

  const fsdResult = fsd1dom2 && !fsd2dom1 ? 'Var 1 FSD Var 2' : fsd2dom1 && !fsd1dom2 ? 'Var 2 FSD Var 1' : 'No FSD';
  const ssdResult = ssd1dom2 && !ssd2dom1 ? 'Var 1 SSD Var 2' : ssd2dom1 && !ssd1dom2 ? 'Var 2 SSD Var 1' : 'No SSD';

  return {
    toolId: 'econ-27',
    toolLabel: 'Stochastic Dominance',
    toolLabelDe: 'Stochastische Dominanz',
    timestamp: Date.now(),
    kpis: [
      { label: 'FSD', value: fsdResult, color: fsdResult.includes('No') ? 'warning' : 'positive' },
      { label: 'SSD', value: ssdResult, color: ssdResult.includes('No') ? 'warning' : 'positive' },
      { label: 'Mean Var 1', value: (r1.reduce((s, v) => s + v, 0) / r1.length).toFixed(4), color: 'neutral' },
      { label: 'Mean Var 2', value: (r2.reduce((s, v) => s + v, 0) / r2.length).toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Stochastic Dominance Test',
      headers: ['Order', 'Result'],
      rows: [
        ['FSD (1st order)', fsdResult],
        ['SSD (2nd order)', ssdResult],
      ],
      align: ['l', 'l'],
    }],
    notes: 'FSD: all rational agents prefer A. SSD: all risk-averse agents prefer A. TSD: all agents with decreasing absolute risk aversion prefer A.',
    formula: `FSD: F_1(x) \\leq F_2(x) \\ \\forall x`,
  };
}
