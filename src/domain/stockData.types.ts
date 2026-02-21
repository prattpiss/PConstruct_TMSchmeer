/* ============================================================
   DOMAIN TYPES — Stock Data (Yahoo Finance JSON structures)
   ============================================================
   Types matching the scraped Yahoo Finance JSON files.
   Each stock has: metadata, summary, profile, statistics,
   financials, holders, analysis, historical, options.
   ============================================================ */

// ── Metadata ────────────────────────────────────────────────

export interface StockMetadata {
  symbol?: string;
  scrape_started: string;
  scrape_completed: string;
  total_time_seconds?: number;
  status: string;
  pages_scraped?: Record<string, {
    status: 'success' | 'failed';
    time_seconds: number;
    file?: string;
  }>;
  files?: Record<string, string>;
  success_count?: number;
  total_pages?: number;
}

// ── Summary ─────────────────────────────────────────────────

export interface LabelValue {
  label: string;
  value: string;
}

export interface SummarySection {
  name: string;
  field_count: number;
  data: Record<string, LabelValue>;
}

export interface StockSummary {
  symbol: string;
  timestamp: string;
  url: string;
  sections: {
    quote_statistics: SummarySection;
    valuation_measures: SummarySection;
    financial_highlights: SummarySection;
  };
  errors: string[];
}

// ── Profile ─────────────────────────────────────────────────

export interface CompanyProfile {
  address: string;
  phone: string | null;
  website: string | null;
  sector: string;
  industry: string;
  full_time_employees: number | null;
  full_time_employees_display: string;
}

export interface Executive {
  name: string;
  title: string;
  pay: number | null;
  pay_display: string | null;
  exercised: number | null;
  exercised_display: string | null;
  year_born: number | null;
}

export interface CorporateGovernance {
  quality_score: number | null;
  pillar_scores: {
    audit: number;
    board: number;
    shareholder_rights: number;
    compensation: number;
  } | null;
}

export interface CompanyEvent {
  date: string;
  title: string;
  filing_link: string | null;
}

export interface StockProfile {
  symbol: string;
  scraped_at: string;
  company_profile: CompanyProfile;
  key_executives: Executive[];
  description: string;
  corporate_governance: CorporateGovernance | null;
  upcoming_events: CompanyEvent[] | null;
  recent_events: CompanyEvent[] | null;
  summary: {
    total_executives: number;
    has_description: boolean;
    description_length: number;
    has_governance_scores: boolean;
    total_upcoming_events: number;
    total_recent_events: number;
  };
}

// ── Statistics ──────────────────────────────────────────────

export interface StatsSingleValue {
  label: string;
  value: string;
}

export interface StatsTimeseries {
  label: string;
  timeseries: Record<string, string>;
}

export interface StatsSection {
  name: string;
  category: string;
  field_count: number;
  data: Record<string, StatsSingleValue | StatsTimeseries>;
}

export interface StockStatistics {
  symbol: string;
  timestamp: string;
  url: string;
  sections: Record<string, StatsSection>;
  errors: string[];
}

// ── Financials ──────────────────────────────────────────────

export interface FinancialRow {
  id: string;
  label: string;
  level: number;
  periods: Record<string, string>;
  parent_id: string | null;
  children: FinancialRow[];
}

export interface FinancialStatement {
  dates: string[];
  rows_flat: FinancialRow[];
}

/** Normalized financial statements block */
export interface FinancialStatements {
  income: { annual: FinancialStatement; quarterly: FinancialStatement };
  balance: { annual: FinancialStatement; quarterly: FinancialStatement };
  cashflow: { annual: FinancialStatement; quarterly: FinancialStatement };
}

/**
 * StockFinancials — supports two JSON shapes:
 *   Wrapped:  { symbols, data: [{ symbol, scraped_at, statements }] }
 *   Flat:     { symbol, scraped_at, statements }
 * Scraping failures may produce just `true` instead of an object.
 */
export type StockFinancials =
  | {
      symbols: string[];
      data: Array<{
        symbol: string;
        scraped_at: string;
        statements: FinancialStatements;
      }>;
    }
  | {
      symbol: string;
      scraped_at: string;
      statements: FinancialStatements;
    };

// ── Holders ─────────────────────────────────────────────────

export interface MajorHolder {
  value: number;
  display: string;
  label: string;
}

export interface InstitutionalHolder {
  holder: string;
  shares: number;
  shares_display: string;
  date_reported: string;
  percent_out: number;
  percent_out_display: string;
  value: number;
  value_display: string;
}

export interface StockHolders {
  symbol: string;
  scraped_at: string;
  major_holders: Record<string, MajorHolder>;
  top_institutional_holders: InstitutionalHolder[];
  top_mutual_fund_holders: InstitutionalHolder[];
}

// ── Analysis ────────────────────────────────────────────────

export interface AnalysisMatrix {
  [metric: string]: Record<string, number | null>;
}

export interface GrowthEstimate {
  company: number;
  sp500: number;
}

export interface AnalysisSections {
  earnings_estimate: AnalysisMatrix;
  revenue_estimate: AnalysisMatrix;
  earnings_history: AnalysisMatrix;
  eps_trend: AnalysisMatrix;
  eps_revisions: AnalysisMatrix;
  growth_estimates: Record<string, GrowthEstimate>;
  recommendation_trend: Record<string, unknown>;
}

export type StockAnalysis =
  | {
      symbols: string[];
      data: Array<{
        symbol: string;
        scraped_at: string;
        sections: AnalysisSections;
      }>;
    }
  | {
      symbol: string;
      scraped_at: string;
      sections: AnalysisSections;
    };

// ── Historical ──────────────────────────────────────────────

export interface HistoricalRow {
  date: string;
  open: string;
  high: string;
  low: string;
  close: string;
  adj_close: string;
  volume: string;
}

export interface HistoryData {
  headers: string[];
  rows: HistoricalRow[];
  row_count?: number;
}

export type StockHistorical =
  | {
      symbols: string[];
      days: number;
      filters: string[];
      data: Array<{
        symbol: string;
        scraped_at: string;
        filters: { history: HistoryData };
      }>;
    }
  | {
      symbol: string;
      scraped_at: string;
      filters: { history: HistoryData };
    };

// ── Options ─────────────────────────────────────────────────

export interface OptionContract {
  contract_name: string;
  last_trade_date: string;
  strike: number;
  last_price: number;
  bid: number;
  ask: number;
  change: number;
  percent_change: number;
  volume: number | null;
  open_interest: number;
  implied_volatility: number;
  in_the_money: boolean;
  parsed_contract: {
    symbol: string;
    expiration_date: string;
    type: 'call' | 'put';
    strike: number;
    raw_contract: string;
  };
}

export interface StockOptions {
  symbol: string;
  scraped_at: string;
  expiration_date: {
    date_text: string;
    date_value: string | null;
    calls: OptionContract[];
    puts: OptionContract[];
  };
}

// ── Aggregated Stock Entry ──────────────────────────────────

export type StockSubTab =
  | 'overview'
  | 'summary'
  | 'profile'
  | 'charting'
  | 'statistics'
  | 'financials'
  | 'holders'
  | 'analysis'
  | 'historical'
  | 'options';

/** All available JSON files for a single stock */
export interface StockDataFiles {
  metadata: StockMetadata | null;
  summary: StockSummary | null;
  profile: StockProfile | null;
  statistics: StockStatistics | null;
  financials: StockFinancials | null;
  holders: StockHolders | null;
  analysis: StockAnalysis | null;
  historical: StockHistorical | null;
  options: StockOptions | null;
}

/** Catalog entry — lightweight info for the list */
export interface StockCatalogEntry {
  symbol: string;
  name: string;          // from profile.description or fallback
  sector: string;
  industry: string;
  marketCap: string;
  lastPrice: string;
  availableTabs: StockSubTab[];
  /** Rich numeric metrics for filtering / sorting / display */
  metrics: StockCatalogMetrics;
}

// ── Rich Metrics (extracted from summary + profile + statistics) ──

export interface StockCatalogMetrics {
  // ── Valuation ──────────────────────────────────────
  marketCapNum: number;
  enterpriseValue: number;
  trailingPE: number;
  forwardPE: number;
  pegRatio: number;
  priceSales: number;
  priceBook: number;
  evRevenue: number;
  evEbitda: number;

  // ── Profitability ──────────────────────────────────
  profitMargin: number;         // %
  operatingMargin: number;      // %
  returnOnAssets: number;       // %
  returnOnEquity: number;       // %

  // ── Income ─────────────────────────────────────────
  revenue: number;
  revenuePerShare: number;
  revenueGrowthQoQ: number;     // %
  grossProfit: number;
  ebitda: number;
  netIncome: number;
  dilutedEPS: number;
  earningsGrowthQoQ: number;    // %

  // ── Balance Sheet ──────────────────────────────────
  totalCash: number;
  totalCashPerShare: number;
  totalDebt: number;
  debtToEquity: number;         // %
  currentRatio: number;
  bookValuePerShare: number;

  // ── Cash Flow ──────────────────────────────────────
  operatingCashFlow: number;
  leveredFreeCashFlow: number;

  // ── Trading / Price ────────────────────────────────
  beta: number;
  fiftyTwoWeekChange: number;   // %
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  fiftyDayMA: number;
  twoHundredDayMA: number;

  // ── Volume / Shares ────────────────────────────────
  avgVolume3m: number;
  avgVolume10d: number;
  sharesOutstanding: number;
  floatShares: number;

  // ── Ownership ──────────────────────────────────────
  heldByInsiders: number;       // %
  heldByInstitutions: number;   // %
  shortRatio: number;
  shortPercentFloat: number;    // %

  // ── Dividends ──────────────────────────────────────
  dividendYield: number;        // %
  payoutRatio: number;          // %
  hasDividend: boolean;
  lastSplitFactor: string;

  // ── Company ────────────────────────────────────────
  employees: number;
  country: string;
  governanceScore: number;      // 1–10, lower = better
}

// ── Metric value parser ─────────────────────────────────────
// Parses "3.75T", "416.16B", "46.64M", "26.92%", "1.09", "--" etc.

export function parseMetricValue(raw: string | null | undefined): number {
  if (!raw || raw === '--' || raw === 'N/A' || raw === '—') return NaN;
  // Remove commas, $, whitespace
  const cleaned = raw.replace(/[$,\s]/g, '').trim();
  if (!cleaned) return NaN;

  // Handle percentage → strip % and return the number
  if (cleaned.endsWith('%')) {
    const num = parseFloat(cleaned.slice(0, -1));
    return isNaN(num) ? NaN : num;
  }

  // Handle suffix multipliers: T, B, M, K
  const match = cleaned.match(/^(-?[\d.]+)\s*([TBMK]?)$/i);
  if (match) {
    const num = parseFloat(match[1]);
    const suffix = match[2].toUpperCase();
    const mult: Record<string, number> = { T: 1e12, B: 1e9, M: 1e6, K: 1e3 };
    return num * (mult[suffix] ?? 1);
  }

  const num = parseFloat(cleaned);
  return isNaN(num) ? NaN : num;
}

/** Create an empty metrics object (all NaN / defaults) */
export function emptyMetrics(): StockCatalogMetrics {
  return {
    marketCapNum: NaN, enterpriseValue: NaN,
    trailingPE: NaN, forwardPE: NaN, pegRatio: NaN,
    priceSales: NaN, priceBook: NaN, evRevenue: NaN, evEbitda: NaN,

    profitMargin: NaN, operatingMargin: NaN,
    returnOnAssets: NaN, returnOnEquity: NaN,

    revenue: NaN, revenuePerShare: NaN, revenueGrowthQoQ: NaN,
    grossProfit: NaN, ebitda: NaN, netIncome: NaN,
    dilutedEPS: NaN, earningsGrowthQoQ: NaN,

    totalCash: NaN, totalCashPerShare: NaN, totalDebt: NaN,
    debtToEquity: NaN, currentRatio: NaN, bookValuePerShare: NaN,

    operatingCashFlow: NaN, leveredFreeCashFlow: NaN,

    beta: NaN, fiftyTwoWeekChange: NaN,
    fiftyTwoWeekHigh: NaN, fiftyTwoWeekLow: NaN,
    fiftyDayMA: NaN, twoHundredDayMA: NaN,

    avgVolume3m: NaN, avgVolume10d: NaN,
    sharesOutstanding: NaN, floatShares: NaN,

    heldByInsiders: NaN, heldByInstitutions: NaN,
    shortRatio: NaN, shortPercentFloat: NaN,

    dividendYield: NaN, payoutRatio: NaN,
    hasDividend: false, lastSplitFactor: '—',

    employees: NaN, country: '—', governanceScore: NaN,
  };
}
