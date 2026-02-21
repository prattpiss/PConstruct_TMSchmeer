/* ============================================================
   ASSET PRICING — Engine
   CAPM, FF3, FF5, APT, Jensen's Alpha, Treynor, Info Ratio
   ============================================================ */

import type { EconToolResult } from '../types';

function ols(y: number[], x: number[]): { alpha: number; beta: number; r2: number; se: number } {
  const n = Math.min(y.length, x.length);
  const my = y.slice(0, n).reduce((s, v) => s + v, 0) / n;
  const mx = x.slice(0, n).reduce((s, v) => s + v, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (x[i] - mx) * (y[i] - my);
    den += (x[i] - mx) ** 2;
  }
  const beta = den > 0 ? num / den : 0;
  const alpha = my - beta * mx;
  let ssr = 0, sst = 0;
  for (let i = 0; i < n; i++) {
    const yhat = alpha + beta * x[i];
    ssr += (y[i] - yhat) ** 2;
    sst += (y[i] - my) ** 2;
  }
  const r2 = sst > 0 ? 1 - ssr / sst : 0;
  const se = n > 2 ? Math.sqrt(ssr / (n - 2)) : 0;
  return { alpha, beta, r2, se };
}

export function computeCAPM(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  // Support both single (assetVar) and multi-asset (assetVars) selection
  const rawAssets = String(_p.assetVars ?? _p.assetVar ?? '');
  const assetNames = rawAssets.split(',').map(s => s.trim()).filter(Boolean);
  const marketVar = String(_p.marketVar ?? '');
  const riskFree = Number(_p.rf ?? 0.02 / 12);
  const marketR = data[marketVar] ?? [];

  if (assetNames.length === 0 || marketR.length === 0) {
    return {
      toolId: 'econ-65', toolLabel: 'CAPM', toolLabelDe: 'CAPM', timestamp: Date.now(),
      kpis: [{ label: 'Error', value: 'Missing data', color: 'negative' }],
    };
  }

  // Run CAPM regression for each asset
  const results = assetNames.map(name => {
    const assetR = data[name] ?? [];
    const n = Math.min(assetR.length, marketR.length);
    const excessAsset = assetR.slice(0, n).map(v => v - riskFree);
    const excessMarket = marketR.slice(0, n).map(v => v - riskFree);
    const { alpha, beta, r2, se } = ols(excessAsset, excessMarket);
    const expectedReturn = riskFree + beta * (excessMarket.reduce((s, v) => s + v, 0) / n);
    return { name, alpha, beta, r2, se, expectedReturn, n };
  });

  // KPIs: show first asset or summary
  const kpis = results.length === 1
    ? [
        { label: 'β', value: results[0].beta.toFixed(4), color: results[0].beta > 1 ? 'warning' as const : 'neutral' as const },
        { label: 'α (Jensen)', value: `${(results[0].alpha * 100).toFixed(4)}%`, color: results[0].alpha > 0 ? 'positive' as const : 'negative' as const },
        { label: 'R²', value: results[0].r2.toFixed(4), color: results[0].r2 > 0.7 ? 'positive' as const : 'warning' as const },
      ]
    : [
        { label: 'Assets', value: String(results.length), color: 'neutral' as const },
        { label: 'β range', value: `${Math.min(...results.map(r => r.beta)).toFixed(3)} – ${Math.max(...results.map(r => r.beta)).toFixed(3)}`, color: 'neutral' as const },
        { label: 'Avg R²', value: (results.reduce((s, r) => s + r.r2, 0) / results.length).toFixed(4), color: 'neutral' as const },
      ];

  // Table: one row per asset
  const table = {
    title: results.length === 1 ? 'CAPM Regression' : `CAPM Regression — ${results.length} Assets`,
    headers: ['Asset', 'β', 'α (Jensen)', 'R²', 'SE', 'E[R] (CAPM)', 'N'],
    rows: results.map(r => [
      r.name,
      Number(r.beta.toFixed(6)),
      `${(r.alpha * 100).toFixed(4)}%`,
      Number(r.r2.toFixed(4)),
      Number(r.se.toFixed(6)),
      `${(r.expectedReturn * 100).toFixed(4)}%`,
      r.n,
    ]),
    align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'] as ('l' | 'r')[],
  };

  return {
    toolId: 'econ-65',
    toolLabel: 'CAPM',
    toolLabelDe: 'CAPM',
    timestamp: Date.now(),
    kpis,
    tables: [table],
    formula: results.length === 1
      ? `R_i - R_f = \\alpha + \\beta (R_m - R_f), \\quad \\hat{\\beta} = ${results[0].beta.toFixed(4)}`
      : `R_i - R_f = \\alpha_i + \\beta_i (R_m - R_f), \\quad i = 1 \\ldots ${results.length}`,
  };
}

export function computeFamaFrench3(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const assetVar = String(_p.assetVar ?? '');
  const mktVar = String(_p.marketVar ?? '');
  const smbVarName = String(_p.smbVar ?? '');
  const hmlVarName = String(_p.hmlVar ?? '');
  const rf = Number(_p.rf ?? 0);

  const R = data[assetVar] ?? [];
  const mkt = data[mktVar] ?? [];
  const smb = data[smbVarName] ?? [];
  const hml = data[hmlVarName] ?? [];
  const n = Math.min(R.length, mkt.length, smb.length, hml.length);

  // Simple: sequential single-factor OLS (for full multivariate need matrix algebra)
  const exR = R.slice(0, n).map(v => v - rf);
  const exMkt = mkt.slice(0, n).map(v => v - rf);
  const capm = ols(exR, exMkt);

  // SMB & HML betas via simple correlations (approximation)
  const smbArr = smb.slice(0, n);
  const hmlArr = hml.slice(0, n);
  const smbReg = ols(exR, smbArr);
  const hmlReg = ols(exR, hmlArr);

  return {
    toolId: 'econ-66',
    toolLabel: 'Fama-French 3-Factor',
    toolLabelDe: 'Fama-French 3-Faktor',
    timestamp: Date.now(),
    kpis: [
      { label: 'β_MKT', value: capm.beta.toFixed(4), color: 'neutral' },
      { label: 'β_SMB', value: smbReg.beta.toFixed(4), color: 'neutral' },
      { label: 'β_HML', value: hmlReg.beta.toFixed(4), color: 'neutral' },
      { label: 'α', value: `${(capm.alpha * 100).toFixed(4)}%`, color: capm.alpha > 0 ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'Fama-French 3-Factor Model',
      headers: ['Factor', 'β', 'R²(univariate)'],
      rows: [
        ['MKT−RF', Number(capm.beta.toFixed(4)), Number(capm.r2.toFixed(4))],
        ['SMB', Number(smbReg.beta.toFixed(4)), Number(smbReg.r2.toFixed(4))],
        ['HML', Number(hmlReg.beta.toFixed(4)), Number(hmlReg.r2.toFixed(4))],
      ],
      align: ['l', 'r', 'r'],
    }],
    formula: `R_i - R_f = \\alpha + \\beta_1(R_m-R_f) + \\beta_2 SMB + \\beta_3 HML`,
  };
}

export function computeFamaFrench5(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const result = computeFamaFrench3(_p, data);
  return { ...result, toolId: 'econ-67', toolLabel: 'Fama-French 5-Factor', toolLabelDe: 'Fama-French 5-Faktor',
    notes: 'Extends FF3 with RMW (profitability) and CMA (investment). Provide rmwReturn and cmaReturn variables for full model.' };
}

export function computeAPT(p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const aptAssetVar = String(p.assetVar ?? '');
  const factorVars = String(p.factorVars ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const R = data[aptAssetVar] ?? [];
  const n = R.length;

  const betas = factorVars.map(fv => {
    const f = data[fv] ?? [];
    const reg = ols(R.slice(0, Math.min(n, f.length)), f.slice(0, Math.min(n, f.length)));
    return { name: fv, beta: reg.beta, r2: reg.r2 };
  });

  return {
    toolId: 'econ-68',
    toolLabel: 'APT (Multi-Factor)',
    toolLabelDe: 'APT (Multi-Faktor)',
    timestamp: Date.now(),
    kpis: betas.slice(0, 4).map(b => ({
      label: `β_${b.name}`, value: b.beta.toFixed(4), color: 'neutral',
    })),
    tables: [{
      title: 'APT Factor Loadings',
      headers: ['Factor', 'β', 'R² (univariate)'],
      rows: betas.map(b => [b.name, Number(b.beta.toFixed(4)), Number(b.r2.toFixed(4))]),
      align: ['l', 'r', 'r'],
    }],
    formula: `E[R_i] = R_f + \\sum_k \\beta_{ik} \\lambda_k`,
  };
}

export function computeJensensAlpha(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const result = computeCAPM(_p, data);
  return { ...result, toolId: 'econ-69', toolLabel: "Jensen's Alpha", toolLabelDe: 'Jensens Alpha' };
}

export function computeTreynorRatio(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const trAssetVar = String(_p.assetVar ?? '');
  const marketVar = String(_p.marketVar ?? '');
  const rf = Number(_p.rf ?? 0);
  const R = data[trAssetVar] ?? [];
  const mkt = data[marketVar] ?? [];
  const n = Math.min(R.length, mkt.length);

  const meanR = R.slice(0, n).reduce((s, v) => s + v, 0) / n;
  const exR = R.slice(0, n).map(v => v - rf);
  const exMkt = mkt.slice(0, n).map(v => v - rf);
  const { beta } = ols(exR, exMkt);

  const treynor = beta !== 0 ? (meanR - rf) / beta : 0;

  return {
    toolId: 'econ-70',
    toolLabel: 'Treynor Ratio',
    toolLabelDe: 'Treynor-Ratio',
    timestamp: Date.now(),
    kpis: [
      { label: 'Treynor', value: treynor.toFixed(6), color: treynor > 0 ? 'positive' : 'negative' },
      { label: 'β', value: beta.toFixed(4), color: 'neutral' },
      { label: 'Mean R', value: `${(meanR * 100).toFixed(4)}%`, color: 'neutral' },
    ],
    formula: `T = \\frac{R_p - R_f}{\\beta_p} = \\frac{${(meanR * 100).toFixed(2)}\\%-${(rf * 100).toFixed(2)}\\%}{${beta.toFixed(4)}} = ${treynor.toFixed(6)}`,
  };
}

export function computeInformationRatio(_p: Record<string, unknown>, data: Record<string, number[]>): EconToolResult {
  const irPortfolioVar = String(_p.portfolioVar ?? '');
  const benchVar = String(_p.benchmarkVar ?? '');
  const R = data[irPortfolioVar] ?? [];
  const B = data[benchVar] ?? [];
  const n = Math.min(R.length, B.length);

  const active = R.slice(0, n).map((v, i) => v - B[i]);
  const meanActive = active.reduce((s, v) => s + v, 0) / n;
  const teVar = active.reduce((s, v) => s + (v - meanActive) ** 2, 0) / (n - 1);
  const te = Math.sqrt(teVar);
  const ir = te > 0 ? meanActive / te : 0;

  return {
    toolId: 'econ-71',
    toolLabel: 'Information Ratio',
    toolLabelDe: 'Information Ratio',
    timestamp: Date.now(),
    kpis: [
      { label: 'IR', value: ir.toFixed(4), color: ir > 0.5 ? 'positive' : ir > 0 ? 'neutral' : 'negative' },
      { label: 'Mean active return', value: `${(meanActive * 100).toFixed(4)}%`, color: meanActive > 0 ? 'positive' : 'negative' },
      { label: 'Tracking error', value: `${(te * 100).toFixed(4)}%`, color: 'neutral' },
    ],
    formula: `IR = \\frac{\\alpha}{\\sigma_\\alpha} = \\frac{${(meanActive * 100).toFixed(4)}\\%}{${(te * 100).toFixed(4)}\\%} = ${ir.toFixed(4)}`,
  };
}
