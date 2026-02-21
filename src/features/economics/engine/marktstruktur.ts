/* ============================================================
   MARKTSTRUKTUR & SPIELTHEORIE — Engine
   Monopoly, Cournot, Bertrand, Stackelberg, Nash, Auctions
   ============================================================ */

import type { EconToolResult } from '../types';

export function computeMonopolyPricing(p: Record<string, unknown>): EconToolResult {
  const a = Number(p.demandA ?? 100);
  const b = Number(p.demandB ?? 1);
  const mc = Number(p.mc ?? 20);
  const fc = Number(p.fc ?? 0);

  // P(Q) = a - b*Q, MR = a - 2b*Q, MC = mc
  // Q* = (a - mc) / (2b)
  const qM = (a - mc) / (2 * b);
  const pM = a - b * qM;
  const profit = (pM - mc) * qM - fc;
  // Competitive: P = MC → qC = (a - mc)/b
  const qC = (a - mc) / b;
  const pC = mc;
  const csM = 0.5 * b * qM * qM;
  const csC = 0.5 * b * qC * qC;
  const dwl = 0.5 * (pM - mc) * (qC - qM);
  const lernerIndex = pM > 0 ? (pM - mc) / pM : 0;

  return {
    toolId: 'econ-11',
    toolLabel: 'Monopoly Pricing',
    toolLabelDe: 'Monopolpreisbildung',
    timestamp: Date.now(),
    kpis: [
      { label: 'Q* (Monopoly)', value: qM.toFixed(2), color: 'neutral' },
      { label: 'P* (Monopoly)', value: pM.toFixed(2), color: 'neutral' },
      { label: 'Profit', value: profit.toFixed(2), color: profit > 0 ? 'positive' : 'negative' },
      { label: 'DWL', value: dwl.toFixed(2), color: 'negative' },
      { label: 'Lerner Index', value: lernerIndex.toFixed(4), color: 'warning' },
    ],
    tables: [{
      title: 'Monopoly vs. Competition',
      headers: ['Metric', 'Monopoly', 'Competition'],
      rows: [
        ['Quantity', Number(qM.toFixed(2)), Number(qC.toFixed(2))],
        ['Price', Number(pM.toFixed(2)), Number(pC.toFixed(2))],
        ['CS', Number(csM.toFixed(2)), Number(csC.toFixed(2))],
        ['Profit', Number(profit.toFixed(2)), 0],
        ['DWL', Number(dwl.toFixed(2)), 0],
      ],
      align: ['l', 'r', 'r'],
    }],
    formula: `Q^M = \\frac{a - MC}{2b} = \\frac{${a}-${mc}}{2 \\cdot ${b}} = ${qM.toFixed(2)}`,
  };
}

export function computeCournotOligopoly(p: Record<string, unknown>): EconToolResult {
  const n = Number(p.nFirms ?? 2);
  const a = Number(p.demandA ?? 100);
  const b = Number(p.demandB ?? 1);
  const mc = Number(p.mc ?? 10);

  // Symmetric Cournot: qi* = (a - mc) / (b*(n+1))
  const qi = (a - mc) / (b * (n + 1));
  const qTotal = n * qi;
  const price = a - b * qTotal;
  const profitI = (price - mc) * qi;

  return {
    toolId: 'econ-12',
    toolLabel: 'Cournot Oligopoly',
    toolLabelDe: 'Cournot-Oligopol',
    timestamp: Date.now(),
    kpis: [
      { label: 'qᵢ* (each firm)', value: qi.toFixed(4), color: 'neutral' },
      { label: 'Q total', value: qTotal.toFixed(4), color: 'neutral' },
      { label: 'P*', value: price.toFixed(4), color: 'neutral' },
      { label: 'πᵢ (per firm)', value: profitI.toFixed(2), color: profitI > 0 ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'Cournot Equilibrium',
      headers: ['Metric', 'Value'],
      rows: [
        ['N firms', n],
        ['q per firm', Number(qi.toFixed(4))],
        ['Total Q', Number(qTotal.toFixed(4))],
        ['Price P', Number(price.toFixed(4))],
        ['Profit per firm', Number(profitI.toFixed(2))],
        ['Industry profit', Number((profitI * n).toFixed(2))],
        ['HHI', Number((10000 / n).toFixed(0))],
      ],
      align: ['l', 'r'],
    }],
    formula: `q_i^* = \\frac{a - c}{b(N+1)} = \\frac{${a}-${mc}}{${b}\\cdot${n + 1}} = ${qi.toFixed(2)}`,
  };
}

export function computeBertrandCompetition(p: Record<string, unknown>): EconToolResult {
  const mc1 = Number(p.mc1 ?? 10);
  const mc2 = Number(p.mc2 ?? 12);

  // Bertrand: price = min(mc1, mc2) + ε (simplified: low-cost firm serves whole market)
  const winner = mc1 <= mc2 ? 1 : 2;
  const pStar = Math.min(mc1, mc2);

  return {
    toolId: 'econ-13',
    toolLabel: 'Bertrand Competition',
    toolLabelDe: 'Bertrand-Wettbewerb',
    timestamp: Date.now(),
    kpis: [
      { label: 'P* (equilibrium)', value: mc1 === mc2 ? pStar.toFixed(2) : `${pStar} + ε`, color: 'neutral' },
      { label: 'Market served by', value: mc1 === mc2 ? 'Both' : `Firm ${winner}`, color: 'neutral' },
      { label: 'Profit', value: mc1 === mc2 ? '0' : '≈0', color: 'negative' },
    ],
    tables: [{
      title: 'Bertrand Equilibrium',
      headers: ['Metric', 'Value'],
      rows: [
        ['MC Firm 1', mc1],
        ['MC Firm 2', mc2],
        ['P*', pStar],
        ['Bertrand paradox', mc1 === mc2 ? 'Yes: P = MC, π = 0' : 'No: cost asymmetry'],
      ],
      align: ['l', 'r'],
    }],
    notes: mc1 === mc2 ? 'Bertrand paradox: even with 2 firms, perfect competition outcome.' : 'Low-cost firm undercuts by ε and captures the market.',
    formula: `P^B = MC_{\\min} = ${pStar}`,
  };
}

export function computeStackelberg(p: Record<string, unknown>): EconToolResult {
  const a = Number(p.demandA ?? 100);
  const b = Number(p.demandB ?? 1);
  const mcL = Number(p.mcLeader ?? 10);
  const mcF = Number(p.mcFollower ?? 10);

  // Follower BR: qF = (a - mcF - b*qL) / (2b)
  // Leader: max (a - b*(qL + qF) - mcL)*qL  subject to follower BR
  // qL* = (a - 2*mcL + mcF) / (2b)
  const qL = (a - 2 * mcL + mcF) / (2 * b);
  const qF = (a - mcF - b * qL) / (2 * b);
  const qTotal = qL + qF;
  const price = a - b * qTotal;
  const profitL = (price - mcL) * qL;
  const profitF = (price - mcF) * qF;

  return {
    toolId: 'econ-14',
    toolLabel: 'Stackelberg Model',
    toolLabelDe: 'Stackelberg-Modell',
    timestamp: Date.now(),
    kpis: [
      { label: 'q Leader', value: qL.toFixed(4), color: 'neutral' },
      { label: 'q Follower', value: qF.toFixed(4), color: 'neutral' },
      { label: 'P*', value: price.toFixed(4), color: 'neutral' },
      { label: 'π Leader', value: profitL.toFixed(2), color: profitL > 0 ? 'positive' : 'negative' },
      { label: 'π Follower', value: profitF.toFixed(2), color: profitF > 0 ? 'positive' : 'negative' },
    ],
    tables: [{
      title: 'Stackelberg Equilibrium',
      headers: ['', 'Leader', 'Follower'],
      rows: [
        ['Quantity', Number(qL.toFixed(4)), Number(qF.toFixed(4))],
        ['MC', mcL, mcF],
        ['Profit', Number(profitL.toFixed(2)), Number(profitF.toFixed(2))],
      ],
      align: ['l', 'r', 'r'],
    }],
    formula: `q_L^* = \\frac{a - 2c_L + c_F}{2b} = ${qL.toFixed(2)}`,
  };
}

export function computeNashEquilibrium(p: Record<string, unknown>): EconToolResult {
  const a11 = Number(p.a11 ?? 3), a12 = Number(p.a12 ?? 0);
  const a21 = Number(p.a21 ?? 5), a22 = Number(p.a22 ?? 1);
  const b11 = Number(p.b11 ?? 3), b12 = Number(p.b12 ?? 5);
  const b21 = Number(p.b21 ?? 0), b22 = Number(p.b22 ?? 1);

  // Check pure strategy NE
  const pureNE: string[] = [];
  if (a11 >= a21 && b11 >= b12) pureNE.push('(1,1)');
  if (a12 >= a22 && b21 >= b22) pureNE.push('(1,2)');
  if (a21 >= a11 && b12 >= b11) pureNE.push('(2,1)');
  if (a22 >= a12 && b22 >= b21) pureNE.push('(2,2)');

  // Mixed NE: P2 mixes such that P1 is indifferent
  // P1 indifferent: a11*q + a12*(1-q) = a21*q + a22*(1-q)
  // q* = (a22-a12) / (a11-a21-a12+a22)
  const denom1 = a11 - a21 - a12 + a22;
  const q = denom1 !== 0 ? (a22 - a12) / denom1 : 0.5;

  const denom2 = b11 - b12 - b21 + b22;
  const pMix = denom2 !== 0 ? (b22 - b21) / denom2 : 0.5;

  // Dominant strategies
  const p1Dom = a11 >= a21 && a12 >= a22 ? 'Row 1' : a21 >= a11 && a22 >= a12 ? 'Row 2' : 'None';
  const p2Dom = b11 >= b12 && b21 >= b22 ? 'Col 1' : b12 >= b11 && b22 >= b21 ? 'Col 2' : 'None';

  return {
    toolId: 'econ-15',
    toolLabel: 'Nash Equilibrium',
    toolLabelDe: 'Nash-Gleichgewicht',
    timestamp: Date.now(),
    kpis: [
      { label: 'Pure NE', value: pureNE.length > 0 ? pureNE.join(', ') : 'None', color: pureNE.length > 0 ? 'positive' : 'warning' },
      { label: 'P1 dominant', value: p1Dom, color: p1Dom === 'None' ? 'warning' : 'positive' },
      { label: 'P2 dominant', value: p2Dom, color: p2Dom === 'None' ? 'warning' : 'positive' },
      { label: 'Mixed NE (p, q)', value: `(${pMix.toFixed(3)}, ${q.toFixed(3)})`, color: 'neutral' },
    ],
    tables: [{
      title: 'Payoff Matrix',
      headers: ['', 'P2: Col 1', 'P2: Col 2'],
      rows: [
        ['P1: Row 1', `(${a11}, ${b11})`, `(${a12}, ${b12})`],
        ['P1: Row 2', `(${a21}, ${b21})`, `(${a22}, ${b22})`],
      ],
      align: ['l', 'c', 'c'],
    }],
    formula: `\\sigma_1^* = ${pMix.toFixed(3)}, \\ \\sigma_2^* = ${q.toFixed(3)}`,
  };
}

export function computeAuctionTheory(p: Record<string, unknown>): EconToolResult {
  const auctionType = String(p.auctionType ?? 'vickrey');
  const n = Number(p.nBidders ?? 5);
  const vMin = Number(p.vMin ?? 0);
  const vMax = Number(p.vMax ?? 100);

  // Uniform distribution [vMin, vMax]
  // Expected revenue calculations
  const range = vMax - vMin;
  let expectedRevenue = 0;
  let expectedPrice = 0;
  let bidStrategy = '';

  if (auctionType === 'vickrey' || auctionType === 'english') {
    // Revenue = E[2nd highest order stat] = vMin + range * (n-1) / (n+1)
    expectedPrice = vMin + range * (n - 1) / (n + 1);
    expectedRevenue = expectedPrice;
    bidStrategy = auctionType === 'vickrey' ? 'Bid true value (dominant)' : 'Bid up to true value';
  } else if (auctionType === 'dutch' || auctionType === 'first-price') {
    // Revenue = E[highest bidder's bid] = vMin + range * (n-1) / (n+1)  (Revenue equivalence)
    expectedPrice = vMin + range * (n - 1) / (n + 1);
    expectedRevenue = expectedPrice;
    bidStrategy = `Bid (n-1)/n * v = ${((n - 1) / n).toFixed(3)} * v (shade bid)`;
  }

  return {
    toolId: 'econ-16',
    toolLabel: 'Auction Theory',
    toolLabelDe: 'Auktionstheorie',
    timestamp: Date.now(),
    kpis: [
      { label: 'E[Revenue]', value: expectedRevenue.toFixed(2), color: 'positive' },
      { label: 'E[Price]', value: expectedPrice.toFixed(2), color: 'neutral' },
      { label: 'Strategy', value: bidStrategy, color: 'neutral' },
    ],
    tables: [{
      title: 'Auction Analysis',
      headers: ['Metric', 'Value'],
      rows: [
        ['Type', auctionType],
        ['N bidders', n],
        ['Value range', `[${vMin}, ${vMax}]`],
        ['E[Revenue]', Number(expectedRevenue.toFixed(2))],
        ['Revenue Equivalence', 'Holds (uniform dist.)'],
      ],
      align: ['l', 'r'],
    }],
    notes: 'Revenue Equivalence Theorem: All standard auction formats yield the same expected revenue under symmetric IPV.',
    formula: `E[R] = v_{min} + \\frac{(n-1)}{(n+1)} \\cdot (v_{max} - v_{min})`,
  };
}
