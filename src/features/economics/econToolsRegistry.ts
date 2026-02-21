/* ============================================================
   ECONOMIC TOOLS — Tool Registry
   All 103 tools organized by Category > Subcategory
   ============================================================ */

import type { EconTool, EconCategory } from './types';

// ── Helper to build tools quickly ───────────────────────────

let _idCounter = 0;
function t(
  label: string,
  labelDe: string,
  icon: string,
  category: EconCategory,
  subcategory: string,
  subcategoryDe: string,
  description: string,
  descriptionDe: string,
  params: EconTool['params'],
): EconTool {
  _idCounter++;
  return {
    id: `econ-${_idCounter}`,
    label,
    labelDe,
    icon,
    category,
    subcategory,
    subcategoryDe,
    description,
    descriptionDe,
    params,
    enabled: true,
  };
}

// ════════════════════════════════════════════════════════════════
// I.  MIKROÖKONOMIK
// ════════════════════════════════════════════════════════════════

// ── 1. Konsumtheorie ────────────────────────────────────────

const konsumtheorie: EconTool[] = [
  t('Utility Functions', 'Nutzenfunktionen', 'U', 'Mikroökonomik', 'Consumer Theory', 'Konsumtheorie',
    'MRS, marginal utility, indifference curves', 'MRS, Grenznutzen, Indifferenzkurven',
    [
      { id: 'utilType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'cobb-douglas', label: 'Cobb-Douglas' },
        { value: 'ces', label: 'CES' },
        { value: 'leontief', label: 'Leontief' },
        { value: 'quasilinear', label: 'Quasilinear' },
      ], default: 'cobb-douglas', required: true },
      { id: 'alpha', label: 'α', labelDe: 'α', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, required: true },
      { id: 'beta', label: 'β', labelDe: 'β', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01 },
      { id: 'sigma', label: 'σ (CES elasticity)', labelDe: 'σ (CES-Elastizität)', type: 'number', default: 0.5, step: 0.1, group: 'CES', groupDe: 'CES' },
      { id: 'budget', label: 'Budget M', labelDe: 'Budget M', type: 'number', default: 100, min: 0, step: 1, required: true },
      { id: 'p1', label: 'Price p₁', labelDe: 'Preis p₁', type: 'number', default: 10, min: 0.01, step: 0.1, required: true },
      { id: 'p2', label: 'Price p₂', labelDe: 'Preis p₂', type: 'number', default: 20, min: 0.01, step: 0.1, required: true },
    ]),
  t('Demand Functions', 'Nachfragefunktionen', 'D', 'Mikroökonomik', 'Consumer Theory', 'Konsumtheorie',
    'Marshallian & Hicksian demand', 'Marshallianische & Hickssche Nachfrage',
    [
      { id: 'demandType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'marshallian', label: 'Marshallian' },
        { value: 'hicksian', label: 'Hicksian / Compensated' },
      ], default: 'marshallian', required: true },
      { id: 'alpha', label: 'α', labelDe: 'α', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, required: true },
      { id: 'p1', label: 'Price p₁', labelDe: 'Preis p₁', type: 'number', default: 10, min: 0.01, step: 0.1, required: true },
      { id: 'p2', label: 'Price p₂', labelDe: 'Preis p₂', type: 'number', default: 20, min: 0.01, step: 0.1, required: true },
      { id: 'income', label: 'Income M', labelDe: 'Einkommen M', type: 'number', default: 100, min: 0, step: 1, required: true },
      { id: 'utilityLevel', label: 'Utility level ū (Hicksian)', labelDe: 'Nutzenniveau ū (Hicksian)', type: 'number', default: 5, step: 0.1, group: 'Hicksian', groupDe: 'Hicksian' },
    ]),
  t('Price/Income Elasticity', 'Preis-/Einkommenselastizität', 'ε', 'Mikroökonomik', 'Consumer Theory', 'Konsumtheorie',
    'Point & arc elasticity', 'Punkt- & Bogenelastizität',
    [
      { id: 'priceVar', label: 'Price variable', labelDe: 'Preisvariable', type: 'variable', required: true },
      { id: 'quantityVar', label: 'Quantity variable', labelDe: 'Mengenvariable', type: 'variable', required: true },
      { id: 'elastType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'point', label: 'Point Elasticity' },
        { value: 'arc', label: 'Arc Elasticity' },
      ], default: 'point' },
    ]),
  t('Consumer/Producer Surplus', 'Konsumenten-/Produzentenrente', 'CS', 'Mikroökonomik', 'Consumer Theory', 'Konsumtheorie',
    'Welfare analysis', 'Wohlfahrtsanalyse',
    [
      { id: 'demandIntercept', label: 'Demand intercept a', labelDe: 'Nachfrage-Achsenabschnitt a', type: 'number', default: 100, required: true },
      { id: 'demandSlope', label: 'Demand slope b', labelDe: 'Nachfragesteigung b', type: 'number', default: -2, required: true },
      { id: 'supplyIntercept', label: 'Supply intercept c', labelDe: 'Angebots-Achsenabschnitt c', type: 'number', default: 10, required: true },
      { id: 'supplySlope', label: 'Supply slope d', labelDe: 'Angebotssteigung d', type: 'number', default: 1, required: true },
      { id: 'eqPrice', label: 'Equilibrium price (auto)', labelDe: 'Gleichgewichtspreis (auto)', type: 'number', step: 0.01, tooltip: 'Leave empty to auto-compute' },
    ]),
  t('Engel Curves', 'Engel-Kurven', 'EC', 'Mikroökonomik', 'Consumer Theory', 'Konsumtheorie',
    'Income-consumption paths', 'Einkommens-Konsum-Pfade',
    [
      { id: 'incomeVar', label: 'Income variable', labelDe: 'Einkommensvariable', type: 'variable', required: true },
      { id: 'quantityVar', label: 'Quantity variable', labelDe: 'Mengenvariable', type: 'variable', required: true },
    ]),
];

// ── 2. Produktionstheorie ───────────────────────────────────

const produktionstheorie: EconTool[] = [
  t('Production Functions', 'Produktionsfunktionen', 'PF', 'Mikroökonomik', 'Production Theory', 'Produktionstheorie',
    'Marginal product, returns to scale', 'Grenzprodukt, Skalenertrag',
    [
      { id: 'prodType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'cobb-douglas', label: 'Cobb-Douglas' },
        { value: 'ces', label: 'CES' },
        { value: 'leontief', label: 'Leontief' },
      ], default: 'cobb-douglas', required: true },
      { id: 'alpha', label: 'α (capital share)', labelDe: 'α (Kapitalanteil)', type: 'number', default: 0.3, min: 0, max: 1, step: 0.01, required: true },
      { id: 'beta', label: 'β', labelDe: 'β', type: 'number', default: 0.7, min: 0, max: 1, step: 0.01 },
      { id: 'A', label: 'A (TFP)', labelDe: 'A (TFP)', type: 'number', default: 1, min: 0, step: 0.1 },
      { id: 'K', label: 'Capital K', labelDe: 'Kapital K', type: 'number', default: 100, min: 0, step: 1, required: true },
      { id: 'L', label: 'Labor L', labelDe: 'Arbeit L', type: 'number', default: 50, min: 0, step: 1, required: true },
    ]),
  t('Returns to Scale', 'Skalenerträge', 'RS', 'Mikroökonomik', 'Production Theory', 'Produktionstheorie',
    'Homogeneity degree analysis', 'Homogenitätsgrad-Analyse',
    [
      { id: 'alpha', label: 'α', labelDe: 'α', type: 'number', default: 0.3, min: 0, step: 0.01, required: true },
      { id: 'beta', label: 'β', labelDe: 'β', type: 'number', default: 0.7, min: 0, step: 0.01, required: true },
      { id: 'prodType', label: 'Function type', labelDe: 'Funktionstyp', type: 'select', options: [
        { value: 'cobb-douglas', label: 'Cobb-Douglas' },
        { value: 'ces', label: 'CES' },
      ], default: 'cobb-douglas' },
    ]),
  t('Cost Functions', 'Kostenfunktionen', 'CF', 'Mikroökonomik', 'Production Theory', 'Produktionstheorie',
    'TC, AC, MC, AVC, AFC', 'TC, AC, MC, AVC, AFC',
    [
      { id: 'fixedCost', label: 'Fixed cost FC', labelDe: 'Fixkosten FC', type: 'number', default: 100, min: 0, step: 1, required: true },
      { id: 'varCostA', label: 'Var. cost coeff. a', labelDe: 'Var. Kostenkoeff. a', type: 'number', default: 2, step: 0.1, required: true },
      { id: 'varCostB', label: 'Var. cost coeff. b', labelDe: 'Var. Kostenkoeff. b', type: 'number', default: 0.01, step: 0.001 },
      { id: 'varCostC', label: 'Var. cost coeff. c', labelDe: 'Var. Kostenkoeff. c', type: 'number', default: 0, step: 0.0001, tooltip: 'For cubic cost: VC = a*Q + b*Q² + c*Q³' },
      { id: 'outputQ', label: 'Output Q', labelDe: 'Output Q', type: 'number', default: 50, min: 0, step: 1, required: true },
    ]),
  t('Isoquant/Isocost Analysis', 'Isoquanten/Isokostenanalyse', 'IQ', 'Mikroökonomik', 'Production Theory', 'Produktionstheorie',
    'MRTS, optimal input mix', 'MRTS, optimaler Inputmix',
    [
      { id: 'alpha', label: 'α', labelDe: 'α', type: 'number', default: 0.3, step: 0.01, required: true },
      { id: 'beta', label: 'β', labelDe: 'β', type: 'number', default: 0.7, step: 0.01, required: true },
      { id: 'w1', label: 'Factor price w₁', labelDe: 'Faktorpreis w₁', type: 'number', default: 10, min: 0.01, step: 0.1, required: true },
      { id: 'w2', label: 'Factor price w₂', labelDe: 'Faktorpreis w₂', type: 'number', default: 20, min: 0.01, step: 0.1, required: true },
      { id: 'targetQ', label: 'Target output Q*', labelDe: 'Ziel-Output Q*', type: 'number', default: 100, min: 0, step: 1, required: true },
    ]),
  t('Profit Maximization', 'Gewinnmaximierung', 'π', 'Mikroökonomik', 'Production Theory', 'Produktionstheorie',
    'MR=MC optimization', 'MR=MC Optimierung',
    [
      { id: 'revIntercept', label: 'Revenue intercept', labelDe: 'Erlös-Achsenabschnitt', type: 'number', default: 100, required: true },
      { id: 'revSlope', label: 'Revenue slope', labelDe: 'Erlössteigung', type: 'number', default: -1, required: true },
      { id: 'costFixed', label: 'Fixed cost', labelDe: 'Fixkosten', type: 'number', default: 50, min: 0, required: true },
      { id: 'costLinear', label: 'MC linear coeff.', labelDe: 'MC linearer Koeff.', type: 'number', default: 2, required: true },
      { id: 'costQuad', label: 'MC quadratic coeff.', labelDe: 'MC quadrat. Koeff.', type: 'number', default: 0.01, step: 0.001 },
    ]),
];

// ── 3. Marktstruktur & Spieltheorie ─────────────────────────

const marktstruktur: EconTool[] = [
  t('Monopoly Pricing', 'Monopolpreisbildung', 'MP', 'Mikroökonomik', 'Market Structure & Game Theory', 'Marktstruktur & Spieltheorie',
    'Profit maximum, deadweight loss', 'Gewinnmaximum, Wohlfahrtsverlust',
    [
      { id: 'demandA', label: 'Demand intercept a', labelDe: 'Nachfrage-Achsenabschnitt a', type: 'number', default: 100, required: true },
      { id: 'demandB', label: 'Demand slope b', labelDe: 'Nachfragesteigung b', type: 'number', default: 1, min: 0, required: true },
      { id: 'mc', label: 'Marginal cost MC', labelDe: 'Grenzkosten MC', type: 'number', default: 20, min: 0, required: true },
      { id: 'fc', label: 'Fixed cost FC', labelDe: 'Fixkosten FC', type: 'number', default: 0, min: 0 },
    ]),
  t('Cournot Oligopoly', 'Cournot-Oligopol', 'CO', 'Mikroökonomik', 'Market Structure & Game Theory', 'Marktstruktur & Spieltheorie',
    'Nash equilibrium quantities', 'Nash-Gleichgewichtsmengen',
    [
      { id: 'nFirms', label: 'Number of firms N', labelDe: 'Anzahl Firmen N', type: 'number', default: 2, min: 2, max: 20, step: 1, required: true },
      { id: 'demandA', label: 'Demand intercept a', labelDe: 'Nachfrage-Achsenabschnitt a', type: 'number', default: 100, required: true },
      { id: 'demandB', label: 'Demand slope b', labelDe: 'Nachfragesteigung b', type: 'number', default: 1, min: 0, required: true },
      { id: 'mc', label: 'Marginal cost c', labelDe: 'Grenzkosten c', type: 'number', default: 10, min: 0, required: true },
    ]),
  t('Bertrand Competition', 'Bertrand-Wettbewerb', 'BC', 'Mikroökonomik', 'Market Structure & Game Theory', 'Marktstruktur & Spieltheorie',
    'Price competition equilibrium', 'Preiswettbewerb-GG',
    [
      { id: 'nFirms', label: 'Number of firms', labelDe: 'Anzahl Firmen', type: 'number', default: 2, min: 2, max: 10, step: 1, required: true },
      { id: 'mc1', label: 'MC firm 1', labelDe: 'GK Firma 1', type: 'number', default: 10, min: 0, required: true },
      { id: 'mc2', label: 'MC firm 2', labelDe: 'GK Firma 2', type: 'number', default: 12, min: 0, required: true },
      { id: 'demandA', label: 'Demand intercept', labelDe: 'Nachfrage-Achsenabschnitt', type: 'number', default: 100, required: true },
    ]),
  t('Stackelberg Model', 'Stackelberg-Modell', 'SL', 'Mikroökonomik', 'Market Structure & Game Theory', 'Marktstruktur & Spieltheorie',
    'Quantity leadership', 'Mengenführerschaft',
    [
      { id: 'demandA', label: 'Demand intercept a', labelDe: 'Nachfrage-Achsenabschnitt a', type: 'number', default: 100, required: true },
      { id: 'demandB', label: 'Demand slope b', labelDe: 'Nachfragesteigung b', type: 'number', default: 1, min: 0, required: true },
      { id: 'mcLeader', label: 'MC Leader', labelDe: 'GK Führer', type: 'number', default: 10, min: 0, required: true },
      { id: 'mcFollower', label: 'MC Follower', labelDe: 'GK Folger', type: 'number', default: 10, min: 0, required: true },
    ]),
  t('Nash Equilibrium', 'Nash-Gleichgewicht', 'NE', 'Mikroökonomik', 'Market Structure & Game Theory', 'Marktstruktur & Spieltheorie',
    'Dominant strategies, mixed NE', 'Dominante Strategien, gemischte GG',
    [
      { id: 'a11', label: 'Payoff (1,1) P1', labelDe: 'Auszahlung (1,1) S1', type: 'number', default: 3, required: true },
      { id: 'a12', label: 'Payoff (1,2) P1', labelDe: 'Auszahlung (1,2) S1', type: 'number', default: 0, required: true },
      { id: 'a21', label: 'Payoff (2,1) P1', labelDe: 'Auszahlung (2,1) S1', type: 'number', default: 5, required: true },
      { id: 'a22', label: 'Payoff (2,2) P1', labelDe: 'Auszahlung (2,2) S1', type: 'number', default: 1, required: true },
      { id: 'b11', label: 'Payoff (1,1) P2', labelDe: 'Auszahlung (1,1) S2', type: 'number', default: 3, required: true },
      { id: 'b12', label: 'Payoff (1,2) P2', labelDe: 'Auszahlung (1,2) S2', type: 'number', default: 5, required: true },
      { id: 'b21', label: 'Payoff (2,1) P2', labelDe: 'Auszahlung (2,1) S2', type: 'number', default: 0, required: true },
      { id: 'b22', label: 'Payoff (2,2) P2', labelDe: 'Auszahlung (2,2) S2', type: 'number', default: 1, required: true },
    ]),
  t('Auction Theory', 'Auktionstheorie', 'AT', 'Mikroökonomik', 'Market Structure & Game Theory', 'Marktstruktur & Spieltheorie',
    'Expected revenue', 'Erwarteter Erlös',
    [
      { id: 'auctionType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'vickrey', label: 'Vickrey (2nd price sealed)' },
        { value: 'english', label: 'English (ascending)' },
        { value: 'dutch', label: 'Dutch (descending)' },
        { value: 'first-price', label: 'First-price sealed' },
      ], default: 'vickrey', required: true },
      { id: 'nBidders', label: 'Number of bidders', labelDe: 'Bieterzahl', type: 'number', default: 5, min: 2, max: 100, step: 1, required: true },
      { id: 'vMin', label: 'Min valuation', labelDe: 'Min. Bewertung', type: 'number', default: 0, required: true },
      { id: 'vMax', label: 'Max valuation', labelDe: 'Max. Bewertung', type: 'number', default: 100, required: true },
    ]),
];

// ── 4. Verhaltensökonomik (Behavioral) ──────────────────────

const behavioral: EconTool[] = [
  t('Prospect Theory', 'Prospect Theory', 'PT', 'Mikroökonomik', 'Behavioral Economics', 'Verhaltensökonomik',
    'Kahneman-Tversky value function v(x)', 'Kahneman-Tversky Wertfunktion v(x)',
    [
      { id: 'alpha', label: 'α (diminishing sensitivity)', labelDe: 'α (abnehmende Sensitivität)', type: 'number', default: 0.88, min: 0, max: 1, step: 0.01, required: true },
      { id: 'lambda', label: 'λ (loss aversion)', labelDe: 'λ (Verlustaversion)', type: 'number', default: 2.25, min: 1, step: 0.01, required: true },
      { id: 'refPoint', label: 'Reference point', labelDe: 'Referenzpunkt', type: 'number', default: 0, required: true },
      { id: 'xMin', label: 'X min', labelDe: 'X min', type: 'number', default: -100, required: true },
      { id: 'xMax', label: 'X max', labelDe: 'X max', type: 'number', default: 100, required: true },
    ]),
  t('Loss Aversion', 'Verlustaversion', 'LA', 'Mikroökonomik', 'Behavioral Economics', 'Verhaltensökonomik',
    'λ estimation from data', 'λ-Schätzung',
    [
      { id: 'gainsVar', label: 'Gains variable', labelDe: 'Gewinn-Variable', type: 'variable', required: true },
      { id: 'lossesVar', label: 'Losses variable', labelDe: 'Verlust-Variable', type: 'variable', required: true },
    ]),
  t('Hyperbolic Discounting', 'Hyperbolisches Diskontieren', 'HD', 'Mikroökonomik', 'Behavioral Economics', 'Verhaltensökonomik',
    'β-δ model vs. exponential', 'β-δ Modell vs. exponentiell',
    [
      { id: 'beta', label: 'β (present bias)', labelDe: 'β (Present Bias)', type: 'number', default: 0.7, min: 0, max: 1, step: 0.01, required: true },
      { id: 'delta', label: 'δ (discount factor)', labelDe: 'δ (Diskontfaktor)', type: 'number', default: 0.95, min: 0, max: 1, step: 0.01, required: true },
      { id: 'horizon', label: 'Time horizon T', labelDe: 'Zeithorizont T', type: 'number', default: 10, min: 1, max: 50, step: 1, required: true },
      { id: 'amount', label: 'Future amount', labelDe: 'Zukünftiger Betrag', type: 'number', default: 100, min: 0, required: true },
    ]),
  t('Endowment Effect', 'Endowment-Effekt', 'EE', 'Mikroökonomik', 'Behavioral Economics', 'Verhaltensökonomik',
    'WTA/WTP ratio', 'WTA/WTP-Verhältnis',
    [
      { id: 'wtaVar', label: 'WTA variable', labelDe: 'WTA-Variable', type: 'variable', required: true },
      { id: 'wtpVar', label: 'WTP variable', labelDe: 'WTP-Variable', type: 'variable', required: true },
    ]),
  t('Anchoring Bias', 'Anchoring-Bias', 'AB', 'Mikroökonomik', 'Behavioral Economics', 'Verhaltensökonomik',
    'Anchoring index', 'Anchoring-Index',
    [
      { id: 'anchorValue', label: 'Anchor value', labelDe: 'Ankerwert', type: 'number', default: 50, required: true },
      { id: 'judgmentVar', label: 'Judgment variable', labelDe: 'Urteilsvariable', type: 'variable', required: true },
    ]),
  t('Mental Accounting', 'Mental Accounting', 'MA', 'Mikroökonomik', 'Behavioral Economics', 'Verhaltensökonomik',
    'Segregation/Integration (Thaler)', 'Segregation/Integration nach Thaler',
    [
      { id: 'gainsVar', label: 'Gains vector', labelDe: 'Gewinn-Vektor', type: 'variable', required: true },
      { id: 'lossesVar', label: 'Losses vector', labelDe: 'Verlust-Vektor', type: 'variable', required: true },
      { id: 'lambda', label: 'λ (loss aversion)', labelDe: 'λ (Verlustaversion)', type: 'number', default: 2.25, min: 1, step: 0.01 },
    ]),
];

// ── 5. Risiko- & Entscheidungstheorie ───────────────────────

const risiko: EconTool[] = [
  t('Expected Utility', 'Erwartungsnutzentheorie', 'EU', 'Mikroökonomik', 'Risk & Decision Theory', 'Risiko- & Entscheidungstheorie',
    'von Neumann-Morgenstern utility', 'vNM-Nutzen berechnen',
    [
      { id: 'utilFunc', label: 'Utility function', labelDe: 'Nutzenfunktion', type: 'select', options: [
        { value: 'cara', label: 'CARA (exponential)' },
        { value: 'crra', label: 'CRRA (power)' },
        { value: 'quadratic', label: 'Quadratic' },
      ], default: 'crra', required: true },
      { id: 'gamma', label: 'γ (risk aversion)', labelDe: 'γ (Risikoaversion)', type: 'number', default: 2, step: 0.1, required: true },
      { id: 'wealth', label: 'Initial wealth W', labelDe: 'Anfangsvermögen W', type: 'number', default: 100, min: 0, required: true },
      { id: 'payoffVar', label: 'Payoff variable', labelDe: 'Auszahlungsvariable', type: 'variable' },
      { id: 'probVar', label: 'Probability variable', labelDe: 'Wahrscheinlichkeitsvariable', type: 'variable' },
    ]),
  t('Arrow-Pratt Risk Measures', 'Risikoaversionsmaße (Arrow-Pratt)', 'AP', 'Mikroökonomik', 'Risk & Decision Theory', 'Risiko- & Entscheidungstheorie',
    'ARA(W), RRA(W) computation', 'ARA(W), RRA(W) Berechnung',
    [
      { id: 'raType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'cara', label: 'CARA' },
        { value: 'dara', label: 'DARA' },
        { value: 'iara', label: 'IARA' },
        { value: 'crra', label: 'CRRA' },
        { value: 'drra', label: 'DRRA' },
        { value: 'irra', label: 'IRRA' },
      ], default: 'crra', required: true },
      { id: 'gamma', label: 'γ (risk coeff.)', labelDe: 'γ (Risikokoeff.)', type: 'number', default: 2, step: 0.1, required: true },
      { id: 'wealth', label: 'Wealth W', labelDe: 'Vermögen W', type: 'number', default: 100, min: 0, required: true },
    ]),
  t('Certainty Equivalent', 'Sicherheitsäquivalent', 'CE', 'Mikroökonomik', 'Risk & Decision Theory', 'Risiko- & Entscheidungstheorie',
    'CE computation', 'CE-Berechnung',
    [
      { id: 'utilFunc', label: 'Utility function', labelDe: 'Nutzenfunktion', type: 'select', options: [
        { value: 'cara', label: 'CARA' },
        { value: 'crra', label: 'CRRA' },
        { value: 'quadratic', label: 'Quadratic' },
      ], default: 'crra', required: true },
      { id: 'gamma', label: 'γ', labelDe: 'γ', type: 'number', default: 2, step: 0.1, required: true },
      { id: 'payoffVar', label: 'Payoff variable', labelDe: 'Auszahlungsvariable', type: 'variable', required: true },
    ]),
  t('Risk Premium', 'Risikoprämie', 'RP', 'Mikroökonomik', 'Risk & Decision Theory', 'Risiko- & Entscheidungstheorie',
    'π = E[W] − CE', 'π = E[W] − CE',
    [
      { id: 'utilFunc', label: 'Utility function', labelDe: 'Nutzenfunktion', type: 'select', options: [
        { value: 'cara', label: 'CARA' },
        { value: 'crra', label: 'CRRA' },
      ], default: 'crra', required: true },
      { id: 'gamma', label: 'γ', labelDe: 'γ', type: 'number', default: 2, step: 0.1, required: true },
      { id: 'payoffVar', label: 'Payoff variable', labelDe: 'Auszahlungsvariable', type: 'variable', required: true },
    ]),
  t('Stochastic Dominance', 'Stochastische Dominanz', 'SD', 'Mikroökonomik', 'Risk & Decision Theory', 'Risiko- & Entscheidungstheorie',
    'FSD, SSD, TSD test', 'FSD, SSD, TSD Test',
    [
      { id: 'returnVar1', label: 'Return variable 1', labelDe: 'Renditevariable 1', type: 'variable', required: true },
      { id: 'returnVar2', label: 'Return variable 2', labelDe: 'Renditevariable 2', type: 'variable', required: true },
    ]),
];

// ── 6. Wohlfahrtsökonomik & Verteilung ──────────────────────

const wohlfahrt: EconTool[] = [
  t('Lorenz Curve', 'Lorenz-Kurve', 'LC', 'Mikroökonomik', 'Welfare & Distribution', 'Wohlfahrt & Verteilung',
    'Graphical distribution display', 'Grafische Verteilungsdarstellung',
    [
      { id: 'incomeVar', label: 'Income/Wealth variable', labelDe: 'Einkommens-/Vermögensvariable', type: 'variable', required: true },
    ]),
  t('Gini Coefficient', 'Gini-Koeffizient', 'GI', 'Mikroökonomik', 'Welfare & Distribution', 'Wohlfahrt & Verteilung',
    'Inequality measure [0,1]', 'Ungleichheitsmaß [0,1]',
    [
      { id: 'incomeVar', label: 'Income/Wealth variable', labelDe: 'Einkommens-/Vermögensvariable', type: 'variable', required: true },
    ]),
  t('Theil Index', 'Theil-Index', 'TI', 'Mikroökonomik', 'Welfare & Distribution', 'Wohlfahrt & Verteilung',
    'Decomposable inequality', 'Zerlegbare Ungleichheit',
    [
      { id: 'incomeVar', label: 'Income variable', labelDe: 'Einkommensvariable', type: 'variable', required: true },
      { id: 'groupVar', label: 'Group variable (optional)', labelDe: 'Gruppenvariable (optional)', type: 'variable' },
    ]),
  t('Atkinson Index', 'Atkinson-Index', 'AI', 'Mikroökonomik', 'Welfare & Distribution', 'Wohlfahrt & Verteilung',
    'Normatively weighted inequality', 'Normativ gewichtete Ungleichheit',
    [
      { id: 'incomeVar', label: 'Income variable', labelDe: 'Einkommensvariable', type: 'variable', required: true },
      { id: 'epsilon', label: 'ε (inequality aversion)', labelDe: 'ε (Ungleichheitsaversion)', type: 'number', default: 0.5, min: 0, step: 0.1, required: true },
    ]),
  t('Palma Ratio', 'Palma-Ratio', 'PR', 'Mikroökonomik', 'Welfare & Distribution', 'Wohlfahrt & Verteilung',
    'Top 10% / Bottom 40%', 'Top 10% / Bottom 40%',
    [
      { id: 'incomeVar', label: 'Income variable', labelDe: 'Einkommensvariable', type: 'variable', required: true },
    ]),
  t('Hoover Index', 'Hoover-Index', 'HI', 'Mikroökonomik', 'Welfare & Distribution', 'Wohlfahrt & Verteilung',
    'Robin Hood Index', 'Robin-Hood-Index',
    [
      { id: 'incomeVar', label: 'Income variable', labelDe: 'Einkommensvariable', type: 'variable', required: true },
    ]),
  t('Quantile Analysis', 'Quantilanalyse', 'QA', 'Mikroökonomik', 'Welfare & Distribution', 'Wohlfahrt & Verteilung',
    'Decile/quintile distribution', 'Dezil-/Quintilverteilung',
    [
      { id: 'incomeVar', label: 'Income variable', labelDe: 'Einkommensvariable', type: 'variable', required: true },
      { id: 'nGroups', label: 'Number of groups', labelDe: 'Anzahl Gruppen', type: 'select', options: [
        { value: '5', label: '5 (Quintiles)' },
        { value: '10', label: '10 (Deciles)' },
        { value: '20', label: '20 (Ventiles)' },
      ], default: '10', required: true },
    ]),
];

// ════════════════════════════════════════════════════════════════
// II.  MAKROÖKONOMIK
// ════════════════════════════════════════════════════════════════

// ── 1. Wachstumstheorie ─────────────────────────────────────

const wachstum: EconTool[] = [
  t('Solow-Swan Model', 'Solow-Swan-Modell', 'SS', 'Makroökonomik', 'Growth Theory', 'Wachstumstheorie',
    'Steady state, Golden Rule', 'Steady State, Golden Rule',
    [
      { id: 's', label: 's (savings rate)', labelDe: 's (Sparquote)', type: 'number', default: 0.2, min: 0, max: 1, step: 0.01, required: true },
      { id: 'n', label: 'n (pop. growth)', labelDe: 'n (Bev.-Wachstum)', type: 'number', default: 0.01, min: 0, max: 0.1, step: 0.001, required: true },
      { id: 'delta', label: 'δ (depreciation)', labelDe: 'δ (Abschreibung)', type: 'number', default: 0.05, min: 0, max: 0.2, step: 0.01, required: true },
      { id: 'alpha', label: 'α (capital share)', labelDe: 'α (Kapitalanteil)', type: 'number', default: 0.33, min: 0, max: 1, step: 0.01, required: true },
      { id: 'A', label: 'A (technology)', labelDe: 'A (Technologie)', type: 'number', default: 1, min: 0.01, step: 0.1 },
    ]),
  t('Augmented Solow (MRW)', 'Erweitertes Solow (MRW)', 'MRW', 'Makroökonomik', 'Growth Theory', 'Wachstumstheorie',
    'With human capital', 'Mit Humankapital',
    [
      { id: 'sK', label: 's_K (phys. cap. rate)', labelDe: 's_K (Sachkapitalquote)', type: 'number', default: 0.15, min: 0, max: 1, step: 0.01, required: true },
      { id: 'sH', label: 's_H (human cap. rate)', labelDe: 's_H (Humankapitalquote)', type: 'number', default: 0.1, min: 0, max: 1, step: 0.01, required: true },
      { id: 'n', label: 'n (pop. growth)', labelDe: 'n (Bev.-Wachstum)', type: 'number', default: 0.01, step: 0.001, required: true },
      { id: 'delta', label: 'δ (depreciation)', labelDe: 'δ (Abschreibung)', type: 'number', default: 0.05, step: 0.01, required: true },
      { id: 'alpha', label: 'α (phys. capital share)', labelDe: 'α (Sachkapitalanteil)', type: 'number', default: 0.33, step: 0.01, required: true },
      { id: 'beta', label: 'β (human capital share)', labelDe: 'β (Humankapitalanteil)', type: 'number', default: 0.33, step: 0.01, required: true },
    ]),
  t('AK Model', 'AK-Modell', 'AK', 'Makroökonomik', 'Growth Theory', 'Wachstumstheorie',
    'Endogenous growth', 'Endogenes Wachstum',
    [
      { id: 'A', label: 'A (productivity)', labelDe: 'A (Produktivität)', type: 'number', default: 0.2, min: 0, step: 0.01, required: true },
      { id: 's', label: 's (savings rate)', labelDe: 's (Sparquote)', type: 'number', default: 0.25, min: 0, max: 1, step: 0.01, required: true },
      { id: 'delta', label: 'δ (depreciation)', labelDe: 'δ (Abschreibung)', type: 'number', default: 0.05, min: 0, step: 0.01, required: true },
    ]),
  t('Convergence Analysis', 'Konvergenzanalyse', 'CA', 'Makroökonomik', 'Growth Theory', 'Wachstumstheorie',
    'β-convergence, σ-convergence', 'β-Konvergenz, σ-Konvergenz',
    [
      { id: 'gdpVar', label: 'GDP per capita variable', labelDe: 'BIP-pro-Kopf-Variable', type: 'variable', required: true },
      { id: 'periodsVar', label: 'Time periods variable', labelDe: 'Zeitperioden-Variable', type: 'variable', required: true },
    ]),
  t('Total Factor Productivity', 'Totale Faktorproduktivität', 'TFP', 'Makroökonomik', 'Growth Theory', 'Wachstumstheorie',
    'Solow residual', 'Solow-Residual',
    [
      { id: 'outputVar', label: 'Output variable', labelDe: 'Output-Variable', type: 'variable', required: true },
      { id: 'capitalVar', label: 'Capital variable', labelDe: 'Kapital-Variable', type: 'variable', required: true },
      { id: 'laborVar', label: 'Labor variable', labelDe: 'Arbeit-Variable', type: 'variable', required: true },
      { id: 'alpha', label: 'α (capital share)', labelDe: 'α (Kapitalanteil)', type: 'number', default: 0.33, step: 0.01, required: true },
    ]),
];

// ── 2. Geld- & Zinstheorie ──────────────────────────────────

const geldtheorie: EconTool[] = [
  t('Money Multiplier', 'Geldmultiplikator', 'MM', 'Makroökonomik', 'Monetary Theory', 'Geld- & Zinstheorie',
    'm calculation', 'm-Berechnung',
    [
      { id: 'reserveRatio', label: 'Reserve ratio r', labelDe: 'Reservesatz r', type: 'number', default: 0.1, min: 0, max: 1, step: 0.01, required: true },
      { id: 'excessReserve', label: 'Excess reserve e', labelDe: 'Überschussreserve e', type: 'number', default: 0.02, min: 0, max: 1, step: 0.01 },
      { id: 'cashRatio', label: 'Cash ratio c', labelDe: 'Bargeldquote c', type: 'number', default: 0.05, min: 0, max: 1, step: 0.01 },
    ]),
  t('Quantity Theory', 'Quantitätstheorie', 'QT', 'Makroökonomik', 'Monetary Theory', 'Geld- & Zinstheorie',
    'Fisher equation MV = PY', 'Fisher-Gleichung MV = PY',
    [
      { id: 'solveFor', label: 'Solve for', labelDe: 'Lösen nach', type: 'select', options: [
        { value: 'M', label: 'M (money supply)' },
        { value: 'V', label: 'V (velocity)' },
        { value: 'P', label: 'P (price level)' },
        { value: 'Y', label: 'Y (real output)' },
      ], default: 'P', required: true },
      { id: 'M', label: 'M (money supply)', labelDe: 'M (Geldmenge)', type: 'number', default: 1000, min: 0 },
      { id: 'V', label: 'V (velocity)', labelDe: 'V (Umlaufgeschwindigkeit)', type: 'number', default: 5, min: 0 },
      { id: 'P', label: 'P (price level)', labelDe: 'P (Preisniveau)', type: 'number', default: 1, min: 0 },
      { id: 'Y', label: 'Y (real output)', labelDe: 'Y (reales BIP)', type: 'number', default: 5000, min: 0 },
    ]),
  t('Taylor Rule', 'Taylor-Regel', 'TR', 'Makroökonomik', 'Monetary Theory', 'Geld- & Zinstheorie',
    'Optimal policy rate', 'Optimaler Leitzins',
    [
      { id: 'rStar', label: 'r* (neutral rate)', labelDe: 'r* (neutraler Zins)', type: 'number', default: 2, step: 0.1, required: true },
      { id: 'pi', label: 'π (inflation)', labelDe: 'π (Inflation)', type: 'number', default: 3, step: 0.1, required: true },
      { id: 'piStar', label: 'π* (target)', labelDe: 'π* (Ziel)', type: 'number', default: 2, step: 0.1, required: true },
      { id: 'outputGap', label: 'y−y* (output gap)', labelDe: 'y−y* (Output-Gap)', type: 'number', default: -1, step: 0.1, required: true },
      { id: 'alphaPi', label: 'α_π (inflation weight)', labelDe: 'α_π (Inflationsgewicht)', type: 'number', default: 0.5, step: 0.1 },
      { id: 'alphaY', label: 'α_y (output weight)', labelDe: 'α_y (Outputgewicht)', type: 'number', default: 0.5, step: 0.1 },
    ]),
  t('IS-LM Model', 'IS-LM-Modell', 'IS', 'Makroökonomik', 'Monetary Theory', 'Geld- & Zinstheorie',
    'Equilibrium interest & output', 'GG-Zins & -Output',
    [
      { id: 'C0', label: 'C₀ (autonomous consumption)', labelDe: 'C₀ (autonomer Konsum)', type: 'number', default: 100, required: true },
      { id: 'c1', label: 'c₁ (MPC)', labelDe: 'c₁ (MPC)', type: 'number', default: 0.8, min: 0, max: 1, step: 0.01, required: true },
      { id: 'I0', label: 'I₀ (autonomous invest.)', labelDe: 'I₀ (autonome Invest.)', type: 'number', default: 200, required: true },
      { id: 'b', label: 'b (invest. sensitivity)', labelDe: 'b (Invest.-Sensitivität)', type: 'number', default: 50, required: true },
      { id: 'G', label: 'G (government)', labelDe: 'G (Staatsausgaben)', type: 'number', default: 150, required: true },
      { id: 'T', label: 'T (taxes)', labelDe: 'T (Steuern)', type: 'number', default: 100, required: true },
      { id: 'MP', label: 'M/P (real money)', labelDe: 'M/P (Realgeld)', type: 'number', default: 500, required: true },
      { id: 'k', label: 'k (money demand income)', labelDe: 'k (Geldnachfrage Einkommen)', type: 'number', default: 0.5, step: 0.01, required: true },
      { id: 'h', label: 'h (money demand interest)', labelDe: 'h (Geldnachfrage Zins)', type: 'number', default: 100, required: true },
    ]),
  t('Phillips Curve', 'Phillips-Kurve', 'PH', 'Makroökonomik', 'Monetary Theory', 'Geld- & Zinstheorie',
    'Inflation-unemployment tradeoff', 'Inflations-AL-Tradeoff',
    [
      { id: 'inflationVar', label: 'Inflation variable', labelDe: 'Inflationsvariable', type: 'variable', required: true },
      { id: 'unemploymentVar', label: 'Unemployment variable', labelDe: 'Arbeitslosenvariable', type: 'variable', required: true },
    ]),
  t('NAIRU Estimation', 'NAIRU-Schätzung', 'NA', 'Makroökonomik', 'Monetary Theory', 'Geld- & Zinstheorie',
    'Equilibrium unemployment', 'Gleichgewichts-AL',
    [
      { id: 'inflationVar', label: 'Inflation series', labelDe: 'Inflationsserie', type: 'variable', required: true },
      { id: 'unemploymentVar', label: 'Unemployment series', labelDe: 'Arbeitslosenserie', type: 'variable', required: true },
    ]),
  t("Okun's Law", 'Okuns Gesetz', 'OL', 'Makroökonomik', 'Monetary Theory', 'Geld- & Zinstheorie',
    'Output gap vs. unemployment gap', 'Output-Gap vs. AL-Gap',
    [
      { id: 'gdpGrowthVar', label: 'GDP growth variable', labelDe: 'BIP-Wachstums-Variable', type: 'variable', required: true },
      { id: 'unemploymentVar', label: 'ΔUnemployment variable', labelDe: 'ΔArbeitslosigkeits-Variable', type: 'variable', required: true },
    ]),
];

// ── 3. Fiskalpolitik ────────────────────────────────────────

const fiskalpolitik: EconTool[] = [
  t('Fiscal Multiplier', 'Fiskalmultiplikator', 'FM', 'Makroökonomik', 'Fiscal Policy', 'Fiskalpolitik',
    'Keynesian multiplier', 'Keynesianischer Multiplikator',
    [
      { id: 'mpc', label: 'MPC', labelDe: 'MPC', type: 'number', default: 0.8, min: 0, max: 1, step: 0.01, required: true },
      { id: 'taxRate', label: 'Tax rate t', labelDe: 'Steuersatz t', type: 'number', default: 0.25, min: 0, max: 1, step: 0.01 },
      { id: 'importProp', label: 'Import propensity m', labelDe: 'Importneigung m', type: 'number', default: 0.1, min: 0, max: 1, step: 0.01 },
    ]),
  t('Debt Dynamics (Domar)', 'Staatsverschuldungsdynamik (Domar)', 'DD', 'Makroökonomik', 'Fiscal Policy', 'Fiskalpolitik',
    'Debt sustainability', 'Schuldentragfähigkeit',
    [
      { id: 'd0', label: 'd₀ (initial debt ratio)', labelDe: 'd₀ (Anfangs-Schuldenquote)', type: 'number', default: 0.6, min: 0, max: 3, step: 0.01, required: true },
      { id: 'r', label: 'r (interest rate)', labelDe: 'r (Zinssatz)', type: 'number', default: 0.03, step: 0.001, required: true },
      { id: 'g', label: 'g (GDP growth)', labelDe: 'g (BIP-Wachstum)', type: 'number', default: 0.02, step: 0.001, required: true },
      { id: 'primaryBalance', label: 'Primary balance/GDP', labelDe: 'Primärsaldo/BIP', type: 'number', default: -0.02, step: 0.001, required: true },
      { id: 'horizon', label: 'Years', labelDe: 'Jahre', type: 'number', default: 20, min: 1, max: 100, step: 1 },
    ]),
  t('Laffer Curve', 'Laffer-Kurve', 'LF', 'Makroökonomik', 'Fiscal Policy', 'Fiskalpolitik',
    'Revenue-maximizing rate', 'Aufkommensmaximaler Satz',
    [
      { id: 'taxRate', label: 'Current tax rate', labelDe: 'Aktueller Steuersatz', type: 'number', default: 0.3, min: 0, max: 1, step: 0.01, required: true },
      { id: 'elasticity', label: 'Elasticity of taxable income', labelDe: 'Elastizität des steuerbaren Einkommens', type: 'number', default: 0.4, min: 0, step: 0.01, required: true },
    ]),
  t('Budget Multiplier', 'Budgetmultiplikator', 'BM', 'Makroökonomik', 'Fiscal Policy', 'Fiskalpolitik',
    'Haavelmo theorem', 'Haavelmo-Theorem',
    [
      { id: 'deltaG', label: 'ΔG', labelDe: 'ΔG', type: 'number', default: 10, required: true },
      { id: 'deltaT', label: 'ΔT', labelDe: 'ΔT', type: 'number', default: 10, required: true },
      { id: 'mpc', label: 'MPC', labelDe: 'MPC', type: 'number', default: 0.8, min: 0, max: 1, step: 0.01, required: true },
    ]),
];

// ── 4. Außenwirtschaft & Handel ─────────────────────────────

const aussenwirtschaft: EconTool[] = [
  t('Purchasing Power Parity', 'Kaufkraftparität (PPP)', 'PPP', 'Makroökonomik', 'Trade & Open Economy', 'Außenwirtschaft & Handel',
    'Absolute & relative PPP', 'Absolut & relativ',
    [
      { id: 'domesticPrice', label: 'Domestic price level', labelDe: 'Inlandspreisniveau', type: 'number', default: 100, required: true },
      { id: 'foreignPrice', label: 'Foreign price level', labelDe: 'Auslandspreisniveau', type: 'number', default: 80, required: true },
      { id: 'exchangeRate', label: 'Exchange rate (E)', labelDe: 'Wechselkurs (E)', type: 'number', default: 1.2, min: 0, step: 0.01, required: true },
    ]),
  t('Interest Rate Parity', 'Zinsparität', 'IRP', 'Makroökonomik', 'Trade & Open Economy', 'Außenwirtschaft & Handel',
    'CIP & UIP', 'CIP & UIP',
    [
      { id: 'domesticRate', label: 'Domestic interest rate', labelDe: 'Inlandszins', type: 'number', default: 0.03, step: 0.001, required: true },
      { id: 'foreignRate', label: 'Foreign interest rate', labelDe: 'Auslandszins', type: 'number', default: 0.01, step: 0.001, required: true },
      { id: 'spotRate', label: 'Spot rate', labelDe: 'Kassakurs', type: 'number', default: 1.10, min: 0, step: 0.01, required: true },
      { id: 'forwardRate', label: 'Forward rate', labelDe: 'Terminkurs', type: 'number', default: 1.12, min: 0, step: 0.01 },
    ]),
  t('Mundell-Fleming', 'Mundell-Fleming', 'MF', 'Makroökonomik', 'Trade & Open Economy', 'Außenwirtschaft & Handel',
    'Open economy IS-LM', 'Offene Volkswirtschaft',
    [
      { id: 'regime', label: 'Exchange rate regime', labelDe: 'Wechselkursregime', type: 'select', options: [
        { value: 'fixed', label: 'Fixed' },
        { value: 'flexible', label: 'Flexible' },
      ], default: 'flexible', required: true },
      { id: 'capitalMobility', label: 'Capital mobility', labelDe: 'Kapitalmobilität', type: 'select', options: [
        { value: 'perfect', label: 'Perfect' },
        { value: 'imperfect', label: 'Imperfect' },
        { value: 'none', label: 'None' },
      ], default: 'perfect' },
      { id: 'C0', label: 'C₀', labelDe: 'C₀', type: 'number', default: 100, required: true },
      { id: 'c1', label: 'MPC', labelDe: 'MPC', type: 'number', default: 0.8, step: 0.01, required: true },
      { id: 'I0', label: 'I₀', labelDe: 'I₀', type: 'number', default: 200, required: true },
      { id: 'G', label: 'G', labelDe: 'G', type: 'number', default: 150, required: true },
    ]),
  t('Terms of Trade', 'Terms of Trade', 'ToT', 'Makroökonomik', 'Trade & Open Economy', 'Außenwirtschaft & Handel',
    'ToT development', 'ToT-Entwicklung',
    [
      { id: 'exportPriceVar', label: 'Export price index', labelDe: 'Exportpreisindex', type: 'variable', required: true },
      { id: 'importPriceVar', label: 'Import price index', labelDe: 'Importpreisindex', type: 'variable', required: true },
    ]),
  t('Comparative Advantage', 'Komparativer Vorteil', 'KV', 'Makroökonomik', 'Trade & Open Economy', 'Außenwirtschaft & Handel',
    'Ricardo / Heckscher-Ohlin', 'Ricardo / Heckscher-Ohlin',
    [
      { id: 'model', label: 'Model', labelDe: 'Modell', type: 'select', options: [
        { value: 'ricardo', label: 'Ricardo' },
        { value: 'ho', label: 'Heckscher-Ohlin' },
      ], default: 'ricardo', required: true },
      { id: 'prodA1', label: 'Country A – Good 1', labelDe: 'Land A – Gut 1', type: 'number', default: 5, min: 0, required: true },
      { id: 'prodA2', label: 'Country A – Good 2', labelDe: 'Land A – Gut 2', type: 'number', default: 10, min: 0, required: true },
      { id: 'prodB1', label: 'Country B – Good 1', labelDe: 'Land B – Gut 1', type: 'number', default: 8, min: 0, required: true },
      { id: 'prodB2', label: 'Country B – Good 2', labelDe: 'Land B – Gut 2', type: 'number', default: 4, min: 0, required: true },
    ]),
  t('J-Curve', 'J-Kurve', 'JC', 'Makroökonomik', 'Trade & Open Economy', 'Außenwirtschaft & Handel',
    'Depreciation effect', 'Abwertungseffekt',
    [
      { id: 'exchangeVar', label: 'Exchange rate variable', labelDe: 'Wechselkursvariable', type: 'variable', required: true },
      { id: 'tradeBalanceVar', label: 'Trade balance variable', labelDe: 'Handelsbilanzvariable', type: 'variable', required: true },
    ]),
];

// ── 5. Konjunktur & Filter ──────────────────────────────────

const konjunktur: EconTool[] = [
  t('Hodrick-Prescott Filter', 'Hodrick-Prescott-Filter', 'HP', 'Makroökonomik', 'Business Cycles & Filters', 'Konjunktur & Filter',
    'Trend-cycle decomposition', 'Trend-Zyklus-Zerlegung',
    [
      { id: 'seriesVar', label: 'Time series variable', labelDe: 'Zeitreihen-Variable', type: 'variable', required: true },
      { id: 'lambda', label: 'λ (smoothing)', labelDe: 'λ (Glättung)', type: 'number', default: 1600, min: 1, step: 100, required: true, tooltip: '1600 for quarterly, 6.25 for annual, 129600 for monthly' },
    ]),
  t('Baxter-King Filter', 'Baxter-King-Filter', 'BK', 'Makroökonomik', 'Business Cycles & Filters', 'Konjunktur & Filter',
    'Bandpass filter', 'Bandpassfilter',
    [
      { id: 'seriesVar', label: 'Time series variable', labelDe: 'Zeitreihen-Variable', type: 'variable', required: true },
      { id: 'minPeriod', label: 'Min period', labelDe: 'Min. Periode', type: 'number', default: 6, min: 2, step: 1, required: true },
      { id: 'maxPeriod', label: 'Max period', labelDe: 'Max. Periode', type: 'number', default: 32, min: 3, step: 1, required: true },
      { id: 'truncation', label: 'Truncation K', labelDe: 'Trunkierung K', type: 'number', default: 12, min: 1, step: 1, required: true },
    ]),
  t('Output Gap', 'Output-Gap', 'OG', 'Makroökonomik', 'Business Cycles & Filters', 'Konjunktur & Filter',
    'Potential vs. actual GDP', 'Potenzielles vs. tatsächliches BIP',
    [
      { id: 'gdpVar', label: 'GDP variable', labelDe: 'BIP-Variable', type: 'variable', required: true },
      { id: 'method', label: 'Detrending method', labelDe: 'Trendbereinigungsmethode', type: 'select', options: [
        { value: 'hp', label: 'Hodrick-Prescott' },
        { value: 'linear', label: 'Linear trend' },
        { value: 'quadratic', label: 'Quadratic trend' },
      ], default: 'hp', required: true },
      { id: 'lambda', label: 'λ (HP only)', labelDe: 'λ (nur HP)', type: 'number', default: 1600, min: 1 },
    ]),
];

// ════════════════════════════════════════════════════════════════
// III.  FINANZÖKONOMIK & PORTFOLIOTHEORIE
// ════════════════════════════════════════════════════════════════

// ── 1. Portfoliooptimierung ─────────────────────────────────

const portfolio: EconTool[] = [
  t('Markowitz (Mean-Variance)', 'Markowitz (Mean-Variance)', 'MV', 'Finanzökonomik', 'Portfolio Optimization', 'Portfoliooptimierung',
    'Efficient frontier via mean-variance optimization — finds optimal risk–return portfolios from asset return series using the covariance matrix',
    'Effizienzgrenze via Mean-Variance-Optimierung — findet optimale Risiko-Rendite-Portfolios aus Renditereihen mittels Kovarianzmatrix',
    [
      { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
      { id: 'method', label: 'Optimization method', labelDe: 'Optimierungsmethode', type: 'select', default: 'analytical', options: [
        { value: 'analytical', label: 'Analytical (Fast)', labelDe: 'Analytisch (Schnell)' },
        { value: 'gradient', label: 'Gradient Descent (Moderate)', labelDe: 'Gradientenabstieg (Moderat)' },
        { value: 'montecarlo', label: 'Smart Monte Carlo (Thorough)', labelDe: 'Smart Monte Carlo (Gründlich)' },
        { value: 'ratiosmart', label: 'Score-Based + Gradient (Smart)', labelDe: 'Score-basiert + Gradient (Smart)' },
        { value: 'bruteforce', label: 'Brute Force (Grid Search)', labelDe: 'Brute Force (Rasterdurchsuchung)' },
        { value: 'smartbruteforce', label: 'Smart Brute Force (Adaptive)', labelDe: 'Smart Brute Force (Adaptiv)' },
      ] },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001 },
      { id: 'minWeight', label: 'Min weight', labelDe: 'Min. Gewicht', type: 'number', default: 0, min: -1, max: 1, step: 0.01 },
      { id: 'maxWeight', label: 'Max weight', labelDe: 'Max. Gewicht', type: 'number', default: 1, min: 0, max: 1, step: 0.01 },
      { id: 'stepSize', label: 'Step size (brute force)', labelDe: 'Schrittweite (Brute Force)', type: 'number', default: 0.1, min: 0.01, max: 0.5, step: 0.01, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Weight step size for brute force grid search (e.g. 0.1 = 10%)', tooltipDe: 'Gewichtsschrittweite für Brute Force (z.B. 0.1 = 10%)' },
      { id: 'maxCombinations', label: 'Max combinations', labelDe: 'Max. Kombinationen', type: 'number', default: 2000000, min: 100000, max: 50000000, step: 100000, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Maximum number of weight combinations to evaluate', tooltipDe: 'Maximale Anzahl auszuwertender Gewichtskombinationen' },
      { id: 'smartIntervention', label: 'Intervention strength (smart BF)', labelDe: 'Eingriffsstärke (Smart BF)', type: 'number', default: 5, min: 1, max: 10, step: 1, group: 'Brute Force', groupDe: 'Brute Force', tooltip: '1=wide search, 10=aggressive refinement', tooltipDe: '1=breite Suche, 10=aggressive Verfeinerung' },
    ]),
  t('Minimum Variance Portfolio', 'Minimum-Varianz-Portfolio', 'MVP', 'Finanzökonomik', 'Portfolio Optimization', 'Portfoliooptimierung',
    'Finds the portfolio with the lowest possible volatility by minimizing portfolio variance across all weight combinations',
    'Findet das Portfolio mit der geringsten Schwankung durch Minimierung der Portfoliovarianz über alle Gewichtskombinationen',
    [
      { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
      { id: 'method', label: 'Optimization method', labelDe: 'Optimierungsmethode', type: 'select', default: 'analytical', options: [
        { value: 'analytical', label: 'Analytical (Fast)', labelDe: 'Analytisch (Schnell)' },
        { value: 'gradient', label: 'Gradient Descent (Moderate)', labelDe: 'Gradientenabstieg (Moderat)' },
        { value: 'montecarlo', label: 'Smart Monte Carlo (Thorough)', labelDe: 'Smart Monte Carlo (Gründlich)' },
        { value: 'ratiosmart', label: 'Score-Based + Gradient (Smart)', labelDe: 'Score-basiert + Gradient (Smart)' },
        { value: 'bruteforce', label: 'Brute Force (Grid Search)', labelDe: 'Brute Force (Rasterdurchsuchung)' },
        { value: 'smartbruteforce', label: 'Smart Brute Force (Adaptive)', labelDe: 'Smart Brute Force (Adaptiv)' },
      ] },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001 },
      { id: 'minWeight', label: 'Min weight', labelDe: 'Min. Gewicht', type: 'number', default: 0, min: -1, max: 1, step: 0.01 },
      { id: 'maxWeight', label: 'Max weight', labelDe: 'Max. Gewicht', type: 'number', default: 1, min: 0, max: 1, step: 0.01 },
      { id: 'stepSize', label: 'Step size (brute force)', labelDe: 'Schrittweite (Brute Force)', type: 'number', default: 0.1, min: 0.01, max: 0.5, step: 0.01, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Weight step size for brute force grid search (e.g. 0.1 = 10%)', tooltipDe: 'Gewichtsschrittweite für Brute Force (z.B. 0.1 = 10%)' },
      { id: 'maxCombinations', label: 'Max combinations', labelDe: 'Max. Kombinationen', type: 'number', default: 2000000, min: 100000, max: 50000000, step: 100000, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Maximum number of weight combinations to evaluate', tooltipDe: 'Maximale Anzahl auszuwertender Gewichtskombinationen' },
      { id: 'smartIntervention', label: 'Intervention strength (smart BF)', labelDe: 'Eingriffsstärke (Smart BF)', type: 'number', default: 5, min: 1, max: 10, step: 1, group: 'Brute Force', groupDe: 'Brute Force', tooltip: '1=wide search, 10=aggressive refinement', tooltipDe: '1=breite Suche, 10=aggressive Verfeinerung' },
    ]),
  t('Tangency Portfolio', 'Tangentialportfolio', 'TP', 'Finanzökonomik', 'Portfolio Optimization', 'Portfoliooptimierung',
    'Maximum-Sharpe-Ratio portfolio — the tangent point of the capital market line on the efficient frontier, highest risk-adjusted return',
    'Maximum-Sharpe-Ratio-Portfolio — der Tangentialpunkt der Kapitalmarktlinie auf der Effizienzgrenze, höchste risikoadjustierte Rendite',
    [
      { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
      { id: 'method', label: 'Optimization method', labelDe: 'Optimierungsmethode', type: 'select', default: 'analytical', options: [
        { value: 'analytical', label: 'Analytical (Fast)', labelDe: 'Analytisch (Schnell)' },
        { value: 'gradient', label: 'Gradient Descent (Moderate)', labelDe: 'Gradientenabstieg (Moderat)' },
        { value: 'montecarlo', label: 'Smart Monte Carlo (Thorough)', labelDe: 'Smart Monte Carlo (Gründlich)' },
        { value: 'ratiosmart', label: 'Score-Based + Gradient (Smart)', labelDe: 'Score-basiert + Gradient (Smart)' },
        { value: 'bruteforce', label: 'Brute Force (Grid Search)', labelDe: 'Brute Force (Rasterdurchsuchung)' },
        { value: 'smartbruteforce', label: 'Smart Brute Force (Adaptive)', labelDe: 'Smart Brute Force (Adaptiv)' },
      ] },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001, required: true },
      { id: 'minWeight', label: 'Min weight', labelDe: 'Min. Gewicht', type: 'number', default: 0, min: -1, max: 1, step: 0.01 },
      { id: 'maxWeight', label: 'Max weight', labelDe: 'Max. Gewicht', type: 'number', default: 1, min: 0, max: 1, step: 0.01 },
      { id: 'stepSize', label: 'Step size (brute force)', labelDe: 'Schrittweite (Brute Force)', type: 'number', default: 0.1, min: 0.01, max: 0.5, step: 0.01, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Weight step size for brute force grid search (e.g. 0.1 = 10%)', tooltipDe: 'Gewichtsschrittweite für Brute Force (z.B. 0.1 = 10%)' },
      { id: 'maxCombinations', label: 'Max combinations', labelDe: 'Max. Kombinationen', type: 'number', default: 2000000, min: 100000, max: 50000000, step: 100000, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Maximum number of weight combinations to evaluate', tooltipDe: 'Maximale Anzahl auszuwertender Gewichtskombinationen' },
      { id: 'smartIntervention', label: 'Intervention strength (smart BF)', labelDe: 'Eingriffsstärke (Smart BF)', type: 'number', default: 5, min: 1, max: 10, step: 1, group: 'Brute Force', groupDe: 'Brute Force', tooltip: '1=wide search, 10=aggressive refinement', tooltipDe: '1=breite Suche, 10=aggressive Verfeinerung' },
    ]),
  t('Black-Litterman', 'Black-Litterman', 'BL', 'Finanzökonomik', 'Portfolio Optimization', 'Portfoliooptimierung',
    'Bayesian portfolio optimization combining market equilibrium returns with subjective investor views via uncertainty parameter τ',
    'Bayessche Portfoliooptimierung, die Marktgleichgewichtsrenditen mit subjektiven Investoreneinschätzungen über Unsicherheitsparameter τ kombiniert',
    [
      { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001 },
      { id: 'tau', label: 'τ (uncertainty)', labelDe: 'τ (Unsicherheit)', type: 'number', default: 0.05, min: 0.001, max: 1, step: 0.01, required: true },
    ]),
  t('Risk Parity', 'Risk Parity', 'RPa', 'Finanzökonomik', 'Portfolio Optimization', 'Portfoliooptimierung',
    'Allocates weights so each asset contributes equally to total portfolio risk — robust diversification without return forecasts',
    'Gewichtet Assets so, dass jedes den gleichen Beitrag zum Gesamtrisiko leistet — robuste Diversifikation ohne Renditeprognosen',
    [
      { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
    ]),
];

// ── 2. Asset Pricing ────────────────────────────────────────

const assetPricing: EconTool[] = [
  t('CAPM', 'CAPM', 'β', 'Finanzökonomik', 'Asset Pricing', 'Asset Pricing',
    'Capital Asset Pricing Model — expected return = risk-free rate + β × market risk premium. Estimates systematic risk exposure',
    'Capital Asset Pricing Model — Erwartungsrendite = risikofreier Zins + β × Marktrisikoprämie. Schätzt die systematische Risikoexposition',
    [
      { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
      { id: 'marketVar', label: 'Market returns', labelDe: 'Marktrendite', type: 'variable', required: true },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001, required: true },
    ]),
  t('Fama-French 3-Factor', 'Fama-French 3-Faktor', 'FF3', 'Finanzökonomik', 'Asset Pricing', 'Asset Pricing',
    'Extends CAPM by Size (SMB) and Value (HML) factors — estimates α, β, size- and value-loading of an asset',
    'Erweitert CAPM um Größe (SMB) und Value (HML) — schätzt α, β, Size- und Value-Loading eines Assets',
    [
      { id: 'assetVar', label: 'Asset returns', labelDe: 'Asset-Renditen', type: 'variable', required: true },
      { id: 'marketVar', label: 'Market excess return', labelDe: 'Marktüberschussrendite', type: 'variable', required: true },
      { id: 'smbVar', label: 'SMB variable', labelDe: 'SMB-Variable', type: 'variable', required: true },
      { id: 'hmlVar', label: 'HML variable', labelDe: 'HML-Variable', type: 'variable', required: true },
    ]),
  t('Fama-French 5-Factor', 'Fama-French 5-Faktor', 'FF5', 'Finanzökonomik', 'Asset Pricing', 'Asset Pricing',
    'Adds Profitability (RMW) and Investment (CMA) factors to FF3 for a comprehensive 5-factor risk decomposition',
    'Ergänzt FF3 um Profitabilität (RMW) und Investition (CMA) für eine umfassende 5-Faktor-Risikodekomposition',
    [
      { id: 'assetVar', label: 'Asset returns', labelDe: 'Asset-Renditen', type: 'variable', required: true },
      { id: 'marketVar', label: 'Market excess return', labelDe: 'Marktüberschussrendite', type: 'variable', required: true },
      { id: 'smbVar', label: 'SMB', labelDe: 'SMB', type: 'variable', required: true },
      { id: 'hmlVar', label: 'HML', labelDe: 'HML', type: 'variable', required: true },
      { id: 'rmwVar', label: 'RMW', labelDe: 'RMW', type: 'variable', required: true },
      { id: 'cmaVar', label: 'CMA', labelDe: 'CMA', type: 'variable', required: true },
    ]),
  t('APT', 'APT', 'APT', 'Finanzökonomik', 'Asset Pricing', 'Asset Pricing',
    'Arbitrage Pricing Theory — flexible multi-factor model that regresses asset returns on user-chosen macroeconomic factors',
    'Arbitrage Pricing Theory — flexibles Multi-Faktor-Modell, das Renditen auf frei wählbare makroökonomische Faktoren regressiert',
    [
      { id: 'assetVar', label: 'Asset returns', labelDe: 'Asset-Renditen', type: 'variable', required: true },
      { id: 'factorVars', label: 'Factor variables', labelDe: 'Faktorvariablen', type: 'multiVariable', required: true },
    ]),
  t("Jensen's Alpha", "Jensen's Alpha", 'αJ', 'Finanzökonomik', 'Asset Pricing', 'Asset Pricing',
    'Measures abnormal return beyond CAPM prediction — positive α indicates outperformance vs. systematic risk',
    'Misst die abnormale Rendite über die CAPM-Prognose hinaus — positives α zeigt Outperformance vs. systematisches Risiko',
    [
      { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
      { id: 'marketVar', label: 'Market returns', labelDe: 'Marktrendite', type: 'variable', required: true },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001, required: true },
    ]),
  t('Treynor Ratio', 'Treynor-Ratio', 'TRr', 'Finanzökonomik', 'Asset Pricing', 'Asset Pricing',
    'Return per unit of systematic risk (β) — useful for comparing assets within a well-diversified portfolio',
    'Rendite pro Einheit systematisches Risiko (β) — geeignet zum Vergleich von Assets in einem gut diversifizierten Portfolio',
    [
      { id: 'assetVar', label: 'Asset returns', labelDe: 'Asset-Renditen', type: 'variable', required: true },
      { id: 'marketVar', label: 'Market returns', labelDe: 'Marktrendite', type: 'variable', required: true },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001, required: true },
    ]),
  t('Information Ratio', 'Information Ratio', 'IR', 'Finanzökonomik', 'Asset Pricing', 'Asset Pricing',
    'Active return (α) divided by tracking error — measures consistency of benchmark-relative outperformance',
    'Aktive Rendite (α) geteilt durch Tracking Error — misst die Konsistenz der benchmarkrelativen Outperformance',
    [
      { id: 'portfolioVar', label: 'Portfolio returns', labelDe: 'Portfoliorendite', type: 'variable', required: true },
      { id: 'benchmarkVar', label: 'Benchmark returns', labelDe: 'Benchmarkrendite', type: 'variable', required: true },
    ]),
];

// ── 3. Risikomanagement ─────────────────────────────────────

const risikomanagement: EconTool[] = [
  t('Value at Risk (VaR)', 'Value at Risk (VaR)', 'VaR', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Maximum expected loss at a given confidence level and time horizon — key regulatory risk measure (Basel III)',
    'Maximaler erwarteter Verlust bei gegebenem Konfidenzniveau und Zeithorizont — zentrale regulatorische Risikokennzahl (Basel III)',
    [
      { id: 'returnVar', label: 'Return variable', labelDe: 'Renditevariable', type: 'variable', required: true },
      { id: 'confidence', label: 'Confidence level', labelDe: 'Konfidenzniveau', type: 'select', options: [
        { value: '0.90', label: '90%' },
        { value: '0.95', label: '95%' },
        { value: '0.99', label: '99%' },
      ], default: '0.95', required: true },
      { id: 'method', label: 'Method', labelDe: 'Methode', type: 'select', options: [
        { value: 'historical', label: 'Historical' },
        { value: 'parametric', label: 'Parametric (Normal)' },
        { value: 'montecarlo', label: 'Monte Carlo' },
      ], default: 'historical', required: true },
      { id: 'horizon', label: 'Horizon (days)', labelDe: 'Horizont (Tage)', type: 'number', default: 1, min: 1, step: 1 },
    ]),
  t('Conditional VaR (CVaR)', 'Conditional VaR (CVaR)', 'CVaR', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Average loss beyond VaR threshold (Expected Shortfall) — captures tail risk better than VaR, coherent risk measure',
    'Durchschnittlicher Verlust jenseits der VaR-Schwelle (Expected Shortfall) — erfasst Tail-Risiko besser als VaR, kohärentes Risikomaß',
    [
      { id: 'returnVar', label: 'Return variable', labelDe: 'Renditevariable', type: 'variable', required: true },
      { id: 'confidence', label: 'Confidence level', labelDe: 'Konfidenzniveau', type: 'select', options: [
        { value: '0.90', label: '90%' },
        { value: '0.95', label: '95%' },
        { value: '0.99', label: '99%' },
      ], default: '0.95', required: true },
    ]),
  t('Sharpe Ratio', 'Sharpe Ratio', 'SR', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Excess return per unit of total risk (σ) — the standard measure for risk-adjusted portfolio performance',
    'Überschussrendite pro Einheit Gesamtrisiko (σ) — das Standardmaß für risikoadjustierte Portfolioperformance',
    [
      { id: 'returnVar', label: 'Return variable', labelDe: 'Renditevariable', type: 'variable', required: true },
      { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001, required: true },
    ]),
  t('Sortino Ratio', 'Sortino Ratio', 'SO', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Like Sharpe but only penalizes downside volatility below MAR — better for asymmetric return distributions',
    'Wie Sharpe, aber bestraft nur Downside-Volatilität unter der Mindestrendite (MAR) — besser bei asymmetrischen Verteilungen',
    [
      { id: 'returnVar', label: 'Return variable', labelDe: 'Renditevariable', type: 'variable', required: true },
      { id: 'mar', label: 'MAR (min. acceptable)', labelDe: 'MAR (Mindestrendite)', type: 'number', default: 0, step: 0.001, required: true },
    ]),
  t('Maximum Drawdown', 'Maximum Drawdown', 'MDD', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Largest peak-to-trough decline in a price/return series — measures worst-case drawdown risk for investors',
    'Größter Rückgang vom Hoch zum Tief in einer Preis-/Renditezeitreihe — misst das Worst-Case-Drawdown-Risiko',
    [
      { id: 'priceVar', label: 'Price/Return variable', labelDe: 'Preis-/Renditevariable', type: 'variable', required: true },
    ]),
  t('Beta Estimation', 'Beta-Schätzung', 'βE', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Slope of asset vs. market returns regression — β > 1 means amplified market moves, < 1 means dampened',
    'Steigung der Regression Asset- vs. Marktrendite — β > 1 = verstärkte Marktbewegungen, < 1 = gedämpfte',
    [
      { id: 'assetVar', label: 'Asset returns', labelDe: 'Asset-Renditen', type: 'variable', required: true },
      { id: 'marketVar', label: 'Market returns', labelDe: 'Markt-Renditen', type: 'variable', required: true },
    ]),
  t('Tracking Error', 'Tracking Error', 'TE', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Standard deviation of the return difference between portfolio and benchmark — measures active risk',
    'Standardabweichung der Renditedifferenz zwischen Portfolio und Benchmark — misst das aktive Risiko',
    [
      { id: 'portfolioVar', label: 'Portfolio returns', labelDe: 'Portfolio-Renditen', type: 'variable', required: true },
      { id: 'benchmarkVar', label: 'Benchmark returns', labelDe: 'Benchmark-Renditen', type: 'variable', required: true },
    ]),
  t('Calmar Ratio', 'Calmar Ratio', 'CR', 'Finanzökonomik', 'Risk Management', 'Risikomanagement',
    'Annualized return divided by maximum drawdown — combines growth and drawdown risk into one ratio',
    'Annualisierte Rendite geteilt durch Maximum Drawdown — kombiniert Wachstum und Drawdown-Risiko in einer Kennzahl',
    [
      { id: 'returnVar', label: 'Return variable', labelDe: 'Renditevariable', type: 'variable', required: true },
    ]),
];

// ── 4. Anleihen & Zinsstruktur ──────────────────────────────

const anleihen: EconTool[] = [
  t('Bond Valuation', 'Anleihebewertung', 'BV', 'Finanzökonomik', 'Bonds & Yield Curve', 'Anleihen & Zinsstruktur',
    'Discounts all coupon payments and face value to present — determines fair bond price given yield',
    'Diskontiert alle Kuponzahlungen und den Nennwert auf den heutigen Barwert — ermittelt den fairen Anleihekurs bei gegebener Rendite',
    [
      { id: 'faceValue', label: 'Face value', labelDe: 'Nennwert', type: 'number', default: 1000, min: 0, required: true },
      { id: 'couponRate', label: 'Coupon rate', labelDe: 'Kuponsatz', type: 'number', default: 0.05, min: 0, max: 1, step: 0.001, required: true },
      { id: 'ytm', label: 'YTM', labelDe: 'YTM', type: 'number', default: 0.04, step: 0.001, required: true },
      { id: 'maturity', label: 'Maturity (years)', labelDe: 'Laufzeit (Jahre)', type: 'number', default: 10, min: 0.25, step: 0.25, required: true },
      { id: 'frequency', label: 'Coupon frequency', labelDe: 'Kupon-Frequenz', type: 'select', options: [
        { value: '1', label: 'Annual' },
        { value: '2', label: 'Semi-annual' },
        { value: '4', label: 'Quarterly' },
      ], default: '2', required: true },
    ]),
  t('Yield to Maturity', 'Yield to Maturity', 'YTM', 'Finanzökonomik', 'Bonds & Yield Curve', 'Anleihen & Zinsstruktur',
    'Iteratively solves for the discount rate that equates bond price with present value of all future cashflows',
    'Löst iterativ nach dem Diskontierungssatz, der den Anleihekurs mit dem Barwert aller zukünftigen Cashflows gleichsetzt',
    [
      { id: 'price', label: 'Market price', labelDe: 'Marktpreis', type: 'number', default: 950, min: 0, required: true },
      { id: 'faceValue', label: 'Face value', labelDe: 'Nennwert', type: 'number', default: 1000, min: 0, required: true },
      { id: 'couponRate', label: 'Coupon rate', labelDe: 'Kuponsatz', type: 'number', default: 0.05, min: 0, step: 0.001, required: true },
      { id: 'maturity', label: 'Maturity (years)', labelDe: 'Laufzeit (Jahre)', type: 'number', default: 10, min: 0.25, step: 0.25, required: true },
      { id: 'frequency', label: 'Coupon frequency', labelDe: 'Kupon-Frequenz', type: 'select', options: [
        { value: '1', label: 'Annual' },
        { value: '2', label: 'Semi-annual' },
      ], default: '2' },
    ]),
  t('Duration (Macaulay & Modified)', 'Duration (Macaulay & Modified)', 'DUR', 'Finanzökonomik', 'Bonds & Yield Curve', 'Anleihen & Zinsstruktur',
    'Macaulay: weighted average time to cashflows. Modified: price sensitivity per 1% yield change (%ΔP ≈ −D·Δy)',
    'Macaulay: gewichtete durchschn. Zahlungsdauer. Modified: Preissensitivität pro 1% Renditeänderung (%ΔP ≈ −D·Δy)',
    [
      { id: 'faceValue', label: 'Face value', labelDe: 'Nennwert', type: 'number', default: 1000, required: true },
      { id: 'couponRate', label: 'Coupon rate', labelDe: 'Kuponsatz', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'ytm', label: 'YTM', labelDe: 'YTM', type: 'number', default: 0.04, step: 0.001, required: true },
      { id: 'maturity', label: 'Maturity (years)', labelDe: 'Laufzeit (Jahre)', type: 'number', default: 10, step: 0.25, required: true },
      { id: 'frequency', label: 'Frequency', labelDe: 'Frequenz', type: 'select', options: [
        { value: '1', label: 'Annual' }, { value: '2', label: 'Semi-annual' }
      ], default: '2' },
    ]),
  t('Convexity', 'Konvexität', 'CVX', 'Finanzökonomik', 'Bonds & Yield Curve', 'Anleihen & Zinsstruktur',
    'Second-order price sensitivity to yield changes — improves duration approximation for large interest rate moves',
    'Preissensitivität zweiter Ordnung gegenüber Renditeänderungen — verbessert die Duration-Approximation bei großen Zinsänderungen',
    [
      { id: 'faceValue', label: 'Face value', labelDe: 'Nennwert', type: 'number', default: 1000, required: true },
      { id: 'couponRate', label: 'Coupon rate', labelDe: 'Kuponsatz', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'ytm', label: 'YTM', labelDe: 'YTM', type: 'number', default: 0.04, step: 0.001, required: true },
      { id: 'maturity', label: 'Maturity', labelDe: 'Laufzeit', type: 'number', default: 10, step: 0.25, required: true },
    ]),
  t('Nelson-Siegel Curve', 'Nelson-Siegel-Kurve', 'NS', 'Finanzökonomik', 'Bonds & Yield Curve', 'Anleihen & Zinsstruktur',
    'Parametric 3-factor model (β₀, β₁, β₂, λ) fitting the term structure of interest rates',
    'Parametrisches 3-Faktor-Modell (β₀, β₁, β₂, λ) zur Modellierung der Zinsstrukturkurve',
    [
      { id: 'beta0', label: 'β₀ (long-term)', labelDe: 'β₀ (langfristig)', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'beta1', label: 'β₁ (short-term)', labelDe: 'β₁ (kurzfristig)', type: 'number', default: -0.02, step: 0.001, required: true },
      { id: 'beta2', label: 'β₂ (medium-term)', labelDe: 'β₂ (mittelfristig)', type: 'number', default: 0.01, step: 0.001, required: true },
      { id: 'lambda', label: 'λ (decay)', labelDe: 'λ (Abklingrate)', type: 'number', default: 1.5, min: 0.01, step: 0.1, required: true },
      { id: 'maxMaturity', label: 'Max maturity (years)', labelDe: 'Max. Laufzeit (Jahre)', type: 'number', default: 30, min: 1, step: 1 },
    ]),
  t('Svensson Curve', 'Svensson-Kurve', 'SV', 'Finanzökonomik', 'Bonds & Yield Curve', 'Anleihen & Zinsstruktur',
    'Extended Nelson-Siegel with extra hump term (β₃, λ₂) — more flexible yield curve fitting for complex term structures',
    'Erweitertes Nelson-Siegel mit zusätzlichem Hump-Term (β₃, λ₂) — flexiblere Zinsstrukturkurve für komplexe Laufzeitstrukturen',
    [
      { id: 'beta0', label: 'β₀', labelDe: 'β₀', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'beta1', label: 'β₁', labelDe: 'β₁', type: 'number', default: -0.02, step: 0.001, required: true },
      { id: 'beta2', label: 'β₂', labelDe: 'β₂', type: 'number', default: 0.01, step: 0.001, required: true },
      { id: 'beta3', label: 'β₃', labelDe: 'β₃', type: 'number', default: 0.005, step: 0.001, required: true },
      { id: 'lambda1', label: 'λ₁', labelDe: 'λ₁', type: 'number', default: 1.5, step: 0.1, required: true },
      { id: 'lambda2', label: 'λ₂', labelDe: 'λ₂', type: 'number', default: 5.0, step: 0.1, required: true },
    ]),
  t('Forward Rate Curve', 'Forward-Rate-Kurve', 'FRC', 'Finanzökonomik', 'Bonds & Yield Curve', 'Anleihen & Zinsstruktur',
    'Derives implied forward rates from the spot rate curve — reveals market expectations for future interest rates',
    'Leitet implizierte Terminzinsen aus der Spot-Rate-Kurve ab — zeigt Markterwartungen für zukünftige Zinssätze',
    [
      { id: 'spotRateVar', label: 'Spot rate data', labelDe: 'Spot-Rate-Daten', type: 'variable', required: true },
      { id: 'maturityVar', label: 'Maturity data', labelDe: 'Laufzeitdaten', type: 'variable', required: true },
    ]),
];

// ── 5. Derivate & Optionen ──────────────────────────────────

const derivate: EconTool[] = [
  t('Black-Scholes', 'Black-Scholes', 'BS', 'Finanzökonomik', 'Derivatives & Options', 'Derivate & Optionen',
    'Closed-form European option pricing via risk-neutral valuation — computes Call/Put price and exercise probability',
    'Geschlossene europäische Optionspreisformel via risikoneutrale Bewertung — berechnet Call/Put-Preis und Ausübungswahrscheinlichkeit',
    [
      { id: 'S', label: 'Spot price S', labelDe: 'Kassakurs S', type: 'number', default: 100, min: 0, required: true },
      { id: 'K', label: 'Strike price K', labelDe: 'Ausübungspreis K', type: 'number', default: 100, min: 0, required: true },
      { id: 'T', label: 'Time to maturity T (years)', labelDe: 'Restlaufzeit T (Jahre)', type: 'number', default: 1, min: 0.01, step: 0.01, required: true },
      { id: 'r', label: 'Risk-free rate r', labelDe: 'Risikofreier Zins r', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'sigma', label: 'Volatility σ', labelDe: 'Volatilität σ', type: 'number', default: 0.2, min: 0.01, step: 0.01, required: true },
      { id: 'optionType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'call', label: 'Call' },
        { value: 'put', label: 'Put' },
      ], default: 'call', required: true },
    ]),
  t('Greeks', 'Greeks', 'Δ', 'Finanzökonomik', 'Derivatives & Options', 'Derivate & Optionen',
    'Option sensitivity measures: Δ (price), Γ (delta change), Θ (time decay), ν (volatility), ρ (interest rate)',
    'Options-Sensitivitätskennzahlen: Δ (Preis), Γ (Delta-Änderung), Θ (Zeitverfall), ν (Volatilität), ρ (Zinssatz)',
    [
      { id: 'S', label: 'Spot S', labelDe: 'Kurs S', type: 'number', default: 100, min: 0, required: true },
      { id: 'K', label: 'Strike K', labelDe: 'Strike K', type: 'number', default: 100, min: 0, required: true },
      { id: 'T', label: 'T (years)', labelDe: 'T (Jahre)', type: 'number', default: 1, min: 0.01, step: 0.01, required: true },
      { id: 'r', label: 'r', labelDe: 'r', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'sigma', label: 'σ', labelDe: 'σ', type: 'number', default: 0.2, min: 0.01, step: 0.01, required: true },
      { id: 'optionType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'call', label: 'Call' }, { value: 'put', label: 'Put' },
      ], default: 'call', required: true },
    ]),
  t('Put-Call Parity', 'Put-Call-Parität', 'PCP', 'Finanzökonomik', 'Derivatives & Options', 'Derivate & Optionen',
    'Equilibrium C − P = S − K·e^(−rT) — verify arbitrage-free pricing or solve for a missing value',
    'Gleichgewicht C − P = S − K·e^(−rT) — prüft arbitragefreie Preise oder löst nach fehlendem Wert',
    [
      { id: 'solveFor', label: 'Solve for', labelDe: 'Lösen nach', type: 'select', options: [
        { value: 'C', label: 'Call price C' },
        { value: 'P', label: 'Put price P' },
        { value: 'S', label: 'Spot S' },
      ], default: 'C', required: true },
      { id: 'C', label: 'Call price', labelDe: 'Call-Preis', type: 'number', default: 10, min: 0 },
      { id: 'P', label: 'Put price', labelDe: 'Put-Preis', type: 'number', default: 5, min: 0 },
      { id: 'S', label: 'Spot S', labelDe: 'Kurs S', type: 'number', default: 100, min: 0 },
      { id: 'K', label: 'Strike K', labelDe: 'Strike K', type: 'number', default: 100, min: 0 },
      { id: 'r', label: 'r', labelDe: 'r', type: 'number', default: 0.05, step: 0.001 },
      { id: 'T', label: 'T (years)', labelDe: 'T (Jahre)', type: 'number', default: 1, min: 0.01, step: 0.01 },
    ]),
  t('Binomial Tree', 'Binomialbaum', 'BT', 'Finanzökonomik', 'Derivatives & Options', 'Derivate & Optionen',
    'Cox-Ross-Rubinstein lattice model — prices American & European options with step-by-step backward induction',
    'Cox-Ross-Rubinstein-Gittermodell — bewertet amerikanische & europäische Optionen mit schrittweiser Rückwärtsinduktion',
    [
      { id: 'S', label: 'Spot S', labelDe: 'Kurs S', type: 'number', default: 100, min: 0, required: true },
      { id: 'K', label: 'Strike K', labelDe: 'Strike K', type: 'number', default: 100, min: 0, required: true },
      { id: 'T', label: 'T (years)', labelDe: 'T (Jahre)', type: 'number', default: 1, min: 0.01, step: 0.01, required: true },
      { id: 'r', label: 'r', labelDe: 'r', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'sigma', label: 'σ', labelDe: 'σ', type: 'number', default: 0.2, min: 0.01, step: 0.01, required: true },
      { id: 'steps', label: 'N steps', labelDe: 'N Schritte', type: 'number', default: 50, min: 1, max: 500, step: 1, required: true },
      { id: 'style', label: 'Style', labelDe: 'Stil', type: 'select', options: [
        { value: 'european', label: 'European' },
        { value: 'american', label: 'American' },
      ], default: 'european', required: true },
      { id: 'optionType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'call', label: 'Call' }, { value: 'put', label: 'Put' },
      ], default: 'call', required: true },
    ]),
  t('Implied Volatility', 'Implizite Volatilität', 'IV', 'Finanzökonomik', 'Derivatives & Options', 'Derivate & Optionen',
    'σ from market price', 'σ aus Preis rücklösen',
    [
      { id: 'marketPrice', label: 'Market price', labelDe: 'Marktpreis', type: 'number', default: 10, min: 0, required: true },
      { id: 'S', label: 'Spot S', labelDe: 'Kurs S', type: 'number', default: 100, min: 0, required: true },
      { id: 'K', label: 'Strike K', labelDe: 'Strike K', type: 'number', default: 100, min: 0, required: true },
      { id: 'T', label: 'T (years)', labelDe: 'T (Jahre)', type: 'number', default: 1, min: 0.01, step: 0.01, required: true },
      { id: 'r', label: 'r', labelDe: 'r', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'optionType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'call', label: 'Call' }, { value: 'put', label: 'Put' },
      ], default: 'call', required: true },
    ]),
  t('Monte Carlo Simulation', 'Monte-Carlo-Simulation', 'MC', 'Finanzökonomik', 'Derivatives & Options', 'Derivate & Optionen',
    'Simulates N geometric Brownian motion paths to estimate option prices with confidence intervals',
    'Simuliert N geometrische Brownsche Bewegungspfade zur Optionspreisschätzung mit Konfidenzintervallen',
    [
      { id: 'S', label: 'Spot S', labelDe: 'Kurs S', type: 'number', default: 100, min: 0, required: true },
      { id: 'K', label: 'Strike K', labelDe: 'Strike K', type: 'number', default: 100, min: 0, required: true },
      { id: 'T', label: 'T (years)', labelDe: 'T (Jahre)', type: 'number', default: 1, min: 0.01, step: 0.01, required: true },
      { id: 'r', label: 'r', labelDe: 'r', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'sigma', label: 'σ', labelDe: 'σ', type: 'number', default: 0.2, min: 0.01, step: 0.01, required: true },
      { id: 'nSim', label: 'N simulations', labelDe: 'N Simulationen', type: 'number', default: 10000, min: 100, max: 1000000, step: 1000, required: true },
      { id: 'optionType', label: 'Type', labelDe: 'Typ', type: 'select', options: [
        { value: 'call', label: 'Call' }, { value: 'put', label: 'Put' },
      ], default: 'call', required: true },
    ]),
];

// ── 6. Zinsrechnung & Bewertung ─────────────────────────────

const zinsrechnung: EconTool[] = [
  t('Present Value / Future Value', 'Barwert / Endwert', 'PV', 'Finanzökonomik', 'Time Value & Valuation', 'Zinsrechnung & Bewertung',
    'Converts between present and future value using discrete or continuous compounding — core time-value calculation',
    'Konvertiert zwischen Bar- und Endwert bei diskreter oder stetiger Verzinsung — grundlegende Zeitwertberechnung',
    [
      { id: 'solveFor', label: 'Solve for', labelDe: 'Lösen nach', type: 'select', options: [
        { value: 'FV', label: 'Future Value' },
        { value: 'PV', label: 'Present Value' },
      ], default: 'FV', required: true },
      { id: 'value', label: 'Known value', labelDe: 'Bekannter Wert', type: 'number', default: 1000, min: 0, required: true },
      { id: 'rate', label: 'Interest rate', labelDe: 'Zinssatz', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'periods', label: 'Periods', labelDe: 'Perioden', type: 'number', default: 10, min: 1, step: 1, required: true },
      { id: 'compounding', label: 'Compounding', labelDe: 'Verzinsung', type: 'select', options: [
        { value: 'discrete', label: 'Discrete' },
        { value: 'continuous', label: 'Continuous' },
      ], default: 'discrete' },
    ]),
  t('Annuity / Perpetuity', 'Annuität / Perpetuity', 'AN', 'Finanzökonomik', 'Time Value & Valuation', 'Zinsrechnung & Bewertung',
    'Present value of a series of equal payments — ordinary, growing, or perpetual annuity with optional growth rate',
    'Barwert einer Reihe gleicher Zahlungen — gewöhnliche, wachsende oder ewige Rente mit optionaler Wachstumsrate',
    [
      { id: 'payment', label: 'Payment PMT', labelDe: 'Zahlung PMT', type: 'number', default: 100, required: true },
      { id: 'rate', label: 'Interest rate', labelDe: 'Zinssatz', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'periods', label: 'Periods (0=perpetuity)', labelDe: 'Perioden (0=Perpetuity)', type: 'number', default: 20, min: 0, step: 1, required: true },
      { id: 'growthRate', label: 'Growth rate g', labelDe: 'Wachstumsrate g', type: 'number', default: 0, step: 0.001, tooltip: 'For growing annuity/perpetuity' },
    ]),
  t('NPV', 'NPV', 'NPV', 'Finanzökonomik', 'Time Value & Valuation', 'Zinsrechnung & Bewertung',
    'Sums discounted cashflows minus initial investment — positive NPV means the project creates value',
    'Summiert diskontierte Cashflows abzüglich Anfangsinvestition — positiver NPV bedeutet Wertsteigerung',
    [
      { id: 'cashflowVar', label: 'Cashflow variable', labelDe: 'Cashflow-Variable', type: 'variable' },
      { id: 'cf0', label: 'CF₀ (initial invest.)', labelDe: 'CF₀ (Anfangsinvest.)', type: 'number', default: -1000, required: true },
      { id: 'discountRate', label: 'Discount rate', labelDe: 'Diskontrate', type: 'number', default: 0.1, step: 0.001, required: true },
    ]),
  t('IRR', 'IRR', 'IRR', 'Finanzökonomik', 'Time Value & Valuation', 'Zinsrechnung & Bewertung',
    'Discount rate that makes NPV = 0 — internal benchmark for comparing project profitability',
    'Diskontrate, die den NPV = 0 setzt — interner Maßstab für den Rentabilitätsvergleich von Projekten',
    [
      { id: 'cashflowVar', label: 'Cashflow variable', labelDe: 'Cashflow-Variable', type: 'variable' },
      { id: 'cf0', label: 'CF₀ (initial invest.)', labelDe: 'CF₀ (Anfangsinvest.)', type: 'number', default: -1000, required: true },
    ]),
  t('DCF Valuation', 'DCF-Bewertung', 'DCF', 'Finanzökonomik', 'Time Value & Valuation', 'Zinsrechnung & Bewertung',
    'Projects free cashflows, discounts at WACC, adds terminal value — fundamental equity valuation method',
    'Projiziert freie Cashflows, diskontiert mit WACC, addiert Terminalwert — fundamentale Unternehmensbewertung',
    [
      { id: 'fcf', label: 'FCF year 1', labelDe: 'FCF Jahr 1', type: 'number', default: 100, required: true },
      { id: 'growthRate', label: 'FCF growth rate', labelDe: 'FCF-Wachstumsrate', type: 'number', default: 0.05, step: 0.001, required: true },
      { id: 'wacc', label: 'WACC', labelDe: 'WACC', type: 'number', default: 0.1, step: 0.001, required: true },
      { id: 'terminalGrowth', label: 'Terminal growth', labelDe: 'Terminalwachstum', type: 'number', default: 0.02, step: 0.001, required: true },
      { id: 'projectionYears', label: 'Projection years', labelDe: 'Projektionsjahre', type: 'number', default: 5, min: 1, max: 20, step: 1 },
    ]),
  t('WACC', 'WACC', 'WACC', 'Finanzökonomik', 'Time Value & Valuation', 'Zinsrechnung & Bewertung',
    'Blended cost of equity and after-tax debt capital — the hurdle rate for investment and valuation decisions',
    'Mischsatz aus Eigenkapital- und Nachsteuer-Fremdkapitalkosten — die Hürdenrate für Investitions- und Bewertungsentscheidungen',
    [
      { id: 'equity', label: 'Equity E', labelDe: 'Eigenkapital E', type: 'number', default: 1000, min: 0, required: true },
      { id: 'debt', label: 'Debt D', labelDe: 'Fremdkapital D', type: 'number', default: 500, min: 0, required: true },
      { id: 'costEquity', label: 'Cost of equity Re', labelDe: 'EK-Kosten Re', type: 'number', default: 0.1, step: 0.001, required: true },
      { id: 'costDebt', label: 'Cost of debt Rd', labelDe: 'FK-Kosten Rd', type: 'number', default: 0.04, step: 0.001, required: true },
      { id: 'taxRate', label: 'Tax rate', labelDe: 'Steuersatz', type: 'number', default: 0.25, min: 0, max: 1, step: 0.01, required: true },
    ]),
];

// ════════════════════════════════════════════════════════════════
// COMBINED REGISTRY
// ════════════════════════════════════════════════════════════════

export const ECON_TOOLS: EconTool[] = [
  ...konsumtheorie,
  ...produktionstheorie,
  ...marktstruktur,
  ...behavioral,
  ...risiko,
  ...wohlfahrt,
  ...wachstum,
  ...geldtheorie,
  ...fiskalpolitik,
  ...aussenwirtschaft,
  ...konjunktur,
  ...portfolio,
  ...assetPricing,
  ...risikomanagement,
  ...anleihen,
  ...derivate,
  ...zinsrechnung,
];

// ── Portfolio Comparison tool (separate to preserve existing IDs) ──
// Uses a fixed ID so it doesn't shift the auto-counter
ECON_TOOLS.push({
  id: 'econ-100',
  label: 'Portfolio Model Comparison',
  labelDe: 'Portfolio-Modellvergleich',
  icon: '⚖',
  category: 'Finanzökonomik',
  subcategory: 'Portfolio Optimization',
  subcategoryDe: 'Portfoliooptimierung',
  description: 'Side-by-side comparison of portfolio models (Markowitz, MVP, Tangency, BL, Risk Parity) with different optimization methods — identifies best strategy',
  descriptionDe: 'Seite-an-Seite-Vergleich von Portfoliomodellen (Markowitz, MVP, Tangentialportfolio, BL, Risk Parity) mit verschiedenen Optimierungsmethoden — identifiziert die beste Strategie',
  params: [
    { id: 'assetVars', label: 'Asset return variables', labelDe: 'Asset-Renditevariablen', type: 'multiVariable', required: true },
    { id: 'rf', label: 'Risk-free rate', labelDe: 'Risikofreier Zins', type: 'number', default: 0.02, step: 0.001 },
    { id: 'minWeight', label: 'Min weight', labelDe: 'Min. Gewicht', type: 'number', default: 0, min: -1, max: 1, step: 0.01 },
    { id: 'maxWeight', label: 'Max weight', labelDe: 'Max. Gewicht', type: 'number', default: 1, min: 0, max: 1, step: 0.01 },
    { id: 'tau', label: 'τ (BL uncertainty)', labelDe: 'τ (BL-Unsicherheit)', type: 'number', default: 0.05, min: 0.001, max: 1, step: 0.01, group: 'Black-Litterman', groupDe: 'Black-Litterman', tooltip: 'Uncertainty parameter for Black-Litterman model', tooltipDe: 'Unsicherheitsparameter für das Black-Litterman-Modell' },
    { id: 'stepSize', label: 'Step size (brute force)', labelDe: 'Schrittweite (Brute Force)', type: 'number', default: 0.1, min: 0.01, max: 0.5, step: 0.01, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Weight step size for brute force grid search', tooltipDe: 'Gewichtsschrittweite für Brute Force' },
    { id: 'maxCombinations', label: 'Max combinations', labelDe: 'Max. Kombinationen', type: 'number', default: 2000000, min: 100000, max: 50000000, step: 100000, group: 'Brute Force', groupDe: 'Brute Force', tooltip: 'Maximum number of weight combinations to evaluate', tooltipDe: 'Maximale Anzahl auszuwertender Gewichtskombinationen' },
    { id: 'smartIntervention', label: 'Intervention strength (smart BF)', labelDe: 'Eingriffsstärke (Smart BF)', type: 'number', default: 5, min: 1, max: 10, step: 1, group: 'Brute Force', groupDe: 'Brute Force', tooltip: '1=wide search, 10=aggressive refinement', tooltipDe: '1=breite Suche, 10=aggressive Verfeinerung' },
    { id: 'comparisonSlots', label: 'Comparison slots (JSON)', labelDe: 'Vergleichskonfigurationen', type: 'text', default: '', placeholder: 'Wird über den Slot-Builder gesetzt' },
  ],
  enabled: true,
});

// ── Hierarchical structure for the sidebar ──────────────────

export interface EconSubcategory {
  key: string;
  labelDe: string;
  tools: EconTool[];
}

export interface EconMainCategory {
  key: EconCategory;
  icon: string;
  subcategories: EconSubcategory[];
}

export function getEconHierarchy(): EconMainCategory[] {
  const cats: EconMainCategory[] = [
    { key: 'Mikroökonomik', icon: 'Mi', subcategories: [] },
    { key: 'Makroökonomik', icon: 'Ma', subcategories: [] },
    { key: 'Finanzökonomik', icon: 'Fi', subcategories: [] },
  ];

  for (const cat of cats) {
    const catTools = ECON_TOOLS.filter(t => t.category === cat.key);
    const subcatMap = new Map<string, EconTool[]>();
    for (const tool of catTools) {
      if (!subcatMap.has(tool.subcategory)) subcatMap.set(tool.subcategory, []);
      subcatMap.get(tool.subcategory)!.push(tool);
    }
    cat.subcategories = [...subcatMap.entries()].map(([key, tools]) => ({
      key,
      labelDe: tools[0].subcategoryDe,
      tools,
    }));
  }

  return cats;
}

/** Look up a tool by ID */
export function getEconToolById(id: string): EconTool | undefined {
  return ECON_TOOLS.find(t => t.id === id);
}
