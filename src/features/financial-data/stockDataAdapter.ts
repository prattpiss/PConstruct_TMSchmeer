/* ============================================================
   STOCK DATA ADAPTER
   ============================================================
   Fetches stock JSON files from public/data/stock_data/.
   Lazy-loads individual files on demand.
   ============================================================ */

import type {
  StockMetadata,
  StockSummary,
  StockProfile,
  StockStatistics,
  StockCatalogEntry,
  StockCatalogMetrics,
  StockSubTab,
  StockDataFiles,
  StockHistorical,
} from '../../domain/stockData.types';
import { parseMetricValue, emptyMetrics } from '../../domain/stockData.types';

const BASE_PATH = `${import.meta.env.BASE_URL}data/stock_data`.replace(/\/\//g, '/');

// ── Known tickers (hardcoded for preset dataset) ────────────

const KNOWN_TICKERS = [
  'AAPL', 'MSTR', 'TSM', 'NOVO-B.CO',
  '600941.SS', 'BRYN.F', 'NFC1.F', 'TSFA.F',
  'XONA.F', 'AZULD',
] as const;

// ── File → Tab mapping ─────────────────────────────────────

const FILE_TAB_MAP: Array<{ file: string; tab: StockSubTab }> = [
  { file: 'statistics.json', tab: 'statistics' },
  { file: 'financials.json', tab: 'financials' },
  { file: 'holders.json', tab: 'holders' },
  { file: 'analysis.json', tab: 'analysis' },
  { file: 'historical.json', tab: 'historical' },
  { file: 'options_default.json', tab: 'options' },
];

// ── Fetch helper ────────────────────────────────────────────

async function fetchJSON<T>(symbol: string, file: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE_PATH}/${symbol}/${file}`);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** HEAD request — checks if a file exists without downloading it */
async function fileExists(symbol: string, file: string): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_PATH}/${symbol}/${file}`, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

// ── Public API ──────────────────────────────────────────────

/** Fetch a specific JSON file for a ticker */
export async function fetchStockFile<K extends keyof StockDataFiles>(
  symbol: string,
  fileKey: K,
): Promise<StockDataFiles[K]> {
  const fileMap: Record<string, string> = {
    metadata: 'metadata.json',
    summary: 'summary.json',
    profile: 'profile.json',
    statistics: 'statistics.json',
    financials: 'financials.json',
    holders: 'holders.json',
    analysis: 'analysis.json',
    historical: 'historical.json',
    options: 'options_default.json',
  };
  return fetchJSON(symbol, fileMap[fileKey]) as Promise<StockDataFiles[K]>;
}

/** Derive a lightweight catalog entry from summary + profile + statistics + detected files */
function buildCatalogEntry(
  symbol: string,
  summary: StockSummary | null,
  profile: StockProfile | null,
  statistics: StockStatistics | null,
  _metadata: StockMetadata | null,
  detectedTabs: StockSubTab[],
): StockCatalogEntry {
  // Extract company name from profile description (first sentence)
  let name = symbol;
  if (profile?.description) {
    const firstSentence = profile.description.split('. ')[0];
    const match = firstSentence.match(/^(.+?)\s+(designs|is|provides|develops|operates|manufactures|engages|offers|focuses|serves)/i);
    name = match ? match[1] : firstSentence.slice(0, 40);
  }

  const marketCap = summary?.sections?.valuation_measures?.data?.market_cap?.value ?? '—';

  // Always include overview + summary + profile, then add file-detected tabs, then charting
  const availableTabs: StockSubTab[] = ['overview', 'summary'];
  if (profile) availableTabs.push('profile');
  availableTabs.push('charting');
  availableTabs.push(...detectedTabs);

  // ── Extract rich metrics ──────────────────────────
  const metrics = extractMetrics(summary, profile, statistics);

  return {
    symbol,
    name,
    sector: profile?.company_profile?.sector ?? '—',
    industry: profile?.company_profile?.industry ?? '—',
    marketCap,
    lastPrice: '—',
    availableTabs,
    metrics,
  };
}

// ── Helper: safe accessor for summary section data ──────────

function sumVal(summary: StockSummary | null, section: string, key: string): string {
  const s = summary?.sections as Record<string, { data: Record<string, { value: string }> }> | undefined;
  return s?.[section]?.data?.[key]?.value ?? '';
}

// ── Helper: safe accessor for statistics section data ───────

function statVal(statistics: StockStatistics | null, section: string, key: string): string {
  if (!statistics?.sections) return '';
  const sec = statistics.sections[section];
  if (!sec?.data) return '';
  const entry = sec.data[key];
  if (!entry) return '';
  // Single value or timeseries — check shape
  if ('value' in entry) return (entry as { value: string }).value;
  if ('timeseries' in entry) {
    const ts = (entry as { timeseries: Record<string, string> }).timeseries;
    return ts['current'] ?? Object.values(ts)[0] ?? '';
  }
  return '';
}

// ── Extract all metrics from summary + profile + statistics ─

function extractMetrics(
  summary: StockSummary | null,
  profile: StockProfile | null,
  statistics: StockStatistics | null,
): StockCatalogMetrics {
  const m = emptyMetrics();
  const p = parseMetricValue;

  // ── Valuation (from summary) ──────────────────────
  m.marketCapNum       = p(sumVal(summary, 'valuation_measures', 'market_cap'));
  m.enterpriseValue    = p(sumVal(summary, 'valuation_measures', 'enterprise_value'));
  m.trailingPE         = p(sumVal(summary, 'valuation_measures', 'trailing_p/e'));
  m.forwardPE          = p(sumVal(summary, 'valuation_measures', 'forward_p/e'));
  m.pegRatio           = p(sumVal(summary, 'valuation_measures', 'peg_ratio_5yr_expected'));
  m.priceSales         = p(sumVal(summary, 'valuation_measures', 'price/sales_ttm'));
  m.priceBook          = p(sumVal(summary, 'valuation_measures', 'price/book_mrq'));
  m.evRevenue          = p(sumVal(summary, 'valuation_measures', 'enterprise_value/revenue'));
  m.evEbitda           = p(sumVal(summary, 'valuation_measures', 'enterprise_value/ebitda'));

  // ── Profitability (from summary + statistics) ─────
  m.profitMargin       = p(sumVal(summary, 'financial_highlights', 'profit_margin'));
  m.returnOnAssets     = p(sumVal(summary, 'financial_highlights', 'return_on_assets_ttm'));
  m.returnOnEquity     = p(sumVal(summary, 'financial_highlights', 'return_on_equity_ttm'));
  m.operatingMargin    = p(statVal(statistics, 'profitability', 'operating_margin_ttm'));

  // ── Income (from summary + statistics) ────────────
  m.revenue            = p(sumVal(summary, 'financial_highlights', 'revenue_ttm'));
  m.netIncome          = p(sumVal(summary, 'financial_highlights', 'net_income_avi_to_common_ttm'));
  m.dilutedEPS         = p(sumVal(summary, 'financial_highlights', 'diluted_eps_ttm'));
  m.revenuePerShare    = p(statVal(statistics, 'income_statement', 'revenue_per_share_ttm'));
  m.revenueGrowthQoQ   = p(statVal(statistics, 'income_statement', 'quarterly_revenue_growth_yoy'));
  m.grossProfit        = p(statVal(statistics, 'income_statement', 'gross_profit_ttm'));
  m.ebitda             = p(statVal(statistics, 'income_statement', 'ebitda'));
  m.earningsGrowthQoQ  = p(statVal(statistics, 'income_statement', 'quarterly_earnings_growth_yoy'));

  // ── Balance Sheet (from summary + statistics) ─────
  m.totalCash          = p(sumVal(summary, 'financial_highlights', 'total_cash_mrq'));
  m.debtToEquity       = p(sumVal(summary, 'financial_highlights', 'total_debt/equity_mrq'));
  m.totalCashPerShare  = p(statVal(statistics, 'balance_sheet', 'total_cash_per_share_mrq'));
  m.totalDebt          = p(statVal(statistics, 'balance_sheet', 'total_debt_mrq'));
  m.currentRatio       = p(statVal(statistics, 'balance_sheet', 'current_ratio_mrq'));
  m.bookValuePerShare  = p(statVal(statistics, 'balance_sheet', 'book_value_per_share_mrq'));

  // ── Cash Flow (from summary + statistics) ─────────
  m.leveredFreeCashFlow = p(sumVal(summary, 'financial_highlights', 'levered_free_cash_flow_ttm'));
  m.operatingCashFlow  = p(statVal(statistics, 'cash_flow_statement', 'operating_cash_flow_ttm'));

  // ── Trading / Price (from statistics) ─────────────
  m.beta               = p(statVal(statistics, 'stock_price_history', 'beta_5y_monthly'));
  m.fiftyTwoWeekChange = p(statVal(statistics, 'stock_price_history', '2_week_change_3'));
  m.fiftyTwoWeekHigh   = p(statVal(statistics, 'stock_price_history', '2_week_high_3'));
  m.fiftyTwoWeekLow    = p(statVal(statistics, 'stock_price_history', '2_week_low_3'));
  m.fiftyDayMA         = p(statVal(statistics, 'stock_price_history', '0_day_moving_average_3'));
  m.twoHundredDayMA    = p(statVal(statistics, 'stock_price_history', '00_day_moving_average_3'));

  // ── Volume / Shares (from statistics) ─────────────
  m.avgVolume3m        = p(statVal(statistics, 'share_statistics', 'avg_vol_3_month_3'));
  m.avgVolume10d       = p(statVal(statistics, 'share_statistics', 'avg_vol_10_day_3'));
  m.sharesOutstanding  = p(statVal(statistics, 'share_statistics', 'shares_outstanding_5'));
  m.floatShares        = p(statVal(statistics, 'share_statistics', 'float_8'));

  // ── Ownership (from statistics) ───────────────────
  m.heldByInsiders     = p(statVal(statistics, 'share_statistics', '%_held_by_insiders_1'));
  m.heldByInstitutions = p(statVal(statistics, 'share_statistics', '%_held_by_institutions_1'));
  m.shortRatio         = p(statVal(statistics, 'share_statistics', 'short_ratio_12_31_2025_4'));
  m.shortPercentFloat  = p(statVal(statistics, 'share_statistics', 'short_%_of_float_12_31_2025_4'));

  // ── Dividends (from statistics) ───────────────────
  m.dividendYield      = p(statVal(statistics, 'dividends_splits', 'forward_annual_dividend_yield_4'));
  m.payoutRatio        = p(statVal(statistics, 'dividends_splits', 'payout_ratio_4'));
  m.hasDividend        = !isNaN(m.dividendYield) && m.dividendYield > 0;
  m.lastSplitFactor    = statVal(statistics, 'dividends_splits', 'last_split_factor_2') || '—';

  // ── Company (from profile) ────────────────────────
  m.employees          = profile?.company_profile?.full_time_employees ?? NaN;
  m.governanceScore    = profile?.corporate_governance?.quality_score ?? NaN;
  // Extract country from address (last part after last comma)
  const addr = profile?.company_profile?.address ?? '';
  const parts = addr.split(/\s{2,}|,\s*/);
  m.country            = parts.length > 0 ? parts[parts.length - 1].trim() : '—';

  return m;
}

/** Load catalog: fetch summary + profile + statistics + metadata for all tickers, detect available files */
export async function loadStockCatalog(): Promise<StockCatalogEntry[]> {
  const entries = await Promise.all(
    KNOWN_TICKERS.map(async (symbol) => {
      // Fetch core data + probe which files exist (HEAD requests)
      const [summary, profile, statistics, metadata, ...fileChecks] = await Promise.all([
        fetchStockFile(symbol, 'summary'),
        fetchStockFile(symbol, 'profile'),
        fetchStockFile(symbol, 'statistics'),
        fetchStockFile(symbol, 'metadata'),
        ...FILE_TAB_MAP.map(({ file }) => fileExists(symbol, file)),
      ]);

      // Build list of tabs whose files actually exist on disk
      const detectedTabs: StockSubTab[] = [];
      FILE_TAB_MAP.forEach(({ tab }, i) => {
        if (fileChecks[i]) detectedTabs.push(tab);
      });

      return buildCatalogEntry(symbol, summary, profile, statistics, metadata, detectedTabs);
    }),
  );
  return entries;
}

/** Get last price from historical data (first row = most recent) */
export function extractLastPrice(hist: StockHistorical | null): string {
  if (!hist) return '—';
  // Wrapped format: { data: [{ filters: { history: { rows } } }] }
  if ('data' in hist && Array.isArray(hist.data) && hist.data[0]?.filters?.history?.rows?.[0]) {
    return hist.data[0].filters.history.rows[0].close;
  }
  // Flat format: { filters: { history: { rows } } }
  if ('filters' in hist && !Array.isArray(hist.filters)) {
    const h = (hist.filters as { history: { rows: { close: string }[] } })?.history;
    if (h?.rows?.[0]) return h.rows[0].close;
  }
  return '—';
}
