/* ============================================================
   DOMAIN TYPES — Alpha Vantage API Responses
   ============================================================
   Typed interfaces for all relevant Alpha Vantage endpoints.
   Endpoints marked [Premium] require premium API key.
   Free tier: 25 requests/day, compact outputsize only.
   ============================================================ */

// ── Common ──────────────────────────────────────────────────

export interface AVError {
  'Error Message'?: string;
  Note?: string;
  Information?: string;
}

// ── Symbol Search ───────────────────────────────────────────

export interface AVSearchMatch {
  '1. symbol': string;
  '2. name': string;
  '3. type': string;
  '4. region': string;
  '5. marketOpen': string;
  '6. marketClose': string;
  '7. timezone': string;
  '8. currency': string;
  '9. matchScore': string;
}

export interface AVSearchResponse {
  bestMatches?: AVSearchMatch[];
}

// ── Global Quote ────────────────────────────────────────────

export interface AVGlobalQuote {
  '01. symbol': string;
  '02. open': string;
  '03. high': string;
  '04. low': string;
  '05. price': string;
  '06. volume': string;
  '07. latest trading day': string;
  '08. previous close': string;
  '09. change': string;
  '10. change percent': string;
}

export interface AVGlobalQuoteResponse {
  'Global Quote'?: AVGlobalQuote;
}

// ── Time Series (Daily / Weekly / Monthly) ──────────────────

export interface AVOHLCVEntry {
  '1. open': string;
  '2. high': string;
  '3. low': string;
  '4. close': string;
  '5. volume': string;
}

export interface AVAdjustedEntry extends AVOHLCVEntry {
  '5. adjusted close': string;
  '6. volume': string;
  '7. dividend amount': string;
  '8. split coefficient'?: string;
}

export interface AVTimeSeriesMeta {
  '1. Information': string;
  '2. Symbol': string;
  '3. Last Refreshed': string;
  '4. Output Size'?: string;
  '4. Time Zone'?: string;
  '5. Time Zone'?: string;
}

export interface AVTimeSeriesDailyResponse {
  'Meta Data'?: AVTimeSeriesMeta;
  'Time Series (Daily)'?: Record<string, AVOHLCVEntry>;
}

export interface AVTimeSeriesWeeklyResponse {
  'Meta Data'?: AVTimeSeriesMeta;
  'Weekly Time Series'?: Record<string, AVOHLCVEntry>;
}

export interface AVTimeSeriesMonthlyResponse {
  'Meta Data'?: AVTimeSeriesMeta;
  'Monthly Time Series'?: Record<string, AVOHLCVEntry>;
}

// ── Company Overview (Fundamentals) ─────────────────────────

export interface AVCompanyOverview {
  Symbol: string;
  AssetType: string;
  Name: string;
  Description: string;
  CIK: string;
  Exchange: string;
  Currency: string;
  Country: string;
  Sector: string;
  Industry: string;
  Address: string;
  OfficialSite: string;
  FiscalYearEnd: string;
  LatestQuarter: string;
  MarketCapitalization: string;
  EBITDA: string;
  PERatio: string;
  PEGRatio: string;
  BookValue: string;
  DividendPerShare: string;
  DividendYield: string;
  EPS: string;
  RevenuePerShareTTM: string;
  ProfitMargin: string;
  OperatingMarginTTM: string;
  ReturnOnAssetsTTM: string;
  ReturnOnEquityTTM: string;
  RevenueTTM: string;
  GrossProfitTTM: string;
  DilutedEPSTTM: string;
  QuarterlyEarningsGrowthYOY: string;
  QuarterlyRevenueGrowthYOY: string;
  AnalystTargetPrice: string;
  AnalystRatingStrongBuy: string;
  AnalystRatingBuy: string;
  AnalystRatingHold: string;
  AnalystRatingSell: string;
  AnalystRatingStrongSell: string;
  TrailingPE: string;
  ForwardPE: string;
  PriceToSalesRatioTTM: string;
  PriceToBookRatio: string;
  EVToRevenue: string;
  EVToEBITDA: string;
  Beta: string;
  '52WeekHigh': string;
  '52WeekLow': string;
  '50DayMovingAverage': string;
  '200DayMovingAverage': string;
  SharesOutstanding: string;
  DividendDate: string;
  ExDividendDate: string;
  [key: string]: string; // additional fields
}

// ── Income Statement ────────────────────────────────────────

export interface AVIncomeStatementReport {
  fiscalDateEnding: string;
  reportedCurrency: string;
  grossProfit: string;
  totalRevenue: string;
  costOfRevenue: string;
  costofGoodsAndServicesSold: string;
  operatingIncome: string;
  sellingGeneralAndAdministrative: string;
  researchAndDevelopment: string;
  operatingExpenses: string;
  investmentIncomeNet: string;
  netInterestIncome: string;
  interestIncome: string;
  interestExpense: string;
  nonInterestIncome: string;
  otherNonOperatingIncome: string;
  depreciation: string;
  depreciationAndAmortization: string;
  incomeBeforeTax: string;
  incomeTaxExpense: string;
  interestAndDebtExpense: string;
  netIncomeFromContinuingOperations: string;
  comprehensiveIncomeNetOfTax: string;
  ebit: string;
  ebitda: string;
  netIncome: string;
  [key: string]: string;
}

export interface AVIncomeStatementResponse {
  symbol?: string;
  annualReports?: AVIncomeStatementReport[];
  quarterlyReports?: AVIncomeStatementReport[];
}

// ── Balance Sheet ───────────────────────────────────────────

export interface AVBalanceSheetReport {
  fiscalDateEnding: string;
  reportedCurrency: string;
  totalAssets: string;
  totalCurrentAssets: string;
  cashAndCashEquivalentsAtCarryingValue: string;
  cashAndShortTermInvestments: string;
  inventory: string;
  currentNetReceivables: string;
  totalNonCurrentAssets: string;
  propertyPlantEquipment: string;
  accumulatedDepreciationAmortizationPPE: string;
  intangibleAssets: string;
  intangibleAssetsExcludingGoodwill: string;
  goodwill: string;
  investments: string;
  longTermInvestments: string;
  shortTermInvestments: string;
  otherCurrentAssets: string;
  otherNonCurrentAssets: string;
  totalLiabilities: string;
  totalCurrentLiabilities: string;
  currentAccountsPayable: string;
  deferredRevenue: string;
  currentDebt: string;
  shortTermDebt: string;
  totalNonCurrentLiabilities: string;
  capitalLeaseObligations: string;
  longTermDebt: string;
  currentLongTermDebt: string;
  longTermDebtNoncurrent: string;
  shortLongTermDebtTotal: string;
  otherCurrentLiabilities: string;
  otherNonCurrentLiabilities: string;
  totalShareholderEquity: string;
  treasuryStock: string;
  retainedEarnings: string;
  commonStock: string;
  commonStockSharesOutstanding: string;
  [key: string]: string;
}

export interface AVBalanceSheetResponse {
  symbol?: string;
  annualReports?: AVBalanceSheetReport[];
  quarterlyReports?: AVBalanceSheetReport[];
}

// ── Cash Flow ───────────────────────────────────────────────

export interface AVCashFlowReport {
  fiscalDateEnding: string;
  reportedCurrency: string;
  operatingCashflow: string;
  paymentsForOperatingActivities: string;
  proceedsFromOperatingActivities: string;
  changeInOperatingLiabilities: string;
  changeInOperatingAssets: string;
  depreciationDepletionAndAmortization: string;
  capitalExpenditures: string;
  changeInReceivables: string;
  changeInInventory: string;
  profitLoss: string;
  cashflowFromInvestment: string;
  cashflowFromFinancing: string;
  proceedsFromRepaymentsOfShortTermDebt: string;
  paymentsForRepurchaseOfCommonStock: string;
  paymentsForRepurchaseOfEquity: string;
  paymentsForRepurchaseOfPreferredStock: string;
  dividendPayout: string;
  dividendPayoutCommonStock: string;
  dividendPayoutPreferredStock: string;
  proceedsFromIssuanceOfCommonStock: string;
  proceedsFromIssuanceOfLongTermDebtAndCapitalSecuritiesNet: string;
  proceedsFromIssuanceOfPreferredStock: string;
  proceedsFromRepurchaseOfEquity: string;
  proceedsFromSaleOfTreasuryStock: string;
  changeInCashAndCashEquivalents: string;
  changeInExchangeRate: string;
  netIncome: string;
  [key: string]: string;
}

export interface AVCashFlowResponse {
  symbol?: string;
  annualReports?: AVCashFlowReport[];
  quarterlyReports?: AVCashFlowReport[];
}

// ── Earnings ────────────────────────────────────────────────

export interface AVAnnualEarning {
  fiscalDateEnding: string;
  reportedEPS: string;
}

export interface AVQuarterlyEarning {
  fiscalDateEnding: string;
  reportedDate: string;
  reportedEPS: string;
  estimatedEPS: string;
  surprise: string;
  surprisePercentage: string;
}

export interface AVEarningsResponse {
  symbol?: string;
  annualEarnings?: AVAnnualEarning[];
  quarterlyEarnings?: AVQuarterlyEarning[];
}

// ── News & Sentiment ────────────────────────────────────────

export interface AVNewsSentimentTickerSentiment {
  ticker: string;
  relevance_score: string;
  ticker_sentiment_score: string;
  ticker_sentiment_label: string;
}

export interface AVNewsArticle {
  title: string;
  url: string;
  time_published: string;
  authors: string[];
  summary: string;
  banner_image: string | null;
  source: string;
  category_within_source: string;
  source_domain: string;
  topics: Array<{ topic: string; relevance_score: string }>;
  overall_sentiment_score: number;
  overall_sentiment_label: string;
  ticker_sentiment: AVNewsSentimentTickerSentiment[];
}

export interface AVNewsSentimentResponse {
  items?: string;
  sentiment_score_definition?: string;
  relevance_score_definition?: string;
  feed?: AVNewsArticle[];
}

// ── Technical Indicators ────────────────────────────────────

export interface AVTechnicalIndicatorMeta {
  '1: Symbol': string;
  '2: Indicator': string;
  '3: Last Refreshed': string;
  '4: Interval': string;
  '5: Time Period'?: number;
  '6: Series Type'?: string;
  '7: Time Zone': string;
}

export interface AVTechnicalIndicatorResponse {
  'Meta Data'?: AVTechnicalIndicatorMeta;
  'Technical Analysis: SMA'?: Record<string, Record<string, string>>;
  'Technical Analysis: EMA'?: Record<string, Record<string, string>>;
  'Technical Analysis: RSI'?: Record<string, Record<string, string>>;
  'Technical Analysis: MACD'?: Record<string, Record<string, string>>;
  'Technical Analysis: BBANDS'?: Record<string, Record<string, string>>;
  'Technical Analysis: STOCH'?: Record<string, Record<string, string>>;
  'Technical Analysis: ADX'?: Record<string, Record<string, string>>;
  'Technical Analysis: CCI'?: Record<string, Record<string, string>>;
  'Technical Analysis: AROON'?: Record<string, Record<string, string>>;
  'Technical Analysis: AD'?: Record<string, Record<string, string>>;
  'Technical Analysis: OBV'?: Record<string, Record<string, string>>;
  'Technical Analysis: ATR'?: Record<string, Record<string, string>>;
  [key: string]: unknown;
}

// ── Economic Indicators ─────────────────────────────────────

export interface AVEconomicDataPoint {
  date: string;
  value: string;
}

export interface AVEconomicIndicatorResponse {
  name?: string;
  interval?: string;
  unit?: string;
  data?: AVEconomicDataPoint[];
}

// ── Commodities ─────────────────────────────────────────────

export type AVCommodityResponse = AVEconomicIndicatorResponse;

// ── Endpoint Configuration ──────────────────────────────────

export type AVTimeSeriesInterval = '1min' | '5min' | '15min' | '30min' | '60min';
export type AVOutputSize = 'compact' | 'full';
export type AVDataType = 'json' | 'csv';
export type AVTechnicalInterval = '1min' | '5min' | '15min' | '30min' | '60min' | 'daily' | 'weekly' | 'monthly';
export type AVSeriesType = 'close' | 'open' | 'high' | 'low';

/** Tier classification for each endpoint */
export type AVEndpointTier = 'free' | 'premium';

/** Endpoint metadata for UI display */
export interface AVEndpointInfo {
  function: string;
  label: string;
  description: string;
  tier: AVEndpointTier;
  category: 'timeseries' | 'fundamentals' | 'intelligence' | 'technicals' | 'economic' | 'commodities' | 'forex' | 'options';
}

/** All available Alpha Vantage endpoints with tier info */
export const AV_ENDPOINTS: AVEndpointInfo[] = [
  // Time Series
  { function: 'TIME_SERIES_DAILY', label: 'Daily OHLCV', description: 'Raw daily time series (20+ years)', tier: 'free', category: 'timeseries' },
  { function: 'TIME_SERIES_WEEKLY', label: 'Weekly OHLCV', description: 'Weekly aggregated time series', tier: 'free', category: 'timeseries' },
  { function: 'TIME_SERIES_MONTHLY', label: 'Monthly OHLCV', description: 'Monthly aggregated time series', tier: 'free', category: 'timeseries' },
  { function: 'GLOBAL_QUOTE', label: 'Quote', description: 'Latest price, change, volume', tier: 'free', category: 'timeseries' },
  { function: 'SYMBOL_SEARCH', label: 'Symbol Search', description: 'Ticker lookup with match scoring', tier: 'free', category: 'timeseries' },
  { function: 'TIME_SERIES_INTRADAY', label: 'Intraday OHLCV', description: 'Intraday data (1/5/15/30/60min)', tier: 'premium', category: 'timeseries' },
  { function: 'TIME_SERIES_DAILY_ADJUSTED', label: 'Daily Adjusted', description: 'Split/dividend adjusted daily data', tier: 'premium', category: 'timeseries' },
  { function: 'REALTIME_BULK_QUOTES', label: 'Bulk Quotes', description: 'Up to 100 symbols at once', tier: 'premium', category: 'timeseries' },

  // Fundamentals
  { function: 'OVERVIEW', label: 'Company Overview', description: 'Key metrics, ratios, company info', tier: 'free', category: 'fundamentals' },
  { function: 'INCOME_STATEMENT', label: 'Income Statement', description: 'Annual & quarterly income data', tier: 'free', category: 'fundamentals' },
  { function: 'BALANCE_SHEET', label: 'Balance Sheet', description: 'Annual & quarterly balance sheet', tier: 'free', category: 'fundamentals' },
  { function: 'CASH_FLOW', label: 'Cash Flow', description: 'Annual & quarterly cash flow', tier: 'free', category: 'fundamentals' },
  { function: 'EARNINGS', label: 'Earnings', description: 'Annual & quarterly EPS with estimates', tier: 'free', category: 'fundamentals' },
  { function: 'EARNINGS_ESTIMATES', label: 'Earnings Estimates', description: 'EPS & revenue estimates with revision history', tier: 'free', category: 'fundamentals' },
  { function: 'DIVIDENDS', label: 'Dividends', description: 'Historical dividend events', tier: 'free', category: 'fundamentals' },
  { function: 'SPLITS', label: 'Stock Splits', description: 'Historical split events', tier: 'free', category: 'fundamentals' },
  { function: 'LISTING_STATUS', label: 'Listing Status', description: 'Active/delisted US stocks & ETFs', tier: 'free', category: 'fundamentals' },

  // Alpha Intelligence
  { function: 'NEWS_SENTIMENT', label: 'News & Sentiment', description: 'Market news with sentiment scoring', tier: 'free', category: 'intelligence' },
  { function: 'TOP_GAINERS_LOSERS', label: 'Top Movers', description: 'Top gainers, losers, most active', tier: 'free', category: 'intelligence' },
  { function: 'INSIDER_TRANSACTIONS', label: 'Insider Transactions', description: 'Insider buying/selling activity', tier: 'free', category: 'intelligence' },

  // Technical Indicators
  { function: 'SMA', label: 'SMA', description: 'Simple Moving Average', tier: 'free', category: 'technicals' },
  { function: 'EMA', label: 'EMA', description: 'Exponential Moving Average', tier: 'free', category: 'technicals' },
  { function: 'RSI', label: 'RSI', description: 'Relative Strength Index', tier: 'free', category: 'technicals' },
  { function: 'MACD', label: 'MACD', description: 'Moving Avg Convergence/Divergence', tier: 'premium', category: 'technicals' },
  { function: 'BBANDS', label: 'Bollinger Bands', description: 'Upper/Middle/Lower bands', tier: 'free', category: 'technicals' },
  { function: 'STOCH', label: 'Stochastic', description: 'Stochastic oscillator (SlowK, SlowD)', tier: 'free', category: 'technicals' },
  { function: 'ADX', label: 'ADX', description: 'Average Directional Index', tier: 'free', category: 'technicals' },
  { function: 'ATR', label: 'ATR', description: 'Average True Range', tier: 'free', category: 'technicals' },
  { function: 'OBV', label: 'OBV', description: 'On Balance Volume', tier: 'free', category: 'technicals' },

  // Economic Indicators
  { function: 'REAL_GDP', label: 'Real GDP', description: 'US Real GDP (quarterly/annual)', tier: 'free', category: 'economic' },
  { function: 'INFLATION', label: 'Inflation', description: 'US annual inflation rate', tier: 'free', category: 'economic' },
  { function: 'CPI', label: 'CPI', description: 'Consumer Price Index', tier: 'free', category: 'economic' },
  { function: 'FEDERAL_FUNDS_RATE', label: 'Fed Funds Rate', description: 'Federal funds effective rate', tier: 'free', category: 'economic' },
  { function: 'TREASURY_YIELD', label: 'Treasury Yield', description: 'US Treasury yield curve', tier: 'free', category: 'economic' },
  { function: 'UNEMPLOYMENT', label: 'Unemployment', description: 'US unemployment rate', tier: 'free', category: 'economic' },

  // Commodities
  { function: 'WTI', label: 'Crude Oil (WTI)', description: 'West Texas Intermediate price', tier: 'free', category: 'commodities' },
  { function: 'BRENT', label: 'Crude Oil (Brent)', description: 'Brent crude price', tier: 'free', category: 'commodities' },
  { function: 'NATURAL_GAS', label: 'Natural Gas', description: 'Henry Hub natural gas price', tier: 'free', category: 'commodities' },
  { function: 'COPPER', label: 'Copper', description: 'Global copper price', tier: 'free', category: 'commodities' },
  { function: 'ALUMINUM', label: 'Aluminum', description: 'Global aluminum price', tier: 'free', category: 'commodities' },

  // Options (all premium)
  { function: 'REALTIME_OPTIONS', label: 'Realtime Options', description: 'Live option chain with greeks', tier: 'premium', category: 'options' },
  { function: 'HISTORICAL_OPTIONS', label: 'Historical Options', description: 'Options data since 2008', tier: 'premium', category: 'options' },
];
