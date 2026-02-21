/* ============================================================
   VERHALTENSÖKONOMIK (Behavioral) — Engine
   Prospect Theory, Loss Aversion, Hyperbolic Discounting,
   Endowment Effect, Anchoring, Mental Accounting
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeProspectTheory(p: Record<string, unknown>): EconToolResult {
  const alpha = Number(p.alpha ?? 0.88);
  const lambda = Number(p.lambda ?? 2.25);
  const ref = Number(p.refPoint ?? 0);
  const xMin = Number(p.xMin ?? -100);
  const xMax = Number(p.xMax ?? 100);

  // v(x) = x^α for x ≥ 0, -λ(-x)^α for x < 0  (relative to reference)
  const vFunc = (x: number): number => {
    const z = x - ref;
    return z >= 0 ? Math.pow(z, alpha) : -lambda * Math.pow(-z, alpha);
  };

  const curveData: { x: number; y: number }[] = [];
  const step = (xMax - xMin) / 100;
  for (let x = xMin; x <= xMax; x += step) {
    curveData.push({ x, y: vFunc(x) });
  }

  // Key values
  const v50 = vFunc(50);
  const vMinus50 = vFunc(-50);

  return {
    toolId: 'econ-17',
    toolLabel: 'Prospect Theory',
    toolLabelDe: 'Prospect Theory',
    timestamp: Date.now(),
    kpis: [
      { label: 'v(+50)', value: v50.toFixed(4), color: 'positive' },
      { label: 'v(-50)', value: vMinus50.toFixed(4), color: 'negative' },
      { label: '|v(-50)/v(+50)|', value: Math.abs(vMinus50 / v50).toFixed(4), color: 'warning' },
      { label: 'λ (loss aversion)', value: lambda.toFixed(2), color: 'neutral' },
    ],
    tables: [{
      title: 'Prospect Theory Values',
      headers: ['x', 'v(x)'],
      rows: [-100, -50, -25, -10, 0, 10, 25, 50, 100]
        .filter(x => x >= xMin && x <= xMax)
        .map(x => [x, Number(vFunc(x).toFixed(4))]),
      align: ['r', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Kahneman-Tversky Value Function',
      xLabel: 'Outcome (x − ref)',
      yLabel: 'v(x)',
      series: [{ label: 'v(x)', data: curveData }],
    }],
    formula: `v(x) = \\begin{cases} x^{${alpha}} & x \\geq 0 \\\\ -${lambda}(-x)^{${alpha}} & x < 0 \\end{cases}`,
  };
}

export function computeLossAversion(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const gainsVar = String(_p.gainsVar ?? '');
  const lossesVar = String(_p.lossesVar ?? '');
  const gains = data[gainsVar] ?? [];
  const losses = data[lossesVar] ?? [];
  const n = Math.min(gains.length, losses.length);

  // Estimate λ as mean(|losses|)/mean(gains)
  const meanGain = gains.slice(0, n).reduce((s, v) => s + Math.abs(v), 0) / Math.max(n, 1);
  const meanLoss = losses.slice(0, n).reduce((s, v) => s + Math.abs(v), 0) / Math.max(n, 1);
  const lambda = meanGain > 0 ? meanLoss / meanGain : 0;

  return {
    toolId: 'econ-18',
    toolLabel: 'Loss Aversion',
    toolLabelDe: 'Verlustaversion',
    timestamp: Date.now(),
    kpis: [
      { label: 'λ estimate', value: lambda.toFixed(4), color: lambda > 2 ? 'warning' : 'neutral' },
      { label: 'Mean |gain|', value: meanGain.toFixed(4), color: 'positive' },
      { label: 'Mean |loss|', value: meanLoss.toFixed(4), color: 'negative' },
      { label: 'N', value: n, color: 'neutral' },
    ],
    tables: [{
      title: 'Loss Aversion Estimation',
      headers: ['Metric', 'Value'],
      rows: [
        ['Mean |gain|', Number(meanGain.toFixed(4))],
        ['Mean |loss|', Number(meanLoss.toFixed(4))],
        ['λ = |loss|/|gain|', Number(lambda.toFixed(4))],
        ['Kahneman-Tversky ref.', 2.25],
        ['Loss averse?', lambda > 1 ? 'Yes' : 'No'],
      ],
      align: ['l', 'r'],
    }],
    formula: `\\lambda = \\frac{E[|L|]}{E[|G|]} = \\frac{${meanLoss.toFixed(2)}}{${meanGain.toFixed(2)}} = ${lambda.toFixed(4)}`,
  };
}

export function computeHyperbolicDiscounting(p: Record<string, unknown>): EconToolResult {
  const beta = Number(p.beta ?? 0.7);
  const delta = Number(p.delta ?? 0.95);
  const horizon = Number(p.horizon ?? 10);
  const amount = Number(p.amount ?? 100);

  const hyperSeries: { x: number; y: number }[] = [];
  const expSeries: { x: number; y: number }[] = [];

  for (let t = 0; t <= horizon; t++) {
    const hyperDiscount = t === 0 ? 1 : beta * Math.pow(delta, t);
    const expDiscount = Math.pow(delta, t);
    hyperSeries.push({ x: t, y: amount * hyperDiscount });
    expSeries.push({ x: t, y: amount * expDiscount });
  }

  const pvHyper = amount * beta * Math.pow(delta, 1); // PV of next period
  const pvExp = amount * delta;

  return {
    toolId: 'econ-19',
    toolLabel: 'Hyperbolic Discounting',
    toolLabelDe: 'Hyperbolisches Diskontieren',
    timestamp: Date.now(),
    kpis: [
      { label: 'β (present bias)', value: beta.toFixed(3), color: beta < 1 ? 'warning' : 'positive' },
      { label: 'δ (discount factor)', value: delta.toFixed(3), color: 'neutral' },
      { label: 'PV (hyp.) t=1', value: pvHyper.toFixed(2), color: 'neutral' },
      { label: 'PV (exp.) t=1', value: pvExp.toFixed(2), color: 'neutral' },
    ],
    tables: [{
      title: 'Discounted Values',
      headers: ['t', 'β-δ Model', 'Exponential'],
      rows: Array.from({ length: Math.min(horizon + 1, 20) }, (_, t) => [
        t,
        Number((t === 0 ? amount : amount * beta * Math.pow(delta, t)).toFixed(2)),
        Number((amount * Math.pow(delta, t)).toFixed(2)),
      ]),
      align: ['r', 'r', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Hyperbolic vs. Exponential Discounting',
      xLabel: 'Time t',
      yLabel: 'Discounted Value',
      series: [
        { label: 'β-δ Model', data: hyperSeries, color: 'var(--color-accent)' },
        { label: 'Exponential', data: expSeries, color: 'var(--color-warning)' },
      ],
    }],
    formula: `D(t) = \\begin{cases} 1 & t = 0 \\\\ \\beta \\delta^t & t > 0 \\end{cases}, \\ \\beta=${beta}, \\delta=${delta}`,
  };
}

export function computeEndowmentEffect(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const wtaVar = String(_p.wtaVar ?? '');
  const wtpVar = String(_p.wtpVar ?? '');
  const wta = data[wtaVar] ?? [];
  const wtp = data[wtpVar] ?? [];
  const n = Math.min(wta.length, wtp.length);

  const meanWTA = wta.slice(0, n).reduce((s, v) => s + v, 0) / Math.max(n, 1);
  const meanWTP = wtp.slice(0, n).reduce((s, v) => s + v, 0) / Math.max(n, 1);
  const ratio = meanWTP > 0 ? meanWTA / meanWTP : 0;

  return {
    toolId: 'econ-20',
    toolLabel: 'Endowment Effect',
    toolLabelDe: 'Endowment-Effekt',
    timestamp: Date.now(),
    kpis: [
      { label: 'Mean WTA', value: meanWTA.toFixed(2), color: 'neutral' },
      { label: 'Mean WTP', value: meanWTP.toFixed(2), color: 'neutral' },
      { label: 'WTA/WTP', value: ratio.toFixed(4), color: ratio > 1.5 ? 'warning' : 'positive' },
      { label: 'Endowment effect?', value: ratio > 1 ? 'Yes' : 'No', color: ratio > 1 ? 'warning' : 'positive' },
    ],
    tables: [{
      title: 'Endowment Effect',
      headers: ['Statistic', 'Value'],
      rows: [
        ['Mean WTA', Number(meanWTA.toFixed(4))],
        ['Mean WTP', Number(meanWTP.toFixed(4))],
        ['WTA/WTP ratio', Number(ratio.toFixed(4))],
        ['N', n],
        ['Expected (neoclassical)', '≈ 1.0'],
        ['Typical (behavioral)', '1.5 – 3.0'],
      ],
      align: ['l', 'r'],
    }],
    formula: `\\frac{WTA}{WTP} = \\frac{${meanWTA.toFixed(2)}}{${meanWTP.toFixed(2)}} = ${ratio.toFixed(4)}`,
  };
}

export function computeAnchoringBias(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const anchor = Number(p.anchorValue ?? 50);
  const judgmentVar = String(p.judgmentVar ?? '');
  const judgments = data[judgmentVar] ?? [];
  const n = judgments.length;

  const mean = judgments.reduce((s, v) => s + v, 0) / Math.max(n, 1);
  const anchorIndex = mean !== 0 ? (mean - anchor) / Math.abs(anchor) : 0;

  return {
    toolId: 'econ-21',
    toolLabel: 'Anchoring Bias',
    toolLabelDe: 'Anchoring-Bias',
    timestamp: Date.now(),
    kpis: [
      { label: 'Anchor', value: anchor, color: 'neutral' },
      { label: 'Mean judgment', value: mean.toFixed(2), color: 'neutral' },
      { label: 'Anchoring index', value: anchorIndex.toFixed(4), color: Math.abs(anchorIndex) < 0.1 ? 'warning' : 'neutral' },
    ],
    tables: [{
      title: 'Anchoring Analysis',
      headers: ['Metric', 'Value'],
      rows: [
        ['Anchor value', anchor],
        ['Mean judgment', Number(mean.toFixed(4))],
        ['Deviation from anchor', Number((mean - anchor).toFixed(4))],
        ['Anchoring index', Number(anchorIndex.toFixed(4))],
        ['N', n],
      ],
      align: ['l', 'r'],
    }],
    formula: `AI = \\frac{\\bar{X} - A}{|A|} = \\frac{${mean.toFixed(2)} - ${anchor}}{|${anchor}|} = ${anchorIndex.toFixed(4)}`,
  };
}

export function computeMentalAccounting(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const gainsVar = String(_p.gainsVar ?? '');
  const lossesVar = String(_p.lossesVar ?? '');
  const lambda = Number(_p.lambda ?? 2.25);
  const gains = data[gainsVar] ?? [];
  const losses = data[lossesVar] ?? [];
  const n = Math.min(gains.length, losses.length);

  // Thaler: segregate gains, integrate losses
  // v(G) = sum of v(gi) vs v(sum(gi))
  const totalGain = gains.slice(0, n).reduce((s, v) => s + v, 0);
  const totalLoss = losses.slice(0, n).reduce((s, v) => s + v, 0);

  const vSeg = (x: number) => x >= 0 ? Math.pow(x, 0.88) : -lambda * Math.pow(-x, 0.88);

  const segregatedGainValue = gains.slice(0, n).reduce((s, v) => s + vSeg(Math.abs(v)), 0);
  const integratedGainValue = vSeg(totalGain);
  const segregatedLossValue = losses.slice(0, n).reduce((s, v) => s + vSeg(-Math.abs(v)), 0);
  const integratedLossValue = vSeg(-Math.abs(totalLoss));

  return {
    toolId: 'econ-22',
    toolLabel: 'Mental Accounting',
    toolLabelDe: 'Mental Accounting',
    timestamp: Date.now(),
    kpis: [
      { label: 'Segregated gains v()', value: segregatedGainValue.toFixed(4), color: 'positive' },
      { label: 'Integrated gains v()', value: integratedGainValue.toFixed(4), color: 'positive' },
      { label: 'Segregated losses v()', value: segregatedLossValue.toFixed(4), color: 'negative' },
      { label: 'Integrated losses v()', value: integratedLossValue.toFixed(4), color: 'negative' },
    ],
    tables: [{
      title: 'Mental Accounting (Thaler)',
      headers: ['Rule', 'Segregated v()', 'Integrated v()', 'Preferred'],
      rows: [
        ['Gains', Number(segregatedGainValue.toFixed(4)), Number(integratedGainValue.toFixed(4)),
          segregatedGainValue > integratedGainValue ? 'Segregate' : 'Integrate'],
        ['Losses', Number(segregatedLossValue.toFixed(4)), Number(integratedLossValue.toFixed(4)),
          integratedLossValue > segregatedLossValue ? 'Integrate' : 'Segregate'],
      ],
      align: ['l', 'r', 'r', 'l'],
    }],
    notes: 'Thaler: People segregate gains (enjoy each separately) and integrate losses (one big loss hurts less than many small ones).',
    formula: `v(x) = x^{0.88} \\ (x \\geq 0), \\ -${lambda}(-x)^{0.88} \\ (x < 0)`,
  };
}
