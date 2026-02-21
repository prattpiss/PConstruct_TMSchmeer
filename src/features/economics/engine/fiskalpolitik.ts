/* ============================================================
   FISKALPOLITIK — Engine
   Fiscal Multiplier, Debt Dynamics, Laffer Curve, Budget Mult.
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeFiscalMultiplier(p: Record<string, unknown>): EconToolResult {
  const mpc = Number(p.mpc ?? 0.8);
  const taxRate = Number(p.taxRate ?? 0.25);
  const importRate = Number(p.importRate ?? 0.15);
  const deltaG = Number(p.deltaG ?? 100);

  // Open-economy multiplier: k = 1 / (1 - mpc*(1-t) + m)
  const multiplier = 1 / (1 - mpc * (1 - taxRate) + importRate);
  const deltaY = multiplier * deltaG;
  const taxMultiplier = -mpc * multiplier;
  const balancedBudgetMult = multiplier + taxMultiplier;

  return {
    toolId: 'econ-47',
    toolLabel: 'Fiscal Multiplier',
    toolLabelDe: 'Fiskalmultiplikator',
    timestamp: Date.now(),
    kpis: [
      { label: 'Expenditure mult.', value: multiplier.toFixed(4), color: 'neutral' },
      { label: 'Tax multiplier', value: taxMultiplier.toFixed(4), color: 'neutral' },
      { label: 'ΔY', value: deltaY.toFixed(2), color: 'positive' },
      { label: 'Balanced budget mult.', value: balancedBudgetMult.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Fiscal Multiplier Analysis',
      headers: ['Multiplier', 'Value', 'Effect of ΔG'],
      rows: [
        ['Expenditure', Number(multiplier.toFixed(4)), Number(deltaY.toFixed(2))],
        ['Tax', Number(taxMultiplier.toFixed(4)), Number((taxMultiplier * deltaG).toFixed(2))],
        ['Balanced budget', Number(balancedBudgetMult.toFixed(4)), Number((balancedBudgetMult * deltaG).toFixed(2))],
      ],
      align: ['l', 'r', 'r'],
    }],
    formula: `k = \\frac{1}{1 - c(1-t) + m} = \\frac{1}{1-${mpc}(1-${taxRate})+${importRate}} = ${multiplier.toFixed(4)}`,
  };
}

export function computeDebtDynamics(p: Record<string, unknown>): EconToolResult {
  const d0 = Number(p.debtGDP ?? 60);
  const r = Number(p.interestRate ?? 0.03);
  const g = Number(p.gdpGrowth ?? 0.02);
  const pb = Number(p.primaryBalance ?? -2);
  const horizon = Number(p.horizon ?? 20);

  // d_{t+1} = d_t * (1+r)/(1+g) - pb
  const rg = (r - g) / (1 + g);

  const debtPath: { x: number; y: number }[] = [];
  let d = d0;
  for (let t = 0; t <= horizon; t++) {
    debtPath.push({ x: t, y: d });
    d = d * (1 + r) / (1 + g) - pb;
  }

  const sustainable = r <= g || pb >= rg * d0;

  return {
    toolId: 'econ-48',
    toolLabel: 'Debt Dynamics',
    toolLabelDe: 'Schuldendynamik',
    timestamp: Date.now(),
    kpis: [
      { label: 'd₀ (% GDP)', value: `${d0}%`, color: d0 > 90 ? 'negative' : d0 > 60 ? 'warning' : 'positive' },
      { label: 'r - g', value: `${((r - g) * 100).toFixed(2)}pp`, color: r > g ? 'warning' : 'positive' },
      { label: 'Sustainable?', value: sustainable ? 'Yes' : 'No', color: sustainable ? 'positive' : 'negative' },
      { label: 'd(T)', value: `${debtPath[debtPath.length - 1].y.toFixed(1)}%`, color: 'neutral' },
    ],
    tables: [{
      title: 'Debt Sustainability',
      headers: ['Metric', 'Value'],
      rows: [
        ['Initial d₀ (% GDP)', d0],
        ['Interest rate r', `${(r * 100).toFixed(1)}%`],
        ['GDP growth g', `${(g * 100).toFixed(1)}%`],
        ['Primary balance (% GDP)', pb],
        ['r - g', `${((r - g) * 100).toFixed(2)}pp`],
        ['d(T=final)', `${debtPath[debtPath.length - 1].y.toFixed(1)}%`],
        ['Sustainable', sustainable ? 'Yes' : 'No'],
      ],
      align: ['l', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Debt-to-GDP Path',
      xLabel: 'Year', yLabel: 'Debt/GDP (%)',
      series: [{ label: 'Debt/GDP', data: debtPath }],
    }],
    formula: `d_{t+1} = \\frac{1+r}{1+g} d_t - pb = \\frac{1+${r}}{1+${g}} d_t - (${pb})`,
  };
}

export function computeLafferCurve(p: Record<string, unknown>): EconToolResult {
  const maxRate = Number(p.maxRate ?? 1);
  const elasticity = Number(p.elasticity ?? 1.5);
  const baseIncome = Number(p.baseIncome ?? 1000);

  // Revenue = t * Y(t), Y(t) = Y0 * (1 - t)^ε
  const lafferData: { x: number; y: number }[] = [];
  let maxRevenue = 0;

  for (let t = 0; t <= maxRate; t += 0.01) {
    const taxBase = baseIncome * Math.pow(1 - t, elasticity);
    const revenue = t * taxBase;
    lafferData.push({ x: t * 100, y: revenue });
    if (revenue > maxRevenue) {
      maxRevenue = revenue;
    }
  }

  // Analytical: t* = 1/(1+ε)
  const analyticalOpt = 1 / (1 + elasticity);

  return {
    toolId: 'econ-49',
    toolLabel: 'Laffer Curve',
    toolLabelDe: 'Laffer-Kurve',
    timestamp: Date.now(),
    kpis: [
      { label: 't* (optimal)', value: `${(analyticalOpt * 100).toFixed(1)}%`, color: 'positive' },
      { label: 'Max revenue', value: maxRevenue.toFixed(2), color: 'positive' },
      { label: 'ε (elasticity)', value: elasticity.toFixed(2), color: 'neutral' },
    ],
    charts: [{
      type: 'line',
      title: 'Laffer Curve',
      titleDe: 'Laffer-Kurve',
      xLabel: 'Tax rate (%)', yLabel: 'Revenue',
      series: [{ label: 'Tax Revenue', data: lafferData }],
    }],
    formula: `t^* = \\frac{1}{1+\\varepsilon} = \\frac{1}{1+${elasticity}} = ${(analyticalOpt * 100).toFixed(1)}\\%`,
  };
}

export function computeBudgetMultiplier(p: Record<string, unknown>): EconToolResult {
  const deltaG = Number(p.deltaG ?? 100);
  const deltaT = Number(p.deltaT ?? 0);
  const mpc = Number(p.mpc ?? 0.8);
  const taxRate = Number(p.taxRate ?? 0.2);

  const spendMultiplier = 1 / (1 - mpc * (1 - taxRate));
  const taxMultiplier = (-mpc) / (1 - mpc * (1 - taxRate));
  const deltaY = spendMultiplier * deltaG + taxMultiplier * deltaT;
  const deltaBudget = deltaG - deltaT - taxRate * deltaY;
  const selfFinancing = taxRate * deltaY / Math.max(deltaG, 0.001);

  return {
    toolId: 'econ-50',
    toolLabel: 'Budget Impact Multiplier',
    toolLabelDe: 'Budgetmultiplikator',
    timestamp: Date.now(),
    kpis: [
      { label: 'ΔY', value: deltaY.toFixed(2), color: 'positive' },
      { label: 'ΔBudget', value: deltaBudget.toFixed(2), color: deltaBudget > 0 ? 'positive' : 'negative' },
      { label: 'Self-financing %', value: `${(selfFinancing * 100).toFixed(1)}%`, color: 'neutral' },
    ],
    tables: [{
      title: 'Budget Impact',
      headers: ['Effect', 'Value'],
      rows: [
        ['ΔG', deltaG],
        ['ΔT (lump sum)', deltaT],
        ['ΔY (output effect)', Number(deltaY.toFixed(2))],
        ['ΔTax revenue (t·ΔY)', Number((taxRate * deltaY).toFixed(2))],
        ['Net budget Δ', Number(deltaBudget.toFixed(2))],
        ['Self-financing', `${(selfFinancing * 100).toFixed(1)}%`],
      ],
      align: ['l', 'r'],
    }],
    formula: `\\Delta Y = k_G \\Delta G + k_T \\Delta T = ${spendMultiplier.toFixed(2)} \\cdot ${deltaG} + (${taxMultiplier.toFixed(2)}) \\cdot ${deltaT} = ${deltaY.toFixed(2)}`,
  };
}
