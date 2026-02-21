/* ============================================================
   KONJUNKTUR & FILTERTECHNIKEN — Engine
   HP Filter, Baxter-King Filter, Output Gap
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeHPFilter(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const yVar = String(_p.yVar ?? '');
  const lambda = Number(_p.lambda ?? 1600);
  const y = data[yVar] ?? [];
  const n = y.length;

  if (n < 4) {
    return {
      toolId: 'econ-57',
      toolLabel: 'HP Filter',
      toolLabelDe: 'Hodrick-Prescott-Filter',
      timestamp: Date.now(),
      kpis: [{ label: 'Error', value: 'Need ≥ 4 observations', color: 'negative' }],
    };
  }

  // HP filter: min Σ(y_t - τ_t)² + λ Σ[(τ_{t+1} - τ_t) - (τ_t - τ_{t-1})]²
  // Solved via pentadiagonal system: (I + λ·K'K)τ = y
  // Simplified: iterative approach
  const trend = new Array(n).fill(0);
  const cycle = new Array(n).fill(0);

  // Use relaxation method (simplified)
  for (let i = 0; i < n; i++) trend[i] = y[i];
  for (let iter = 0; iter < 100; iter++) {
    for (let t = 2; t < n - 2; t++) {
      trend[t] = (y[t] + lambda * (trend[t - 2] - 4 * trend[t - 1] - 4 * trend[t + 1] + trend[t + 2])) / (1 + 6 * lambda);
    }
    // Boundary adjustments
    trend[0] = y[0] - lambda * (trend[2] - 2 * trend[1] + trend[0]) / (1 + lambda);
    trend[1] = y[1] - lambda * (trend[3] - 2 * trend[2] + trend[1]) / (1 + lambda);
    trend[n - 1] = y[n - 1];
    trend[n - 2] = y[n - 2];
  }

  for (let i = 0; i < n; i++) cycle[i] = y[i] - trend[i];

  const trendData = trend.map((v, i) => ({ x: i, y: v }));
  const cycleData = cycle.map((v, i) => ({ x: i, y: v }));
  const origData = y.map((v, i) => ({ x: i, y: v }));

  const meanCycle = cycle.reduce((s, v) => s + Math.abs(v), 0) / n;
  const cycleSd = Math.sqrt(cycle.reduce((s, v) => s + v * v, 0) / n);

  return {
    toolId: 'econ-57',
    toolLabel: 'HP Filter',
    toolLabelDe: 'Hodrick-Prescott-Filter',
    timestamp: Date.now(),
    kpis: [
      { label: 'λ', value: lambda, color: 'neutral' },
      { label: 'Mean |cycle|', value: meanCycle.toFixed(4), color: 'neutral' },
      { label: 'Cycle σ', value: cycleSd.toFixed(4), color: 'neutral' },
      { label: 'Latest cycle', value: cycle[n - 1].toFixed(4), color: cycle[n - 1] > 0 ? 'positive' : 'negative' },
    ],
    charts: [
      {
        type: 'line',
        title: 'HP Filter: Trend & Original',
        xLabel: 'Period', yLabel: 'Value',
        series: [
          { label: 'Original', data: origData, color: 'var(--color-muted)' },
          { label: 'Trend', data: trendData, color: 'var(--color-accent)' },
        ],
      },
      {
        type: 'line',
        title: 'HP Cycle Component',
        xLabel: 'Period', yLabel: 'Cycle',
        series: [{ label: 'Cycle', data: cycleData, color: 'var(--color-warning)' }],
      },
    ],
    formula: `\\min_\\tau \\sum (y_t - \\tau_t)^2 + \\lambda \\sum [(\\tau_{t+1} - \\tau_t) - (\\tau_t - \\tau_{t-1})]^2`,
  };
}

export function computeBaxterKingFilter(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const yVar = String(_p.yVar ?? '');
  const pLow = Number(_p.pLow ?? 6);
  const pHigh = Number(_p.pHigh ?? 32);
  const K = Number(_p.K ?? 12);
  const y = data[yVar] ?? [];
  const n = y.length;

  if (n < 2 * K + 1) {
    return {
      toolId: 'econ-58',
      toolLabel: 'Baxter-King Filter',
      toolLabelDe: 'Baxter-King-Filter',
      timestamp: Date.now(),
      kpis: [{ label: 'Error', value: `Need ≥ ${2 * K + 1} observations`, color: 'negative' }],
    };
  }

  // Ideal band-pass filter weights
  const omegaHigh = 2 * Math.PI / pLow;
  const omegaLow = 2 * Math.PI / pHigh;

  const weights: number[] = [];
  const b0 = (omegaHigh - omegaLow) / Math.PI;
  weights.push(b0);
  for (let j = 1; j <= K; j++) {
    const bj = (Math.sin(omegaHigh * j) - Math.sin(omegaLow * j)) / (Math.PI * j);
    weights.push(bj);
  }

  // Adjust so weights sum to 0
  const wSum = weights[0] + 2 * weights.slice(1).reduce((s, v) => s + v, 0);
  const adj = wSum / (2 * K + 1);
  for (let j = 0; j <= K; j++) weights[j] -= adj;

  // Apply filter
  const filtered = new Array(n).fill(NaN);
  for (let t = K; t < n - K; t++) {
    let val = weights[0] * y[t];
    for (let j = 1; j <= K; j++) {
      val += weights[j] * (y[t - j] + y[t + j]);
    }
    filtered[t] = val;
  }

  const filteredData = filtered
    .map((v, i) => ({ x: i, y: v }))
    .filter(d => !isNaN(d.y));

  return {
    toolId: 'econ-58',
    toolLabel: 'Baxter-King Filter',
    toolLabelDe: 'Baxter-King-Filter',
    timestamp: Date.now(),
    kpis: [
      { label: 'Band', value: `${pLow}–${pHigh} periods`, color: 'neutral' },
      { label: 'K (lead/lag)', value: K, color: 'neutral' },
      { label: 'Usable obs.', value: filteredData.length, color: 'neutral' },
    ],
    charts: [{
      type: 'line',
      title: 'Baxter-King Band-Pass Cycle',
      xLabel: 'Period', yLabel: 'Cycle Component',
      series: [{ label: 'BK Cycle', data: filteredData }],
    }],
    formula: `b_j = \\frac{\\sin(\\omega_H j) - \\sin(\\omega_L j)}{\\pi j}, \\quad j = 1,\\ldots,${K}`,
  };
}

export function computeOutputGap(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const gdpVar = String(_p.gdpVar ?? '');
  const potGdpVar = String(_p.potGdpVar ?? '');
  const gdp = data[gdpVar] ?? [];
  const potGdp = data[potGdpVar] ?? [];
  const n = Math.min(gdp.length, potGdp.length);

  const gapData: { x: number; y: number }[] = [];
  const rows: (string | number)[][] = [];

  for (let i = 0; i < n; i++) {
    const gap = potGdp[i] !== 0 ? ((gdp[i] - potGdp[i]) / potGdp[i]) * 100 : 0;
    gapData.push({ x: i, y: gap });
    if (n <= 20 || i === 0 || i === n - 1 || i % Math.floor(n / 10) === 0) {
      rows.push([`Period ${i}`, Number(gdp[i].toFixed(2)), Number(potGdp[i].toFixed(2)), Number(gap.toFixed(2))]);
    }
  }

  const latestGap = gapData.length > 0 ? gapData[gapData.length - 1].y : 0;
  const avgGap = gapData.reduce((s, d) => s + d.y, 0) / Math.max(gapData.length, 1);

  return {
    toolId: 'econ-59',
    toolLabel: 'Output Gap',
    toolLabelDe: 'Produktionslücke (Output Gap)',
    timestamp: Date.now(),
    kpis: [
      { label: 'Latest gap', value: `${latestGap.toFixed(2)}%`, color: latestGap > 0 ? 'positive' : latestGap < -1 ? 'negative' : 'warning' },
      { label: 'Avg gap', value: `${avgGap.toFixed(2)}%`, color: 'neutral' },
      { label: 'Status', value: latestGap > 1 ? 'Overheating' : latestGap < -1 ? 'Recession' : 'Near potential', color: latestGap > 1 ? 'warning' : latestGap < -1 ? 'negative' : 'positive' },
    ],
    tables: [{
      title: 'Output Gap',
      headers: ['Period', 'Actual GDP', 'Potential GDP', 'Gap (%)'],
      rows,
      align: ['l', 'r', 'r', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Output Gap Over Time',
      xLabel: 'Period', yLabel: 'Gap (%)',
      series: [{ label: 'Output Gap', data: gapData }],
    }],
    formula: `\\text{Gap} = \\frac{Y - Y^*}{Y^*} \\times 100`,
  };
}
