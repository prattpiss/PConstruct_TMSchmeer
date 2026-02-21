/* ============================================================
   ZINSRECHNUNG & INVESTITIONSRECHNUNG — Engine
   PV/FV, Annuity/Perpetuity, NPV, IRR, DCF, WACC
   ============================================================ */

import type { EconToolResult } from '../types';

export function computePresentFutureValue(p: Record<string, unknown>): EconToolResult {
  const pv = Number(p.value ?? 1000);
  const rate = Number(p.rate ?? 0.05);
  const n = Number(p.periods ?? 10);
  const compound = String(p.compounding ?? 'discrete');

  let fv = 0;
  if (compound === 'continuous') {
    fv = pv * Math.exp(rate * n);
  } else {
    const m = compound === 'semi' ? 2 : compound === 'quarterly' ? 4 : compound === 'monthly' ? 12 : 1;
    fv = pv * Math.pow(1 + rate / m, m * n);
  }

  const effectiveRate = compound === 'continuous'
    ? Math.exp(rate) - 1
    : Math.pow(1 + rate / (compound === 'semi' ? 2 : compound === 'quarterly' ? 4 : compound === 'monthly' ? 12 : 1),
        (compound === 'semi' ? 2 : compound === 'quarterly' ? 4 : compound === 'monthly' ? 12 : 1)) - 1;

  const doublingTime = rate > 0 ? Math.log(2) / Math.log(1 + rate) : Infinity;

  return {
    toolId: 'econ-93',
    toolLabel: 'Present/Future Value',
    toolLabelDe: 'Barwert/Endwert (PV/FV)',
    timestamp: Date.now(),
    kpis: [
      { label: 'FV', value: fv.toFixed(4), color: 'positive' },
      { label: 'PV', value: pv.toFixed(4), color: 'neutral' },
      { label: 'Effective rate', value: `${(effectiveRate * 100).toFixed(4)}%`, color: 'neutral' },
      { label: 'Doubling time', value: `${doublingTime.toFixed(2)} periods`, color: 'neutral' },
    ],
    tables: [{
      title: 'Time Value of Money',
      headers: ['Year', 'Value'],
      rows: Array.from({ length: Math.min(n + 1, 30) }, (_, i) => {
        const val = compound === 'continuous' ? pv * Math.exp(rate * i) : pv * Math.pow(1 + rate, i);
        return [i, Number(val.toFixed(2))];
      }),
      align: ['r', 'r'],
    }],
    charts: [{
      type: 'line',
      title: 'Compound Growth',
      xLabel: 'Period', yLabel: 'Value',
      series: [{
        label: 'FV(t)',
        data: Array.from({ length: n + 1 }, (_, i) => ({
          x: i,
          y: compound === 'continuous' ? pv * Math.exp(rate * i) : pv * Math.pow(1 + rate, i),
        })),
      }],
    }],
    formula: compound === 'continuous'
      ? `FV = PV \\cdot e^{rn} = ${pv} \\cdot e^{${rate} \\cdot ${n}} = ${fv.toFixed(4)}`
      : `FV = PV(1+r)^n = ${pv}(1+${rate})^{${n}} = ${fv.toFixed(4)}`,
  };
}

export function computeAnnuityPerpetuity(p: Record<string, unknown>): EconToolResult {
  const pmt = Number(p.payment ?? 100);
  const rate = Number(p.rate ?? 0.05);
  const n = Number(p.periods ?? 20);
  const isPerpetuity = n === 0 || Boolean(p.perpetuity ?? false);
  const isDue = Boolean(p.annuityDue ?? false);
  const growing = Number(p.growthRate ?? 0);

  let pvAnn = 0, fvAnn = 0;

  if (isPerpetuity) {
    pvAnn = growing > 0 && growing < rate ? pmt / (rate - growing) : rate > 0 ? pmt / rate : Infinity;
    fvAnn = Infinity;
  } else {
    if (growing > 0 && growing !== rate) {
      pvAnn = pmt * (1 - Math.pow((1 + growing) / (1 + rate), n)) / (rate - growing);
    } else {
      pvAnn = pmt * (1 - Math.pow(1 + rate, -n)) / rate;
    }
    fvAnn = pvAnn * Math.pow(1 + rate, n);
  }

  if (isDue) { pvAnn *= (1 + rate); fvAnn *= (1 + rate); }

  return {
    toolId: 'econ-94',
    toolLabel: 'Annuity & Perpetuity',
    toolLabelDe: 'Annuität & Perpetuität',
    timestamp: Date.now(),
    kpis: [
      { label: 'PV', value: isFinite(pvAnn) ? pvAnn.toFixed(4) : '∞', color: 'positive' },
      { label: 'FV', value: isFinite(fvAnn) ? fvAnn.toFixed(4) : '∞', color: 'neutral' },
      { label: 'Type', value: isPerpetuity ? 'Perpetuity' : isDue ? 'Annuity Due' : 'Ordinary Annuity', color: 'neutral' },
    ],
    formula: isPerpetuity
      ? `PV = \\frac{PMT}{r${growing > 0 ? '-g' : ''}} = \\frac{${pmt}}{${rate}${growing > 0 ? `-${growing}` : ''}} = ${pvAnn.toFixed(4)}`
      : `PV = PMT \\cdot \\frac{1-(1+r)^{-n}}{r} = ${pvAnn.toFixed(4)}`,
  };
}

export function computeNPV(p: Record<string, unknown>, data?: Record<string, number[]>): EconToolResult {
  const rate = Number(p.discountRate ?? 0.1);
  const cf0 = Number(p.cf0 ?? -1000);
  // Support both variable-based cashflows and comma-separated text
  const cfVarName = String(p.cashflowVar ?? '');
  let cashFlows: number[];
  if (data && cfVarName && data[cfVarName]) {
    cashFlows = data[cfVarName];
  } else {
    const cashFlowsStr = String(p.cashFlows ?? '200,300,400,300,200');
    cashFlows = cashFlowsStr.split(',').map(s => Number(s.trim()));
  }

  let npv = cf0;
  const rows: (string | number)[][] = [['t=0', cf0, 1, cf0]];
  for (let t = 0; t < cashFlows.length; t++) {
    const df = 1 / Math.pow(1 + rate, t + 1);
    const pvCF = cashFlows[t] * df;
    npv += pvCF;
    rows.push([`t=${t + 1}`, cashFlows[t], Number(df.toFixed(4)), Number(pvCF.toFixed(2))]);
  }

  const pi = cf0 !== 0 ? (npv - cf0) / Math.abs(cf0) : 0;

  return {
    toolId: 'econ-95',
    toolLabel: 'Net Present Value',
    toolLabelDe: 'Kapitalwert (NPV)',
    timestamp: Date.now(),
    kpis: [
      { label: 'NPV', value: npv.toFixed(4), color: npv > 0 ? 'positive' : 'negative' },
      { label: 'Accept?', value: npv > 0 ? 'Yes (NPV > 0)' : 'No (NPV < 0)', color: npv > 0 ? 'positive' : 'negative' },
      { label: 'Profitability index', value: pi.toFixed(4), color: pi > 0 ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'NPV Calculation',
      headers: ['Period', 'Cash Flow', 'DF', 'PV(CF)'],
      rows,
      align: ['l', 'r', 'r', 'r'],
    }],
    formula: `NPV = \\sum_{t=0}^{${cashFlows.length}} \\frac{CF_t}{(1+r)^t} = ${npv.toFixed(4)}`,
  };
}

export function computeIRR(p: Record<string, unknown>, data?: Record<string, number[]>): EconToolResult {
  const cf0 = Number(p.cf0 ?? -1000);
  const cfVarName = String(p.cashflowVar ?? '');
  let periodicCFs: number[];
  if (data && cfVarName && data[cfVarName]) {
    periodicCFs = data[cfVarName];
  } else {
    const cashFlowsStr = String(p.cashFlows ?? '200,300,400,300,200');
    periodicCFs = cashFlowsStr.split(',').map(s => Number(s.trim()));
  }
  const cashFlows = [cf0, ...periodicCFs];

  // Newton-Raphson
  let irr = 0.1;
  for (let iter = 0; iter < 200; iter++) {
    let npv = 0, dnpv = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      npv += cashFlows[t] / Math.pow(1 + irr, t);
      dnpv -= t * cashFlows[t] / Math.pow(1 + irr, t + 1);
    }
    if (Math.abs(npv) < 1e-8) break;
    if (dnpv !== 0) irr -= npv / dnpv;
  }

  return {
    toolId: 'econ-96',
    toolLabel: 'Internal Rate of Return',
    toolLabelDe: 'Interner Zinsfuß (IRR)',
    timestamp: Date.now(),
    kpis: [
      { label: 'IRR', value: `${(irr * 100).toFixed(4)}%`, color: irr > 0 ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'Cash Flows',
      headers: ['Period', 'CF'],
      rows: cashFlows.map((cf, t) => [`t=${t}`, cf]),
      align: ['l', 'r'],
    }],
    formula: `\\sum_{t=0}^{n} \\frac{CF_t}{(1+IRR)^t} = 0 \\Rightarrow IRR = ${(irr * 100).toFixed(4)}\\%`,
  };
}

export function computeDCF(p: Record<string, unknown>): EconToolResult {
  const fcf1 = Number(p.fcf ?? 100);
  const growthRate = Number(p.growthRate ?? 0.05);
  const terminalGrowth = Number(p.terminalGrowth ?? 0.02);
  const wacc = Number(p.wacc ?? 0.1);
  const horizon = Number(p.projectionYears ?? 5);
  const debt = Number(p.debt ?? 200);
  const shares = Number(p.shares ?? 100);

  let enterpriseValue = 0;
  const rows: (string | number)[][] = [];
  for (let t = 1; t <= horizon; t++) {
    const fcf = fcf1 * Math.pow(1 + growthRate, t - 1);
    const pvFCF = fcf / Math.pow(1 + wacc, t);
    enterpriseValue += pvFCF;
    rows.push([t, Number(fcf.toFixed(2)), Number(pvFCF.toFixed(2))]);
  }

  // Terminal value (Gordon Growth)
  const fcfTerminal = fcf1 * Math.pow(1 + growthRate, horizon);
  const tv = fcfTerminal * (1 + terminalGrowth) / (wacc - terminalGrowth);
  const pvTV = tv / Math.pow(1 + wacc, horizon);
  enterpriseValue += pvTV;

  const equityValue = enterpriseValue - debt;
  const pricePerShare = equityValue / shares;

  return {
    toolId: 'econ-97',
    toolLabel: 'DCF Valuation',
    toolLabelDe: 'DCF-Bewertung',
    timestamp: Date.now(),
    kpis: [
      { label: 'Enterprise Value', value: enterpriseValue.toFixed(2), color: 'positive' },
      { label: 'Equity Value', value: equityValue.toFixed(2), color: equityValue > 0 ? 'positive' : 'negative' },
      { label: 'Price/Share', value: pricePerShare.toFixed(2), color: 'positive' },
      { label: 'TV % of EV', value: `${(pvTV / enterpriseValue * 100).toFixed(1)}%`, color: pvTV / enterpriseValue > 0.7 ? 'warning' : 'neutral' },
    ],
    tables: [{
      title: 'DCF Model',
      headers: ['Year', 'FCF', 'PV(FCF)'],
      rows: [...rows, ['Terminal', Number(tv.toFixed(2)), Number(pvTV.toFixed(2))]],
      align: ['l', 'r', 'r'],
    }],
    formula: `EV = \\sum_{t=1}^{${horizon}} \\frac{FCF_t}{(1+WACC)^t} + \\frac{TV}{(1+WACC)^{${horizon}}} = ${enterpriseValue.toFixed(2)}`,
  };
}

export function computeWACC(p: Record<string, unknown>): EconToolResult {
  const equity = Number(p.equity ?? 1000);
  const debt = Number(p.debt ?? 500);
  const total = equity + debt;
  const equityWeight = total > 0 ? equity / total : 0.6;
  const debtWeight = total > 0 ? debt / total : 0.4;
  const costEquity = Number(p.costEquity ?? 0.1);
  const costDebt = Number(p.costDebt ?? 0.05);
  const taxRate = Number(p.taxRate ?? 0.3);

  const wacc = equityWeight * costEquity + debtWeight * costDebt * (1 - taxRate);

  return {
    toolId: 'econ-98',
    toolLabel: 'WACC',
    toolLabelDe: 'WACC (Kapitalkosten)',
    timestamp: Date.now(),
    kpis: [
      { label: 'WACC', value: `${(wacc * 100).toFixed(4)}%`, color: 'neutral' },
      { label: 'After-tax cost of debt', value: `${(costDebt * (1 - taxRate) * 100).toFixed(4)}%`, color: 'neutral' },
    ],
    tables: [{
      title: 'WACC Calculation',
      headers: ['Component', 'Weight', 'Cost', 'Contribution'],
      rows: [
        ['Equity', `${(equityWeight * 100).toFixed(1)}%`, `${(costEquity * 100).toFixed(2)}%`, `${(equityWeight * costEquity * 100).toFixed(4)}%`],
        ['Debt (after tax)', `${(debtWeight * 100).toFixed(1)}%`, `${(costDebt * (1 - taxRate) * 100).toFixed(2)}%`, `${(debtWeight * costDebt * (1 - taxRate) * 100).toFixed(4)}%`],
        ['WACC', '', '', `${(wacc * 100).toFixed(4)}%`],
      ],
      align: ['l', 'r', 'r', 'r'],
    }],
    formula: `WACC = w_E \\cdot r_E + w_D \\cdot r_D(1-t) = ${equityWeight} \\cdot ${(costEquity * 100).toFixed(1)}\\% + ${debtWeight.toFixed(2)} \\cdot ${(costDebt * 100).toFixed(1)}\\% \\cdot (1-${taxRate}) = ${(wacc * 100).toFixed(4)}\\%`,
  };
}
