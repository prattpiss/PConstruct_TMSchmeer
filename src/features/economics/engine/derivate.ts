/* ============================================================
   DERIVATE — Engine
   Black-Scholes, Greeks, Put-Call Parity, Binomial,
   Implied Vol, Monte Carlo
   ============================================================ */

import type { EconToolResult } from '../types';

// Standard normal CDF approximation (Abramowitz & Stegun)
function normCdf(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429;
  const p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x / 2);
  return 0.5 * (1 + sign * y);
}

function normPdf(x: number): number {
  return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
}

export function computeBlackScholes(p: Record<string, unknown>): EconToolResult {
  const S = Number(p.S ?? 100);
  const K = Number(p.K ?? 100);
  const T = Number(p.T ?? 1);
  const r = Number(p.r ?? 0.05);
  const sigma = Number(p.sigma ?? 0.2);
  const q = Number(p.q ?? 0);
  const optType = String(p.optionType ?? 'call');

  const d1 = (Math.log(S / K) + (r - q + sigma * sigma / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);

  let price = 0;
  if (optType === 'call') {
    price = S * Math.exp(-q * T) * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2);
  } else {
    price = K * Math.exp(-r * T) * normCdf(-d2) - S * Math.exp(-q * T) * normCdf(-d1);
  }

  const intrinsic = optType === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0);
  const timeValue = price - intrinsic;

  return {
    toolId: 'econ-87',
    toolLabel: 'Black-Scholes',
    toolLabelDe: 'Black-Scholes-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: `${optType.toUpperCase()} Price`, value: price.toFixed(4), color: 'positive' },
      { label: 'Intrinsic', value: intrinsic.toFixed(4), color: 'neutral' },
      { label: 'Time value', value: timeValue.toFixed(4), color: 'neutral' },
      { label: 'd₁', value: d1.toFixed(4), color: 'neutral' },
      { label: 'd₂', value: d2.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Black-Scholes Pricing',
      headers: ['Parameter', 'Value'],
      rows: [
        ['Spot S', S],
        ['Strike K', K],
        ['Maturity T', T],
        ['Risk-free r', `${(r * 100).toFixed(2)}%`],
        ['Volatility σ', `${(sigma * 100).toFixed(2)}%`],
        ['Dividend yield q', `${(q * 100).toFixed(2)}%`],
        ['Price', Number(price.toFixed(4))],
        ['d₁', Number(d1.toFixed(4))],
        ['d₂', Number(d2.toFixed(4))],
      ],
      align: ['l', 'r'],
    }],
    formula: optType === 'call'
      ? `C = Se^{-qT}N(d_1) - Ke^{-rT}N(d_2) = ${price.toFixed(4)}`
      : `P = Ke^{-rT}N(-d_2) - Se^{-qT}N(-d_1) = ${price.toFixed(4)}`,
  };
}

export function computeGreeks(p: Record<string, unknown>): EconToolResult {
  const S = Number(p.S ?? 100);
  const K = Number(p.K ?? 100);
  const T = Number(p.T ?? 1);
  const r = Number(p.r ?? 0.05);
  const sigma = Number(p.sigma ?? 0.2);
  const q = Number(p.q ?? 0);
  const optType = String(p.optionType ?? 'call');

  const d1 = (Math.log(S / K) + (r - q + sigma * sigma / 2) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);

  const delta = optType === 'call' ? Math.exp(-q * T) * normCdf(d1) : -Math.exp(-q * T) * normCdf(-d1);
  const gamma = Math.exp(-q * T) * normPdf(d1) / (S * sigma * Math.sqrt(T));
  const vega = S * Math.exp(-q * T) * normPdf(d1) * Math.sqrt(T) / 100;
  const theta = optType === 'call'
    ? (-S * normPdf(d1) * sigma * Math.exp(-q * T) / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * normCdf(d2) + q * S * Math.exp(-q * T) * normCdf(d1)) / 365
    : (-S * normPdf(d1) * sigma * Math.exp(-q * T) / (2 * Math.sqrt(T)) + r * K * Math.exp(-r * T) * normCdf(-d2) - q * S * Math.exp(-q * T) * normCdf(-d1)) / 365;
  const rho = optType === 'call'
    ? K * T * Math.exp(-r * T) * normCdf(d2) / 100
    : -K * T * Math.exp(-r * T) * normCdf(-d2) / 100;

  return {
    toolId: 'econ-88',
    toolLabel: 'Option Greeks',
    toolLabelDe: 'Options-Greeks',
    timestamp: Date.now(),
    kpis: [
      { label: 'Δ (Delta)', value: delta.toFixed(4), color: 'neutral' },
      { label: 'Γ (Gamma)', value: gamma.toFixed(6), color: 'neutral' },
      { label: 'V (Vega)', value: vega.toFixed(4), color: 'neutral' },
      { label: 'Θ (Theta/day)', value: theta.toFixed(4), color: 'negative' },
      { label: 'ρ (Rho)', value: rho.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: 'Greeks',
      headers: ['Greek', 'Value', 'Interpretation'],
      rows: [
        ['Delta Δ', Number(delta.toFixed(4)), `ΔPrice ≈ ${delta.toFixed(2)} per $1 ΔS`],
        ['Gamma Γ', Number(gamma.toFixed(6)), `ΔDelta ≈ ${gamma.toFixed(4)} per $1 ΔS`],
        ['Vega V', Number(vega.toFixed(4)), `ΔPrice per 1% Δσ`],
        ['Theta Θ', Number(theta.toFixed(4)), `Daily time decay`],
        ['Rho ρ', Number(rho.toFixed(4)), `ΔPrice per 1% Δr`],
      ],
      align: ['l', 'r', 'l'],
    }],
    formula: `\\Delta = ${delta.toFixed(4)}, \\Gamma = ${gamma.toFixed(6)}, V = ${vega.toFixed(4)}`,
  };
}

export function computePutCallParity(p: Record<string, unknown>): EconToolResult {
  const S = Number(p.S ?? 100);
  const K = Number(p.K ?? 100);
  const T = Number(p.T ?? 1);
  const r = Number(p.r ?? 0.05);
  const callPrice = Number(p.callPrice ?? 10);
  const putPrice = Number(p.putPrice ?? 7);

  // C - P = S - K*exp(-rT)
  const lhs = callPrice - putPrice;
  const rhs = S - K * Math.exp(-r * T);
  const violation = Math.abs(lhs - rhs);
  const arbitrage = violation > 0.01;

  return {
    toolId: 'econ-89',
    toolLabel: 'Put-Call Parity',
    toolLabelDe: 'Put-Call-Parität',
    timestamp: Date.now(),
    kpis: [
      { label: 'C - P', value: lhs.toFixed(4), color: 'neutral' },
      { label: 'S - PV(K)', value: rhs.toFixed(4), color: 'neutral' },
      { label: 'Violation', value: violation.toFixed(4), color: arbitrage ? 'negative' : 'positive' },
      { label: 'Arbitrage?', value: arbitrage ? 'Yes' : 'No', color: arbitrage ? 'warning' : 'positive' },
    ],
    formula: `C - P = S - Ke^{-rT} \\Rightarrow ${lhs.toFixed(4)} \\stackrel{?}{=} ${rhs.toFixed(4)}`,
  };
}

export function computeBinomialTree(p: Record<string, unknown>): EconToolResult {
  const S = Number(p.S ?? 100);
  const K = Number(p.K ?? 100);
  const T = Number(p.T ?? 1);
  const r = Number(p.r ?? 0.05);
  const sigma = Number(p.sigma ?? 0.2);
  const N = Math.min(Number(p.steps ?? 50), 200);
  const optType = String(p.optionType ?? 'call');
  const american = String(p.style ?? 'european') === 'american';

  const dt = T / N;
  const u = Math.exp(sigma * Math.sqrt(dt));
  const d = 1 / u;
  const pUp = (Math.exp(r * dt) - d) / (u - d);
  const disc = Math.exp(-r * dt);

  // Build terminal payoffs
  const opt = new Array(N + 1);
  for (let j = 0; j <= N; j++) {
    const ST = S * Math.pow(u, N - j) * Math.pow(d, j);
    opt[j] = optType === 'call' ? Math.max(ST - K, 0) : Math.max(K - ST, 0);
  }

  // Backward induction
  for (let i = N - 1; i >= 0; i--) {
    for (let j = 0; j <= i; j++) {
      opt[j] = disc * (pUp * opt[j] + (1 - pUp) * opt[j + 1]);
      if (american) {
        const St = S * Math.pow(u, i - j) * Math.pow(d, j);
        const early = optType === 'call' ? Math.max(St - K, 0) : Math.max(K - St, 0);
        opt[j] = Math.max(opt[j], early);
      }
    }
  }

  const price = opt[0];

  return {
    toolId: 'econ-90',
    toolLabel: 'Binomial Tree',
    toolLabelDe: 'Binomialbaum',
    timestamp: Date.now(),
    kpis: [
      { label: 'Price', value: price.toFixed(4), color: 'positive' },
      { label: 'u', value: u.toFixed(4), color: 'neutral' },
      { label: 'd', value: d.toFixed(4), color: 'neutral' },
      { label: 'p (risk-neutral)', value: pUp.toFixed(4), color: 'neutral' },
    ],
    tables: [{
      title: `Binomial Tree (N=${N})`,
      headers: ['Parameter', 'Value'],
      rows: [
        ['Steps N', N],
        ['dt', Number(dt.toFixed(6))],
        ['u (up factor)', Number(u.toFixed(4))],
        ['d (down factor)', Number(d.toFixed(4))],
        ['p (risk-neutral prob)', Number(pUp.toFixed(4))],
        ['Price', Number(price.toFixed(4))],
        ['American?', american ? 'Yes' : 'No'],
      ],
      align: ['l', 'r'],
    }],
    formula: `V_0 = e^{-r\\Delta t}[p \\cdot V_u + (1-p) \\cdot V_d] = ${price.toFixed(4)}`,
  };
}

export function computeImpliedVolatility(p: Record<string, unknown>): EconToolResult {
  const S = Number(p.S ?? 100);
  const K = Number(p.K ?? 100);
  const T = Number(p.T ?? 1);
  const r = Number(p.r ?? 0.05);
  const marketPrice = Number(p.marketPrice ?? 10);
  const optType = String(p.optionType ?? 'call');

  // Bisection method
  let low = 0.001, high = 5, mid = 0.5;
  for (let iter = 0; iter < 100; iter++) {
    mid = (low + high) / 2;
    const d1 = (Math.log(S / K) + (r + mid * mid / 2) * T) / (mid * Math.sqrt(T));
    const d2 = d1 - mid * Math.sqrt(T);
    let bsPrice = 0;
    if (optType === 'call') {
      bsPrice = S * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2);
    } else {
      bsPrice = K * Math.exp(-r * T) * normCdf(-d2) - S * normCdf(-d1);
    }
    if (Math.abs(bsPrice - marketPrice) < 1e-6) break;
    if (bsPrice > marketPrice) high = mid; else low = mid;
  }

  return {
    toolId: 'econ-91',
    toolLabel: 'Implied Volatility',
    toolLabelDe: 'Implizite Volatilität',
    timestamp: Date.now(),
    kpis: [
      { label: 'Implied Vol σ', value: `${(mid * 100).toFixed(2)}%`, color: mid > 0.3 ? 'warning' : 'neutral' },
      { label: 'Market price', value: marketPrice.toFixed(4), color: 'neutral' },
    ],
    formula: `\\sigma_{impl} = ${(mid * 100).toFixed(2)}\\%`,
  };
}

export function computeMonteCarloOption(p: Record<string, unknown>): EconToolResult {
  const S = Number(p.S ?? 100);
  const K = Number(p.K ?? 100);
  const T = Number(p.T ?? 1);
  const r = Number(p.r ?? 0.05);
  const sigma = Number(p.sigma ?? 0.2);
  const nSims = Math.min(Number(p.nSim ?? 10000), 100000);
  const optType = String(p.optionType ?? 'call');

  // Simple MC with pseudorandom (Box-Muller)
  let sumPayoff = 0;
  let sumPayoff2 = 0;
  let seed = 42;
  const pseudoRand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  for (let i = 0; i < nSims; i++) {
    const u1 = pseudoRand(), u2 = pseudoRand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const ST = S * Math.exp((r - sigma * sigma / 2) * T + sigma * Math.sqrt(T) * z);
    const payoff = optType === 'call' ? Math.max(ST - K, 0) : Math.max(K - ST, 0);
    sumPayoff += payoff;
    sumPayoff2 += payoff * payoff;
  }

  const mcPrice = Math.exp(-r * T) * sumPayoff / nSims;
  const mcVar = (sumPayoff2 / nSims - (sumPayoff / nSims) ** 2);
  const mcSE = Math.sqrt(mcVar / nSims) * Math.exp(-r * T);

  return {
    toolId: 'econ-92',
    toolLabel: 'Monte Carlo Pricing',
    toolLabelDe: 'Monte-Carlo-Bewertung',
    timestamp: Date.now(),
    kpis: [
      { label: 'MC Price', value: mcPrice.toFixed(4), color: 'positive' },
      { label: 'SE', value: mcSE.toFixed(4), color: 'neutral' },
      { label: '95% CI', value: `[${(mcPrice - 1.96 * mcSE).toFixed(4)}, ${(mcPrice + 1.96 * mcSE).toFixed(4)}]`, color: 'neutral' },
      { label: 'Simulations', value: nSims, color: 'neutral' },
    ],
    formula: `V_0 = e^{-rT} \\frac{1}{N}\\sum_{i=1}^{N} \\max(S_T^{(i)} - K, 0) = ${mcPrice.toFixed(4)}`,
  };
}
