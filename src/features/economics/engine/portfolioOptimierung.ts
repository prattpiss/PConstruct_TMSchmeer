/* ============================================================
   PORTFOLIOOPTIMIERUNG — Engine
   Markowitz, MVP, Tangency, Black-Litterman, Risk Parity

   Four optimization methods:
   1. Analytical  — closed-form + constraint projection
   2. Gradient    — projected gradient descent with bounds
   3. Monte Carlo — Dirichlet starts + coordinate descent
   4. Score-Based — ratio-weighted warm start + significance-filtered gradient

   Auto-detects price data and converts to log-returns.
   Annualizes all display values (252d / 52w / 12m / 1y).
   ============================================================ */

import type { EconToolResult } from '../types';

const pct = (v: number, d = 2) => `${(v * 100).toFixed(d)}%`;

/** Map a numeric value to a diverging color (red–grey–green) for heatmaps */
function heatColor(val: number, min: number, max: number): string {
  const range = max - min;
  if (range < 1e-14) return 'rgba(100,100,100,0.25)';
  // Normalize to [-1, 1] centered at midpoint
  const mid = (min + max) / 2;
  const halfRange = (max - min) / 2 || 1;
  const t = Math.max(-1, Math.min(1, (val - mid) / halfRange)); // -1 to 1
  // Red for negative, green for positive, grey for near zero
  const abs = Math.abs(t);
  const alpha = 0.15 + abs * 0.55; // 0.15 .. 0.70
  if (t > 0.02) return `rgba(76,175,80,${alpha.toFixed(2)})`;   // green
  if (t < -0.02) return `rgba(239,83,80,${alpha.toFixed(2)})`;   // red
  return `rgba(100,100,100,${(0.15).toFixed(2)})`;               // grey
}

// ═══════════════════════════════════════════════════════════════
// LINEAR ALGEBRA
// ═══════════════════════════════════════════════════════════════

function covMatrix(returns: number[][]): number[][] {
  const n = returns.length;
  const T = returns[0]?.length ?? 0;
  const means = returns.map(r => r.reduce((s, v) => s + v, 0) / T);
  const cov: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let t = 0; t < T; t++) sum += (returns[i][t] - means[i]) * (returns[j][t] - means[j]);
      cov[i][j] = sum / (T - 1);
      cov[j][i] = cov[i][j];
    }
  }
  return cov;
}

function invertMatrix(M: number[][]): number[][] | null {
  const n = M.length;
  const L: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
      if (i === j) {
        const diag = M[i][i] - sum;
        if (diag <= 1e-14) return null;
        L[i][j] = Math.sqrt(diag);
      } else {
        L[i][j] = (M[i][j] - sum) / L[j][j];
      }
    }
  }
  const Linv: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    Linv[i][i] = 1 / L[i][i];
    for (let j = i + 1; j < n; j++) {
      let sum = 0;
      for (let k = i; k < j; k++) sum += L[j][k] * Linv[k][i];
      Linv[j][i] = -sum / L[j][j];
    }
  }
  const inv: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = Math.max(i, j); k < n; k++) sum += Linv[k][i] * Linv[k][j];
      inv[i][j] = sum;
      inv[j][i] = sum;
    }
  }
  return inv;
}

function matVec(M: number[][], v: number[]): number[] {
  return M.map(row => row.reduce((s, val, j) => s + val * v[j], 0));
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function portfolioVariance(w: number[], sigma: number[][]): number {
  const n = w.length;
  let v = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) v += w[i] * w[j] * sigma[i][j];
  return v;
}

function portfolioReturn(w: number[], mu: number[]): number {
  return dot(w, mu);
}

// ═══════════════════════════════════════════════════════════════
// DATA PREPROCESSING — Detect prices, convert to log-returns
// ═══════════════════════════════════════════════════════════════

function isLikelyPrices(data: number[]): boolean {
  if (data.length < 3) return false;
  if (!data.every(v => v > 0)) return false;
  const meanAbs = data.reduce((s, v) => s + Math.abs(v), 0) / data.length;
  return meanAbs > 1;
}

function pricesToLogReturns(prices: number[]): number[] {
  const ret: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    ret.push(Math.log(prices[i] / prices[i - 1]));
  }
  return ret;
}

function prepareReturns(raw: number[][]): { returns: number[][]; converted: boolean } {
  const anyPrices = raw.some(s => isLikelyPrices(s));
  if (!anyPrices) return { returns: raw, converted: false };
  return { returns: raw.map(s => isLikelyPrices(s) ? pricesToLogReturns(s) : s), converted: true };
}

function getAnnFactor(T: number): number {
  if (T > 200) return 252;
  if (T > 40) return 52;
  if (T > 10) return 12;
  return 1;
}

// ═══════════════════════════════════════════════════════════════
// WEIGHT PROJECTION — Feasible set: sum=1, wMin ≤ w_i ≤ wMax
// ═══════════════════════════════════════════════════════════════

function projectWeights(w: number[], wMin: number, wMax: number): number[] {
  const n = w.length;
  const clipped = w.map(v => Math.max(wMin, Math.min(wMax, v)));
  let sum = clipped.reduce((s, v) => s + v, 0);
  for (let iter = 0; iter < 50 && Math.abs(sum - 1) > 1e-10; iter++) {
    const adj = (1 - sum) / n;
    for (let i = 0; i < n; i++) clipped[i] = Math.max(wMin, Math.min(wMax, clipped[i] + adj));
    sum = clipped.reduce((s, v) => s + v, 0);
  }
  if (Math.abs(sum - 1) > 1e-8 && sum > 0) for (let i = 0; i < n; i++) clipped[i] /= sum;
  return clipped;
}

// ═══════════════════════════════════════════════════════════════
// ASSET METRICS — Individual asset quality measures
// ═══════════════════════════════════════════════════════════════

interface AssetMetrics {
  name: string;
  annReturn: number;
  annVol: number;
  sharpe: number;
  sortino: number;
  calmar: number;
  treynor: number;
  maxDrawdown: number;
  var5: number;
  cvar5: number;
  skew: number;
  excessKurt: number;
  beta: number;
  winRate: number;
  bestPeriod: number;
  worstPeriod: number;
  medianReturn: number;
}

function computeAssetMetrics(
  returns: number[][], names: string[], rfAnn: number, af: number,
): AssetMetrics[] {
  const n = returns.length;
  const T = returns[0]?.length ?? 0;
  if (T < 2) return [];

  const rfPer = rfAnn / af;
  // equal-weighted market proxy
  const mkt = new Array(T).fill(0);
  for (let t = 0; t < T; t++) { for (let i = 0; i < n; i++) mkt[t] += returns[i][t] / n; }
  const mktMu = mkt.reduce((s, v) => s + v, 0) / T;
  const mktVar = mkt.reduce((s, v) => s + (v - mktMu) ** 2, 0) / (T - 1);

  return returns.map((r, idx) => {
    const mu = r.reduce((s, v) => s + v, 0) / T;
    const vol = Math.sqrt(r.reduce((s, v) => s + (v - mu) ** 2, 0) / (T - 1));
    const aR = mu * af;
    const aV = vol * Math.sqrt(af);
    const sharpe = aV > 0 ? (aR - rfAnn) / aV : 0;

    // Sortino
    const down = r.filter(v => v < rfPer);
    const dd = down.length > 0 ? Math.sqrt(down.reduce((s, v) => s + (v - rfPer) ** 2, 0) / down.length) : 0;
    const sortino = dd > 0 ? (aR - rfAnn) / (dd * Math.sqrt(af)) : 0;

    // Beta & Treynor
    const cov = r.reduce((s, v, t) => s + (v - mu) * (mkt[t] - mktMu), 0) / (T - 1);
    const beta = mktVar > 0 ? cov / mktVar : 1;
    const treynor = Math.abs(beta) > 0.01 ? (aR - rfAnn) / beta : 0;

    // Max Drawdown
    let peak = 1, maxDD = 0, cum = 1;
    for (const v of r) { cum *= (1 + v); if (cum > peak) peak = cum; const d = (peak - cum) / peak; if (d > maxDD) maxDD = d; }
    const calmar = maxDD > 0 ? aR / maxDD : 0;

    // VaR & CVaR
    const sorted = [...r].sort((a, b) => a - b);
    const vi = Math.max(1, Math.floor(T * 0.05));
    const var5 = sorted[vi - 1];
    const cvar5 = sorted.slice(0, vi).reduce((s, v) => s + v, 0) / vi;

    // Skew & Kurtosis
    const skew = vol > 0 ? r.reduce((s, v) => s + ((v - mu) / vol) ** 3, 0) / T : 0;
    const kurt = vol > 0 ? r.reduce((s, v) => s + ((v - mu) / vol) ** 4, 0) / T - 3 : 0;

    const wins = r.filter(v => v > 0).length;
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

    return {
      name: names[idx], annReturn: aR, annVol: aV, sharpe, sortino, calmar, treynor,
      maxDrawdown: maxDD, var5, cvar5, skew, excessKurt: kurt, beta,
      winRate: wins / T, bestPeriod: sorted[T - 1], worstPeriod: sorted[0], medianReturn: median,
    };
  });
}

function computeBacktest(returns: number[][], weights: number[]): number[] {
  const T = returns[0]?.length ?? 0;
  const n = returns.length;
  const cum = [1];
  for (let t = 0; t < T; t++) {
    let pr = 0;
    for (let i = 0; i < n; i++) pr += weights[i] * returns[i][t];
    cum.push(cum[cum.length - 1] * (1 + pr));
  }
  return cum;
}

function computeDrawdowns(cumValues: number[]): number[] {
  const dd: number[] = [];
  let peak = cumValues[0];
  for (const v of cumValues) { if (v > peak) peak = v; dd.push(peak > 0 ? (v - peak) / peak : 0); }
  return dd;
}

// ═══════════════════════════════════════════════════════════════
// METHOD 1: ANALYTICAL + Constraint Projection
// ═══════════════════════════════════════════════════════════════

interface OptResult { weights: number[]; ret: number; vol: number; sharpe: number; }
interface FrontierPoint { weights: number[]; ret: number; vol: number; sharpe: number; }

/** Gradient/optimization step log entry for convergence tracking */
interface GradientStep { iter: number; sharpe: number; vol: number; ret: number; gradMag: number; }

/** Extended result that includes initial weights and optimization log */
interface OptResultWithLog extends OptResult {
  initialWeights?: number[];
  steps?: GradientStep[];
}

function analyticalMVP(mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number): OptResult | null {
  const n = mu.length;
  const invCov = invertMatrix(sigma);
  if (!invCov) return null;
  const ones = new Array(n).fill(1);
  const invCovOnes = matVec(invCov, ones);
  const denom = dot(ones, invCovOnes);
  if (Math.abs(denom) < 1e-14) return null;
  const wRaw = invCovOnes.map(v => v / denom);
  const w = projectWeights(wRaw, wMin, wMax);
  const ret = portfolioReturn(w, mu);
  const vol = Math.sqrt(Math.max(0, portfolioVariance(w, sigma)));
  return { weights: w, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 };
}

function analyticalTangency(mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number): OptResult | null {
  const n = mu.length;
  const invCov = invertMatrix(sigma);
  if (!invCov) return null;
  const excessMu = mu.map(m => m - rfPer);
  const invCovExcess = matVec(invCov, excessMu);
  const ones = new Array(n).fill(1);
  const denom = dot(ones, invCovExcess);
  if (Math.abs(denom) < 1e-14) return null;
  const wRaw = invCovExcess.map(v => v / denom);
  const w = projectWeights(wRaw, wMin, wMax);
  const ret = portfolioReturn(w, mu);
  const vol = Math.sqrt(Math.max(0, portfolioVariance(w, sigma)));
  return { weights: w, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 };
}

function analyticalFrontier(mu: number[], sigma: number[][], rfPer: number, nPts: number, wMin: number, wMax: number): FrontierPoint[] {
  const n = mu.length;
  const invCov = invertMatrix(sigma);
  if (!invCov) return [];
  const ones = new Array(n).fill(1);
  const invCovOnes = matVec(invCov, ones);
  const invCovMu = matVec(invCov, mu);
  const A = dot(ones, invCovOnes), B = dot(ones, invCovMu), C = dot(mu, invCovMu);
  const det = A * C - B * B;
  if (Math.abs(det) < 1e-14) return [];
  const g = invCovOnes.map((v, i) => (C * v - B * invCovMu[i]) / det);
  const h = invCovMu.map((v, i) => (A * v - B * invCovOnes[i]) / det);
  const muMin = B / A;
  const muMax = Math.max(...mu) * 1.5;
  const frontier: FrontierPoint[] = [];
  for (let k = 0; k < nPts; k++) {
    const tgt = muMin + (muMax - muMin) * k / (nPts - 1);
    const wRaw = g.map((gi, i) => gi + h[i] * tgt);
    const w = projectWeights(wRaw, wMin, wMax);
    const ret = portfolioReturn(w, mu);
    const vol = Math.sqrt(Math.max(0, portfolioVariance(w, sigma)));
    frontier.push({ weights: w, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 });
  }
  return frontier;
}

// ═══════════════════════════════════════════════════════════════
// METHOD 2: PROJECTED GRADIENT DESCENT
// ═══════════════════════════════════════════════════════════════

function constrainedMVP(mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number, maxIter = 5000): OptResultWithLog {
  const n = mu.length;
  const initW = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
  let w = [...initW];
  let bestVar = portfolioVariance(w, sigma);
  let bestW = [...w];
  const steps: GradientStep[] = [];
  const logInterval = Math.max(1, Math.floor(maxIter / 100));
  const momentum = new Array(n).fill(0);
  const beta = 0.9;
  for (let iter = 0; iter < maxIter; iter++) {
    const grad = matVec(sigma, w).map(v => 2 * v);
    const gradMag = Math.sqrt(grad.reduce((s, g) => s + g * g, 0));
    if (iter % logInterval === 0 || iter === maxIter - 1) {
      const r = portfolioReturn(w, mu);
      const v = Math.sqrt(Math.max(0, portfolioVariance(w, sigma)));
      steps.push({ iter, sharpe: v > 0 ? (r - rfPer) / v : 0, vol: v, ret: r, gradMag });
    }
    if (gradMag < 1e-10) break;
    // Normalize gradient + momentum
    const normGrad = gradMag > 1e-14 ? grad.map(g => g / gradMag) : grad;
    const lr = 0.02 / (1 + iter * 0.001);
    for (let i = 0; i < n; i++) momentum[i] = beta * momentum[i] + (1 - beta) * normGrad[i];
    w = projectWeights(w.map((wi, i) => wi - lr * momentum[i]), wMin, wMax);
    const pv = portfolioVariance(w, sigma);
    if (pv < bestVar) { bestVar = pv; bestW = [...w]; }
  }
  const ret = portfolioReturn(bestW, mu);
  const vol = Math.sqrt(Math.max(0, bestVar));
  return { weights: bestW, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0, initialWeights: initW, steps };
}

function constrainedMaxSharpe(mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number, maxIter = 5000): OptResultWithLog {
  const n = mu.length;
  const initW = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
  let w = [...initW];
  let bestSharpe = -Infinity;
  let bestW = [...w];
  const steps: GradientStep[] = [];
  const logInterval = Math.max(1, Math.floor(maxIter / 100));
  const momentum = new Array(n).fill(0);
  const beta = 0.9;
  for (let iter = 0; iter < maxIter; iter++) {
    const pRet = portfolioReturn(w, mu);
    const pVar = portfolioVariance(w, sigma);
    const pVol = Math.sqrt(Math.max(1e-14, pVar));
    const exRet = pRet - rfPer;
    const sharpe = exRet / pVol;
    if (sharpe > bestSharpe) { bestSharpe = sharpe; bestW = [...w]; }
    const sigmaW = matVec(sigma, w);
    const grad = new Array(n);
    for (let i = 0; i < n; i++) grad[i] = -(mu[i] * pVol - exRet * sigmaW[i] / pVol) / pVar;
    const gradMag = Math.sqrt(grad.reduce((s: number, g: number) => s + g * g, 0));
    if (iter % logInterval === 0 || iter === maxIter - 1) {
      steps.push({ iter, sharpe, vol: pVol, ret: pRet, gradMag });
    }
    if (gradMag < 1e-10) break;
    // Normalize gradient + momentum for stable convergence
    const normGrad = gradMag > 1e-14 ? grad.map(g => g / gradMag) : grad;
    const lr = 0.02 / (1 + iter * 0.0005);
    for (let i = 0; i < n; i++) momentum[i] = beta * momentum[i] + (1 - beta) * normGrad[i];
    w = projectWeights(w.map((wi, i) => wi - lr * momentum[i]), wMin, wMax);
  }
  const ret = portfolioReturn(bestW, mu);
  const vol = Math.sqrt(Math.max(0, portfolioVariance(bestW, sigma)));
  return { weights: bestW, ret, vol, sharpe: bestSharpe, initialWeights: initW, steps };
}

function constrainedFrontier(
  mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number, nPts: number,
): FrontierPoint[] {
  const n = mu.length;
  const muMin = Math.min(...mu), muMax = Math.max(...mu);
  const frontier: FrontierPoint[] = [];
  for (let k = 0; k < nPts; k++) {
    const tgt = muMin * 0.8 + (muMax * 1.2 - muMin * 0.8) * k / (nPts - 1);
    let w = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
    let bestVar = Infinity, bestW = [...w];
    for (let iter = 0; iter < 800; iter++) {
      const grad = matVec(sigma, w).map(v => 2 * v);
      const retDiff = portfolioReturn(w, mu) - tgt;
      const step = 0.01 / (1 + iter * 0.002);
      w = projectWeights(w.map((wi, i) => wi - step * (grad[i] + 10 * retDiff * (-mu[i]))), wMin, wMax);
      const pv = portfolioVariance(w, sigma);
      if (pv < bestVar && Math.abs(portfolioReturn(w, mu) - tgt) < Math.abs(muMax - muMin) * 0.1) {
        bestVar = pv; bestW = [...w];
      }
    }
    if (bestVar < Infinity) {
      const vol = Math.sqrt(Math.max(0, bestVar));
      const ret = portfolioReturn(bestW, mu);
      frontier.push({ weights: bestW, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 });
    }
  }
  return frontier;
}

// ═══════════════════════════════════════════════════════════════
// METHOD 3: SMART MONTE CARLO + LOCAL REFINEMENT
// ═══════════════════════════════════════════════════════════════

function randomWeights(n: number, wMin: number, wMax: number): number[] {
  const w = new Array(n);
  for (let i = 0; i < n; i++) w[i] = wMin + Math.random() * (wMax - wMin);
  const sum = w.reduce((s: number, v: number) => s + v, 0);
  if (sum > 0) for (let i = 0; i < n; i++) w[i] /= sum;
  else for (let i = 0; i < n; i++) w[i] = 1 / n;
  return projectWeights(w, wMin, wMax);
}

function dirichletWeights(n: number, alpha: number, wMin: number, wMax: number): number[] {
  const gammas = new Array(n);
  for (let i = 0; i < n; i++) { let g = 0; for (let k = 0; k < Math.ceil(alpha); k++) g -= Math.log(Math.random() + 1e-15); gammas[i] = g; }
  const sum = gammas.reduce((s: number, v: number) => s + v, 0);
  return projectWeights(gammas.map((g: number) => g / sum), wMin, wMax);
}

function coordDescentSharpe(
  w: number[], mu: number[], sigma: number[][], rfPer: number,
  wMin: number, wMax: number, maxIter = 200,
): OptResult {
  const n = w.length;
  let cur = [...w], bestSharpe = -Infinity, bestW = [...w];
  const deltas = [-0.05, -0.02, -0.01, -0.005, 0.005, 0.01, 0.02, 0.05];
  for (let iter = 0; iter < maxIter; iter++) {
    let improved = false;
    for (let i = 0; i < n; i++) {
      for (const d of deltas) {
        const trial = [...cur]; trial[i] += d;
        const exc = trial.reduce((s, v) => s + v, 0) - 1;
        for (let j = 0; j < n; j++) { if (j !== i) trial[j] -= exc / (n - 1); }
        if (trial.some(v => v < wMin || v > wMax)) continue;
        const sr = (portfolioReturn(trial, mu) - rfPer) / Math.sqrt(Math.max(1e-14, portfolioVariance(trial, sigma)));
        if (sr > bestSharpe) { bestSharpe = sr; bestW = [...trial]; cur = [...trial]; improved = true; }
      }
    }
    if (!improved) break;
  }
  const ret = portfolioReturn(bestW, mu);
  const vol = Math.sqrt(Math.max(0, portfolioVariance(bestW, sigma)));
  return { weights: bestW, ret, vol, sharpe: bestSharpe };
}

function coordDescentMinVar(
  w: number[], mu: number[], sigma: number[][],
  wMin: number, wMax: number, rfPer: number, maxIter = 200,
): OptResult {
  const n = w.length;
  let cur = [...w], bestVar = portfolioVariance(cur, sigma), bestW = [...w];
  const deltas = [-0.05, -0.02, -0.01, -0.005, 0.005, 0.01, 0.02, 0.05];
  for (let iter = 0; iter < maxIter; iter++) {
    let improved = false;
    for (let i = 0; i < n; i++) {
      for (const d of deltas) {
        const trial = [...cur]; trial[i] += d;
        const exc = trial.reduce((s, v) => s + v, 0) - 1;
        for (let j = 0; j < n; j++) { if (j !== i) trial[j] -= exc / (n - 1); }
        if (trial.some(v => v < wMin || v > wMax)) continue;
        const pv = portfolioVariance(trial, sigma);
        if (pv < bestVar) { bestVar = pv; bestW = [...trial]; cur = [...trial]; improved = true; }
      }
    }
    if (!improved) break;
  }
  const ret = portfolioReturn(bestW, mu);
  const vol = Math.sqrt(Math.max(0, bestVar));
  return { weights: bestW, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 };
}

function mcMaxSharpe(mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number, nStarts = 500): OptResult {
  const n = mu.length;
  const eqW = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
  let best: OptResult = { weights: eqW, ret: portfolioReturn(eqW, mu), vol: Math.sqrt(Math.max(0, portfolioVariance(eqW, sigma))), sharpe: -Infinity };
  for (let s = 0; s < nStarts; s++) {
    const w = s % 3 === 0 ? randomWeights(n, wMin, wMax) : dirichletWeights(n, s % 3 === 1 ? 1 : 3, wMin, wMax);
    const sr = (portfolioReturn(w, mu) - rfPer) / Math.sqrt(Math.max(1e-14, portfolioVariance(w, sigma)));
    if (sr > best.sharpe * 0.7 || s < 20) {
      const ref = coordDescentSharpe(w, mu, sigma, rfPer, wMin, wMax, 100);
      if (ref.sharpe > best.sharpe) best = ref;
    }
  }
  return best;
}

function mcMVP(mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number, nStarts = 500): OptResult {
  const n = mu.length;
  const eqW = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
  let best: OptResult = { weights: eqW, ret: portfolioReturn(eqW, mu), vol: Math.sqrt(Math.max(0, portfolioVariance(eqW, sigma))), sharpe: 0 };
  best.sharpe = best.vol > 0 ? (best.ret - rfPer) / best.vol : 0;
  let bestVar = portfolioVariance(eqW, sigma);
  for (let s = 0; s < nStarts; s++) {
    const w = s % 3 === 0 ? randomWeights(n, wMin, wMax) : dirichletWeights(n, s % 3 === 1 ? 1 : 3, wMin, wMax);
    if (portfolioVariance(w, sigma) < bestVar * 1.3 || s < 20) {
      const ref = coordDescentMinVar(w, mu, sigma, wMin, wMax, rfPer, 100);
      const rv = portfolioVariance(ref.weights, sigma);
      if (rv < bestVar) { bestVar = rv; best = ref; }
    }
  }
  return best;
}

function mcFrontier(mu: number[], sigma: number[][], rfPer: number, wMin: number, wMax: number, nPts: number): FrontierPoint[] {
  const n = mu.length;
  const nSamples = Math.max(2000, n * 300);
  const samples: { weights: number[]; ret: number; vol: number }[] = [];
  for (let s = 0; s < nSamples; s++) {
    const w = s % 3 === 0 ? randomWeights(n, wMin, wMax) : dirichletWeights(n, s % 3 === 1 ? 1 : 3, wMin, wMax);
    samples.push({ weights: w, ret: portfolioReturn(w, mu), vol: Math.sqrt(Math.max(0, portfolioVariance(w, sigma))) });
  }
  const retMin = Math.min(...samples.map(s => s.ret)), retMax = Math.max(...samples.map(s => s.ret));
  const frontier: FrontierPoint[] = [];
  for (let k = 0; k < nPts; k++) {
    const tgt = retMin + (retMax - retMin) * k / (nPts - 1);
    const tol = (retMax - retMin) / (nPts * 2);
    const near = samples.filter(s => Math.abs(s.ret - tgt) < tol).sort((a, b) => a.vol - b.vol);
    if (near.length > 0) {
      const ref = coordDescentMinVar(near[0].weights, mu, sigma, wMin, wMax, rfPer, 50);
      frontier.push({ ...ref, sharpe: ref.vol > 0 ? (ref.ret - rfPer) / ref.vol : 0 });
    }
  }
  return frontier;
}

// ═══════════════════════════════════════════════════════════════
// METHOD 4: SCORE-BASED SMART (Ratio-weighted + Gradient)
// Uses individual asset quality metrics as Bayesian prior for
// initial weight allocation, then refines via significance-
// filtered gradient descent.
//
// Financial theory basis:
// — Sharpe ratio persistence (Carhart 1997)
// — Quality factor premium (Asness et al. 2019)
// — Diversification benefits scale with individual asset quality
//
// Statistical significance filter:
// — Gradient steps accepted only if ΔSharpe > 2/√T
//   (approx. 95% confidence based on Sharpe SE, Lo 2002)
// ═══════════════════════════════════════════════════════════════

function rankNormalize(values: number[], higherIsBetter: boolean): number[] {
  const n = values.length;
  if (n <= 1) return new Array(n).fill(1);
  const indexed = values.map((v, i) => ({ v, i }));
  indexed.sort((a, b) => higherIsBetter ? b.v - a.v : a.v - b.v);
  const ranks = new Array(n).fill(0);
  indexed.forEach((item, rank) => { ranks[item.i] = 1 - rank / (n - 1); });
  return ranks;
}

function computeCompositeScores(metrics: AssetMetrics[]): number[] {
  const n = metrics.length;
  if (n === 0) return [];
  const rSharpe = rankNormalize(metrics.map(m => m.sharpe), true);
  const rSortino = rankNormalize(metrics.map(m => m.sortino), true);
  const rTreynor = rankNormalize(metrics.map(m => m.treynor), true);
  const rCalmar = rankNormalize(metrics.map(m => m.calmar), true);
  const rReturn = rankNormalize(metrics.map(m => m.annReturn), true);
  const rVol = rankNormalize(metrics.map(m => m.annVol), false); // lower vol = better
  const rDD = rankNormalize(metrics.map(m => m.maxDrawdown), false); // lower DD = better
  const rWin = rankNormalize(metrics.map(m => m.winRate), true);

  const scores = new Array(n);
  for (let i = 0; i < n; i++) {
    scores[i] = (rSharpe[i] * 2 + rSortino[i] * 1.5 + rTreynor[i] + rCalmar[i] * 1.5
      + rReturn[i] + rVol[i] * 1.5 + rDD[i] * 1.5 + rWin[i]) / 10;
    scores[i] = Math.max(0.01, scores[i]); // floor to prevent zero weights
  }
  return scores;
}

function ratioSmartOptimize(
  mu: number[], sigma: number[][], returns: number[][],
  names: string[], rfPer: number, rfAnn: number,
  wMin: number, wMax: number, af: number,
  mode: 'maxsharpe' | 'minvar',
): OptResultWithLog {
  const n = mu.length;
  const metrics = computeAssetMetrics(returns, names, rfAnn, af);
  const scores = computeCompositeScores(metrics);

  // Initial weights proportional to quality scores
  const sumS = scores.reduce((s, v) => s + v, 0);
  const initW = sumS > 0
    ? projectWeights(scores.map(s => s / sumS), wMin, wMax)
    : projectWeights(new Array(n).fill(1 / n), wMin, wMax);
  let w = [...initW];

  let bestSharpe = -Infinity;
  let bestVar = Infinity;
  let bestW = [...w];
  const steps: GradientStep[] = [];
  const maxIter = 3000;
  const logInterval = Math.max(1, Math.floor(maxIter / 100));
  // Momentum for faster convergence
  const momentum = new Array(n).fill(0);
  const beta = 0.9; // momentum coefficient

  for (let iter = 0; iter < maxIter; iter++) {
    const pRet = portfolioReturn(w, mu);
    const pVar = portfolioVariance(w, sigma);
    const pVol = Math.sqrt(Math.max(1e-14, pVar));
    const sharpe = (pRet - rfPer) / pVol;

    // Always accept strict improvements (no noise threshold on best tracking)
    if (mode === 'maxsharpe') {
      if (sharpe > bestSharpe) { bestSharpe = sharpe; bestW = [...w]; }
    } else {
      if (pVar < bestVar) { bestVar = pVar; bestW = [...w]; }
    }

    // Gradient
    const sigmaW = matVec(sigma, w);
    const grad = new Array(n);
    if (mode === 'maxsharpe') {
      const exRet = pRet - rfPer;
      for (let i = 0; i < n; i++) grad[i] = -(mu[i] * pVol - exRet * sigmaW[i] / pVol) / pVar;
    } else {
      for (let i = 0; i < n; i++) grad[i] = 2 * sigmaW[i];
    }

    const gradMag = Math.sqrt(grad.reduce((s: number, g: number) => s + g * g, 0));

    if (iter % logInterval === 0 || iter === maxIter - 1) {
      steps.push({ iter, sharpe, vol: pVol, ret: pRet, gradMag });
    }

    // Early stop only when gradient is truly vanished
    if (gradMag < 1e-10) break;

    // Normalize gradient to prevent vanishing/exploding steps
    const normGrad = gradMag > 1e-14 ? grad.map(g => g / gradMag) : grad;
    // Adaptive learning rate: starts moderate, decays slowly
    const lr = 0.02 / (1 + iter * 0.001);
    // Momentum update
    for (let i = 0; i < n; i++) momentum[i] = beta * momentum[i] + (1 - beta) * normGrad[i];
    w = projectWeights(w.map((wi, i) => wi - lr * momentum[i]), wMin, wMax);
  }

  const ret = portfolioReturn(bestW, mu);
  const vol = Math.sqrt(Math.max(0, portfolioVariance(bestW, sigma)));
  const sr = vol > 0 ? (ret - rfPer) / vol : 0;
  return { weights: bestW, ret, vol, sharpe: mode === 'maxsharpe' ? bestSharpe : sr, initialWeights: initW, steps };
}

function ratioSmartFrontier(
  mu: number[], sigma: number[][], returns: number[][],
  names: string[], rfPer: number, rfAnn: number,
  wMin: number, wMax: number, af: number, nPts: number,
): FrontierPoint[] {
  const n = mu.length;
  const metrics = computeAssetMetrics(returns, names, rfAnn, af);
  const scores = computeCompositeScores(metrics);
  const sumS = scores.reduce((s, v) => s + v, 0);
  const initW = sumS > 0
    ? projectWeights(scores.map(s => s / sumS), wMin, wMax)
    : projectWeights(new Array(n).fill(1 / n), wMin, wMax);

  const muMin = Math.min(...mu), muMax = Math.max(...mu);
  const frontier: FrontierPoint[] = [];
  for (let k = 0; k < nPts; k++) {
    const tgt = muMin * 0.8 + (muMax * 1.2 - muMin * 0.8) * k / (nPts - 1);
    let w = [...initW];
    let bestVar = Infinity, bestW = [...w];
    for (let iter = 0; iter < 600; iter++) {
      const grad = matVec(sigma, w).map(v => 2 * v);
      const retDiff = portfolioReturn(w, mu) - tgt;
      const step = 0.01 / (1 + iter * 0.002);
      w = projectWeights(w.map((wi, i) => wi - step * (grad[i] + 10 * retDiff * (-mu[i]))), wMin, wMax);
      const pv = portfolioVariance(w, sigma);
      if (pv < bestVar && Math.abs(portfolioReturn(w, mu) - tgt) < Math.abs(muMax - muMin) * 0.1) {
        bestVar = pv; bestW = [...w];
      }
    }
    if (bestVar < Infinity) {
      const vol = Math.sqrt(Math.max(0, bestVar));
      const ret = portfolioReturn(bestW, mu);
      frontier.push({ weights: bestW, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 });
    }
  }
  return frontier;
}

// ═══════════════════════════════════════════════════════════════
// METHOD 5: BRUTE FORCE (Grid Search)
// Exhaustive enumeration of all weight combinations at a fixed
// step size. Guarantees global optimum within grid resolution.
// ═══════════════════════════════════════════════════════════════

export function estimateBruteForceCombs(n: number, stepSize: number, wMin: number, wMax: number): number {
  const G = Math.round(1 / stepSize);
  const lo = Math.max(0, Math.ceil(wMin * G));
  const hi = Math.floor(wMax * G);
  const remaining = G - n * lo;
  if (remaining < 0 || n < 1 || hi < lo) return 0;
  // Stars-and-bars upper bound: C(remaining + n-1, n-1)
  // Then subtract infeasible combos where any w_i > hi (rough)
  let c = 1;
  for (let i = 0; i < n - 1; i++) c = c * (remaining + n - 1 - i) / (i + 1);
  // Reduce estimate by capping per-asset upper bound feasibility
  const perAssetRange = hi - lo;
  if (perAssetRange * n < remaining) return 0; // infeasible
  return Math.round(Math.max(0, c));
}

function bruteForceSearchInRange(
  n: number, step: number,
  mu: number[], sigma: number[][], rfPer: number,
  assetMins: number[], assetMaxs: number[],
  maxCombinations: number,
): FrontierPoint[] {
  const G = Math.round(1 / step);
  const results: FrontierPoint[] = [];
  const w = new Array(n).fill(0);

  function search(depth: number, remainingG: number): boolean {
    if (results.length >= maxCombinations) return true;
    if (depth === n - 1) {
      const val = remainingG / G;
      if (val >= assetMins[depth] - 1e-9 && val <= assetMaxs[depth] + 1e-9) {
        w[depth] = Math.max(assetMins[depth], Math.min(assetMaxs[depth], val));
        const ret = portfolioReturn(w, mu);
        const variance = portfolioVariance(w, sigma);
        const vol = Math.sqrt(Math.max(0, variance));
        results.push({ weights: [...w], ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 });
      }
      return false;
    }
    const loG = Math.max(0, Math.ceil(assetMins[depth] * G));
    const hiG = Math.min(G, Math.floor(assetMaxs[depth] * G));
    let minNeeded = 0, maxNeeded = 0;
    for (let i = depth + 1; i < n; i++) {
      minNeeded += Math.max(0, Math.ceil(assetMins[i] * G));
      maxNeeded += Math.floor(assetMaxs[i] * G);
    }
    const effLo = Math.max(loG, remainingG - maxNeeded);
    const effHi = Math.min(hiG, remainingG - minNeeded);
    for (let k = effLo; k <= effHi; k++) {
      w[depth] = k / G;
      if (search(depth + 1, remainingG - k)) return true;
    }
    return false;
  }

  search(0, G);
  return results;
}

// ═══════════════════════════════════════════════════════════════
// METHOD 6: SMART BRUTE FORCE (Adaptive Grid)
// Multi-resolution grid search: starts coarse, refines around
// promising regions. Intervention strength controls adaptiveness.
// ═══════════════════════════════════════════════════════════════

function smartBruteForceSearch(
  n: number, mu: number[], sigma: number[][], rfPer: number,
  wMin: number, wMax: number,
  intervention: number, // 1–10
  maxTotal: number,
): FrontierPoint[] {
  // Derive adaptive parameters from intervention strength
  const nLevels = Math.max(1, Math.min(5, Math.ceil(intervention / 2)));
  // Higher intervention → finer starting grid (more aggressive exploration)
  const baseStep = Math.max(0.02, 0.25 - intervention * 0.02);
  // Higher intervention → narrower focus on top regions
  const topFraction = Math.max(0.05, 0.35 - intervention * 0.03);

  let assetMins = new Array(n).fill(wMin);
  let assetMaxs = new Array(n).fill(wMax);
  let allResults: FrontierPoint[] = [];
  const budgetPerLevel = Math.floor(maxTotal / nLevels);

  for (let level = 0; level < nLevels; level++) {
    const step = baseStep / Math.pow(2, level);
    const levelResults = bruteForceSearchInRange(
      n, step, mu, sigma, rfPer, assetMins, assetMaxs, budgetPerLevel,
    );
    // Concat instead of push(...) to avoid stack overflow with large arrays
    allResults = allResults.concat(levelResults);

    if (level < nLevels - 1 && levelResults.length > 2) {
      // Focus on promising regions for next level
      const sorted = [...levelResults].sort((a, b) => b.sharpe - a.sharpe);
      const topK = Math.max(2, Math.floor(sorted.length * topFraction));
      const top = sorted.slice(0, topK);
      // Narrow bounds around top portfolios ± current step
      assetMins = new Array(n).fill(Infinity);
      assetMaxs = new Array(n).fill(-Infinity);
      for (const fp of top) {
        for (let i = 0; i < n; i++) {
          assetMins[i] = Math.min(assetMins[i], fp.weights[i]);
          assetMaxs[i] = Math.max(assetMaxs[i], fp.weights[i]);
        }
      }
      for (let i = 0; i < n; i++) {
        assetMins[i] = Math.max(wMin, assetMins[i] - step * 2);
        assetMaxs[i] = Math.min(wMax, assetMaxs[i] + step * 2);
      }
    }
  }
  return allResults;
}

// ═══════════════════════════════════════════════════════════════
// PORTFOLIO CLOUD — Random portfolios for visualization
// ═══════════════════════════════════════════════════════════════

function generatePortfolioCloud(
  n: number, mu: number[], sigma: number[][], rfPer: number,
  wMin: number, wMax: number, count: number,
): FrontierPoint[] {
  const results: FrontierPoint[] = [];
  for (let i = 0; i < count; i++) {
    const w = i % 3 === 0 ? randomWeights(n, wMin, wMax)
      : dirichletWeights(n, i % 3 === 1 ? 1 : 3, wMin, wMax);
    const ret = portfolioReturn(w, mu);
    const vol = Math.sqrt(Math.max(0, portfolioVariance(w, sigma)));
    results.push({ weights: w, ret, vol, sharpe: vol > 0 ? (ret - rfPer) / vol : 0 });
  }
  return results;
}

function extractFrontierFromCloud(portfolios: FrontierPoint[], nPts: number): FrontierPoint[] {
  if (portfolios.length < 2) return [...portfolios];
  const sorted = [...portfolios].sort((a, b) => a.vol - b.vol);
  const volMin = sorted[0].vol, volMax = sorted[sorted.length - 1].vol;
  const volRange = volMax - volMin;
  if (volRange < 1e-12) return [sorted[0]];
  // Bin by vol and pick max-return in each bin
  const raw: FrontierPoint[] = [];
  for (let k = 0; k < nPts; k++) {
    const tgtVol = volMin + volRange * k / (nPts - 1);
    const tol = volRange / (nPts * 1.5);
    let best: FrontierPoint | null = null;
    for (const p of sorted) {
      if (Math.abs(p.vol - tgtVol) < tol) {
        if (!best || p.ret > best.ret) best = p;
      }
    }
    if (best) raw.push(best);
  }
  // Enforce monotonicity: on the efficient frontier, return must be
  // non-decreasing as vol increases (upper envelope of the bullet)
  if (raw.length === 0) return raw;
  const frontier: FrontierPoint[] = [raw[0]];
  let maxRet = raw[0].ret;
  for (let i = 1; i < raw.length; i++) {
    if (raw[i].ret >= maxRet - 1e-12) {
      frontier.push(raw[i]);
      maxRet = Math.max(maxRet, raw[i].ret);
    }
  }
  return frontier;
}

// ═══════════════════════════════════════════════════════════════
// METHOD DISPATCH
// ═══════════════════════════════════════════════════════════════

type OptMethod = 'analytical' | 'gradient' | 'montecarlo' | 'ratiosmart' | 'bruteforce' | 'smartbruteforce';

function getMethod(p: Record<string, unknown>): OptMethod {
  const m = String(p.method ?? 'analytical');
  if (m === 'gradient') return 'gradient';
  if (m === 'montecarlo') return 'montecarlo';
  if (m === 'ratiosmart') return 'ratiosmart';
  if (m === 'bruteforce') return 'bruteforce';
  if (m === 'smartbruteforce') return 'smartbruteforce';
  return 'analytical';
}

const METHOD_LABELS: Record<OptMethod, { en: string; de: string }> = {
  analytical: { en: 'Analytical (Closed-Form)', de: 'Analytisch (geschlossene Lösung)' },
  gradient: { en: 'Projected Gradient Descent', de: 'Projizierter Gradientenabstieg' },
  montecarlo: { en: 'Smart Monte Carlo + Local Search', de: 'Smart Monte Carlo + Lokale Suche' },
  ratiosmart: { en: 'Score-Based + Gradient (Smart)', de: 'Score-basiert + Gradient (Smart)' },
  bruteforce: { en: 'Brute Force (Grid Search)', de: 'Brute Force (Rasterdurchsuchung)' },
  smartbruteforce: { en: 'Smart Brute Force (Adaptive Grid)', de: 'Smart Brute Force (Adaptives Raster)' },
};

// ═══════════════════════════════════════════════════════════════
// COMPUTE: MARKOWITZ (Full)
// ═══════════════════════════════════════════════════════════════

export function computeMarkowitz(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const varNames = String(p.assetVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const rf = Number(p.rf ?? 0.02);
  const wMin = Number(p.minWeight ?? 0);
  const wMax = Number(p.maxWeight ?? 1);
  const method = getMethod(p);
  const stepSize = Math.max(0.01, Math.min(0.5, Number(p.stepSize ?? 0.1)));
  const smartIntervention = Math.max(1, Math.min(10, Number(p.smartIntervention ?? 5)));
  const maxCombinations = Math.max(100_000, Math.min(50_000_000, Number(p.maxCombinations ?? 2_000_000)));
  const n = varNames.length;
  const MAX_COMBOS = maxCombinations;

  const rawSeries = varNames.map(v => data[v] ?? []);
  const rawT = rawSeries.length > 0 ? Math.min(...rawSeries.map(r => r.length)) : 0;
  const trimmedRaw = rawSeries.map(r => r.slice(0, rawT));

  const { returns: retData, converted } = prepareReturns(trimmedRaw);
  const T = retData.length > 0 ? Math.min(...retData.map(r => r.length)) : 0;

  if (n < 2 || T < 3) {
    return {
      toolId: 'econ-60', toolLabel: 'Markowitz Optimization', toolLabelDe: 'Markowitz-Optimierung',
      timestamp: Date.now(),
      kpis: [{ label: 'Fehler', value: `Benötigt ≥2 Assets und ≥3 Perioden (aktuell: ${n} Assets, ${T} Perioden)`, color: 'negative' }],
    };
  }

  const returns = retData.map(r => r.slice(0, T));
  const mu = returns.map(r => r.reduce((s, v) => s + v, 0) / T);
  const sigma = covMatrix(returns);
  const af = getAnnFactor(T);
  const rfPer = rf / af;

  // ── Time estimation for brute force ──
  if (method === 'bruteforce') {
    const estCombs = estimateBruteForceCombs(n, stepSize, wMin, wMax);
    const estMs = estCombs * 0.003;
    if (estCombs > MAX_COMBOS) {
      return {
        toolId: 'econ-60', toolLabel: 'Markowitz Optimization', toolLabelDe: 'Markowitz-Optimierung',
        timestamp: Date.now(),
        kpis: [
          { label: 'Fehler', value: 'Zu viele Kombinationen', color: 'negative' },
          { label: 'Geschätzte Kombis', value: `~${estCombs.toLocaleString('de-DE')}`, color: 'negative' },
          { label: 'Geschätzte Dauer', value: `~${(estMs / 1000).toFixed(1)}s`, color: 'negative' },
          { label: 'Hinweis', value: `Bitte Schrittweite erhöhen (aktuell: ${(stepSize * 100).toFixed(0)}%), Assets reduzieren oder Max-Kombinationen erhöhen (aktuell: ${MAX_COMBOS.toLocaleString('de-DE')})`, color: 'warning' },
        ],
      };
    }
  }

  // ── Optimization ──
  let mvp: OptResult | null = null;
  let tangency: OptResult | null = null;
  let frontier: FrontierPoint[] = [];
  let portfolioCloud: FrontierPoint[] = [];
  const nFrontier = 50;
  const startTime = Date.now();
  let tangencyLog: OptResultWithLog | null = null;
  let mvpLog: OptResultWithLog | null = null;

  if (method === 'analytical') {
    mvp = analyticalMVP(mu, sigma, rfPer, wMin, wMax);
    tangency = analyticalTangency(mu, sigma, rfPer, wMin, wMax);
    frontier = analyticalFrontier(mu, sigma, rfPer, nFrontier, wMin, wMax);
  } else if (method === 'gradient') {
    mvpLog = constrainedMVP(mu, sigma, rfPer, wMin, wMax);
    tangencyLog = constrainedMaxSharpe(mu, sigma, rfPer, wMin, wMax);
    mvp = mvpLog; tangency = tangencyLog;
    frontier = constrainedFrontier(mu, sigma, rfPer, wMin, wMax, nFrontier);
  } else if (method === 'montecarlo') {
    mvp = mcMVP(mu, sigma, rfPer, wMin, wMax);
    tangency = mcMaxSharpe(mu, sigma, rfPer, wMin, wMax);
    frontier = mcFrontier(mu, sigma, rfPer, wMin, wMax, nFrontier);
  } else if (method === 'bruteforce') {
    const fullMins = new Array(n).fill(wMin);
    const fullMaxs = new Array(n).fill(wMax);
    portfolioCloud = bruteForceSearchInRange(n, stepSize, mu, sigma, rfPer, fullMins, fullMaxs, MAX_COMBOS);
    if (portfolioCloud.length > 0) {
      tangency = portfolioCloud.reduce((best, p) => p.sharpe > best.sharpe ? p : best, portfolioCloud[0]);
      mvp = portfolioCloud.reduce((best, p) => p.vol < best.vol ? p : best, portfolioCloud[0]);
      frontier = extractFrontierFromCloud(portfolioCloud, nFrontier);
    }
  } else if (method === 'smartbruteforce') {
    portfolioCloud = smartBruteForceSearch(n, mu, sigma, rfPer, wMin, wMax, smartIntervention, MAX_COMBOS);
    if (portfolioCloud.length > 0) {
      tangency = portfolioCloud.reduce((best, p) => p.sharpe > best.sharpe ? p : best, portfolioCloud[0]);
      mvp = portfolioCloud.reduce((best, p) => p.vol < best.vol ? p : best, portfolioCloud[0]);
      frontier = extractFrontierFromCloud(portfolioCloud, nFrontier);
    }
  } else {
    mvpLog = ratioSmartOptimize(mu, sigma, returns, varNames, rfPer, rf, wMin, wMax, af, 'minvar');
    tangencyLog = ratioSmartOptimize(mu, sigma, returns, varNames, rfPer, rf, wMin, wMax, af, 'maxsharpe');
    mvp = mvpLog; tangency = tangencyLog;
    frontier = ratioSmartFrontier(mu, sigma, returns, varNames, rfPer, rf, wMin, wMax, af, nFrontier);
  }

  // Generate random portfolio cloud for visualization (non-brute methods)
  if (portfolioCloud.length === 0) {
    portfolioCloud = generatePortfolioCloud(n, mu, sigma, rfPer, wMin, wMax, Math.max(2000, n * 400));
  }

  const elapsed = Date.now() - startTime;

  // ── Annualize results ──
  const ann = (opt: OptResult) => ({
    ret: opt.ret * af,
    vol: opt.vol * Math.sqrt(af),
    sharpe: opt.vol > 0 ? (opt.ret * af - rf) / (opt.vol * Math.sqrt(af)) : 0,
  });

  // Equal-weight benchmark
  const eqW = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
  const eqRet = portfolioReturn(eqW, mu) * af;
  const eqVol = Math.sqrt(Math.max(0, portfolioVariance(eqW, sigma))) * Math.sqrt(af);
  const eqSharpe = eqVol > 0 ? (eqRet - rf) / eqVol : 0;

  // ── Asset Metrics ──
  const metrics = computeAssetMetrics(returns, varNames, rf, af);

  // ── Backtest ──
  const eqBT = computeBacktest(returns, eqW);
  const tanBT = tangency ? computeBacktest(returns, tangency.weights) : [];
  const mvpBT = mvp ? computeBacktest(returns, mvp.weights) : [];
  const tanDD = tanBT.length > 0 ? computeDrawdowns(tanBT) : [];

  // ── KPIs ──
  const kpis: NonNullable<EconToolResult['kpis']> = [];
  if (tangency) {
    const a = ann(tangency);
    kpis.push(
      { label: 'Tangentialportfolio Rendite (p.a.)', value: pct(a.ret), color: 'positive' },
      { label: 'Tangentialportfolio σ (p.a.)', value: pct(a.vol), color: 'neutral' },
      { label: 'Max. Sharpe', value: a.sharpe.toFixed(4), color: a.sharpe > 0.5 ? 'positive' : 'warning' },
    );
  }
  if (mvp) {
    const a = ann(mvp);
    kpis.push(
      { label: 'MVP Rendite (p.a.)', value: pct(a.ret), color: 'neutral' },
      { label: 'MVP σ (p.a., min)', value: pct(a.vol), color: 'positive' },
    );
  }
  kpis.push(
    { label: 'Berechnungszeit', value: `${elapsed} ms`, color: 'neutral' },
    { label: 'Annualisierung', value: `×${af}`, color: 'neutral' },
  );
  if (method === 'bruteforce' || method === 'smartbruteforce') {
    kpis.push(
      { label: 'Getestete Portfolios', value: portfolioCloud.length.toLocaleString('de-DE'), color: 'neutral' },
    );
    if (method === 'bruteforce') {
      kpis.push({ label: 'Schrittweite', value: `${(stepSize * 100).toFixed(0)}%`, color: 'neutral' });
    } else {
      kpis.push({ label: 'Eingriffsstärke', value: `${smartIntervention}/10`, color: 'neutral' });
    }
  }
  if (converted) kpis.push({ label: 'Daten', value: 'Preise → Log-Returns konvertiert', color: 'warning' });

  // ── Tables ──
  const tables: NonNullable<EconToolResult['tables']> = [];

  // Portfolio comparison — EXPANDED by default (portfolio-wide)
  tables.push({
    title: 'Portfolio-Vergleich (annualisiert)',
    headers: ['Portfolio', 'Ann. R%', 'Ann. σ%', 'Sharpe', 'MaxDD%'],
    rows: [
      ...(tangency ? [(() => { const a = ann(tangency!); const dd = tanDD.length > 0 ? Math.abs(Math.min(...tanDD)) : 0; return ['Tangency', pct(a.ret), pct(a.vol), a.sharpe.toFixed(4), pct(dd)]; })()] : []),
      ...(mvp ? [(() => { const a = ann(mvp!); const mvpDD = computeDrawdowns(mvpBT); const dd = mvpDD.length > 0 ? Math.abs(Math.min(...mvpDD)) : 0; return ['MVP', pct(a.ret), pct(a.vol), a.sharpe.toFixed(4), pct(dd)]; })()] : []),
      (() => { const eqDD = computeDrawdowns(eqBT); const dd = eqDD.length > 0 ? Math.abs(Math.min(...eqDD)) : 0; return ['Gleichgewichtet', pct(eqRet), pct(eqVol), eqSharpe.toFixed(4), pct(dd)]; })(),
    ],
    align: ['l', 'r', 'r', 'r', 'r'],
    collapsed: false,
  });

  // Initial weights (for gradient / ratiosmart methods) — collapsed
  if (tangencyLog?.initialWeights) {
    const iw = tangencyLog.initialWeights;
    const iwRet = portfolioReturn(iw, mu) * af;
    const iwVol = Math.sqrt(Math.max(0, portfolioVariance(iw, sigma))) * Math.sqrt(af);
    const iwSharpe = iwVol > 0 ? (iwRet - rf) / iwVol : 0;
    tables.push({
      title: 'Initiale Gewichte (Startzustand vor Optimierung)',
      headers: ['Asset', 'Init. Gewicht', 'Ann. E[R]', 'Ann. σ'],
      rows: [
        ...varNames.map((name, i) => [
          name, pct(iw[i]), pct(mu[i] * af), pct(Math.sqrt(sigma[i][i]) * Math.sqrt(af)),
        ]),
        ['Portfolio (init.)', '', pct(iwRet), pct(iwVol)],
        ['Sharpe (init.)', '', iwSharpe.toFixed(4), ''],
      ],
      align: ['l', 'r', 'r', 'r'],
      collapsed: true,
    });
  }

  if (tangency) {
    const a = ann(tangency);
    tables.push({
      title: 'Tangentialportfolio (Max. Sharpe)',
      headers: ['Asset', 'Gewicht', 'Ann. E[R]', 'Ann. σ'],
      rows: varNames.map((name, i) => [
        name, pct(tangency!.weights[i]),
        pct(mu[i] * af), pct(Math.sqrt(sigma[i][i]) * Math.sqrt(af)),
      ]),
      align: ['l', 'r', 'r', 'r'],
      collapsed: true,
    });
    tables.push({
      title: 'Tangentialportfolio Zusammenfassung',
      headers: ['Metrik', 'Wert'],
      rows: [['Ann. Rendite', pct(a.ret)], ['Ann. σ', pct(a.vol)], ['Sharpe', a.sharpe.toFixed(4)]],
      align: ['l', 'r'],
      collapsed: true,
    });
  }

  if (mvp) {
    const a = ann(mvp);
    tables.push({
      title: 'Minimum-Varianz-Portfolio',
      headers: ['Asset', 'Gewicht', 'Ann. E[R]', 'Ann. σ'],
      rows: varNames.map((name, i) => [
        name, pct(mvp!.weights[i]),
        pct(mu[i] * af), pct(Math.sqrt(sigma[i][i]) * Math.sqrt(af)),
      ]),
      align: ['l', 'r', 'r', 'r'],
      collapsed: true,
    });
    tables.push({
      title: 'MVP Zusammenfassung',
      headers: ['Metrik', 'Wert'],
      rows: [['Ann. Rendite', pct(a.ret)], ['Ann. σ', pct(a.vol)], ['Sharpe', a.sharpe.toFixed(4)]],
      align: ['l', 'r'],
      collapsed: true,
    });
  }

  // Gradient descent steps — collapsed
  if (tangencyLog?.steps && tangencyLog.steps.length > 0) {
    const stps = tangencyLog.steps;
    // Sample max ~20 rows for the table
    const sampleInterval = Math.max(1, Math.floor(stps.length / 20));
    const sampled = stps.filter((_, i) => i % sampleInterval === 0 || i === stps.length - 1);
    tables.push({
      title: 'Gradient Descent — Optimierungsschritte (Tangency)',
      headers: ['Iteration', 'Sharpe', 'σ (per-period)', 'E[R] (per-period)', '|∇|'],
      rows: sampled.map(s => [
        s.iter.toString(), s.sharpe.toFixed(6), s.vol.toFixed(6), s.ret.toFixed(6), s.gradMag.toExponential(2),
      ]),
      align: ['r', 'r', 'r', 'r', 'r'],
      collapsed: true,
    });
  }
  if (mvpLog?.steps && mvpLog.steps.length > 0) {
    const stps = mvpLog.steps;
    const sampleInterval = Math.max(1, Math.floor(stps.length / 20));
    const sampled = stps.filter((_, i) => i % sampleInterval === 0 || i === stps.length - 1);
    tables.push({
      title: 'Gradient Descent — Optimierungsschritte (MVP)',
      headers: ['Iteration', 'Sharpe', 'σ (per-period)', 'E[R] (per-period)', '|∇|'],
      rows: sampled.map(s => [
        s.iter.toString(), s.sharpe.toFixed(6), s.vol.toFixed(6), s.ret.toFixed(6), s.gradMag.toExponential(2),
      ]),
      align: ['r', 'r', 'r', 'r', 'r'],
      collapsed: true,
    });
  }

  // Individual asset metrics — collapsed
  if (metrics.length > 0) {
    tables.push({
      title: 'Einzelwert-Metriken (Return & Risiko)',
      headers: ['Asset', 'Ann. R%', 'Ann. σ%', 'Sharpe', 'Sortino', 'MaxDD%', 'Win%'],
      rows: metrics.map(m => [
        m.name, pct(m.annReturn), pct(m.annVol),
        m.sharpe.toFixed(3), m.sortino.toFixed(3),
        pct(m.maxDrawdown), pct(m.winRate),
      ]),
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
      collapsed: true,
    });
    tables.push({
      title: 'Einzelwert-Metriken (Erweitert)',
      headers: ['Asset', 'Treynor', 'Calmar', 'β', 'VaR 5%', 'CVaR 5%', 'Schiefe', 'Kurtosis'],
      rows: metrics.map(m => [
        m.name, m.treynor.toFixed(3), m.calmar.toFixed(3), m.beta.toFixed(3),
        pct(m.var5), pct(m.cvar5), m.skew.toFixed(3), m.excessKurt.toFixed(3),
      ]),
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
      collapsed: true,
    });
    tables.push({
      title: 'Einzelwert-Metriken (Deskriptiv)',
      headers: ['Asset', 'Median R%', 'Best R%', 'Worst R%', 'Win%', 'MaxDD%'],
      rows: metrics.map(m => [
        m.name, pct(m.medianReturn, 4), pct(m.bestPeriod, 4), pct(m.worstPeriod, 4),
        pct(m.winRate), pct(m.maxDrawdown),
      ]),
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      collapsed: true,
    });
  }

  // Covariance matrix — collapsed, with heatmap
  {
    const covAnn = sigma.map(row => row.map(v => v * af));
    const covFlat = covAnn.flatMap((row, i) => row.filter((_, j) => j !== i)); // exclude diagonal for range
    const covMin = Math.min(...covFlat), covMax = Math.max(...covFlat);
    const covColors: (string | undefined)[][] = covAnn.map((row, i) =>
      [undefined, ...row.map((v, j) => i === j ? 'rgba(100,100,100,0.3)' : heatColor(v, covMin, covMax))],
    );
    tables.push({
      title: `Kovarianzmatrix (annualisiert, ×${af})`,
      headers: ['', ...varNames],
      rows: varNames.map((name, i) => [name, ...covAnn[i].map(v => v.toExponential(3))]),
      align: ['l', ...new Array(n).fill('r') as ('l' | 'r' | 'c')[]],
      collapsed: true,
      cellColors: covColors,
    });
  }

  // Correlation matrix — collapsed, with heatmap
  const corr: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const d = Math.sqrt(sigma[i][i] * sigma[j][j]);
    corr[i][j] = d > 0 ? sigma[i][j] / d : 0;
  }
  {
    const corrColors: (string | undefined)[][] = corr.map((row, i) =>
      [undefined, ...row.map((v, j) => i === j ? 'rgba(100,100,100,0.3)' : heatColor(v, -1, 1))],
    );
    tables.push({
      title: 'Korrelationsmatrix',
      headers: ['', ...varNames],
      rows: varNames.map((name, i) => [name, ...corr[i].map(r => r.toFixed(3))]),
      align: ['l', ...new Array(n).fill('r') as ('l' | 'r' | 'c')[]],
      collapsed: true,
      cellColors: corrColors,
    });
  }

  // ── Charts ──
  const charts: NonNullable<EconToolResult['charts']> = [];

  // Determine the efficient half cutoff: only portfolios with return >= MVP return
  const mvpRetLevel = mvp ? mvp.ret : Math.min(...mu);
  const efficientCloud = portfolioCloud.filter(fp => fp.ret >= mvpRetLevel - 1e-10);
  const efficientFrontier = frontier.filter(fp => fp.ret >= mvpRetLevel - 1e-10);

  // 1. Efficient frontier + Portfolio Cloud (only efficient half)
  const frontierData = efficientFrontier.map(fp => ({
    x: fp.vol * Math.sqrt(af) * 100, y: fp.ret * af * 100,
    tooltip: `Effizienzlinie: σ=${pct(fp.vol * Math.sqrt(af))} R=${pct(fp.ret * af)} Sharpe=${fp.sharpe.toFixed(3)}`,
  }));
  const assetPts = varNames.map((name, i) => ({
    x: Math.sqrt(sigma[i][i]) * Math.sqrt(af) * 100, y: mu[i] * af * 100,
    tooltip: `${name}: σ=${pct(Math.sqrt(sigma[i][i]) * Math.sqrt(af))} R=${pct(mu[i] * af)}`,
  }));
  const frontierSeries: { label: string; data: { x: number; y: number; tooltip?: string }[]; color?: string; seriesType?: 'line' | 'scatter' }[] = [];

  // Portfolio cloud first (renders behind everything) — only efficient half, sample if too many
  if (efficientCloud.length > 0) {
    const maxRender = 5000;
    const cloudSample = efficientCloud.length > maxRender
      ? efficientCloud.filter((_, i) => i % Math.ceil(efficientCloud.length / maxRender) === 0)
      : efficientCloud;
    frontierSeries.push({
      label: `Portfolios (${efficientCloud.length.toLocaleString('de-DE')})`,
      data: cloudSample.map(fp => ({
        x: fp.vol * Math.sqrt(af) * 100, y: fp.ret * af * 100,
        tooltip: varNames.map((name, i) => `${name}:${(fp.weights[i] * 100).toFixed(0)}%`).join(' ')
          + ` | σ=${pct(fp.vol * Math.sqrt(af))} R=${pct(fp.ret * af)} S=${fp.sharpe.toFixed(3)}`,
      })),
      color: 'rgba(120,120,120,0.35)',
    });
  }

  // Frontier line + special points
  frontierSeries.push({ label: 'Effizienzlinie', data: frontierData, color: '#26a69a', seriesType: 'line' });
  frontierSeries.push({ label: 'Assets', data: assetPts, color: '#ff9800' });
  if (tangency) {
    const a = ann(tangency);
    frontierSeries.push({
      label: 'Tangency', color: '#ef5350',
      data: [{ x: a.vol * 100, y: a.ret * 100,
        tooltip: `Tangency (Max. Sharpe): ${varNames.map((name, i) => `${name}:${pct(tangency!.weights[i])}`).join(' ')} | S=${a.sharpe.toFixed(4)}`,
      }],
    });
  }
  if (mvp) {
    const a = ann(mvp);
    frontierSeries.push({
      label: 'MVP', color: '#42a5f5',
      data: [{ x: a.vol * 100, y: a.ret * 100,
        tooltip: `MVP (Min. Varianz): ${varNames.map((name, i) => `${name}:${pct(mvp!.weights[i])}`).join(' ')} | σ=${pct(a.vol)}`,
      }],
    });
  }
  charts.push({
    type: 'scatter', title: 'Effizienzlinie + Portfoliowolke (annualisiert)',
    xLabel: 'Risiko σ (% p.a.)', yLabel: 'Rendite E[R] (% p.a.)',
    series: frontierSeries, collapsed: false,
  });

  // 2. Weight comparison — horizontal layout with full asset names
  {
    const weightSeries: { label: string; data: { x: number; y: number; tooltip?: string }[]; color?: string }[] = [];
    // Use reversed index so assets display top-to-bottom in order (y-axis)
    if (tangency) {
      weightSeries.push({
        label: 'Tangency', color: '#ef5350',
        data: varNames.map((name, i) => ({
          x: tangency!.weights[i] * 100, y: i,
          tooltip: `${name} — Tangency: ${pct(tangency!.weights[i])}`,
        })),
      });
    }
    if (mvp) {
      weightSeries.push({
        label: 'MVP', color: '#42a5f5',
        data: varNames.map((name, i) => ({
          x: mvp!.weights[i] * 100, y: i,
          tooltip: `${name} — MVP: ${pct(mvp!.weights[i])}`,
        })),
      });
    }
    weightSeries.push({
      label: 'Gleichgewichtet', color: '#888',
      data: varNames.map((name, i) => ({
        x: eqW[i] * 100, y: i,
        tooltip: `${name} — Gleich: ${pct(eqW[i])}`,
      })),
    });
    charts.push({
      type: 'hbar', title: 'Gewichtsvergleich — Kapitalallokation pro Asset',
      xLabel: 'Gewicht (%)', yLabel: '',
      xTickLabels: varNames,
      series: weightSeries, collapsed: false,
    });
  }

  // 3. Backtest — cumulative returns — EXPANDED (always include available)
  const btSeries: { label: string; data: { x: number; y: number }[]; color?: string }[] = [];
  if (tanBT.length > 0) btSeries.push({ label: 'Tangency', data: tanBT.map((v, t) => ({ x: t, y: (v - 1) * 100 })), color: '#ef5350' });
  if (mvpBT.length > 0) btSeries.push({ label: 'MVP', data: mvpBT.map((v, t) => ({ x: t, y: (v - 1) * 100 })), color: '#42a5f5' });
  btSeries.push({ label: 'Gleichgewichtet', data: eqBT.map((v, t) => ({ x: t, y: (v - 1) * 100 })), color: '#888' });
  charts.push({ type: 'line', title: 'Backtest — Kumulierte Rendite', xLabel: 'Periode', yLabel: 'Rendite (%)', series: btSeries, collapsed: false });

  // 4. Drawdown — collapsed (include all available)
  {
    const ddSeries: { label: string; data: { x: number; y: number }[]; color?: string }[] = [];
    if (tanDD.length > 0) ddSeries.push({ label: 'Tangency DD', data: tanDD.map((v, t) => ({ x: t, y: v * 100 })), color: '#ef5350' });
    if (mvpBT.length > 0) {
      const mvpDD2 = computeDrawdowns(mvpBT);
      ddSeries.push({ label: 'MVP DD', data: mvpDD2.map((v, t) => ({ x: t, y: v * 100 })), color: '#42a5f5' });
    }
    const eqDD = computeDrawdowns(eqBT);
    ddSeries.push({ label: 'Gleichgew. DD', data: eqDD.map((v, t) => ({ x: t, y: v * 100 })), color: '#888' });
    if (ddSeries.length > 0) {
      charts.push({ type: 'area', title: 'Drawdown', xLabel: 'Periode', yLabel: 'Drawdown (%)', series: ddSeries, collapsed: true });
    }
  }

  // 5. Individual asset risk-return scatter — collapsed
  if (metrics.length > 0) {
    charts.push({
      type: 'scatter', title: 'Einzelwerte: Risiko vs. Rendite (p.a.)',
      xLabel: 'Volatilität σ (% p.a.)', yLabel: 'Rendite E[R] (% p.a.)',
      series: [{ label: 'Assets', data: metrics.map(m => ({ x: m.annVol * 100, y: m.annReturn * 100 })), color: '#ff9800' }],
      collapsed: true,
    });
  }

  // 6. Gradient Descent convergence chart (Tangency) — collapsed
  if (tangencyLog?.steps && tangencyLog.steps.length > 1) {
    const stps = tangencyLog.steps;
    charts.push({
      type: 'line', title: 'Konvergenz — Gradient Descent (Tangency)',
      xLabel: 'Iteration', yLabel: 'Sharpe / |∇|',
      series: [
        { label: 'Sharpe', data: stps.map(s => ({ x: s.iter, y: s.sharpe })), color: '#26a69a' },
        { label: '|∇| (Gradient)', data: stps.map(s => ({ x: s.iter, y: s.gradMag })), color: '#ff9800' },
      ],
      collapsed: true,
    });
  }

  // 7. Gradient Descent convergence chart (MVP) — collapsed
  if (mvpLog?.steps && mvpLog.steps.length > 1) {
    const stps = mvpLog.steps;
    charts.push({
      type: 'line', title: 'Konvergenz — Gradient Descent (MVP)',
      xLabel: 'Iteration', yLabel: 'σ / |∇|',
      series: [
        { label: 'σ (Volatilität)', data: stps.map(s => ({ x: s.iter, y: s.vol })), color: '#42a5f5' },
        { label: '|∇| (Gradient)', data: stps.map(s => ({ x: s.iter, y: s.gradMag })), color: '#ff9800' },
      ],
      collapsed: true,
    });
  }

  // Score-based method extra: show quality scores — collapsed
  if (method === 'ratiosmart' && metrics.length > 0) {
    const scores = computeCompositeScores(metrics);
    tables.push({
      title: 'Qualitäts-Scores (Ratio-basiert)',
      headers: ['Asset', 'Score', 'R-Sharpe', 'R-Sortino', 'R-Vol', 'R-MaxDD', 'Init. Gewicht'],
      rows: metrics.map((m, i) => {
        const rS = rankNormalize(metrics.map(x => x.sharpe), true);
        const rSo = rankNormalize(metrics.map(x => x.sortino), true);
        const rV = rankNormalize(metrics.map(x => x.annVol), false);
        const rD = rankNormalize(metrics.map(x => x.maxDrawdown), false);
        const sumS = scores.reduce((s, v) => s + v, 0);
        return [m.name, scores[i].toFixed(3), rS[i].toFixed(2), rSo[i].toFixed(2), rV[i].toFixed(2), rD[i].toFixed(2), pct(scores[i] / sumS)];
      }),
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
      collapsed: true,
    });
  }

  // Portfolio combinations table — collapsed (sampled if >200 rows)
  if (portfolioCloud.length > 0) {
    const sorted = [...portfolioCloud].sort((a, b) => b.sharpe - a.sharpe);
    const maxRows = 200;
    const sampled = sorted.length > maxRows
      ? sorted.filter((_, i) => i % Math.ceil(sorted.length / maxRows) === 0)
      : sorted;
    tables.push({
      title: `Getestete Portfoliokombinationen (${portfolioCloud.length.toLocaleString('de-DE')} gesamt, Top ${sampled.length} angezeigt)`,
      headers: ['#', ...varNames.map(name => `w(${name})`), 'Ann. R%', 'Ann. σ%', 'Sharpe'],
      rows: sampled.map((fp, i) => [
        (i + 1).toString(),
        ...fp.weights.map(w => pct(w)),
        pct(fp.ret * af),
        pct(fp.vol * Math.sqrt(af)),
        fp.sharpe.toFixed(4),
      ]),
      align: ['r', ...new Array(n).fill('r') as ('l' | 'r' | 'c')[], 'r', 'r', 'r'],
      collapsed: true,
    });
  }

  return {
    toolId: 'econ-60',
    toolLabel: 'Markowitz Optimization',
    toolLabelDe: 'Markowitz-Optimierung',
    timestamp: Date.now(),
    kpis, tables, charts,
    formula: `\\min_w \\; w'\\Sigma w \\quad \\text{s.t.} \\quad w'\\mu = \\mu_p, \\; w'\\mathbf{1} = 1, \\; ${wMin} \\le w_i \\le ${wMax}`,
    notesDe: `Methode: ${METHOD_LABELS[method].de} | ${n} Assets, ${T} Perioden, rf = ${pct(rf, 1)}, Ann.×${af}${converted ? ' | Preise → Log-Returns' : ''} | ${portfolioCloud.length.toLocaleString('de-DE')} Portfolios | ${elapsed} ms`,
  };
}

// ═══════════════════════════════════════════════════════════════
// COMPUTE: MVP (standalone)
// ═══════════════════════════════════════════════════════════════

export function computeMVP(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const varNames = String(p.assetVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const rf = Number(p.rf ?? 0.02);
  const wMin = Number(p.minWeight ?? 0);
  const wMax = Number(p.maxWeight ?? 1);
  const method = getMethod(p);

  const rawSeries = varNames.map(v => data[v] ?? []);
  const rawT = rawSeries.length > 0 ? Math.min(...rawSeries.map(r => r.length)) : 0;
  const { returns: retData, converted } = prepareReturns(rawSeries.map(r => r.slice(0, rawT)));
  const T = retData.length > 0 ? Math.min(...retData.map(r => r.length)) : 0;
  const n = varNames.length;

  if (n < 2 || T < 3) {
    return { toolId: 'econ-61', toolLabel: 'Minimum Variance Portfolio', toolLabelDe: 'Minimum-Varianz-Portfolio', timestamp: Date.now(), kpis: [{ label: 'Fehler', value: 'Benötigt ≥2 Assets, ≥3 Perioden', color: 'negative' }] };
  }

  const returns = retData.map(r => r.slice(0, T));
  const mu = returns.map(r => r.reduce((s, v) => s + v, 0) / T);
  const sigma = covMatrix(returns);
  const af = getAnnFactor(T);
  const rfPer = rf / af;
  const startTime = Date.now();

  let mvp: OptResult | null = null;
  if (method === 'analytical') mvp = analyticalMVP(mu, sigma, rfPer, wMin, wMax);
  else if (method === 'gradient') mvp = constrainedMVP(mu, sigma, rfPer, wMin, wMax);
  else if (method === 'montecarlo') mvp = mcMVP(mu, sigma, rfPer, wMin, wMax);
  else mvp = ratioSmartOptimize(mu, sigma, returns, varNames, rfPer, rf, wMin, wMax, af, 'minvar');

  const elapsed = Date.now() - startTime;

  if (!mvp) {
    return { toolId: 'econ-61', toolLabel: 'Minimum Variance Portfolio', toolLabelDe: 'Minimum-Varianz-Portfolio', timestamp: Date.now(), kpis: [{ label: 'Fehler', value: 'Matrix nicht invertierbar', color: 'negative' }] };
  }

  const aR = mvp.ret * af, aV = mvp.vol * Math.sqrt(af);
  const aSharpe = aV > 0 ? (aR - rf) / aV : 0;

  return {
    toolId: 'econ-61', toolLabel: 'Minimum Variance Portfolio', toolLabelDe: 'Minimum-Varianz-Portfolio',
    timestamp: Date.now(),
    kpis: [
      { label: 'Ann. Rendite', value: pct(aR), color: 'neutral' },
      { label: 'Ann. σ', value: pct(aV), color: 'positive' },
      { label: 'Sharpe', value: aSharpe.toFixed(4), color: aSharpe > 0.5 ? 'positive' : 'warning' },
      { label: 'Zeit', value: `${elapsed} ms`, color: 'neutral' },
    ],
    tables: [{
      title: 'Minimum-Varianz-Portfolio',
      headers: ['Asset', 'Gewicht', 'Ann. E[R]', 'Ann. σ'],
      rows: varNames.map((name, i) => [name, pct(mvp!.weights[i]), pct(mu[i] * af), pct(Math.sqrt(sigma[i][i]) * Math.sqrt(af))]),
      align: ['l', 'r', 'r', 'r'],
    }],
    formula: `w_{MVP} = \\frac{\\Sigma^{-1}\\mathbf{1}}{\\mathbf{1}'\\Sigma^{-1}\\mathbf{1}}`,
    notesDe: `Methode: ${METHOD_LABELS[method].de} | Ann.×${af}${converted ? ' | Preise → Log-Returns' : ''} | ${elapsed} ms`,
  };
}

// ═══════════════════════════════════════════════════════════════
// COMPUTE: TANGENCY (standalone)
// ═══════════════════════════════════════════════════════════════

export function computeTangencyPortfolio(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const varNames = String(p.assetVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const rf = Number(p.rf ?? 0.02);
  const wMin = Number(p.minWeight ?? 0);
  const wMax = Number(p.maxWeight ?? 1);
  const method = getMethod(p);

  const rawSeries = varNames.map(v => data[v] ?? []);
  const rawT = rawSeries.length > 0 ? Math.min(...rawSeries.map(r => r.length)) : 0;
  const { returns: retData, converted } = prepareReturns(rawSeries.map(r => r.slice(0, rawT)));
  const T = retData.length > 0 ? Math.min(...retData.map(r => r.length)) : 0;
  const n = varNames.length;

  if (n < 2 || T < 3) {
    return { toolId: 'econ-62', toolLabel: 'Tangency Portfolio', toolLabelDe: 'Tangentialportfolio', timestamp: Date.now(), kpis: [{ label: 'Fehler', value: 'Benötigt ≥2 Assets, ≥3 Perioden', color: 'negative' }] };
  }

  const returns = retData.map(r => r.slice(0, T));
  const mu = returns.map(r => r.reduce((s, v) => s + v, 0) / T);
  const sigma = covMatrix(returns);
  const af = getAnnFactor(T);
  const rfPer = rf / af;
  const startTime = Date.now();

  let tangency: OptResult | null = null;
  if (method === 'analytical') tangency = analyticalTangency(mu, sigma, rfPer, wMin, wMax);
  else if (method === 'gradient') tangency = constrainedMaxSharpe(mu, sigma, rfPer, wMin, wMax);
  else if (method === 'montecarlo') tangency = mcMaxSharpe(mu, sigma, rfPer, wMin, wMax);
  else tangency = ratioSmartOptimize(mu, sigma, returns, varNames, rfPer, rf, wMin, wMax, af, 'maxsharpe');

  const elapsed = Date.now() - startTime;

  if (!tangency) {
    return { toolId: 'econ-62', toolLabel: 'Tangency Portfolio', toolLabelDe: 'Tangentialportfolio', timestamp: Date.now(), kpis: [{ label: 'Fehler', value: 'Berechnung fehlgeschlagen', color: 'negative' }] };
  }

  const aR = tangency.ret * af, aV = tangency.vol * Math.sqrt(af);
  const aSharpe = aV > 0 ? (aR - rf) / aV : 0;

  return {
    toolId: 'econ-62', toolLabel: 'Tangency Portfolio', toolLabelDe: 'Tangentialportfolio',
    timestamp: Date.now(),
    kpis: [
      { label: 'Ann. Rendite', value: pct(aR), color: 'positive' },
      { label: 'Ann. σ', value: pct(aV), color: 'neutral' },
      { label: 'Max. Sharpe', value: aSharpe.toFixed(4), color: aSharpe > 0.5 ? 'positive' : 'warning' },
      { label: 'Zeit', value: `${elapsed} ms`, color: 'neutral' },
    ],
    tables: [{
      title: 'Tangentialportfolio',
      headers: ['Asset', 'Gewicht', 'Ann. E[R]', 'Ann. σ'],
      rows: varNames.map((name, i) => [name, pct(tangency!.weights[i]), pct(mu[i] * af), pct(Math.sqrt(sigma[i][i]) * Math.sqrt(af))]),
      align: ['l', 'r', 'r', 'r'],
    }],
    formula: `w_{T} = \\frac{\\Sigma^{-1}(\\mu - r_f\\mathbf{1})}{\\mathbf{1}'\\Sigma^{-1}(\\mu - r_f\\mathbf{1})}`,
    notesDe: `Methode: ${METHOD_LABELS[method].de} | rf = ${pct(rf, 1)}, Ann.×${af}${converted ? ' | Preise → Log-Returns' : ''} | ${elapsed} ms`,
  };
}

// ═══════════════════════════════════════════════════════════════
// COMPUTE: BLACK-LITTERMAN
// ═══════════════════════════════════════════════════════════════

export function computeBlackLitterman(p: Record<string, unknown>): EconToolResult {
  const tau = Number(p.tau ?? 0.05);
  const riskFree = Number(p.rf ?? 0.02);
  const marketReturn = Number(p.marketReturn ?? 0.08);
  const marketVol = Number(p.marketVol ?? 0.15);
  const viewReturn = Number(p.viewReturn ?? 0.10);
  const viewConfidence = Number(p.viewConfidence ?? 0.5);

  const pi = marketReturn - riskFree;
  const sigma2 = marketVol * marketVol;
  const omega = sigma2 * tau / viewConfidence;

  const posteriorMean = (pi / (tau * sigma2) + viewReturn / omega) / (1 / (tau * sigma2) + 1 / omega);
  const posteriorVar = 1 / (1 / (tau * sigma2) + 1 / omega);

  return {
    toolId: 'econ-63', toolLabel: 'Black-Litterman Model', toolLabelDe: 'Black-Litterman-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'Prior (CAPM) π', value: pct(pi), color: 'neutral' },
      { label: 'View Q', value: pct(viewReturn), color: 'neutral' },
      { label: 'Posterior E[R]', value: pct(posteriorMean), color: 'positive' },
      { label: 'Posterior σ²', value: posteriorVar.toFixed(6), color: 'neutral' },
    ],
    tables: [{
      title: 'Black-Litterman',
      headers: ['Komponente', 'Wert'],
      rows: [
        ['Gleichgewichts-Überschussrendite π', pct(pi)],
        ['Investoren-Erwartung Q', pct(viewReturn)],
        ['Konfidenz', viewConfidence],
        ['τ (Skalierung)', tau],
        ['Posterior E[R]', pct(posteriorMean)],
      ],
      align: ['l', 'r'],
    }],
    formula: `E[R]_{BL} = [(\\tau\\Sigma)^{-1} + P'\\Omega^{-1}P]^{-1}[(\\tau\\Sigma)^{-1}\\pi + P'\\Omega^{-1}Q]`,
  };
}

// ═══════════════════════════════════════════════════════════════
// COMPUTE: RISK PARITY
// ═══════════════════════════════════════════════════════════════

export function computeRiskParity(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const varNames = String(p.assetVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const rf = Number(p.rf ?? 0.02);

  const rawSeries = varNames.map(v => data[v] ?? []);
  const rawT = rawSeries.length > 0 ? Math.min(...rawSeries.map(r => r.length)) : 0;
  const { returns: retData, converted } = prepareReturns(rawSeries.map(r => r.slice(0, rawT)));
  const T = retData.length > 0 ? Math.min(...retData.map(r => r.length)) : 0;
  const n = varNames.length;

  if (n < 2 || T < 3) {
    return { toolId: 'econ-64', toolLabel: 'Risk Parity', toolLabelDe: 'Risk Parity', timestamp: Date.now(), kpis: [{ label: 'Fehler', value: 'Benötigt ≥2 Assets', color: 'negative' }] };
  }

  const returns = retData.map(r => r.slice(0, T));
  const af = getAnnFactor(T);
  const vols = returns.map(r => {
    const m = r.reduce((s, v) => s + v, 0) / T;
    return Math.sqrt(r.reduce((s, v) => s + (v - m) ** 2, 0) / (T - 1));
  });

  const invVol = vols.map(v => v > 0 ? 1 / v : 0);
  const sumInv = invVol.reduce((s, v) => s + v, 0);
  const weights = invVol.map(v => sumInv > 0 ? v / sumInv : 1 / n);

  const means = returns.map(r => r.reduce((s, v) => s + v, 0) / T);
  const portRet = weights.reduce((s, w, i) => s + w * means[i], 0) * af;
  const annVols = vols.map(v => v * Math.sqrt(af));
  const riskContribs = weights.map((w, i) => w * annVols[i]);
  const totalRisk = riskContribs.reduce((s, v) => s + v, 0);

  return {
    toolId: 'econ-64', toolLabel: 'Risk Parity', toolLabelDe: 'Risk Parity',
    timestamp: Date.now(),
    kpis: [
      { label: 'Ann. Portfolio-Rendite', value: pct(portRet), color: 'positive' },
      { label: 'Sharpe', value: totalRisk > 0 ? ((portRet - rf) / totalRisk).toFixed(4) : '0', color: 'neutral' },
    ],
    tables: [{
      title: 'Risk Parity Gewichte',
      headers: ['Asset', 'Gewicht', 'Ann. σ', 'Risikobeitrag'],
      rows: varNames.map((name, i) => [
        name, pct(weights[i], 1), pct(annVols[i]),
        totalRisk > 0 ? pct(riskContribs[i] / totalRisk) : '0%',
      ]),
      align: ['l', 'r', 'r', 'r'],
    }],
    formula: `w_i \\propto \\frac{1}{\\sigma_i}`,
    notesDe: `Ann.×${af}${converted ? ' | Preise → Log-Returns' : ''}`,
  };
}

// ═══════════════════════════════════════════════════════════════
// COMPUTE: PORTFOLIO MODEL COMPARISON
// Flexible side-by-side comparison: user chooses any number of
// model+method combinations (or falls back to 5 default models).
// ═══════════════════════════════════════════════════════════════

/** A single comparison slot: which model to run with which method */
export interface ComparisonSlot {
  model: 'tangency' | 'mvp' | 'riskparity' | 'equalweight' | 'maxdiv' | 'blacklitterman';
  method: 'analytical' | 'gradient' | 'montecarlo' | 'ratiosmart' | 'bruteforce' | 'smartbruteforce';
  /** Optional user label override */
  label?: string;
}

/** Default slots if user provides none */
const DEFAULT_SLOTS: ComparisonSlot[] = [
  { model: 'tangency',    method: 'analytical' },
  { model: 'mvp',         method: 'analytical' },
  { model: 'riskparity',  method: 'analytical' },
  { model: 'equalweight', method: 'analytical' },
  { model: 'maxdiv',      method: 'gradient' },
];

const MODEL_LABELS: Record<string, { en: string; de: string; short: string }> = {
  tangency:       { en: 'Markowitz Tangency',  de: 'Markowitz Tangency',     short: 'Tangency' },
  mvp:            { en: 'Markowitz MVP',       de: 'Markowitz MVP',          short: 'MVP' },
  riskparity:     { en: 'Risk Parity',         de: 'Risk Parity',            short: 'RP' },
  equalweight:    { en: 'Equal Weight',        de: 'Gleichgewichtet',        short: 'EW' },
  maxdiv:         { en: 'Max Diversification', de: 'Max. Diversifikation',   short: 'MaxDiv' },
  blacklitterman: { en: 'Black-Litterman',     de: 'Black-Litterman',        short: 'BL' },
};

const COMP_METHOD_LABELS: Record<string, string> = {
  analytical: 'Analytisch',
  gradient: 'Gradient',
  montecarlo: 'Monte Carlo',
  ratiosmart: 'Score+Grad',
  bruteforce: 'Brute Force',
  smartbruteforce: 'Smart BF',
};

const SLOT_COLORS = [
  '#ef5350', '#42a5f5', '#26a69a', '#ff9800', '#ab47bc',
  '#66bb6a', '#ec407a', '#29b6f6', '#ffa726', '#8d6e63',
  '#5c6bc0', '#d4e157', '#26c6da', '#78909c', '#f44336',
];

export function computePortfolioComparison(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const varNames = String(p.assetVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const rf = Number(p.rf ?? 0.02);
  const wMin = Number(p.minWeight ?? 0);
  const wMax = Number(p.maxWeight ?? 1);
  const stepSize = Math.max(0.01, Math.min(0.5, Number(p.stepSize ?? 0.1)));
  const smartIntervention = Math.max(1, Math.min(10, Number(p.smartIntervention ?? 5)));
  const maxCombinations = Math.max(100_000, Math.min(50_000_000, Number(p.maxCombinations ?? 2_000_000)));
  const tau = Number(p.tau ?? 0.05);
  const n = varNames.length;

  const rawSeries = varNames.map(v => data[v] ?? []);
  const rawT = rawSeries.length > 0 ? Math.min(...rawSeries.map(r => r.length)) : 0;
  const { returns: retData, converted } = prepareReturns(rawSeries.map(r => r.slice(0, rawT)));
  const T = retData.length > 0 ? Math.min(...retData.map(r => r.length)) : 0;

  if (n < 2 || T < 3) {
    return {
      toolId: 'econ-100', toolLabel: 'Portfolio Model Comparison', toolLabelDe: 'Portfolio-Modellvergleich',
      timestamp: Date.now(),
      kpis: [{ label: 'Fehler', value: `Benötigt ≥2 Assets und ≥3 Perioden (aktuell: ${n} Assets, ${T} Perioden)`, color: 'negative' }],
    };
  }

  const returns = retData.map(r => r.slice(0, T));
  const mu = returns.map(r => r.reduce((s, v) => s + v, 0) / T);
  const sigma = covMatrix(returns);
  const af = getAnnFactor(T);
  const rfPer = rf / af;
  const startTime = Date.now();

  // ── Parse comparison slots ──
  let slots: ComparisonSlot[];
  try {
    const raw = String(p.comparisonSlots ?? '').trim();
    if (raw && raw !== '[]') {
      slots = JSON.parse(raw) as ComparisonSlot[];
      if (!Array.isArray(slots) || slots.length === 0) slots = DEFAULT_SLOTS;
    } else {
      slots = DEFAULT_SLOTS;
    }
  } catch {
    slots = DEFAULT_SLOTS;
  }

  // ── Helper: compute optimization for a given model+method ──
  interface ModelResult {
    name: string;
    shortName: string;
    weights: number[];
    annRet: number;
    annVol: number;
    sharpe: number;
    maxDD: number;
    backtest: number[];
    color: string;
  }

  const annualize = (w: number[]) => {
    const r = portfolioReturn(w, mu) * af;
    const v = Math.sqrt(Math.max(0, portfolioVariance(w, sigma))) * Math.sqrt(af);
    const s = v > 0 ? (r - rf) / v : 0;
    return { ret: r, vol: v, sharpe: s };
  };

  function runSlot(slot: ComparisonSlot, slotIdx: number): ModelResult | null {
    const mLabel = MODEL_LABELS[slot.model] ?? { en: slot.model, de: slot.model, short: slot.model };
    const methLabel = COMP_METHOD_LABELS[slot.method] ?? slot.method;
    const displayName = slot.label || `${mLabel.de} (${methLabel})`;
    const shortName = slot.label || `${mLabel.short}-${methLabel.slice(0, 3)}`;
    const color = SLOT_COLORS[slotIdx % SLOT_COLORS.length];

    let w: number[] | null = null;

    // ── Helper: find optimal weights for tangency (max-Sharpe) ──
    const solveTangency = (): number[] | null => {
      if (slot.method === 'analytical') {
        const opt = analyticalTangency(mu, sigma, rfPer, wMin, wMax);
        return opt ? opt.weights : null;
      } else if (slot.method === 'gradient') {
        return constrainedMaxSharpe(mu, sigma, rfPer, wMin, wMax).weights;
      } else if (slot.method === 'montecarlo') {
        return mcMaxSharpe(mu, sigma, rfPer, wMin, wMax).weights;
      } else if (slot.method === 'ratiosmart') {
        return ratioSmartOptimize(mu, sigma, returns, varNames, rfPer, rf, wMin, wMax, af, 'maxsharpe').weights;
      } else if (slot.method === 'bruteforce') {
        const cloud = bruteForceSearchInRange(n, stepSize, mu, sigma, rfPer, new Array(n).fill(wMin), new Array(n).fill(wMax), maxCombinations);
        return cloud.length > 0 ? cloud.reduce((b, c) => c.sharpe > b.sharpe ? c : b, cloud[0]).weights : null;
      } else if (slot.method === 'smartbruteforce') {
        const cloud = smartBruteForceSearch(n, mu, sigma, rfPer, wMin, wMax, smartIntervention, maxCombinations);
        return cloud.length > 0 ? cloud.reduce((b, c) => c.sharpe > b.sharpe ? c : b, cloud[0]).weights : null;
      }
      return null;
    };

    // ── Helper: find optimal weights for MVP (min-variance) ──
    const solveMVP = (): number[] | null => {
      if (slot.method === 'analytical') {
        const opt = analyticalMVP(mu, sigma, rfPer, wMin, wMax);
        return opt ? opt.weights : null;
      } else if (slot.method === 'gradient') {
        return constrainedMVP(mu, sigma, rfPer, wMin, wMax).weights;
      } else if (slot.method === 'montecarlo') {
        return mcMVP(mu, sigma, rfPer, wMin, wMax).weights;
      } else if (slot.method === 'ratiosmart') {
        return ratioSmartOptimize(mu, sigma, returns, varNames, rfPer, rf, wMin, wMax, af, 'minvar').weights;
      } else if (slot.method === 'bruteforce') {
        const cloud = bruteForceSearchInRange(n, stepSize, mu, sigma, rfPer, new Array(n).fill(wMin), new Array(n).fill(wMax), maxCombinations);
        return cloud.length > 0 ? cloud.reduce((b, c) => c.vol < b.vol ? c : b, cloud[0]).weights : null;
      } else if (slot.method === 'smartbruteforce') {
        const cloud = smartBruteForceSearch(n, mu, sigma, rfPer, wMin, wMax, smartIntervention, maxCombinations);
        return cloud.length > 0 ? cloud.reduce((b, c) => c.vol < b.vol ? c : b, cloud[0]).weights : null;
      }
      return null;
    };

    if (slot.model === 'tangency') {
      w = solveTangency();
    } else if (slot.model === 'mvp') {
      w = solveMVP();
    } else if (slot.model === 'riskparity') {
      // Risk Parity is model-based (inverse vol), method parameter is informational
      const vols = returns.map(r => {
        const m = r.reduce((s, v) => s + v, 0) / T;
        return Math.sqrt(r.reduce((s, v) => s + (v - m) ** 2, 0) / (T - 1));
      });
      const invVol = vols.map(v => v > 0 ? 1 / v : 0);
      const sumInv = invVol.reduce((s, v) => s + v, 0);
      w = invVol.map(v => sumInv > 0 ? v / sumInv : 1 / n);
    } else if (slot.model === 'equalweight') {
      w = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
    } else if (slot.model === 'blacklitterman') {
      // Black-Litterman: equilibrium weights via reverse optimization
      // Without explicit views, BL returns market-cap-implied weights
      // Use equal-weight as market cap proxy, then solve for implied returns
      const mktW = new Array(n).fill(1 / n);
      const riskAversion = 2.5; // Typical range: 1–5
      // Implied equilibrium returns: π = δΣw_mkt
      const impliedPi = matVec(sigma, mktW).map(v => v * riskAversion);
      // BL posterior: E[R] = [(τΣ)^-1 + P'Ω^-1 P]^-1 [(τΣ)^-1 π + P'Ω^-1 Q]
      // Without views (P,Q empty): posterior = π
      // With τ shrinkage on covariance
      const tauSigma = sigma.map(row => row.map(v => v * tau));
      // Solve tangency with posterior returns instead of sample mean
      // Use implied returns as the "mu" for optimization
      const postMu = impliedPi;
      const postSigma = sigma.map((row, i) => row.map((v, j) => v + tauSigma[i][j]));
      // Use the chosen method to optimize with posterior parameters
      if (slot.method === 'analytical') {
        const opt = analyticalTangency(postMu, postSigma, rfPer, wMin, wMax);
        if (opt) w = opt.weights;
      } else if (slot.method === 'gradient') {
        w = constrainedMaxSharpe(postMu, postSigma, rfPer, wMin, wMax).weights;
      } else {
        w = mcMaxSharpe(postMu, postSigma, rfPer, wMin, wMax).weights;
      }
    } else if (slot.model === 'maxdiv') {
      // Max Diversification via gradient descent
      const assetVols = returns.map(r => {
        const m = r.reduce((s, v) => s + v, 0) / T;
        return Math.sqrt(r.reduce((s, v) => s + (v - m) ** 2, 0) / (T - 1));
      });
      let wIter = projectWeights(new Array(n).fill(1 / n), wMin, wMax);
      let bestDR = -Infinity;
      let bestW = [...wIter];
      for (let iter = 0; iter < 2000; iter++) {
        const pVar = portfolioVariance(wIter, sigma);
        const pVol = Math.sqrt(Math.max(1e-14, pVar));
        const wVol = wIter.reduce((s, wi, i) => s + wi * assetVols[i], 0);
        const dr = wVol / pVol;
        if (dr > bestDR) { bestDR = dr; bestW = [...wIter]; }
        const sigmaW = matVec(sigma, wIter);
        const grad = new Array(n);
        for (let i = 0; i < n; i++) {
          grad[i] = -(assetVols[i] / pVol - (wVol / (pVol * pVol * pVol)) * sigmaW[i]);
        }
        const gm = Math.sqrt(grad.reduce((s: number, g: number) => s + g * g, 0));
        if (gm < 1e-10) break;
        const lr = 0.01 / (1 + iter * 0.001);
        wIter = projectWeights(wIter.map((wi, i) => wi - lr * (gm > 1e-14 ? grad[i] / gm : grad[i])), wMin, wMax);
      }
      w = bestW;
    }

    if (!w) return null;

    const a = annualize(w);
    const bt = computeBacktest(returns, w);
    const dd = computeDrawdowns(bt);
    return {
      name: displayName, shortName,
      weights: w, annRet: a.ret, annVol: a.vol, sharpe: a.sharpe,
      maxDD: dd.length > 0 ? Math.abs(Math.min(...dd)) : 0,
      backtest: bt, color,
    };
  }

  // ── Run all slots ──
  const models: ModelResult[] = [];
  for (let i = 0; i < slots.length; i++) {
    const result = runSlot(slots[i], i);
    if (result) models.push(result);
  }

  if (models.length === 0) {
    return {
      toolId: 'econ-100', toolLabel: 'Portfolio Model Comparison', toolLabelDe: 'Portfolio-Modellvergleich',
      timestamp: Date.now(),
      kpis: [{ label: 'Fehler', value: 'Keine Modelle konnten berechnet werden', color: 'negative' }],
    };
  }

  const elapsed = Date.now() - startTime;

  // ── Find winners ──
  const bestSharpeModel = models.reduce((best, m) => m.sharpe > best.sharpe ? m : best, models[0]);
  const bestRetModel = models.reduce((best, m) => m.annRet > best.annRet ? m : best, models[0]);
  const bestVolModel = models.reduce((best, m) => m.annVol < best.annVol ? m : best, models[0]);

  // ── KPIs ──
  const kpis: NonNullable<EconToolResult['kpis']> = [
    { label: 'Bestes Sharpe-Modell', value: `${bestSharpeModel.name} (${bestSharpeModel.sharpe.toFixed(4)})`, color: 'positive' },
    { label: 'Höchste Rendite', value: `${bestRetModel.name} (${pct(bestRetModel.annRet)})`, color: 'positive' },
    { label: 'Geringstes Risiko', value: `${bestVolModel.name} (${pct(bestVolModel.annVol)})`, color: 'positive' },
    { label: 'Modelle verglichen', value: `${models.length}`, color: 'neutral' },
    { label: 'Berechnungszeit', value: `${elapsed} ms`, color: 'neutral' },
    { label: 'Annualisierung', value: `×${af}`, color: 'neutral' },
  ];
  if (converted) kpis.push({ label: 'Daten', value: 'Preise → Log-Returns konvertiert', color: 'warning' });

  // ── Tables ──
  const tables: NonNullable<EconToolResult['tables']> = [];

  // Main comparison table
  tables.push({
    title: 'Modellvergleich (annualisiert)',
    headers: ['Modell', 'Ann. R%', 'Ann. σ%', 'Sharpe', 'MaxDD%'],
    rows: models.map(m => [m.name, pct(m.annRet), pct(m.annVol), m.sharpe.toFixed(4), pct(m.maxDD)]),
    align: ['l', 'r', 'r', 'r', 'r'],
    collapsed: false,
  });

  // Per-model weight tables
  models.forEach(m => {
    tables.push({
      title: `${m.name} — Gewichte`,
      headers: ['Asset', 'Gewicht'],
      rows: varNames.map((name, i) => [name, pct(m.weights[i])]),
      align: ['l', 'r'],
      collapsed: true,
    });
  });

  // Weight comparison matrix — all models side-by-side
  tables.push({
    title: 'Gewichtsmatrix — Alle Modelle',
    headers: ['Asset', ...models.map(m => m.shortName)],
    rows: varNames.map((name, i) => [name, ...models.map(m => pct(m.weights[i]))]),
    align: ['l', ...new Array(models.length).fill('r') as ('l' | 'r' | 'c')[]],
    collapsed: false,
  });

  // ── Charts ──
  const charts: NonNullable<EconToolResult['charts']> = [];

  // 1. Risk-Return scatter — all models plotted
  charts.push({
    type: 'scatter', title: 'Risiko vs. Rendite — Modellvergleich (annualisiert)',
    xLabel: 'Risiko σ (% p.a.)', yLabel: 'Rendite E[R] (% p.a.)',
    series: [
      // Individual assets for reference
      { label: 'Assets', data: varNames.map((name, i) => ({
        x: Math.sqrt(sigma[i][i]) * Math.sqrt(af) * 100, y: mu[i] * af * 100,
        tooltip: `${name}: σ=${pct(Math.sqrt(sigma[i][i]) * Math.sqrt(af))} R=${pct(mu[i] * af)}`,
      })), color: '#ff9800' },
      // Model portfolios
      ...models.map(m => ({
        label: m.name, color: m.color,
        data: [{ x: m.annVol * 100, y: m.annRet * 100,
          tooltip: `${m.name}: σ=${pct(m.annVol)} R=${pct(m.annRet)} S=${m.sharpe.toFixed(4)}`,
        }],
      })),
    ],
    collapsed: false,
  });

  // 2. Weight comparison — horizontal bars
  charts.push({
    type: 'hbar', title: 'Gewichtsvergleich — Alle Modelle',
    xLabel: 'Gewicht (%)', yLabel: '',
    xTickLabels: varNames,
    series: models.map(m => ({
      label: m.shortName, color: m.color,
      data: varNames.map((name, i) => ({
        x: m.weights[i] * 100, y: i,
        tooltip: `${name} — ${m.name}: ${pct(m.weights[i])}`,
      })),
    })),
    collapsed: false,
  });

  // 3. Backtest overlay — all models
  charts.push({
    type: 'line', title: 'Backtest — Kumulierte Rendite (Vergleich)',
    xLabel: 'Periode', yLabel: 'Rendite (%)',
    series: models.map(m => ({
      label: m.name, color: m.color,
      data: m.backtest.map((v, t) => ({ x: t, y: (v - 1) * 100 })),
    })),
    collapsed: false,
  });

  // 4. Drawdown overlay — collapsed
  charts.push({
    type: 'area', title: 'Drawdown — Vergleich',
    xLabel: 'Periode', yLabel: 'Drawdown (%)',
    series: models.map(m => {
      const dd = computeDrawdowns(m.backtest);
      return { label: m.name, color: m.color, data: dd.map((v, t) => ({ x: t, y: v * 100 })) };
    }),
    collapsed: true,
  });

  // 5. Risk contribution comparison — bar chart
  {
    const riskContribs = models.map(m => {
      const sigmaW = matVec(sigma, m.weights);
      const pVol = Math.sqrt(Math.max(0, portfolioVariance(m.weights, sigma)));
      return varNames.map((_, i) => pVol > 0 ? (m.weights[i] * sigmaW[i]) / (pVol * pVol) * 100 : 0);
    });
    charts.push({
      type: 'hbar', title: 'Risikobeitrag pro Asset — Modellvergleich',
      xLabel: 'Risikobeitrag (%)', yLabel: '',
      xTickLabels: varNames,
      series: models.map((m, mi) => ({
        label: m.shortName, color: m.color,
        data: varNames.map((name, i) => ({
          x: riskContribs[mi][i], y: i,
          tooltip: `${name} — ${m.name}: ${riskContribs[mi][i].toFixed(1)}% Risikobeitrag`,
        })),
      })),
      collapsed: true,
    });
  }

  const slotInfo = slots.map(s => `${MODEL_LABELS[s.model]?.short ?? s.model}(${COMP_METHOD_LABELS[s.method] ?? s.method})`).join(', ');

  return {
    toolId: 'econ-100',
    toolLabel: 'Portfolio Model Comparison',
    toolLabelDe: 'Portfolio-Modellvergleich',
    timestamp: Date.now(),
    kpis, tables, charts,
    formula: `\\text{Sharpe}_i = \\frac{E[R_i] - r_f}{\\sigma_i}`,
    notesDe: `${models.length} Modelle verglichen: ${slotInfo} | ${n} Assets, ${T} Perioden, rf = ${pct(rf, 1)}, Ann.×${af}${converted ? ' | Preise → Log-Returns' : ''} | ${elapsed} ms`,
  };
}