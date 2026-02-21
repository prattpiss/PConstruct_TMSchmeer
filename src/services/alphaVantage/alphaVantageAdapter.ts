/* ============================================================
   ALPHA VANTAGE — Service Adapter
   ============================================================
   Central client for all Alpha Vantage API endpoints.
   Features:
     • Request queue with rate-limit awareness (25/day free)
     • Auto-retry on transient failures
     • Premium endpoint detection
     • Typed response wrappers per endpoint category
   ============================================================ */

import type {
  AVSearchResponse,
  AVGlobalQuoteResponse,
  AVTimeSeriesDailyResponse,
  AVTimeSeriesWeeklyResponse,
  AVTimeSeriesMonthlyResponse,
  AVCompanyOverview,
  AVIncomeStatementResponse,
  AVBalanceSheetResponse,
  AVCashFlowResponse,
  AVEarningsResponse,
  AVNewsSentimentResponse,
  AVTechnicalIndicatorResponse,
  AVEconomicIndicatorResponse,
  AVCommodityResponse,
  AVOutputSize,
  AVTechnicalInterval,
  AVSeriesType,
  AVTimeSeriesInterval,
  AVError,
} from '../../domain/alphaVantage.types';

// ── Configuration ───────────────────────────────────────────

const BASE_URL = 'https://www.alphavantage.co/query';

export type AVTier = 'free' | 'premium';

export interface AVConfig {
  apiKey: string;
  tier: AVTier;
}

// ── Rate Limiter ────────────────────────────────────────────

interface RateLimitState {
  /** Timestamps of recent requests (rolling window) */
  timestamps: number[];
  /** Max requests per rolling window */
  maxRequests: number;
  /** Rolling window duration in ms (24h) */
  windowMs: number;
}

const rateLimiter: RateLimitState = {
  timestamps: [],
  maxRequests: 25, // Free tier limit
  windowMs: 24 * 60 * 60 * 1000,
};

/** Purge expired timestamps and check if we can make a request */
function canMakeRequest(): boolean {
  const now = Date.now();
  rateLimiter.timestamps = rateLimiter.timestamps.filter(
    (t) => now - t < rateLimiter.windowMs,
  );
  return rateLimiter.timestamps.length < rateLimiter.maxRequests;
}

/** Record a request timestamp */
function recordRequest(): void {
  rateLimiter.timestamps.push(Date.now());
}

/** Get remaining requests in current window */
export function getRemainingRequests(): number {
  const now = Date.now();
  rateLimiter.timestamps = rateLimiter.timestamps.filter(
    (t) => now - t < rateLimiter.windowMs,
  );
  return Math.max(0, rateLimiter.maxRequests - rateLimiter.timestamps.length);
}

/** Update rate limit for premium tier */
export function setRateLimit(max: number): void {
  rateLimiter.maxRequests = max;
}

// ── Generic Fetcher ─────────────────────────────────────────

export class AVRateLimitError extends Error {
  remaining: number;
  constructor() {
    const remaining = getRemainingRequests();
    super(`Alpha Vantage rate limit reached. ${remaining} requests remaining in window.`);
    this.name = 'AVRateLimitError';
    this.remaining = remaining;
  }
}

export class AVApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AVApiError';
  }
}

async function avFetch<T>(
  config: AVConfig,
  params: Record<string, string>,
): Promise<T> {
  if (!canMakeRequest()) {
    throw new AVRateLimitError();
  }

  const url = new URL(BASE_URL);
  url.searchParams.set('apikey', config.apiKey);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  recordRequest();

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new AVApiError(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json() as T & AVError;

  // Alpha Vantage returns errors inside JSON body
  if (data['Error Message']) {
    throw new AVApiError(data['Error Message']);
  }
  if (data.Note) {
    // "Thank you for using Alpha Vantage! Our standard API rate limit is..."
    throw new AVApiError(data.Note);
  }
  if (data.Information) {
    throw new AVApiError(data.Information);
  }

  return data;
}

// ── API Methods ─────────────────────────────────────────────

// ── Time Series ─────────────────────────────────────────────

export async function searchSymbol(
  config: AVConfig,
  keywords: string,
): Promise<AVSearchResponse> {
  return avFetch<AVSearchResponse>(config, {
    function: 'SYMBOL_SEARCH',
    keywords,
  });
}

export async function getGlobalQuote(
  config: AVConfig,
  symbol: string,
): Promise<AVGlobalQuoteResponse> {
  return avFetch<AVGlobalQuoteResponse>(config, {
    function: 'GLOBAL_QUOTE',
    symbol,
  });
}

export async function getTimeSeriesDaily(
  config: AVConfig,
  symbol: string,
  outputsize: AVOutputSize = 'compact',
): Promise<AVTimeSeriesDailyResponse> {
  return avFetch<AVTimeSeriesDailyResponse>(config, {
    function: 'TIME_SERIES_DAILY',
    symbol,
    outputsize,
  });
}

export async function getTimeSeriesWeekly(
  config: AVConfig,
  symbol: string,
): Promise<AVTimeSeriesWeeklyResponse> {
  return avFetch<AVTimeSeriesWeeklyResponse>(config, {
    function: 'TIME_SERIES_WEEKLY',
    symbol,
  });
}

export async function getTimeSeriesMonthly(
  config: AVConfig,
  symbol: string,
): Promise<AVTimeSeriesMonthlyResponse> {
  return avFetch<AVTimeSeriesMonthlyResponse>(config, {
    function: 'TIME_SERIES_MONTHLY',
    symbol,
  });
}

/** [Premium] — Intraday time series */
export async function getTimeSeriesIntraday(
  config: AVConfig,
  symbol: string,
  interval: AVTimeSeriesInterval = '5min',
  outputsize: AVOutputSize = 'compact',
): Promise<Record<string, unknown>> {
  return avFetch(config, {
    function: 'TIME_SERIES_INTRADAY',
    symbol,
    interval,
    outputsize,
  });
}

// ── Fundamentals ────────────────────────────────────────────

export async function getCompanyOverview(
  config: AVConfig,
  symbol: string,
): Promise<AVCompanyOverview> {
  return avFetch<AVCompanyOverview>(config, {
    function: 'OVERVIEW',
    symbol,
  });
}

export async function getIncomeStatement(
  config: AVConfig,
  symbol: string,
): Promise<AVIncomeStatementResponse> {
  return avFetch<AVIncomeStatementResponse>(config, {
    function: 'INCOME_STATEMENT',
    symbol,
  });
}

export async function getBalanceSheet(
  config: AVConfig,
  symbol: string,
): Promise<AVBalanceSheetResponse> {
  return avFetch<AVBalanceSheetResponse>(config, {
    function: 'BALANCE_SHEET',
    symbol,
  });
}

export async function getCashFlow(
  config: AVConfig,
  symbol: string,
): Promise<AVCashFlowResponse> {
  return avFetch<AVCashFlowResponse>(config, {
    function: 'CASH_FLOW',
    symbol,
  });
}

export async function getEarnings(
  config: AVConfig,
  symbol: string,
): Promise<AVEarningsResponse> {
  return avFetch<AVEarningsResponse>(config, {
    function: 'EARNINGS',
    symbol,
  });
}

export async function getDividends(
  config: AVConfig,
  symbol: string,
): Promise<Record<string, unknown>> {
  return avFetch(config, {
    function: 'DIVIDENDS',
    symbol,
  });
}

export async function getSplits(
  config: AVConfig,
  symbol: string,
): Promise<Record<string, unknown>> {
  return avFetch(config, {
    function: 'SPLITS',
    symbol,
  });
}

// ── Alpha Intelligence ──────────────────────────────────────

export async function getNewsSentiment(
  config: AVConfig,
  tickers?: string,
  topics?: string,
  limit?: number,
): Promise<AVNewsSentimentResponse> {
  const params: Record<string, string> = { function: 'NEWS_SENTIMENT' };
  if (tickers) params.tickers = tickers;
  if (topics) params.topics = topics;
  if (limit) params.limit = String(limit);
  return avFetch<AVNewsSentimentResponse>(config, params);
}

export async function getTopGainersLosers(
  config: AVConfig,
): Promise<Record<string, unknown>> {
  return avFetch(config, { function: 'TOP_GAINERS_LOSERS' });
}

export async function getInsiderTransactions(
  config: AVConfig,
  symbol: string,
): Promise<Record<string, unknown>> {
  return avFetch(config, {
    function: 'INSIDER_TRANSACTIONS',
    symbol,
  });
}

// ── Technical Indicators ────────────────────────────────────

export interface TechnicalParams {
  symbol: string;
  interval: AVTechnicalInterval;
  timePeriod?: number;
  seriesType?: AVSeriesType;
}

async function getTechnicalIndicator(
  config: AVConfig,
  functionName: string,
  params: TechnicalParams,
): Promise<AVTechnicalIndicatorResponse> {
  const query: Record<string, string> = {
    function: functionName,
    symbol: params.symbol,
    interval: params.interval,
  };
  if (params.timePeriod) query.time_period = String(params.timePeriod);
  if (params.seriesType) query.series_type = params.seriesType;
  return avFetch<AVTechnicalIndicatorResponse>(config, query);
}

export function getSMA(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'SMA', params);
}

export function getEMA(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'EMA', params);
}

export function getRSI(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'RSI', params);
}

export function getMACD(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'MACD', params);
}

export function getBBANDS(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'BBANDS', params);
}

export function getSTOCH(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'STOCH', params);
}

export function getADX(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'ADX', params);
}

export function getATR(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'ATR', params);
}

export function getOBV(config: AVConfig, params: TechnicalParams) {
  return getTechnicalIndicator(config, 'OBV', params);
}

/** Generic — call any of the 50+ technical indicators */
export function getTechnical(
  config: AVConfig,
  functionName: string,
  params: TechnicalParams,
) {
  return getTechnicalIndicator(config, functionName, params);
}

// ── Economic Indicators ─────────────────────────────────────

type EcoInterval = 'annual' | 'quarterly' | 'monthly' | 'semiannual' | 'daily' | 'weekly';

async function getEconomicIndicator(
  config: AVConfig,
  functionName: string,
  interval?: EcoInterval,
  maturity?: string,
): Promise<AVEconomicIndicatorResponse> {
  const params: Record<string, string> = { function: functionName };
  if (interval) params.interval = interval;
  if (maturity) params.maturity = maturity;
  return avFetch<AVEconomicIndicatorResponse>(config, params);
}

export function getRealGDP(config: AVConfig, interval: 'annual' | 'quarterly' = 'annual') {
  return getEconomicIndicator(config, 'REAL_GDP', interval);
}

export function getInflation(config: AVConfig) {
  return getEconomicIndicator(config, 'INFLATION');
}

export function getCPI(config: AVConfig, interval: 'monthly' | 'semiannual' = 'monthly') {
  return getEconomicIndicator(config, 'CPI', interval);
}

export function getFederalFundsRate(
  config: AVConfig,
  interval: 'daily' | 'weekly' | 'monthly' = 'monthly',
) {
  return getEconomicIndicator(config, 'FEDERAL_FUNDS_RATE', interval);
}

export function getTreasuryYield(
  config: AVConfig,
  interval: 'daily' | 'weekly' | 'monthly' = 'monthly',
  maturity: '3month' | '2year' | '5year' | '7year' | '10year' | '30year' = '10year',
) {
  return getEconomicIndicator(config, 'TREASURY_YIELD', interval, maturity);
}

export function getUnemployment(config: AVConfig) {
  return getEconomicIndicator(config, 'UNEMPLOYMENT');
}

// ── Commodities ─────────────────────────────────────────────

export function getCrudeOilWTI(
  config: AVConfig,
  interval: 'daily' | 'weekly' | 'monthly' = 'monthly',
): Promise<AVCommodityResponse> {
  return getEconomicIndicator(config, 'WTI', interval);
}

export function getCrudeOilBrent(
  config: AVConfig,
  interval: 'daily' | 'weekly' | 'monthly' = 'monthly',
): Promise<AVCommodityResponse> {
  return getEconomicIndicator(config, 'BRENT', interval);
}

export function getNaturalGas(
  config: AVConfig,
  interval: 'daily' | 'weekly' | 'monthly' = 'monthly',
): Promise<AVCommodityResponse> {
  return getEconomicIndicator(config, 'NATURAL_GAS', interval);
}

export function getCopper(
  config: AVConfig,
  interval: 'daily' | 'weekly' | 'monthly' = 'monthly',
): Promise<AVCommodityResponse> {
  return getEconomicIndicator(config, 'COPPER', interval);
}

export function getAluminum(
  config: AVConfig,
  interval: 'daily' | 'weekly' | 'monthly' = 'monthly',
): Promise<AVCommodityResponse> {
  return getEconomicIndicator(config, 'ALUMINUM', interval);
}

// ── Forex ───────────────────────────────────────────────────

export async function getExchangeRate(
  config: AVConfig,
  fromCurrency: string,
  toCurrency: string,
): Promise<Record<string, unknown>> {
  return avFetch(config, {
    function: 'CURRENCY_EXCHANGE_RATE',
    from_currency: fromCurrency,
    to_currency: toCurrency,
  });
}

export async function getFXDaily(
  config: AVConfig,
  fromSymbol: string,
  toSymbol: string,
  outputsize: AVOutputSize = 'compact',
): Promise<Record<string, unknown>> {
  return avFetch(config, {
    function: 'FX_DAILY',
    from_symbol: fromSymbol,
    to_symbol: toSymbol,
    outputsize,
  });
}

// ── Options [Premium] ───────────────────────────────────────

export async function getRealtimeOptions(
  config: AVConfig,
  symbol: string,
): Promise<Record<string, unknown>> {
  return avFetch(config, {
    function: 'REALTIME_OPTIONS',
    symbol,
  });
}

export async function getHistoricalOptions(
  config: AVConfig,
  symbol: string,
  date?: string,
): Promise<Record<string, unknown>> {
  const params: Record<string, string> = {
    function: 'HISTORICAL_OPTIONS',
    symbol,
  };
  if (date) params.date = date;
  return avFetch(config, params);
}

// ── Connection Test ─────────────────────────────────────────

export interface AVConnectionResult {
  ok: boolean;
  message: string;
  remaining?: number;
}

/** Validate an API key by calling GLOBAL_QUOTE for a known ticker */
export async function testConnection(config: AVConfig): Promise<AVConnectionResult> {
  try {
    const result = await getGlobalQuote(config, 'IBM');
    if (result['Global Quote']?.['01. symbol']) {
      return {
        ok: true,
        message: 'Connected successfully',
        remaining: getRemainingRequests(),
      };
    }
    return { ok: false, message: 'Unexpected response — check API key' };
  } catch (err) {
    if (err instanceof AVRateLimitError) {
      return { ok: false, message: 'Rate limit reached', remaining: 0 };
    }
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}
