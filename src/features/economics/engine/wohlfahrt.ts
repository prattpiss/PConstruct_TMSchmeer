/* ============================================================
   WOHLFAHRTSÖKONOMIK & VERTEILUNG — Engine
   Lorenz, Gini, Theil, Atkinson, Palma, Hoover, Quantiles
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeLorenzCurve(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(_p.incomeVar ?? '');
  const values = [...(data[incomeVar] ?? [])].filter(v => !isNaN(v) && isFinite(v)).sort((a, b) => a - b);
  const n = values.length;
  const total = values.reduce((s, v) => s + v, 0);

  const lorenzData: { x: number; y: number }[] = [{ x: 0, y: 0 }];
  let cumSum = 0;
  for (let i = 0; i < n; i++) {
    cumSum += values[i];
    lorenzData.push({ x: (i + 1) / n * 100, y: cumSum / total * 100 });
  }

  const equalityLine = [{ x: 0, y: 0 }, { x: 100, y: 100 }];

  // Gini via trapezoid
  let giniArea = 0;
  for (let i = 1; i < lorenzData.length; i++) {
    giniArea += (lorenzData[i].x - lorenzData[i - 1].x) * (lorenzData[i].y + lorenzData[i - 1].y) / 2;
  }
  const gini = 1 - 2 * giniArea / 10000;

  return {
    toolId: 'econ-28',
    toolLabel: 'Lorenz Curve',
    toolLabelDe: 'Lorenz-Kurve',
    timestamp: Date.now(),
    kpis: [
      { label: 'Gini coefficient', labelDe: 'Gini-Koeffizient', value: gini.toFixed(4), color: gini > 0.4 ? 'negative' : gini > 0.3 ? 'warning' : 'positive' },
      { label: 'N', value: n, color: 'neutral' },
    ],
    charts: [{
      type: 'line',
      title: 'Lorenz Curve',
      titleDe: 'Lorenz-Kurve',
      xLabel: '% Population',
      yLabel: '% Income',
      series: [
        { label: 'Lorenz Curve', data: lorenzData, color: 'var(--color-accent)' },
        { label: 'Equality Line', data: equalityLine, color: 'var(--color-muted)' },
      ],
    }],
    formula: `G = 1 - 2 \\int_0^1 L(p) dp = ${gini.toFixed(4)}`,
  };
}

export function computeGiniCoefficient(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(_p.incomeVar ?? '');
  const values = [...(data[incomeVar] ?? [])].filter(v => !isNaN(v) && isFinite(v)).sort((a, b) => a - b);
  const n = values.length;
  const mean = values.reduce((s, v) => s + v, 0) / Math.max(n, 1);

  // Gini = (2 * Σi*yi - (n+1) * Σyi) / (n * Σyi)
  let sumIY = 0, sumY = 0;
  for (let i = 0; i < n; i++) {
    sumIY += (i + 1) * values[i];
    sumY += values[i];
  }
  const gini = sumY > 0 ? (2 * sumIY - (n + 1) * sumY) / (n * sumY) : 0;

  return {
    toolId: 'econ-29',
    toolLabel: 'Gini Coefficient',
    toolLabelDe: 'Gini-Koeffizient',
    timestamp: Date.now(),
    kpis: [
      { label: 'Gini', value: gini.toFixed(6), color: gini > 0.4 ? 'negative' : gini > 0.3 ? 'warning' : 'positive' },
      { label: 'Mean', value: mean.toFixed(4), color: 'neutral' },
      { label: 'N', value: n, color: 'neutral' },
    ],
    tables: [{
      title: 'Gini Coefficient',
      headers: ['Metric', 'Value'],
      rows: [
        ['Gini coefficient', Number(gini.toFixed(6))],
        ['Mean income', Number(mean.toFixed(4))],
        ['Interpretation', gini < 0.25 ? 'Low inequality' : gini < 0.35 ? 'Moderate' : gini < 0.45 ? 'High' : 'Very high'],
        ['N', n],
      ],
      align: ['l', 'r'],
    }],
    formula: `G = \\frac{2\\sum_{i=1}^{n} i \\cdot y_i}{n \\sum y_i} - \\frac{n+1}{n} = ${gini.toFixed(6)}`,
  };
}

export function computeTheilIndex(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(_p.incomeVar ?? '');
  const groupVar = String(_p.groupVar ?? '');
  const values = (data[incomeVar] ?? []).filter(v => v > 0);
  const groups = data[groupVar];
  const n = values.length;
  const mean = values.reduce((s, v) => s + v, 0) / Math.max(n, 1);

  // Theil-T (GE(1))
  let theilT = 0;
  for (const v of values) {
    theilT += (v / mean) * Math.log(v / mean);
  }
  theilT /= n;

  // Theil-L (GE(0) = Mean Log Deviation)
  let theilL = 0;
  for (const v of values) {
    theilL += Math.log(mean / v);
  }
  theilL /= n;

  // Between/within decomposition if groups available
  let betweenT = 0, withinT = 0;
  if (groups && groups.length === n) {
    const groupMap = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const g = groups[i];
      if (!groupMap.has(g)) groupMap.set(g, []);
      groupMap.get(g)!.push(values[i]);
    }
    for (const [, gVals] of groupMap) {
      const gMean = gVals.reduce((s, v) => s + v, 0) / gVals.length;
      const gShare = gVals.reduce((s, v) => s + v, 0) / (mean * n);
      betweenT += gShare * Math.log(gMean / mean);
      let gTheil = 0;
      for (const v of gVals) {
        gTheil += (v / gMean) * Math.log(v / gMean);
      }
      withinT += gShare * gTheil / gVals.length;
    }
  }

  return {
    toolId: 'econ-30',
    toolLabel: 'Theil Index',
    toolLabelDe: 'Theil-Index',
    timestamp: Date.now(),
    kpis: [
      { label: 'Theil-T (GE1)', value: theilT.toFixed(6), color: 'neutral' },
      { label: 'Theil-L (MLD)', value: theilL.toFixed(6), color: 'neutral' },
    ],
    tables: [{
      title: 'Theil Decomposition',
      headers: ['Component', 'Value'],
      rows: [
        ['Theil-T (GE(1))', Number(theilT.toFixed(6))],
        ['Theil-L (GE(0))', Number(theilL.toFixed(6))],
        ['Between-group', Number(betweenT.toFixed(6))],
        ['Within-group', Number(withinT.toFixed(6))],
      ],
      align: ['l', 'r'],
    }],
    formula: `T = \\frac{1}{n}\\sum_{i=1}^n \\frac{y_i}{\\bar{y}} \\ln\\frac{y_i}{\\bar{y}} = ${theilT.toFixed(6)}`,
  };
}

export function computeAtkinsonIndex(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(_p.incomeVar ?? '');
  const epsilon = Number(_p.epsilon ?? 0.5);
  const values = (data[incomeVar] ?? []).filter(v => v > 0);
  const n = values.length;
  const mean = values.reduce((s, v) => s + v, 0) / Math.max(n, 1);

  let atkinson = 0;
  if (epsilon === 1) {
    const geomMean = Math.exp(values.reduce((s, v) => s + Math.log(v), 0) / n);
    atkinson = 1 - geomMean / mean;
  } else {
    const powerMean = Math.pow(values.reduce((s, v) => s + Math.pow(v / mean, 1 - epsilon), 0) / n, 1 / (1 - epsilon));
    atkinson = 1 - powerMean;
  }

  return {
    toolId: 'econ-31',
    toolLabel: 'Atkinson Index',
    toolLabelDe: 'Atkinson-Index',
    timestamp: Date.now(),
    kpis: [
      { label: 'Atkinson A(ε)', value: atkinson.toFixed(6), color: atkinson > 0.3 ? 'warning' : 'neutral' },
      { label: 'ε', value: epsilon.toFixed(2), color: 'neutral' },
      { label: '% waste', labelDe: '% Verschwendung', value: `${(atkinson * 100).toFixed(2)}%`, color: 'neutral' },
    ],
    tables: [{
      title: 'Atkinson Index',
      headers: ['Metric', 'Value'],
      rows: [
        ['A(ε)', Number(atkinson.toFixed(6))],
        ['ε (inequality aversion)', epsilon],
        ['Mean income', Number(mean.toFixed(4))],
        ['Equally distributed equiv.', Number((mean * (1 - atkinson)).toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    formula: `A(\\varepsilon) = 1 - \\left[\\frac{1}{n}\\sum\\left(\\frac{y_i}{\\bar{y}}\\right)^{1-\\varepsilon}\\right]^{\\frac{1}{1-\\varepsilon}} = ${atkinson.toFixed(6)}`,
  };
}

export function computePalmaRatio(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(_p.incomeVar ?? '');
  const values = [...(data[incomeVar] ?? [])].filter(v => !isNaN(v)).sort((a, b) => a - b);
  const n = values.length;

  const bottom40Idx = Math.floor(n * 0.4);
  const top10Idx = Math.floor(n * 0.9);
  const bottom40 = values.slice(0, bottom40Idx).reduce((s, v) => s + v, 0);
  const top10 = values.slice(top10Idx).reduce((s, v) => s + v, 0);
  const palma = bottom40 > 0 ? top10 / bottom40 : 0;

  return {
    toolId: 'econ-32',
    toolLabel: 'Palma Ratio',
    toolLabelDe: 'Palma-Ratio',
    timestamp: Date.now(),
    kpis: [
      { label: 'Palma Ratio', value: palma.toFixed(4), color: palma > 2 ? 'negative' : 'neutral' },
      { label: 'Top 10% share', value: `${(top10 / values.reduce((s, v) => s + v, 0) * 100).toFixed(1)}%`, color: 'neutral' },
      { label: 'Bottom 40% share', value: `${(bottom40 / values.reduce((s, v) => s + v, 0) * 100).toFixed(1)}%`, color: 'neutral' },
    ],
    formula: `Palma = \\frac{\\text{Top 10\\%}}{\\text{Bottom 40\\%}} = \\frac{${top10.toFixed(0)}}{${bottom40.toFixed(0)}} = ${palma.toFixed(4)}`,
  };
}

export function computeHooverIndex(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(_p.incomeVar ?? '');
  const values = (data[incomeVar] ?? []).filter(v => !isNaN(v));
  const n = values.length;
  const total = values.reduce((s, v) => s + v, 0);
  const mean = total / Math.max(n, 1);

  let sumAbsDev = 0;
  for (const v of values) sumAbsDev += Math.abs(v - mean);
  const hoover = total > 0 ? sumAbsDev / (2 * total) : 0;

  return {
    toolId: 'econ-33',
    toolLabel: 'Hoover Index',
    toolLabelDe: 'Hoover-Index',
    timestamp: Date.now(),
    kpis: [
      { label: 'Hoover (Robin Hood)', value: hoover.toFixed(6), color: hoover > 0.3 ? 'warning' : 'neutral' },
      { label: '% to redistribute', value: `${(hoover * 100).toFixed(2)}%`, color: 'neutral' },
    ],
    formula: `H = \\frac{\\sum |y_i - \\bar{y}|}{2 \\sum y_i} = ${hoover.toFixed(6)}`,
  };
}

export function computeQuantileAnalysis(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const incomeVar = String(_p.incomeVar ?? '');
  const nGroups = Number(_p.nGroups ?? 10);
  const values = [...(data[incomeVar] ?? [])].filter(v => !isNaN(v)).sort((a, b) => a - b);
  const n = values.length;
  const total = values.reduce((s, v) => s + v, 0);

  const rows: (string | number)[][] = [];
  for (let g = 0; g < nGroups; g++) {
    const start = Math.floor(g * n / nGroups);
    const end = Math.floor((g + 1) * n / nGroups);
    const groupVals = values.slice(start, end);
    const groupSum = groupVals.reduce((s, v) => s + v, 0);
    const share = total > 0 ? groupSum / total * 100 : 0;
    rows.push([`${g + 1}`, Number(groupSum.toFixed(2)), `${share.toFixed(2)}%`, groupVals.length]);
  }

  return {
    toolId: 'econ-34',
    toolLabel: 'Quantile Analysis',
    toolLabelDe: 'Quantilanalyse',
    timestamp: Date.now(),
    tables: [{
      title: `${nGroups === 5 ? 'Quintile' : nGroups === 10 ? 'Decile' : 'Ventile'} Distribution`,
      headers: ['Group', 'Total Income', 'Share %', 'N'],
      rows,
      align: ['c', 'r', 'r', 'r'],
    }],
  };
}
