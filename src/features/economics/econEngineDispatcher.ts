/* ============================================================
   ECONOMICS ENGINE DISPATCHER
   Maps tool IDs to computation functions across all engines
   ============================================================ */

import type { EconToolResult } from './types';

// ── Mikro engines ───────────────────────────────────────────
import { computeUtilityFunctions, computeDemandFunctions, computeElasticity, computeSurplus, computeEngelCurves } from './engine/konsumtheorie';
import { computeProductionFunctions, computeReturnsToScale, computeCostFunctions, computeIsoquantIsocost, computeProfitMaximization } from './engine/produktionstheorie';
import { computeMonopolyPricing, computeCournotOligopoly, computeBertrandCompetition, computeStackelberg, computeNashEquilibrium, computeAuctionTheory } from './engine/marktstruktur';
import { computeProspectTheory, computeLossAversion, computeHyperbolicDiscounting, computeEndowmentEffect, computeAnchoringBias, computeMentalAccounting } from './engine/behavioral';
import { computeExpectedUtility, computeArrowPratt, computeCertaintyEquivalent, computeRiskPremium, computeStochasticDominance } from './engine/risiko';
import { computeLorenzCurve, computeGiniCoefficient, computeTheilIndex, computeAtkinsonIndex, computePalmaRatio, computeHooverIndex, computeQuantileAnalysis } from './engine/wohlfahrt';

// ── Makro engines ───────────────────────────────────────────
import { computeSolowSwan, computeAugmentedSolow, computeAKModel, computeConvergenceAnalysis, computeTotalFactorProductivity } from './engine/wachstum';
import { computeMoneyMultiplier, computeQuantityTheory, computeTaylorRule, computeISLM, computePhillipsCurve, computeNAIRU, computeOkunsLaw } from './engine/geldtheorie';
import { computeFiscalMultiplier, computeDebtDynamics, computeLafferCurve, computeBudgetMultiplier } from './engine/fiskalpolitik';
import { computePPP, computeInterestRateParity, computeMundellFleming, computeTermsOfTrade, computeComparativeAdvantage, computeJCurve } from './engine/aussenwirtschaft';
import { computeHPFilter, computeBaxterKingFilter, computeOutputGap } from './engine/konjunktur';

// ── Finanz engines ──────────────────────────────────────────
import { computeMarkowitz, computeMVP, computeTangencyPortfolio, computeBlackLitterman, computeRiskParity, computePortfolioComparison } from './engine/portfolioOptimierung';
import { computeCAPM, computeFamaFrench3, computeFamaFrench5, computeAPT, computeJensensAlpha, computeTreynorRatio, computeInformationRatio } from './engine/assetPricing';
import { computeValueAtRisk, computeCVaR, computeSharpeRatio, computeSortinoRatio, computeMaxDrawdown, computeBetaAnalysis, computeTrackingError, computeCalmarRatio } from './engine/risikomanagement';
import { computeBondValuation, computeYTM, computeDuration, computeConvexity, computeNelsonSiegel, computeSvensson, computeForwardRate } from './engine/anleihen';
import { computeBlackScholes, computeGreeks, computePutCallParity, computeBinomialTree, computeImpliedVolatility, computeMonteCarloOption } from './engine/derivate';
import { computePresentFutureValue, computeAnnuityPerpetuity, computeNPV, computeIRR, computeDCF, computeWACC } from './engine/zinsrechnung';

// Type for engine functions — some need data, some don't
type EngineFn = (params: Record<string, unknown>, data: Record<string, number[]>) => EconToolResult;

const ENGINE_MAP: Record<string, EngineFn> = {
  // Mikro — Konsumtheorie
  'econ-1': (p) => computeUtilityFunctions(p),
  'econ-2': (p) => computeDemandFunctions(p),
  'econ-3': (p, d) => computeElasticity(p, d),
  'econ-4': (p) => computeSurplus(p),
  'econ-5': (p, d) => computeEngelCurves(p, d),
  // Mikro — Produktionstheorie
  'econ-6': (p) => computeProductionFunctions(p),
  'econ-7': (p) => computeReturnsToScale(p),
  'econ-8': (p) => computeCostFunctions(p),
  'econ-9': (p) => computeIsoquantIsocost(p),
  'econ-10': (p) => computeProfitMaximization(p),
  // Mikro — Marktstruktur & Spieltheorie
  'econ-11': (p) => computeMonopolyPricing(p),
  'econ-12': (p) => computeCournotOligopoly(p),
  'econ-13': (p) => computeBertrandCompetition(p),
  'econ-14': (p) => computeStackelberg(p),
  'econ-15': (p) => computeNashEquilibrium(p),
  'econ-16': (p) => computeAuctionTheory(p),
  // Mikro — Behavioral
  'econ-17': (p) => computeProspectTheory(p),
  'econ-18': (p, d) => computeLossAversion(p, d),
  'econ-19': (p) => computeHyperbolicDiscounting(p),
  'econ-20': (p, d) => computeEndowmentEffect(p, d),
  'econ-21': (p, d) => computeAnchoringBias(p, d),
  'econ-22': (p, d) => computeMentalAccounting(p, d),
  // Mikro — Risiko & Entscheidung
  'econ-23': (p, d) => computeExpectedUtility(p, d),
  'econ-24': (p) => computeArrowPratt(p),
  'econ-25': (p, d) => computeCertaintyEquivalent(p, d),
  'econ-26': (p, d) => computeRiskPremium(p, d),
  'econ-27': (p, d) => computeStochasticDominance(p, d),
  // Mikro — Wohlfahrt & Verteilung
  'econ-28': (p, d) => computeLorenzCurve(p, d),
  'econ-29': (p, d) => computeGiniCoefficient(p, d),
  'econ-30': (p, d) => computeTheilIndex(p, d),
  'econ-31': (p, d) => computeAtkinsonIndex(p, d),
  'econ-32': (p, d) => computePalmaRatio(p, d),
  'econ-33': (p, d) => computeHooverIndex(p, d),
  'econ-34': (p, d) => computeQuantileAnalysis(p, d),
  // Makro — Wachstum
  'econ-35': (p) => computeSolowSwan(p),
  'econ-36': (p) => computeAugmentedSolow(p),
  'econ-37': (p) => computeAKModel(p),
  'econ-38': (p, d) => computeConvergenceAnalysis(p, d),
  'econ-39': (p, d) => computeTotalFactorProductivity(p, d),
  // Makro — Geldtheorie
  'econ-40': (p) => computeMoneyMultiplier(p),
  'econ-41': (p) => computeQuantityTheory(p),
  'econ-42': (p) => computeTaylorRule(p),
  'econ-43': (p) => computeISLM(p),
  'econ-44': (p) => computePhillipsCurve(p),
  'econ-45': (p, d) => computeNAIRU(p, d),
  'econ-46': (p, d) => computeOkunsLaw(p, d),
  // Makro — Fiskalpolitik
  'econ-47': (p) => computeFiscalMultiplier(p),
  'econ-48': (p) => computeDebtDynamics(p),
  'econ-49': (p) => computeLafferCurve(p),
  'econ-50': (p) => computeBudgetMultiplier(p),
  // Makro — Außenwirtschaft
  'econ-51': (p) => computePPP(p),
  'econ-52': (p) => computeInterestRateParity(p),
  'econ-53': (p) => computeMundellFleming(p),
  'econ-54': (p, d) => computeTermsOfTrade(p, d),
  'econ-55': (p) => computeComparativeAdvantage(p),
  'econ-56': (p) => computeJCurve(p),
  // Makro — Konjunktur
  'econ-57': (p, d) => computeHPFilter(p, d),
  'econ-58': (p, d) => computeBaxterKingFilter(p, d),
  'econ-59': (p, d) => computeOutputGap(p, d),
  // Finanz — Portfoliooptimierung
  'econ-60': (p, d) => computeMarkowitz(p, d),
  'econ-61': (p, d) => computeMVP(p, d),
  'econ-62': (p, d) => computeTangencyPortfolio(p, d),
  'econ-63': (p) => computeBlackLitterman(p),
  'econ-64': (p, d) => computeRiskParity(p, d),
  'econ-100': (p, d) => computePortfolioComparison(p, d),
  // Finanz — Asset Pricing
  'econ-65': (p, d) => computeCAPM(p, d),
  'econ-66': (p, d) => computeFamaFrench3(p, d),
  'econ-67': (p, d) => computeFamaFrench5(p, d),
  'econ-68': (p, d) => computeAPT(p, d),
  'econ-69': (p, d) => computeJensensAlpha(p, d),
  'econ-70': (p, d) => computeTreynorRatio(p, d),
  'econ-71': (p, d) => computeInformationRatio(p, d),
  // Finanz — Risikomanagement
  'econ-72': (p, d) => computeValueAtRisk(p, d),
  'econ-73': (p, d) => computeCVaR(p, d),
  'econ-74': (p, d) => computeSharpeRatio(p, d),
  'econ-75': (p, d) => computeSortinoRatio(p, d),
  'econ-76': (p, d) => computeMaxDrawdown(p, d),
  'econ-77': (p, d) => computeBetaAnalysis(p, d),
  'econ-78': (p, d) => computeTrackingError(p, d),
  'econ-79': (p, d) => computeCalmarRatio(p, d),
  // Finanz — Anleihen
  'econ-80': (p) => computeBondValuation(p),
  'econ-81': (p) => computeYTM(p),
  'econ-82': (p) => computeDuration(p),
  'econ-83': (p) => computeConvexity(p),
  'econ-84': (p) => computeNelsonSiegel(p),
  'econ-85': (p) => computeSvensson(p),
  'econ-86': (p, d) => computeForwardRate(p, d),
  // Finanz — Derivate
  'econ-87': (p) => computeBlackScholes(p),
  'econ-88': (p) => computeGreeks(p),
  'econ-89': (p) => computePutCallParity(p),
  'econ-90': (p) => computeBinomialTree(p),
  'econ-91': (p) => computeImpliedVolatility(p),
  'econ-92': (p) => computeMonteCarloOption(p),
  // Finanz — Zinsrechnung
  'econ-93': (p) => computePresentFutureValue(p),
  'econ-94': (p) => computeAnnuityPerpetuity(p),
  'econ-95': (p, d) => computeNPV(p, d),
  'econ-96': (p, d) => computeIRR(p, d),
  'econ-97': (p) => computeDCF(p),
  'econ-98': (p) => computeWACC(p),
};

/**
 * Run an economics tool by ID with given parameters and data.
 */
export function runEconTool(
  toolId: string,
  params: Record<string, unknown>,
  data: Record<string, number[]> = {},
): EconToolResult {
  const fn = ENGINE_MAP[toolId];
  if (!fn) {
    return {
      toolId,
      toolLabel: 'Unknown',
      toolLabelDe: 'Unbekannt',
      timestamp: Date.now(),
      kpis: [{ label: 'Fehler', value: `Tool ${toolId} nicht gefunden`, color: 'negative' }],
    };
  }
  return fn(params, data);
}
