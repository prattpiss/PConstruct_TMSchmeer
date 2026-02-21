/* ============================================================
   KONSUMTHEORIE — Engine
   Nutzenfunktionen, Nachfrage, Elastizität, Surplus, Engel
   ============================================================ */

import type { EconToolResult, EconResultKPI, EconResultTable, EconResultChart } from '../types';

// ── Utility Functions ───────────────────────────────────────

export function computeUtilityFunctions(p: Record<string, unknown>): EconToolResult {
  const utilType = String(p.utilType ?? 'cobb-douglas');
  const alpha = Number(p.alpha ?? 0.5);
  const beta = Number(p.beta ?? 0.5);
  const sigma = Number(p.sigma ?? 0.5);
  const budget = Number(p.budget ?? 100);
  const p1 = Number(p.p1 ?? 10);
  const p2 = Number(p.p2 ?? 20);

  const kpis: EconResultKPI[] = [];
  const tables: EconResultTable[] = [];
  const charts: EconResultChart[] = [];

  let x1Opt = 0, x2Opt = 0, utilOpt = 0, mrs = 0;

  if (utilType === 'cobb-douglas') {
    // U = x1^α * x2^β → Optimal: x1* = αM/p1, x2* = βM/p2  (with α+β normalised)
    const sum = alpha + beta;
    const a = alpha / sum;
    const b = beta / sum;
    x1Opt = (a * budget) / p1;
    x2Opt = (b * budget) / p2;
    utilOpt = Math.pow(x1Opt, a) * Math.pow(x2Opt, b);
    mrs = (a * x2Opt) / (b * x1Opt);
  } else if (utilType === 'ces') {
    // CES: U = (α*x1^ρ + (1-α)*x2^ρ)^(1/ρ), ρ = (σ-1)/σ
    const rho = (sigma - 1) / sigma;
    const alphaRatio = (alpha / (1 - alpha));
    x1Opt = budget / (p1 + p2 * Math.pow(alphaRatio * (p2 / p1), sigma - 1 ? 1 : 0));
    // Simplified CES demand
    x1Opt = budget * Math.pow(alpha, sigma) * Math.pow(p1, -sigma) /
            (Math.pow(alpha, sigma) * Math.pow(p1, 1 - sigma) + Math.pow(1 - alpha, sigma) * Math.pow(p2, 1 - sigma));
    x2Opt = budget * Math.pow(1 - alpha, sigma) * Math.pow(p2, -sigma) /
            (Math.pow(alpha, sigma) * Math.pow(p1, 1 - sigma) + Math.pow(1 - alpha, sigma) * Math.pow(p2, 1 - sigma));
    utilOpt = Math.pow(alpha * Math.pow(x1Opt, rho) + (1 - alpha) * Math.pow(x2Opt, rho), 1 / rho);
    mrs = (alpha / (1 - alpha)) * Math.pow(x2Opt / x1Opt, 1 - rho);
  } else if (utilType === 'leontief') {
    // U = min(x1/α, x2/β) → x1/α = x2/β and p1*x1 + p2*x2 = M
    x1Opt = (alpha * budget) / (alpha * p1 + beta * p2);
    x2Opt = (beta * budget) / (alpha * p1 + beta * p2);
    utilOpt = Math.min(x1Opt / alpha, x2Opt / beta);
    mrs = Infinity; // undefined at kink
  } else {
    // Quasilinear: U = x1 + α*ln(x2)
    x2Opt = Math.min(alpha * p1 / p2, budget / p2);
    x1Opt = (budget - p2 * x2Opt) / p1;
    utilOpt = x1Opt + alpha * Math.log(Math.max(x2Opt, 0.001));
    mrs = x2Opt > 0 ? alpha / x2Opt : Infinity;
  }

  const mu1 = utilType === 'cobb-douglas' ? alpha * utilOpt / x1Opt : 0;
  const mu2 = utilType === 'cobb-douglas' ? beta * utilOpt / x2Opt : 0;

  kpis.push(
    { label: 'x₁*', labelDe: 'x₁*', value: x1Opt.toFixed(4), color: 'neutral' },
    { label: 'x₂*', labelDe: 'x₂*', value: x2Opt.toFixed(4), color: 'neutral' },
    { label: 'U(x*)', labelDe: 'U(x*)', value: utilOpt.toFixed(4), color: 'positive' },
    { label: 'MRS₁₂', labelDe: 'MRS₁₂', value: isFinite(mrs) ? mrs.toFixed(4) : '∞', color: 'neutral' },
  );

  tables.push({
    title: 'Optimal Consumption Bundle',
    titleDe: 'Optimales Konsumbündel',
    headers: ['Parameter', 'Value'],
    headersDe: ['Parameter', 'Wert'],
    rows: [
      ['Type', utilType],
      ['α', alpha],
      ['β', beta],
      ['Budget M', budget],
      ['p₁', p1],
      ['p₂', p2],
      ['x₁*', Number(x1Opt.toFixed(4))],
      ['x₂*', Number(x2Opt.toFixed(4))],
      ['U(x₁*, x₂*)', Number(utilOpt.toFixed(4))],
      ['MRS₁₂', isFinite(mrs) ? Number(mrs.toFixed(4)) : '∞'],
      ['MU₁ (CD)', Number(mu1.toFixed(4))],
      ['MU₂ (CD)', Number(mu2.toFixed(4))],
    ],
    align: ['l', 'r'],
  });

  // Indifference curve data
  const icData: { x: number; y: number }[] = [];
  for (let x = 0.1; x <= budget / p1 * 2; x += 0.5) {
    let y = 0;
    if (utilType === 'cobb-douglas') {
      const sum = alpha + beta;
      const a = alpha / sum, b = beta / sum;
      y = Math.pow(utilOpt / Math.pow(x, a), 1 / b);
    } else if (utilType === 'leontief') {
      y = utilOpt * beta;
    } else {
      y = Math.exp((utilOpt - x) / Math.max(alpha, 0.001));
    }
    if (isFinite(y) && y > 0 && y < budget / p2 * 3) {
      icData.push({ x, y });
    }
  }

  // Budget line
  const blData = [
    { x: 0, y: budget / p2 },
    { x: budget / p1, y: 0 },
  ];

  charts.push({
    type: 'line',
    title: 'Indifference Curve & Budget Line',
    titleDe: 'Indifferenzkurve & Budgetgerade',
    xLabel: 'x₁',
    yLabel: 'x₂',
    series: [
      { label: `IC (U=${utilOpt.toFixed(2)})`, data: icData, color: 'var(--color-accent)' },
      { label: 'Budget Line', data: blData, color: 'var(--color-warning)' },
    ],
  });

  return {
    toolId: 'econ-1',
    toolLabel: 'Utility Functions',
    toolLabelDe: 'Nutzenfunktionen',
    timestamp: Date.now(),
    kpis,
    tables,
    charts,
    formula: utilType === 'cobb-douglas'
      ? `U(x_1,x_2) = x_1^{${alpha}} \\cdot x_2^{${beta}}`
      : utilType === 'ces'
        ? `U = \\left[\\alpha x_1^\\rho + (1-\\alpha) x_2^\\rho\\right]^{1/\\rho}`
        : utilType === 'leontief'
          ? `U = \\min\\left(\\frac{x_1}{\\alpha}, \\frac{x_2}{\\beta}\\right)`
          : `U = x_1 + \\alpha \\ln(x_2)`,
  };
}

// ── Demand Functions ────────────────────────────────────────

export function computeDemandFunctions(p: Record<string, unknown>): EconToolResult {
  const alpha = Number(p.alpha ?? 0.5);
  const p1 = Number(p.p1 ?? 10);
  const p2 = Number(p.p2 ?? 20);
  const income = Number(p.income ?? 100);
  const demandType = String(p.demandType ?? 'marshallian');

  const kpis: EconResultKPI[] = [];

  // Cobb-Douglas demand (Marshallian)
  const x1M = (alpha * income) / p1;
  const x2M = ((1 - alpha) * income) / p2;

  // Hicksian - for given utility level
  const utilityLevel = Number(p.utilityLevel ?? (Math.pow(x1M, alpha) * Math.pow(x2M, 1 - alpha)));
  const x1H = utilityLevel * Math.pow((alpha * p2) / ((1 - alpha) * p1), 1 - alpha);
  const x2H = utilityLevel * Math.pow(((1 - alpha) * p1) / (alpha * p2), alpha);

  if (demandType === 'marshallian') {
    kpis.push(
      { label: 'x₁ᴹ (Marshallian)', value: x1M.toFixed(4), color: 'neutral' },
      { label: 'x₂ᴹ (Marshallian)', value: x2M.toFixed(4), color: 'neutral' },
      { label: 'Expenditure share x₁', value: `${(alpha * 100).toFixed(1)}%`, color: 'neutral' },
    );
  } else {
    kpis.push(
      { label: 'x₁ᴴ (Hicksian)', value: x1H.toFixed(4), color: 'neutral' },
      { label: 'x₂ᴴ (Hicksian)', value: x2H.toFixed(4), color: 'neutral' },
      { label: 'Min. expenditure', value: (p1 * x1H + p2 * x2H).toFixed(2), color: 'neutral' },
    );
  }

  // Demand curve: vary p1 and plot x1
  const demandCurve: { x: number; y: number }[] = [];
  for (let pr = 1; pr <= p1 * 5; pr += 0.5) {
    demandCurve.push({ x: (alpha * income) / pr, y: pr });
  }

  return {
    toolId: 'econ-2',
    toolLabel: 'Demand Functions',
    toolLabelDe: 'Nachfragefunktionen',
    timestamp: Date.now(),
    kpis,
    tables: [{
      title: 'Demand Analysis',
      titleDe: 'Nachfrageanalyse',
      headers: ['Measure', 'Good 1', 'Good 2'],
      rows: [
        ['Marshallian demand', Number(x1M.toFixed(4)), Number(x2M.toFixed(4))],
        ['Hicksian demand', Number(x1H.toFixed(4)), Number(x2H.toFixed(4))],
        ['Price', p1, p2],
        ['Share of budget', `${(alpha * 100).toFixed(1)}%`, `${((1 - alpha) * 100).toFixed(1)}%`],
      ],
      align: ['l', 'r', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Demand Curve (Good 1)',
      xLabel: 'Quantity',
      yLabel: 'Price',
      series: [{ label: 'Marshallian Demand', data: demandCurve }],
    }],
    formula: `x_1^M = \\frac{\\alpha M}{p_1} = \\frac{${alpha} \\cdot ${income}}{${p1}} = ${x1M.toFixed(2)}`,
  };
}

// ── Price/Income Elasticity ─────────────────────────────────

export function computeElasticity(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const priceVar = String(p.priceVar ?? '');
  const quantityVar = String(p.quantityVar ?? '');
  const elastType = String(p.elastType ?? 'point');

  const prices = data[priceVar] ?? [];
  const quantities = data[quantityVar] ?? [];
  const n = Math.min(prices.length, quantities.length);

  const kpis: EconResultKPI[] = [];
  const rows: (string | number)[][] = [];

  if (n >= 2 && elastType === 'point') {
    // Point elasticity at each observation using midpoint approximation
    for (let i = 1; i < n; i++) {
      const dp = prices[i] - prices[i - 1];
      const dq = quantities[i] - quantities[i - 1];
      const avgP = (prices[i] + prices[i - 1]) / 2;
      const avgQ = (quantities[i] + quantities[i - 1]) / 2;
      const e = avgQ !== 0 && dp !== 0 ? (dq / dp) * (avgP / avgQ) : 0;
      rows.push([`Obs ${i}→${i + 1}`, Number(e.toFixed(4))]);
    }
    const avgElast = rows.reduce((s, r) => s + Number(r[1]), 0) / rows.length;
    kpis.push({ label: 'Avg. elasticity', labelDe: 'Mittlere Elastizität', value: avgElast.toFixed(4), color: Math.abs(avgElast) > 1 ? 'warning' : 'neutral' });
  } else if (n >= 2) {
    // Arc elasticity
    const dp = prices[n - 1] - prices[0];
    const dq = quantities[n - 1] - quantities[0];
    const avgP = (prices[0] + prices[n - 1]) / 2;
    const avgQ = (quantities[0] + quantities[n - 1]) / 2;
    const arcE = avgQ !== 0 && dp !== 0 ? (dq / dp) * (avgP / avgQ) : 0;
    kpis.push({ label: 'Arc elasticity', labelDe: 'Bogenelastizität', value: arcE.toFixed(4), color: Math.abs(arcE) > 1 ? 'warning' : 'neutral' });
    rows.push(['Arc (first→last)', Number(arcE.toFixed(4))]);
  }

  return {
    toolId: 'econ-3',
    toolLabel: 'Price/Income Elasticity',
    toolLabelDe: 'Preis-/Einkommenselastizität',
    timestamp: Date.now(),
    kpis,
    tables: [{ title: 'Elasticity', headers: ['Interval', 'Elasticity ε'], rows, align: ['l', 'r'] }],
    formula: `\\varepsilon = \\frac{\\Delta Q / Q}{\\Delta P / P}`,
  };
}

// ── Consumer / Producer Surplus ─────────────────────────────

export function computeSurplus(p: Record<string, unknown>): EconToolResult {
  const a = Number(p.demandIntercept ?? 100);
  const b = Number(p.demandSlope ?? -2);
  const c = Number(p.supplyIntercept ?? 10);
  const d = Number(p.supplySlope ?? 1);

  // Equilibrium: a + b*Q = c + d*Q → Q* = (a-c)/(d-b), P* = a + b*Q*
  const qStar = (a - c) / (d - b);
  const pStar = a + b * qStar;

  const cs = 0.5 * Math.abs(b) * qStar * qStar; // = 0.5 * (a - P*) * Q*
  const ps = 0.5 * d * qStar * qStar;            // = 0.5 * (P* - c) * Q*
  const totalWelfare = cs + ps;

  return {
    toolId: 'econ-4',
    toolLabel: 'Consumer/Producer Surplus',
    toolLabelDe: 'Konsumenten-/Produzentenrente',
    timestamp: Date.now(),
    kpis: [
      { label: 'Q*', value: qStar.toFixed(2), color: 'neutral' },
      { label: 'P*', value: pStar.toFixed(2), color: 'neutral' },
      { label: 'Consumer Surplus', labelDe: 'Konsumentenrente', value: cs.toFixed(2), color: 'positive' },
      { label: 'Producer Surplus', labelDe: 'Produzentenrente', value: ps.toFixed(2), color: 'positive' },
      { label: 'Total Welfare', labelDe: 'Gesamtwohlfahrt', value: totalWelfare.toFixed(2), color: 'positive' },
    ],
    tables: [{
      title: 'Welfare Analysis',
      titleDe: 'Wohlfahrtsanalyse',
      headers: ['Measure', 'Value'],
      rows: [
        ['Equilibrium Q*', Number(qStar.toFixed(4))],
        ['Equilibrium P*', Number(pStar.toFixed(4))],
        ['Consumer Surplus', Number(cs.toFixed(4))],
        ['Producer Surplus', Number(ps.toFixed(4))],
        ['Total Welfare', Number(totalWelfare.toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Supply & Demand',
      xLabel: 'Quantity',
      yLabel: 'Price',
      series: [
        { label: 'Demand', data: [{ x: 0, y: a }, { x: qStar * 2, y: a + b * qStar * 2 }], color: 'var(--color-negative)' },
        { label: 'Supply', data: [{ x: 0, y: c }, { x: qStar * 2, y: c + d * qStar * 2 }], color: 'var(--color-positive)' },
      ],
    }],
    formula: `CS = \\frac{1}{2}(a - P^*) \\cdot Q^* = ${cs.toFixed(2)}`,
  };
}

// ── Engel Curves ────────────────────────────────────────────

export function computeEngelCurves(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(p.incomeVar ?? '');
  const quantityVar = String(p.quantityVar ?? '');
  const incomes = data[incomeVar] ?? [];
  const quantities = data[quantityVar] ?? [];
  const n = Math.min(incomes.length, quantities.length);

  const scatterData = Array.from({ length: n }, (_, i) => ({ x: incomes[i], y: quantities[i] }));

  // Simple OLS: Q = a + b*Income
  const meanI = incomes.slice(0, n).reduce((s, v) => s + v, 0) / n;
  const meanQ = quantities.slice(0, n).reduce((s, v) => s + v, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (incomes[i] - meanI) * (quantities[i] - meanQ);
    den += (incomes[i] - meanI) ** 2;
  }
  const slope = den > 0 ? num / den : 0;
  const intercept = meanQ - slope * meanI;
  const incomeElasticity = meanQ !== 0 ? (slope * meanI) / meanQ : 0;

  return {
    toolId: 'econ-5',
    toolLabel: 'Engel Curves',
    toolLabelDe: 'Engel-Kurven',
    timestamp: Date.now(),
    kpis: [
      { label: 'Income elasticity', labelDe: 'Einkommenselastizität', value: incomeElasticity.toFixed(4), color: incomeElasticity > 1 ? 'warning' : incomeElasticity > 0 ? 'positive' : 'negative' },
      { label: 'Good type', labelDe: 'Gutart', value: incomeElasticity > 1 ? 'Luxury' : incomeElasticity > 0 ? 'Normal' : 'Inferior', color: 'neutral' },
      { label: 'Slope β₁', value: slope.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Engel Curve Regression',
      headers: ['Statistic', 'Value'],
      rows: [
        ['Intercept β₀', Number(intercept.toFixed(4))],
        ['Slope β₁', Number(slope.toFixed(4))],
        ['Income elasticity', Number(incomeElasticity.toFixed(4))],
        ['N observations', n],
      ],
      align: ['l', 'r'],
    }],
    charts: [{
      type: 'scatter',
      title: 'Engel Curve',
      titleDe: 'Engel-Kurve',
      xLabel: 'Income',
      yLabel: 'Quantity',
      series: [{ label: 'Observations', data: scatterData }],
    }],
    formula: `\\eta_I = \\frac{\\partial Q}{\\partial I} \\cdot \\frac{I}{Q} = ${incomeElasticity.toFixed(4)}`,
  };
}
