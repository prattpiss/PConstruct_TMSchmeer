/* ============================================================
   PRODUKTIONSTHEORIE — Engine
   Production functions, returns to scale, cost functions,
   isoquant/isocost, profit maximization
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeProductionFunctions(p: Record<string, unknown>): EconToolResult {
  const prodType = String(p.prodType ?? 'cobb-douglas');
  const alpha = Number(p.alpha ?? 0.3);
  const beta = Number(p.beta ?? 0.7);
  const A = Number(p.A ?? 1);
  const K = Number(p.K ?? 100);
  const L = Number(p.L ?? 50);

  let output = 0, mpk = 0, mpl = 0, rts = '';

  if (prodType === 'cobb-douglas') {
    output = A * Math.pow(K, alpha) * Math.pow(L, beta);
    mpk = alpha * output / K;
    mpl = beta * output / L;
    rts = alpha + beta > 1 ? 'Increasing' : alpha + beta < 1 ? 'Decreasing' : 'Constant';
  } else if (prodType === 'ces') {
    const rho = 0.5; // simplified
    output = A * Math.pow(alpha * Math.pow(K, rho) + (1 - alpha) * Math.pow(L, rho), 1 / rho);
    mpk = output > 0 ? (A / output) * alpha * Math.pow(K, rho - 1) * Math.pow(alpha * Math.pow(K, rho) + (1 - alpha) * Math.pow(L, rho), 1 / rho - 1) : 0;
    mpl = output > 0 ? (A / output) * (1 - alpha) * Math.pow(L, rho - 1) * Math.pow(alpha * Math.pow(K, rho) + (1 - alpha) * Math.pow(L, rho), 1 / rho - 1) : 0;
    rts = 'CES (check homogeneity)';
  } else {
    // Leontief
    output = A * Math.min(K / alpha, L / beta);
    mpk = K / alpha <= L / beta ? A / alpha : 0;
    mpl = L / beta <= K / alpha ? A / beta : 0;
    rts = 'Constant';
  }

  return {
    toolId: 'econ-6',
    toolLabel: 'Production Functions',
    toolLabelDe: 'Produktionsfunktionen',
    timestamp: Date.now(),
    kpis: [
      { label: 'Output Q', value: output.toFixed(4), color: 'positive' },
      { label: 'MPK', value: mpk.toFixed(4), color: 'neutral' },
      { label: 'MPL', value: mpl.toFixed(4), color: 'neutral' },
      { label: 'Returns to Scale', labelDe: 'Skalenertrag', value: rts, color: 'neutral' },
    ],
    tables: [{
      title: 'Production Analysis',
      headers: ['Parameter', 'Value'],
      rows: [
        ['Type', prodType],
        ['A (TFP)', A],
        ['K (Capital)', K],
        ['L (Labor)', L],
        ['α', alpha],
        ['β', beta],
        ['Output Q', Number(output.toFixed(4))],
        ['MPK = ∂Q/∂K', Number(mpk.toFixed(4))],
        ['MPL = ∂Q/∂L', Number(mpl.toFixed(4))],
        ['MRTS (K/L)', mpl !== 0 ? Number((mpk / mpl).toFixed(4)) : '∞'],
        ['Returns', rts],
      ],
      align: ['l', 'r'],
    }],
    formula: prodType === 'cobb-douglas'
      ? `Q = A \\cdot K^\\alpha L^\\beta = ${A} \\cdot ${K}^{${alpha}} \\cdot ${L}^{${beta}} = ${output.toFixed(2)}`
      : `Q = ${output.toFixed(2)}`,
  };
}

export function computeReturnsToScale(p: Record<string, unknown>): EconToolResult {
  const alpha = Number(p.alpha ?? 0.3);
  const beta = Number(p.beta ?? 0.7);
  const degree = alpha + beta;
  const type = degree > 1.001 ? 'Increasing (IRS)' : degree < 0.999 ? 'Decreasing (DRS)' : 'Constant (CRS)';

  return {
    toolId: 'econ-7',
    toolLabel: 'Returns to Scale',
    toolLabelDe: 'Skalenerträge',
    timestamp: Date.now(),
    kpis: [
      { label: 'Homogeneity degree', labelDe: 'Homogenitätsgrad', value: degree.toFixed(4), color: degree === 1 ? 'positive' : 'warning' },
      { label: 'Type', labelDe: 'Typ', value: type, color: 'neutral' },
    ],
    tables: [{
      title: 'Scale Analysis',
      headers: ['Metric', 'Value'],
      rows: [['α', alpha], ['β', beta], ['α + β', Number(degree.toFixed(4))], ['Type', type]],
      align: ['l', 'r'],
    }],
    formula: `\\alpha + \\beta = ${alpha} + ${beta} = ${degree.toFixed(4)}`,
  };
}

export function computeCostFunctions(p: Record<string, unknown>): EconToolResult {
  const fc = Number(p.fixedCost ?? 100);
  const a = Number(p.varCostA ?? 2);
  const b = Number(p.varCostB ?? 0.01);
  const c = Number(p.varCostC ?? 0);
  const Q = Number(p.outputQ ?? 50);

  // VC = a*Q + b*Q² + c*Q³
  const vc = a * Q + b * Q * Q + c * Q * Q * Q;
  const tc = fc + vc;
  const ac = Q > 0 ? tc / Q : 0;
  const avc = Q > 0 ? vc / Q : 0;
  const afc = Q > 0 ? fc / Q : 0;
  const mc = a + 2 * b * Q + 3 * c * Q * Q;

  // Efficient scale: MC = AC → solve
  const costCurve: { x: number; y: number }[] = [];
  const mcCurve: { x: number; y: number }[] = [];
  for (let q = 1; q <= Q * 3; q++) {
    const vcQ = a * q + b * q * q + c * q * q * q;
    costCurve.push({ x: q, y: (fc + vcQ) / q });
    mcCurve.push({ x: q, y: a + 2 * b * q + 3 * c * q * q });
  }

  return {
    toolId: 'econ-8',
    toolLabel: 'Cost Functions',
    toolLabelDe: 'Kostenfunktionen',
    timestamp: Date.now(),
    kpis: [
      { label: 'TC', value: tc.toFixed(2), color: 'neutral' },
      { label: 'AC', value: ac.toFixed(4), color: 'neutral' },
      { label: 'MC', value: mc.toFixed(4), color: 'neutral' },
      { label: 'AVC', value: avc.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Cost Analysis',
      headers: ['Cost', 'Value'],
      rows: [
        ['Total Cost (TC)', Number(tc.toFixed(2))],
        ['Fixed Cost (FC)', fc],
        ['Variable Cost (VC)', Number(vc.toFixed(2))],
        ['Average Cost (AC)', Number(ac.toFixed(4))],
        ['Average Variable Cost (AVC)', Number(avc.toFixed(4))],
        ['Average Fixed Cost (AFC)', Number(afc.toFixed(4))],
        ['Marginal Cost (MC)', Number(mc.toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'AC & MC Curves',
      xLabel: 'Q', yLabel: 'Cost/Unit',
      series: [
        { label: 'AC', data: costCurve, color: 'var(--color-accent)' },
        { label: 'MC', data: mcCurve, color: 'var(--color-negative)' },
      ],
    }],
    formula: `TC = ${fc} + ${a}Q + ${b}Q^2 + ${c}Q^3`,
  };
}

export function computeIsoquantIsocost(p: Record<string, unknown>): EconToolResult {
  const alpha = Number(p.alpha ?? 0.3);
  const beta = Number(p.beta ?? 0.7);
  const w1 = Number(p.w1 ?? 10);
  const w2 = Number(p.w2 ?? 20);
  const targetQ = Number(p.targetQ ?? 100);

  // MRTS = (α/β) * (L/K) = w1/w2 at optimum
  // From CD: Q = K^α * L^β, cost min: K/L = (α*w2)/(β*w1)
  const KL_ratio = (alpha * w2) / (beta * w1);
  const L_opt = targetQ > 0 ? Math.pow(targetQ / Math.pow(KL_ratio, alpha), 1 / (alpha + beta)) : 0;
  const K_opt = KL_ratio * L_opt;
  const minCost = w1 * K_opt + w2 * L_opt;
  const mrts = K_opt > 0 ? (alpha * L_opt) / (beta * K_opt) : 0;

  return {
    toolId: 'econ-9',
    toolLabel: 'Isoquant/Isocost Analysis',
    toolLabelDe: 'Isoquanten/Isokostenanalyse',
    timestamp: Date.now(),
    kpis: [
      { label: 'K*', value: K_opt.toFixed(4), color: 'neutral' },
      { label: 'L*', value: L_opt.toFixed(4), color: 'neutral' },
      { label: 'Min. Cost', labelDe: 'Min. Kosten', value: minCost.toFixed(2), color: 'positive' },
      { label: 'MRTS', value: mrts.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Optimal Input Mix',
      headers: ['Variable', 'Value'],
      rows: [
        ['Target Q*', targetQ],
        ['w₁ (K price)', w1],
        ['w₂ (L price)', w2],
        ['K*', Number(K_opt.toFixed(4))],
        ['L*', Number(L_opt.toFixed(4))],
        ['K/L ratio', Number(KL_ratio.toFixed(4))],
        ['Min. cost C*', Number(minCost.toFixed(2))],
        ['MRTS', Number(mrts.toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    formula: `MRTS = \\frac{\\alpha}{\\beta} \\cdot \\frac{L}{K} = \\frac{w_1}{w_2}`,
  };
}

export function computeProfitMaximization(p: Record<string, unknown>): EconToolResult {
  const revA = Number(p.revIntercept ?? 100);
  const revB = Number(p.revSlope ?? -1);
  const costFC = Number(p.costFixed ?? 50);
  const costLin = Number(p.costLinear ?? 2);
  const costQuad = Number(p.costQuad ?? 0.01);

  // P(Q) = revA + revB*Q → TR = P*Q = revA*Q + revB*Q²
  // MR = revA + 2*revB*Q
  // TC = costFC + costLin*Q + costQuad*Q²
  // MC = costLin + 2*costQuad*Q
  // MR = MC: revA + 2*revB*Q = costLin + 2*costQuad*Q
  // Q* = (costLin - revA) / (2*revB - 2*costQuad)
  const qStar = (costLin - revA) / (2 * revB - 2 * costQuad);
  const pStar = revA + revB * qStar;
  const tr = pStar * qStar;
  const tc = costFC + costLin * qStar + costQuad * qStar * qStar;
  const profit = tr - tc;

  return {
    toolId: 'econ-10',
    toolLabel: 'Profit Maximization',
    toolLabelDe: 'Gewinnmaximierung',
    timestamp: Date.now(),
    kpis: [
      { label: 'Q*', value: qStar.toFixed(2), color: 'neutral' },
      { label: 'P*', value: pStar.toFixed(2), color: 'neutral' },
      { label: 'Profit π*', value: profit.toFixed(2), color: profit > 0 ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'Profit Maximization',
      headers: ['Metric', 'Value'],
      rows: [
        ['Q*', Number(qStar.toFixed(4))],
        ['P*', Number(pStar.toFixed(4))],
        ['TR', Number(tr.toFixed(2))],
        ['TC', Number(tc.toFixed(2))],
        ['Profit π', Number(profit.toFixed(2))],
        ['MR at Q*', Number((revA + 2 * revB * qStar).toFixed(4))],
        ['MC at Q*', Number((costLin + 2 * costQuad * qStar).toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    formula: `MR = MC \\Rightarrow Q^* = ${qStar.toFixed(2)}, \\ \\pi^* = ${profit.toFixed(2)}`,
  };
}
