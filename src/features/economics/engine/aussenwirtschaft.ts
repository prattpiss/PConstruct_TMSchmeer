/* ============================================================
   AUSSENWIRTSCHAFT — Engine
   PPP, Interest Rate Parity, Mundell-Fleming,
   Terms of Trade, Comparative Advantage, J-Curve
   ============================================================ */

import type { EconToolResult } from '../types';

export function computePPP(p: Record<string, unknown>): EconToolResult {
  const pDomestic = Number(p.priceDomestic ?? 100);
  const pForeign = Number(p.priceForeign ?? 80);
  const spotRate = Number(p.spotRate ?? 1.2);

  // Absolute PPP: S = P_d / P_f
  const impliedRate = pDomestic / pForeign;
  const overvaluation = ((spotRate - impliedRate) / impliedRate) * 100;

  // Relative PPP: ΔS/S = π_d - π_f
  const piDom = Number(p.inflationDom ?? 0.03);
  const piForeign = Number(p.inflationForeign ?? 0.02);
  const expectedDepreciation = piDom - piForeign;

  return {
    toolId: 'econ-51',
    toolLabel: 'Purchasing Power Parity',
    toolLabelDe: 'Kaufkraftparität (PPP)',
    timestamp: Date.now(),
    kpis: [
      { label: 'PPP rate', value: impliedRate.toFixed(4), color: 'neutral' },
      { label: 'Actual rate', value: spotRate.toFixed(4), color: 'neutral' },
      { label: 'Overvaluation', value: `${overvaluation.toFixed(2)}%`, color: Math.abs(overvaluation) > 10 ? 'warning' : 'neutral' },
      { label: 'Expected ΔS', value: `${(expectedDepreciation * 100).toFixed(2)}%`, color: 'neutral' },
    ],
    tables: [{
      title: 'PPP Analysis',
      headers: ['Metric', 'Value'],
      rows: [
        ['Domestic price level', pDomestic],
        ['Foreign price level', pForeign],
        ['PPP implied rate', Number(impliedRate.toFixed(4))],
        ['Spot rate', spotRate],
        ['Over/undervaluation', `${overvaluation.toFixed(2)}%`],
        ['Rel. PPP: E[ΔS/S]', `${(expectedDepreciation * 100).toFixed(2)}%`],
      ],
      align: ['l', 'r'],
    }],
    formula: `S_{PPP} = \\frac{P_d}{P_f} = \\frac{${pDomestic}}{${pForeign}} = ${impliedRate.toFixed(4)}`,
  };
}

export function computeInterestRateParity(p: Record<string, unknown>): EconToolResult {
  const iDom = Number(p.interestDom ?? 0.05);
  const iFor = Number(p.interestForeign ?? 0.03);
  const spotRate = Number(p.spotRate ?? 1.2);
  const maturity = Number(p.maturity ?? 1);

  // CIP: F = S * (1 + i_d)^T / (1 + i_f)^T
  const forwardRate = spotRate * Math.pow((1 + iDom), maturity) / Math.pow((1 + iFor), maturity);

  // UIP: E[S_T] = S * (1 + i_d)^T / (1 + i_f)^T
  const expectedRate = forwardRate;
  const fwdPremium = (forwardRate - spotRate) / spotRate;
  const interestDiff = iDom - iFor;

  return {
    toolId: 'econ-52',
    toolLabel: 'Interest Rate Parity',
    toolLabelDe: 'Zinsparität',
    timestamp: Date.now(),
    kpis: [
      { label: 'Forward rate F', value: forwardRate.toFixed(4), color: 'neutral' },
      { label: 'Forward premium', value: `${(fwdPremium * 100).toFixed(2)}%`, color: 'neutral' },
      { label: 'Interest diff.', value: `${(interestDiff * 100).toFixed(1)}pp`, color: 'neutral' },
    ],
    tables: [{
      title: 'Interest Rate Parity',
      headers: ['Metric', 'Value'],
      rows: [
        ['Spot S', spotRate],
        ['i_domestic', `${(iDom * 100).toFixed(2)}%`],
        ['i_foreign', `${(iFor * 100).toFixed(2)}%`],
        ['Forward (CIP)', Number(forwardRate.toFixed(4))],
        ['Expected (UIP)', Number(expectedRate.toFixed(4))],
        ['Forward premium', `${(fwdPremium * 100).toFixed(2)}%`],
      ],
      align: ['l', 'r'],
    }],
    formula: `F = S \\cdot \\frac{(1+i_d)^T}{(1+i_f)^T} = ${spotRate} \\cdot \\frac{(1+${iDom})^{${maturity}}}{(1+${iFor})^{${maturity}}} = ${forwardRate.toFixed(4)}`,
  };
}

export function computeMundellFleming(p: Record<string, unknown>): EconToolResult {
  const regime = String(p.regime ?? 'flex');
  const a = Number(p.autoSpending ?? 500);
  const b = Number(p.mpc ?? 0.8);
  const T = Number(p.taxes ?? 200);
  const d = Number(p.investSensitivity ?? 25);
  const G = Number(p.govSpending ?? 200);
  const NX0 = Number(p.netExports ?? 50);
  const m = Number(p.importPropensity ?? 0.15);
  const iWorld = Number(p.worldRate ?? 0.03);

  // Small open economy: r = i_world (perfect capital mobility)
  // IS: Y = a - bT + I0 - d*i_world + G + NX0 - mY / (1-b+m)
  // But need IS-LM-BP system...

  // Simplified: Y* = (a - bT + G + NX0 - d*iWorld) / (1 - b*(1-T/100) + m)
  const IsIntercept = a - b * T + G + NX0 - d * iWorld * 100;
  const Y = IsIntercept / (1 - b * (1 - 0) + m); // simplified

  const fiscalEffective = regime === 'flex' ? 'Ineffective (crowded out by appreciation)' : 'Effective (LM adjusts)';
  const monetaryEffective = regime === 'flex' ? 'Effective (depreciation boosts NX)' : 'Ineffective (M endogenous)';

  return {
    toolId: 'econ-53',
    toolLabel: 'Mundell-Fleming Model',
    toolLabelDe: 'Mundell-Fleming-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'Y*', value: Y.toFixed(2), color: 'neutral' },
      { label: 'Regime', value: regime === 'flex' ? 'Flexible FX' : 'Fixed FX', color: 'neutral' },
      { label: 'Fiscal policy', value: fiscalEffective, color: regime === 'flex' ? 'negative' : 'positive' },
      { label: 'Monetary policy', value: monetaryEffective, color: regime === 'flex' ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'Mundell-Fleming Results',
      headers: ['Policy', 'Flexible FX', 'Fixed FX'],
      rows: [
        ['Fiscal expansion', 'Ineffective', 'Effective'],
        ['Monetary expansion', 'Effective', 'Ineffective'],
        ['Mechanism (fiscal)', 'Appreciation → NX↓', 'M adjusts endogenously'],
        ['Mechanism (monetary)', 'Depreciation → NX↑', 'FX intervention → M↓'],
      ],
      align: ['l', 'l', 'l'],
    }],
    notes: 'Mundell-Fleming: With perfect capital mobility, fiscal policy works under fixed rates and monetary policy works under flexible rates (impossible trinity).',
    formula: `r = r^{world} = ${(iWorld * 100).toFixed(1)}\\%`,
  };
}

export function computeTermsOfTrade(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const exportPriceVar = String(_p.exportPriceVar ?? '');
  const importPriceVar = String(_p.importPriceVar ?? '');
  const exportPrices = data[exportPriceVar] ?? [];
  const importPrices = data[importPriceVar] ?? [];
  const n = Math.min(exportPrices.length, importPrices.length);

  const totSeries: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const tot = importPrices[i] !== 0 ? (exportPrices[i] / importPrices[i]) * 100 : 100;
    totSeries.push({ x: i, y: tot });
  }

  const latestTOT = totSeries.length > 0 ? totSeries[totSeries.length - 1].y : 100;
  const baseTOT = totSeries.length > 0 ? totSeries[0].y : 100;

  return {
    toolId: 'econ-54',
    toolLabel: 'Terms of Trade',
    toolLabelDe: 'Terms of Trade',
    timestamp: Date.now(),
    kpis: [
      { label: 'Current TOT', value: latestTOT.toFixed(2), color: latestTOT > 100 ? 'positive' : 'negative' },
      { label: 'Change from base', value: `${(latestTOT - baseTOT).toFixed(2)}`, color: latestTOT > baseTOT ? 'positive' : 'negative' },
    ],
    charts: [{
      type: 'line',
      title: 'Terms of Trade Index',
      xLabel: 'Period', yLabel: 'TOT Index (base=100)',
      series: [{ label: 'TOT', data: totSeries }],
    }],
    formula: `TOT = \\frac{P_X}{P_M} \\times 100`,
  };
}

export function computeComparativeAdvantage(p: Record<string, unknown>): EconToolResult {
  const aX1 = Number(p.countryAGood1 ?? 10);
  const aX2 = Number(p.countryAGood2 ?? 5);
  const bX1 = Number(p.countryBGood1 ?? 4);
  const bX2 = Number(p.countryBGood2 ?? 8);

  // Opportunity costs
  const ocA_1in2 = aX2 / aX1; // OC of Good 1 in terms of Good 2 for A
  const ocA_2in1 = aX1 / aX2;
  const ocB_1in2 = bX2 / bX1;
  const ocB_2in1 = bX1 / bX2;

  const aAdvantage = ocA_1in2 < ocB_1in2 ? 'Good 1' : 'Good 2';
  const bAdvantage = ocB_1in2 < ocA_1in2 ? 'Good 1' : 'Good 2';

  // Absolute advantage
  const absAdv1 = aX1 > bX1 ? 'Country A' : aX1 < bX1 ? 'Country B' : 'Neither';
  const absAdv2 = aX2 > bX2 ? 'Country A' : aX2 < bX2 ? 'Country B' : 'Neither';

  // Trade range
  const tradeRangeMin = Math.min(ocA_1in2, ocB_1in2);
  const tradeRangeMax = Math.max(ocA_1in2, ocB_1in2);

  return {
    toolId: 'econ-55',
    toolLabel: 'Comparative Advantage',
    toolLabelDe: 'Komparativer Vorteil (Ricardo)',
    timestamp: Date.now(),
    kpis: [
      { label: 'A specializes in', value: aAdvantage, color: 'positive' },
      { label: 'B specializes in', value: bAdvantage, color: 'positive' },
      { label: 'Terms of trade range', value: `${tradeRangeMin.toFixed(2)} – ${tradeRangeMax.toFixed(2)}`, color: 'neutral' },
    ],
    tables: [{
      title: 'Ricardian Model',
      headers: ['', 'Country A', 'Country B'],
      rows: [
        ['Good 1 (max output)', aX1, bX1],
        ['Good 2 (max output)', aX2, bX2],
        ['OC of Good 1 (in Good 2)', Number(ocA_1in2.toFixed(4)), Number(ocB_1in2.toFixed(4))],
        ['OC of Good 2 (in Good 1)', Number(ocA_2in1.toFixed(4)), Number(ocB_2in1.toFixed(4))],
        ['Comp. advantage', aAdvantage, bAdvantage],
        ['Abs. advantage G1', absAdv1, ''],
        ['Abs. advantage G2', absAdv2, ''],
      ],
      align: ['l', 'r', 'r'],
    }],
    formula: `OC_{A,1} = \\frac{${aX2}}{${aX1}} = ${ocA_1in2.toFixed(2)} < OC_{B,1} = \\frac{${bX2}}{${bX1}} = ${ocB_1in2.toFixed(2)}`,
  };
}

export function computeJCurve(p: Record<string, unknown>): EconToolResult {
  const initialNX = Number(p.initialNX ?? -50);
  const depreciation = Number(p.depreciation ?? 0.2);
  const adjustSpeed = Number(p.adjustSpeed ?? 0.3);
  const horizon = Number(p.horizon ?? 20);

  // J-Curve: NX initially worsens (valuation effect) then improves (volume effect)
  const jData: { x: number; y: number }[] = [];
  for (let t = 0; t <= horizon; t++) {
    // Short-run: valuation effect dominates → NX worsens
    // Long-run: volume effect kicks in
    const valuationEffect = -depreciation * initialNX * Math.exp(-0.5 * t);
    const volumeEffect = depreciation * Math.abs(initialNX) * 2 * (1 - Math.exp(-adjustSpeed * t));
    const nx = initialNX + valuationEffect + volumeEffect;
    jData.push({ x: t, y: nx });
  }

  const trough = jData.reduce((min, d) => d.y < min.y ? d : min, jData[0]);

  return {
    toolId: 'econ-56',
    toolLabel: 'J-Curve Effect',
    toolLabelDe: 'J-Kurven-Effekt',
    timestamp: Date.now(),
    kpis: [
      { label: 'Initial NX', value: initialNX.toFixed(2), color: initialNX >= 0 ? 'positive' : 'negative' },
      { label: 'Trough NX', value: trough.y.toFixed(2), color: 'negative' },
      { label: 'Trough at t=', value: trough.x, color: 'neutral' },
      { label: 'Final NX', value: jData[jData.length - 1].y.toFixed(2), color: jData[jData.length - 1].y > initialNX ? 'positive' : 'negative' },
    ],
    charts: [{
      type: 'line',
      title: 'J-Curve: Net Exports after Depreciation',
      xLabel: 'Time', yLabel: 'Net Exports',
      series: [{ label: 'NX(t)', data: jData }],
    }],
    notes: 'J-Curve: After depreciation, NX initially worsens (imports cost more) before improving (volumes adjust).',
    formula: `ML: |\\eta_X| + |\\eta_M| > 1 \\text{ (Marshall-Lerner condition)}`,
  };
}
