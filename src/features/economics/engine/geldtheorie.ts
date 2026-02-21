/* ============================================================
   GELDTHEORIE & MONETÄRE POLITIK — Engine
   Money Multiplier, Quantity Theory, Taylor Rule,
   IS-LM, Phillips Curve, NAIRU, Okun's Law
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeMoneyMultiplier(p: Record<string, unknown>): EconToolResult {
  const reserveRatio = Number(p.reserveRatio ?? 0.1);
  const currencyRatio = Number(p.currencyRatio ?? 0.05);
  const excessReserveRatio = Number(p.excessReserveRatio ?? 0.01);
  const monetaryBase = Number(p.monetaryBase ?? 1000);

  // m = (1 + c) / (c + r + e)
  const multiplier = (1 + currencyRatio) / (currencyRatio + reserveRatio + excessReserveRatio);
  const moneySupply = monetaryBase * multiplier;

  return {
    toolId: 'econ-40',
    toolLabel: 'Money Multiplier',
    toolLabelDe: 'Geldschöpfungsmultiplikator',
    timestamp: Date.now(),
    kpis: [
      { label: 'Multiplier m', labelDe: 'Multiplikator m', value: multiplier.toFixed(4), color: 'neutral' },
      { label: 'M = m × B', value: moneySupply.toFixed(2), color: 'positive' },
    ],
    tables: [{
      title: 'Money Creation',
      headers: ['Parameter', 'Symbol', 'Value'],
      rows: [
        ['Reserve ratio', 'r', reserveRatio],
        ['Currency ratio', 'c', currencyRatio],
        ['Excess reserve ratio', 'e', excessReserveRatio],
        ['Monetary base', 'B', monetaryBase],
        ['Multiplier', 'm', Number(multiplier.toFixed(4))],
        ['Money supply', 'M', Number(moneySupply.toFixed(2))],
      ],
      align: ['l', 'c', 'r'],
    }],
    formula: `m = \\frac{1+c}{c+r+e} = \\frac{1+${currencyRatio}}{${currencyRatio}+${reserveRatio}+${excessReserveRatio}} = ${multiplier.toFixed(4)}`,
  };
}

export function computeQuantityTheory(p: Record<string, unknown>): EconToolResult {
  const M = Number(p.moneySupply ?? 1000);
  const V = Number(p.velocity ?? 5);
  const Y = Number(p.realGDP ?? 2000);

  // MV = PY
  const P = (M * V) / Y;
  const nomGDP = M * V;

  // Growth version: gM + gV = gP + gY → inflation = gM + gV - gY
  const gM = Number(p.gM ?? 0.05);
  const gV = Number(p.gV ?? 0);
  const gY = Number(p.gY ?? 0.02);
  const inflation = gM + gV - gY;

  return {
    toolId: 'econ-41',
    toolLabel: 'Quantity Theory of Money',
    toolLabelDe: 'Quantitätstheorie des Geldes',
    timestamp: Date.now(),
    kpis: [
      { label: 'Price level P', value: P.toFixed(4), color: 'neutral' },
      { label: 'Nominal GDP', value: nomGDP.toFixed(2), color: 'neutral' },
      { label: 'Implied inflation', labelDe: 'Implizite Inflation', value: `${(inflation * 100).toFixed(2)}%`, color: inflation > 0.03 ? 'warning' : 'neutral' },
    ],
    tables: [{
      title: 'Quantity Equation',
      headers: ['Variable', 'Value'],
      rows: [
        ['M (Money Supply)', M],
        ['V (Velocity)', V],
        ['P (Price Level)', Number(P.toFixed(4))],
        ['Y (Real GDP)', Y],
        ['Nominal GDP = MV', Number(nomGDP.toFixed(2))],
        ['gM', `${(gM * 100).toFixed(1)}%`],
        ['gY', `${(gY * 100).toFixed(1)}%`],
        ['Inflation = gM + gV − gY', `${(inflation * 100).toFixed(2)}%`],
      ],
      align: ['l', 'r'],
    }],
    formula: `MV = PY \\Rightarrow P = \\frac{MV}{Y} = \\frac{${M} \\cdot ${V}}{${Y}} = ${P.toFixed(4)}`,
  };
}

export function computeTaylorRule(p: Record<string, unknown>): EconToolResult {
  const rStar = Number(p.neutralRate ?? 2);
  const piTarget = Number(p.inflationTarget ?? 2);
  const piActual = Number(p.inflationActual ?? 3);
  const yGap = Number(p.outputGap ?? -1);
  const alphaPi = Number(p.alphaPi ?? 0.5);
  const alphaY = Number(p.alphaY ?? 0.5);

  // i = r* + π + α_π(π - π*) + α_y(y - y*)
  const taylorRate = rStar + piActual + alphaPi * (piActual - piTarget) + alphaY * yGap;

  return {
    toolId: 'econ-42',
    toolLabel: 'Taylor Rule',
    toolLabelDe: 'Taylor-Regel',
    timestamp: Date.now(),
    kpis: [
      { label: 'Taylor rate', labelDe: 'Taylor-Zins', value: `${taylorRate.toFixed(2)}%`, color: 'neutral' },
      { label: 'Inflation gap', value: `${(piActual - piTarget).toFixed(1)}pp`, color: piActual > piTarget ? 'negative' : 'positive' },
      { label: 'Output gap', value: `${yGap.toFixed(1)}%`, color: yGap < 0 ? 'negative' : 'positive' },
    ],
    tables: [{
      title: 'Taylor Rule Decomposition',
      headers: ['Component', 'Value'],
      rows: [
        ['r* (neutral rate)', `${rStar}%`],
        ['π (actual inflation)', `${piActual}%`],
        ['π* (target)', `${piTarget}%`],
        ['α_π (inflation weight)', alphaPi],
        ['α_y (output weight)', alphaY],
        ['Output gap', `${yGap}%`],
        ['Taylor rate', `${taylorRate.toFixed(2)}%`],
      ],
      align: ['l', 'r'],
    }],
    formula: `i_T = r^* + \\pi + ${alphaPi}(\\pi - \\pi^*) + ${alphaY}(\\tilde{y}) = ${taylorRate.toFixed(2)}\\%`,
  };
}

export function computeISLM(p: Record<string, unknown>): EconToolResult {
  // IS: Y = C + I + G = a + b(Y-T) + I0 - d*r + G
  // LM: M/P = kY - h*r → r = (kY - M/P) / h
  const a = Number(p.autoConsumption ?? 100);
  const b = Number(p.MPC ?? 0.8);
  const T = Number(p.taxes ?? 200);
  const I0 = Number(p.autoInvestment ?? 150);
  const d = Number(p.investSensitivity ?? 25);
  const G = Number(p.govSpending ?? 200);
  const M = Number(p.moneySupply ?? 500);
  const P = Number(p.priceLevel ?? 1);
  const k = Number(p.moneyDemandK ?? 0.25);
  const h = Number(p.moneyDemandH ?? 50);

  // IS: Y = (a - bT + I0 + G + d*(kY - M/P)/h) / (1-b)  ... solve
  // IS: Y(1-b) = a - bT + I0 + G - dr → r = (a - bT + I0 + G - Y(1-b)) / d
  // LM: r = (kY - M/P) / h
  // Equil: (a - bT + I0 + G - Y(1-b))/d = (kY - M/P)/h
  // h(a - bT + I0 + G) - h*Y(1-b) = d*k*Y - d*M/P
  // Y[h(1-b) + dk] = h(a - bT + I0 + G) + d*M/P
  const A_IS = a - b * T + I0 + G;
  const Yeq = (h * A_IS + d * M / P) / (h * (1 - b) + d * k);
  const req = (k * Yeq - M / P) / h;

  // Multipliers
  const fiscalMult = h / (h * (1 - b) + d * k);
  const monetaryMult = (d / P) / (h * (1 - b) + d * k);

  // IS curve data (r vs Y)
  const isData: { x: number; y: number }[] = [];
  const lmData: { x: number; y: number }[] = [];
  for (let Y_i = Yeq * 0.3; Y_i <= Yeq * 1.7; Y_i += Yeq * 0.05) {
    const rIS = (A_IS - Y_i * (1 - b)) / d;
    const rLM = (k * Y_i - M / P) / h;
    isData.push({ x: Y_i, y: rIS * 100 });
    lmData.push({ x: Y_i, y: rLM * 100 });
  }

  return {
    toolId: 'econ-43',
    toolLabel: 'IS-LM Model',
    toolLabelDe: 'IS-LM-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'Y*', value: Yeq.toFixed(2), color: 'positive' },
      { label: 'r*', value: `${(req * 100).toFixed(2)}%`, color: 'neutral' },
      { label: 'Fiscal multiplier', value: fiscalMult.toFixed(4), color: 'neutral' },
      { label: 'Monetary multiplier', value: monetaryMult.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'IS-LM Equilibrium',
      headers: ['Parameter', 'Value'],
      rows: [
        ['Y* (equilibrium output)', Number(Yeq.toFixed(2))],
        ['r* (equilibrium rate)', `${(req * 100).toFixed(2)}%`],
        ['Fiscal multiplier (ΔG)', Number(fiscalMult.toFixed(4))],
        ['Monetary multiplier (ΔM)', Number(monetaryMult.toFixed(4))],
        ['Tax multiplier', Number((-b * fiscalMult).toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'IS-LM Diagram',
      xLabel: 'Output Y', yLabel: 'Interest rate r (%)',
      series: [
        { label: 'IS', data: isData, color: 'var(--color-negative)' },
        { label: 'LM', data: lmData, color: 'var(--color-accent)' },
      ],
    }],
    formula: `Y^* = \\frac{h \\cdot A + d \\cdot M/P}{h(1-b) + dk} = ${Yeq.toFixed(2)}`,
  };
}

export function computePhillipsCurve(p: Record<string, unknown>): EconToolResult {
  const piExpected = Number(p.expectedInflation ?? 2);
  const uActual = Number(p.unemployment ?? 5);
  const uNatural = Number(p.naturalRate ?? 4.5);
  const alpha = Number(p.alpha ?? 0.5);
  const supply = Number(p.supplyShock ?? 0);

  // π = π^e - α(u - u*) + ε
  const pi = piExpected - alpha * (uActual - uNatural) + supply;
  const sacrificeRatio = alpha !== 0 ? 1 / alpha : Infinity;

  // Phillips curve data
  const pcData: { x: number; y: number }[] = [];
  for (let u = 1; u <= 12; u += 0.5) {
    pcData.push({ x: u, y: piExpected - alpha * (u - uNatural) + supply });
  }

  return {
    toolId: 'econ-44',
    toolLabel: 'Phillips Curve',
    toolLabelDe: 'Phillips-Kurve',
    timestamp: Date.now(),
    kpis: [
      { label: 'Inflation π', value: `${pi.toFixed(2)}%`, color: pi > 3 ? 'warning' : 'neutral' },
      { label: 'u - u*', value: `${(uActual - uNatural).toFixed(1)}pp`, color: uActual > uNatural ? 'negative' : 'positive' },
      { label: 'Sacrifice ratio', value: sacrificeRatio.toFixed(2), color: 'neutral' },
    ],
    charts: [{
      type: 'line',
      title: 'Phillips Curve',
      xLabel: 'Unemployment (%)', yLabel: 'Inflation (%)',
      series: [{ label: `PC (πᵉ=${piExpected}%)`, data: pcData }],
    }],
    formula: `\\pi = \\pi^e - \\alpha(u - u^*) + \\varepsilon = ${piExpected} - ${alpha}(${uActual}-${uNatural}) + ${supply} = ${pi.toFixed(2)}\\%`,
  };
}

export function computeNAIRU(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const inflVar = String(_p.inflationVar ?? '');
  const unempVar = String(_p.unemploymentVar ?? '');
  const inflation = data[inflVar] ?? [];
  const unemployment = data[unempVar] ?? [];
  const n = Math.min(inflation.length, unemployment.length);

  // Simple: regress Δπ on u → NAIRU = -intercept/slope
  const dPi: number[] = [];
  const u: number[] = [];
  for (let i = 1; i < n; i++) {
    dPi.push(inflation[i] - inflation[i - 1]);
    u.push(unemployment[i]);
  }
  const m = dPi.length;
  const meanU = u.reduce((s, v) => s + v, 0) / Math.max(m, 1);
  const meanDPi = dPi.reduce((s, v) => s + v, 0) / Math.max(m, 1);

  let num = 0, den = 0;
  for (let i = 0; i < m; i++) {
    num += (u[i] - meanU) * (dPi[i] - meanDPi);
    den += (u[i] - meanU) ** 2;
  }
  const slope = den > 0 ? num / den : 0;
  const intercept = meanDPi - slope * meanU;
  const nairu = slope !== 0 ? -intercept / slope : meanU;

  return {
    toolId: 'econ-45',
    toolLabel: 'NAIRU Estimation',
    toolLabelDe: 'NAIRU-Schätzung',
    timestamp: Date.now(),
    kpis: [
      { label: 'NAIRU', value: `${nairu.toFixed(2)}%`, color: 'neutral' },
      { label: 'Slope', value: slope.toFixed(4), color: slope < 0 ? 'positive' : 'warning' },
    ],
    tables: [{
      title: 'NAIRU Estimation',
      headers: ['Parameter', 'Value'],
      rows: [
        ['NAIRU u*', `${nairu.toFixed(2)}%`],
        ['Slope α', Number(slope.toFixed(4))],
        ['Intercept', Number(intercept.toFixed(4))],
        ['N observations', m],
      ],
      align: ['l', 'r'],
    }],
    formula: `\\Delta\\pi = \\alpha_0 + \\alpha_1 u \\quad \\Rightarrow \\quad u^* = -\\frac{\\alpha_0}{\\alpha_1} = ${nairu.toFixed(2)}\\%`,
  };
}

export function computeOkunsLaw(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const gdpVar = String(_p.gdpGrowthVar ?? '');
  const unempVar = String(_p.unemploymentVar ?? '');
  const gdpGrowth = data[gdpVar] ?? [];
  const deltaUnemp = data[unempVar] ?? [];
  const n = Math.min(gdpGrowth.length, deltaUnemp.length);

  // Okun: Δu = -β(g - g*) or Δu = α + β*g
  const meanG = gdpGrowth.slice(0, n).reduce((s, v) => s + v, 0) / Math.max(n, 1);
  const meanDU = deltaUnemp.slice(0, n).reduce((s, v) => s + v, 0) / Math.max(n, 1);

  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (gdpGrowth[i] - meanG) * (deltaUnemp[i] - meanDU);
    den += (gdpGrowth[i] - meanG) ** 2;
  }
  const beta = den > 0 ? num / den : -0.5;
  const alpha = meanDU - beta * meanG;
  const okun = beta !== 0 ? -1 / beta : 2;

  return {
    toolId: 'econ-46',
    toolLabel: "Okun's Law",
    toolLabelDe: 'Okunsches Gesetz',
    timestamp: Date.now(),
    kpis: [
      { label: 'Okun coefficient β', value: beta.toFixed(4), color: 'neutral' },
      { label: '1pp ↑u → GDP ↓', value: `${Math.abs(okun).toFixed(2)}%`, color: 'negative' },
      { label: 'Threshold growth g*', value: `${(-alpha / beta).toFixed(2)}%`, color: 'neutral' },
    ],
    tables: [{
      title: "Okun's Law Estimation",
      headers: ['Metric', 'Value'],
      rows: [
        ['β (Okun coeff.)', Number(beta.toFixed(4))],
        ['α (intercept)', Number(alpha.toFixed(4))],
        ['Okun gap ratio (-1/β)', Number(okun.toFixed(2))],
        ['N', n],
      ],
      align: ['l', 'r'],
    }],
    formula: `\\Delta u = \\alpha + \\beta \\cdot g, \\quad \\hat{\\beta} = ${beta.toFixed(4)}`,
  };
}
