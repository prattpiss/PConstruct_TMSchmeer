/* ============================================================
   ANLEIHEN & ZINSEN — Engine
   Bond Valuation, YTM, Duration, Convexity,
   Nelson-Siegel, Svensson, Forward Rate
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeBondValuation(p: Record<string, unknown>): EconToolResult {
  const face = Number(p.faceValue ?? 1000);
  const coupon = Number(p.couponRate ?? 0.05);
  const ytm = Number(p.ytm ?? 0.04);
  const T = Number(p.maturity ?? 10);
  const freq = Number(p.frequency ?? 2);

  const c = face * coupon / freq;
  const r = ytm / freq;
  const n = T * freq;

  let price = 0;
  for (let t = 1; t <= n; t++) {
    price += c / Math.pow(1 + r, t);
  }
  price += face / Math.pow(1 + r, n);

  const currentYield = face * coupon / price;
  const premium = price > face ? 'Premium' : price < face ? 'Discount' : 'Par';

  return {
    toolId: 'econ-80',
    toolLabel: 'Bond Valuation',
    toolLabelDe: 'Anleihenbewertung',
    timestamp: Date.now(),
    kpis: [
      { label: 'Price', value: price.toFixed(4), color: 'positive' },
      { label: 'Current yield', value: `${(currentYield * 100).toFixed(4)}%`, color: 'neutral' },
      { label: 'Status', value: premium, color: premium === 'Premium' ? 'positive' : premium === 'Discount' ? 'negative' : 'neutral' },
    ],
    tables: [{
      title: 'Bond Analysis',
      headers: ['Parameter', 'Value'],
      rows: [
        ['Face value', face],
        ['Coupon rate', `${(coupon * 100).toFixed(2)}%`],
        ['YTM', `${(ytm * 100).toFixed(2)}%`],
        ['Maturity (yrs)', T],
        ['Frequency', freq],
        ['Price', Number(price.toFixed(4))],
        ['Current yield', `${(currentYield * 100).toFixed(4)}%`],
      ],
      align: ['l', 'r'],
    }],
    formula: `P = \\sum_{t=1}^{${n}} \\frac{${c.toFixed(2)}}{(1+${r.toFixed(4)})^t} + \\frac{${face}}{(1+${r.toFixed(4)})^{${n}}} = ${price.toFixed(4)}`,
  };
}

export function computeYTM(p: Record<string, unknown>): EconToolResult {
  const face = Number(p.faceValue ?? 1000);
  const coupon = Number(p.couponRate ?? 0.05);
  const price = Number(p.price ?? 950);
  const T = Number(p.maturity ?? 10);
  const freq = Number(p.frequency ?? 2);

  const c = face * coupon / freq;
  const n = T * freq;

  // Newton-Raphson for YTM
  let ytm = coupon; // initial guess
  for (let iter = 0; iter < 100; iter++) {
    const r = ytm / freq;
    let pv = 0, dpv = 0;
    for (let t = 1; t <= n; t++) {
      pv += c / Math.pow(1 + r, t);
      dpv -= t * c / Math.pow(1 + r, t + 1) / freq;
    }
    pv += face / Math.pow(1 + r, n);
    dpv -= n * face / Math.pow(1 + r, n + 1) / freq;
    const f = pv - price;
    if (Math.abs(f) < 1e-8) break;
    if (dpv !== 0) ytm -= f / dpv;
  }

  return {
    toolId: 'econ-81',
    toolLabel: 'Yield to Maturity',
    toolLabelDe: 'Rendite bis Fälligkeit (YTM)',
    timestamp: Date.now(),
    kpis: [
      { label: 'YTM', value: `${(ytm * 100).toFixed(4)}%`, color: 'positive' },
      { label: 'Price', value: price.toFixed(2), color: 'neutral' },
    ],
    formula: `YTM = ${(ytm * 100).toFixed(4)}\\%`,
  };
}

export function computeDuration(p: Record<string, unknown>): EconToolResult {
  const face = Number(p.faceValue ?? 1000);
  const coupon = Number(p.couponRate ?? 0.05);
  const ytm = Number(p.ytm ?? 0.04);
  const T = Number(p.maturity ?? 10);
  const freq = Number(p.frequency ?? 2);

  const c = face * coupon / freq;
  const r = ytm / freq;
  const n = T * freq;

  let price = 0, macD = 0;
  for (let t = 1; t <= n; t++) {
    const pv = c / Math.pow(1 + r, t);
    price += pv;
    macD += (t / freq) * pv;
  }
  const pvFace = face / Math.pow(1 + r, n);
  price += pvFace;
  macD += T * pvFace;
  macD /= price;

  const modD = macD / (1 + r);
  const dollarD = modD * price / 100;
  const dv01 = modD * price * 0.0001;

  return {
    toolId: 'econ-82',
    toolLabel: 'Duration Analysis',
    toolLabelDe: 'Durationsanalyse',
    timestamp: Date.now(),
    kpis: [
      { label: 'Macaulay D', value: `${macD.toFixed(4)} yrs`, color: 'neutral' },
      { label: 'Modified D', value: modD.toFixed(4), color: 'neutral' },
      { label: 'Dollar D (per $100)', value: dollarD.toFixed(4), color: 'neutral' },
      { label: 'DV01', value: dv01.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Duration Measures',
      headers: ['Measure', 'Value'],
      rows: [
        ['Macaulay Duration', `${macD.toFixed(4)} years`],
        ['Modified Duration', modD.toFixed(4)],
        ['Dollar Duration', dollarD.toFixed(4)],
        ['DV01 (basis point value)', dv01.toFixed(4)],
        ['ΔP ≈ −D*·ΔY·P for 1% ↑', `${(-modD * price * 0.01).toFixed(2)}`],
      ],
      align: ['l', 'r'],
    }],
    formula: `D_{Mac} = \\frac{\\sum t \\cdot PV(CF_t)}{P} = ${macD.toFixed(4)}, \\quad D_{Mod} = \\frac{D_{Mac}}{1+y/m} = ${modD.toFixed(4)}`,
  };
}

export function computeConvexity(p: Record<string, unknown>): EconToolResult {
  const face = Number(p.faceValue ?? 1000);
  const coupon = Number(p.couponRate ?? 0.05);
  const ytm = Number(p.ytm ?? 0.04);
  const T = Number(p.maturity ?? 10);
  const freq = Number(p.frequency ?? 2);

  const c = face * coupon / freq;
  const r = ytm / freq;
  const n = T * freq;

  let price = 0, convexity = 0;
  for (let t = 1; t <= n; t++) {
    const pv = c / Math.pow(1 + r, t);
    price += pv;
    convexity += t * (t + 1) * pv;
  }
  const pvFace = face / Math.pow(1 + r, n);
  price += pvFace;
  convexity += n * (n + 1) * pvFace;
  convexity /= (price * Math.pow(1 + r, 2) * freq * freq);

  return {
    toolId: 'econ-83',
    toolLabel: 'Convexity',
    toolLabelDe: 'Konvexität',
    timestamp: Date.now(),
    kpis: [
      { label: 'Convexity', value: convexity.toFixed(4), color: 'neutral' },
      { label: 'ΔP (convexity adj.) / 1%', value: `${(0.5 * convexity * price * 0.0001).toFixed(4)}`, color: 'neutral' },
    ],
    formula: `C = \\frac{1}{P(1+y)^2}\\sum t(t+1) \\cdot PV(CF_t) = ${convexity.toFixed(4)}`,
  };
}

export function computeNelsonSiegel(p: Record<string, unknown>): EconToolResult {
  const beta0 = Number(p.beta0 ?? 5);
  const beta1 = Number(p.beta1 ?? -2);
  const beta2 = Number(p.beta2 ?? 1);
  const tau = Number(p.lambda ?? 2);
  const maxMat = Number(p.maxMaturity ?? 30);

  const curveData: { x: number; y: number }[] = [];
  for (let t = 0.25; t <= maxMat; t += 0.25) {
    const x = t / tau;
    const y = beta0 + beta1 * (1 - Math.exp(-x)) / x + beta2 * ((1 - Math.exp(-x)) / x - Math.exp(-x));
    curveData.push({ x: t, y });
  }

  return {
    toolId: 'econ-84',
    toolLabel: 'Nelson-Siegel Model',
    toolLabelDe: 'Nelson-Siegel-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'β₀ (long rate)', value: `${beta0.toFixed(2)}%`, color: 'neutral' },
      { label: 'β₁ (slope)', value: beta1.toFixed(2), color: 'neutral' },
      { label: 'β₂ (curvature)', value: beta2.toFixed(2), color: 'neutral' },
      { label: 'τ', value: tau.toFixed(2), color: 'neutral' },
    ],
    charts: [{
      type: 'line',
      title: 'Nelson-Siegel Yield Curve',
      titleDe: 'Zinsstrukturkurve (Nelson-Siegel)',
      xLabel: 'Maturity (years)', yLabel: 'Yield (%)',
      series: [{ label: 'NS Curve', data: curveData }],
    }],
    formula: `y(\\tau) = \\beta_0 + \\beta_1 \\frac{1-e^{-m/\\tau}}{m/\\tau} + \\beta_2 \\left[\\frac{1-e^{-m/\\tau}}{m/\\tau} - e^{-m/\\tau}\\right]`,
  };
}

export function computeSvensson(p: Record<string, unknown>): EconToolResult {
  const beta0 = Number(p.beta0 ?? 5);
  const beta1 = Number(p.beta1 ?? -2);
  const beta2 = Number(p.beta2 ?? 1);
  const beta3 = Number(p.beta3 ?? 0.5);
  const tau1 = Number(p.lambda1 ?? 2);
  const tau2 = Number(p.lambda2 ?? 5);

  const curveData: { x: number; y: number }[] = [];
  for (let t = 0.25; t <= 30; t += 0.25) {
    const x1 = t / tau1;
    const x2 = t / tau2;
    const y = beta0
      + beta1 * (1 - Math.exp(-x1)) / x1
      + beta2 * ((1 - Math.exp(-x1)) / x1 - Math.exp(-x1))
      + beta3 * ((1 - Math.exp(-x2)) / x2 - Math.exp(-x2));
    curveData.push({ x: t, y });
  }

  return {
    toolId: 'econ-85',
    toolLabel: 'Svensson Model',
    toolLabelDe: 'Svensson-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'β₀', value: `${beta0}%`, color: 'neutral' },
      { label: 'β₁', value: beta1.toFixed(2), color: 'neutral' },
      { label: 'β₂', value: beta2.toFixed(2), color: 'neutral' },
      { label: 'β₃', value: beta3.toFixed(2), color: 'neutral' },
    ],
    charts: [{
      type: 'line',
      title: 'Svensson Yield Curve',
      xLabel: 'Maturity (years)', yLabel: 'Yield (%)',
      series: [{ label: 'Svensson', data: curveData }],
    }],
    formula: `y = \\beta_0 + \\beta_1 f_1(\\tau_1) + \\beta_2 f_2(\\tau_1) + \\beta_3 f_2(\\tau_2)`,
  };
}

export function computeForwardRate(p: Record<string, unknown>, data?: Record<string, number[]>): EconToolResult {
  // If variable data is provided, derive spot rates from it
  const spotVarName = String(p.spotRateVar ?? '');
  const matVarName = String(p.maturityVar ?? '');
  let spotShort: number, spotLong: number, tShort: number, tLong: number;

  if (data && spotVarName && matVarName && data[spotVarName] && data[matVarName]) {
    const spots = data[spotVarName];
    const mats = data[matVarName];
    const n = Math.min(spots.length, mats.length);
    if (n >= 2) {
      // Use first as short, last as long
      tShort = mats[0]; tLong = mats[n - 1];
      spotShort = spots[0]; spotLong = spots[n - 1];
    } else {
      tShort = 1; tLong = 2; spotShort = 0.03; spotLong = 0.04;
    }
  } else {
    spotShort = Number(p.spotShort ?? 0.03);
    spotLong = Number(p.spotLong ?? 0.04);
    tShort = Number(p.tShort ?? 1);
    tLong = Number(p.tLong ?? 2);
  }

  // f(t1, t2) = [(1+s2)^t2 / (1+s1)^t1]^(1/(t2-t1)) - 1
  const fwd = Math.pow(Math.pow(1 + spotLong, tLong) / Math.pow(1 + spotShort, tShort), 1 / (tLong - tShort)) - 1;

  return {
    toolId: 'econ-86',
    toolLabel: 'Forward Rate',
    toolLabelDe: 'Forward Rate (Terminzins)',
    timestamp: Date.now(),
    kpis: [
      { label: `f(${tShort},${tLong})`, value: `${(fwd * 100).toFixed(4)}%`, color: 'neutral' },
      { label: `s(${tShort})`, value: `${(spotShort * 100).toFixed(2)}%`, color: 'neutral' },
      { label: `s(${tLong})`, value: `${(spotLong * 100).toFixed(2)}%`, color: 'neutral' },
    ],
    formula: `f(${tShort},${tLong}) = \\left[\\frac{(1+s_{${tLong}})^{${tLong}}}{(1+s_{${tShort}})^{${tShort}}}\\right]^{\\frac{1}{${tLong}-${tShort}}} - 1 = ${(fwd * 100).toFixed(4)}\\%`,
  };
}
