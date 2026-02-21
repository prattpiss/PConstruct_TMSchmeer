/* ============================================================
   STOCK CATALOG FILTER LOGIC
   ============================================================
   Types, constants, and utility functions for stock catalog
   filtering. Extracted from StockCatalogFilters.tsx so that
   component files export only React components (Fast Refresh).
   ============================================================ */

import type { StockCatalogEntry, StockSubTab } from '../../../domain/stockData.types';

// ── Filter State ────────────────────────────────────────────

/** A range filter: optional min and/or max */
export interface RangeFilter {
  min: string;
  max: string;
}

export const EMPTY_RANGE: RangeFilter = { min: '', max: '' };

export interface CatalogFilters {
  sectors: Set<string>;
  industries: Set<string>;
  countries: Set<string>;
  marketCapBuckets: Set<string>;
  requiredTabs: Set<StockSubTab>;
  hasDividend: 'any' | 'yes' | 'no';
  trailingPE: RangeFilter;
  forwardPE: RangeFilter;
  pegRatio: RangeFilter;
  priceBook: RangeFilter;
  priceSales: RangeFilter;
  evEbitda: RangeFilter;
  profitMargin: RangeFilter;
  operatingMargin: RangeFilter;
  returnOnAssets: RangeFilter;
  returnOnEquity: RangeFilter;
  revenueGrowthQoQ: RangeFilter;
  earningsGrowthQoQ: RangeFilter;
  dividendYield: RangeFilter;
  payoutRatio: RangeFilter;
  debtToEquity: RangeFilter;
  currentRatio: RangeFilter;
  beta: RangeFilter;
  fiftyTwoWeekChange: RangeFilter;
  heldByInsiders: RangeFilter;
  heldByInstitutions: RangeFilter;
  shortPercentFloat: RangeFilter;
  employees: RangeFilter;
  sortBy: SortField;
  sortDir: 'asc' | 'desc';
}

export type SortField =
  | 'symbol' | 'name' | 'sector' | 'marketCap'
  | 'trailingPE' | 'forwardPE' | 'pegRatio' | 'priceBook' | 'priceSales'
  | 'profitMargin' | 'operatingMargin' | 'returnOnAssets' | 'returnOnEquity'
  | 'revenue' | 'netIncome' | 'dilutedEPS' | 'revenueGrowth' | 'earningsGrowth'
  | 'dividendYield' | 'payoutRatio'
  | 'debtToEquity' | 'currentRatio'
  | 'beta' | 'fiftyTwoWeekChange'
  | 'heldByInsiders' | 'heldByInstitutions' | 'shortPercentFloat'
  | 'employees';

export const SORT_OPTIONS: Array<{ value: SortField; label: string; group: string }> = [
  { value: 'symbol',            label: 'Symbol',              group: 'General' },
  { value: 'name',              label: 'Name',                group: 'General' },
  { value: 'sector',            label: 'Sector',              group: 'General' },
  { value: 'marketCap',         label: 'Market Cap',          group: 'General' },
  { value: 'employees',         label: 'Employees',           group: 'General' },
  { value: 'trailingPE',        label: 'Trailing P/E',        group: 'Valuation' },
  { value: 'forwardPE',         label: 'Forward P/E',         group: 'Valuation' },
  { value: 'pegRatio',          label: 'PEG Ratio',           group: 'Valuation' },
  { value: 'priceBook',         label: 'Price/Book',          group: 'Valuation' },
  { value: 'priceSales',        label: 'Price/Sales',         group: 'Valuation' },
  { value: 'profitMargin',      label: 'Profit Margin',       group: 'Profitability' },
  { value: 'operatingMargin',   label: 'Operating Margin',    group: 'Profitability' },
  { value: 'returnOnAssets',    label: 'ROA',                 group: 'Profitability' },
  { value: 'returnOnEquity',    label: 'ROE',                 group: 'Profitability' },
  { value: 'revenue',           label: 'Revenue',             group: 'Income' },
  { value: 'netIncome',         label: 'Net Income',          group: 'Income' },
  { value: 'dilutedEPS',        label: 'Diluted EPS',         group: 'Income' },
  { value: 'revenueGrowth',     label: 'Revenue Growth QoQ',  group: 'Growth' },
  { value: 'earningsGrowth',    label: 'Earnings Growth QoQ', group: 'Growth' },
  { value: 'dividendYield',     label: 'Dividend Yield',      group: 'Dividends' },
  { value: 'payoutRatio',       label: 'Payout Ratio',        group: 'Dividends' },
  { value: 'debtToEquity',      label: 'Debt/Equity',         group: 'Financial Health' },
  { value: 'currentRatio',      label: 'Current Ratio',       group: 'Financial Health' },
  { value: 'beta',              label: 'Beta',                group: 'Trading' },
  { value: 'fiftyTwoWeekChange', label: '52W Change %',       group: 'Trading' },
  { value: 'heldByInsiders',    label: 'Insider Ownership %', group: 'Ownership' },
  { value: 'heldByInstitutions', label: 'Institutional %',    group: 'Ownership' },
  { value: 'shortPercentFloat', label: 'Short % of Float',    group: 'Ownership' },
];

export const DEFAULT_FILTERS: CatalogFilters = {
  sectors: new Set(), industries: new Set(), countries: new Set(),
  marketCapBuckets: new Set(), requiredTabs: new Set(),
  hasDividend: 'any',
  trailingPE: EMPTY_RANGE, forwardPE: EMPTY_RANGE, pegRatio: EMPTY_RANGE,
  priceBook: EMPTY_RANGE, priceSales: EMPTY_RANGE, evEbitda: EMPTY_RANGE,
  profitMargin: EMPTY_RANGE, operatingMargin: EMPTY_RANGE,
  returnOnAssets: EMPTY_RANGE, returnOnEquity: EMPTY_RANGE,
  revenueGrowthQoQ: EMPTY_RANGE, earningsGrowthQoQ: EMPTY_RANGE,
  dividendYield: EMPTY_RANGE, payoutRatio: EMPTY_RANGE,
  debtToEquity: EMPTY_RANGE, currentRatio: EMPTY_RANGE,
  beta: EMPTY_RANGE, fiftyTwoWeekChange: EMPTY_RANGE,
  heldByInsiders: EMPTY_RANGE, heldByInstitutions: EMPTY_RANGE,
  shortPercentFloat: EMPTY_RANGE,
  employees: EMPTY_RANGE,
  sortBy: 'symbol', sortDir: 'asc',
};

// ── Market Cap Classification ───────────────────────────────

interface MarketCapBucket {
  id: string;
  label: string;
  min: number;
  max: number;
}

export const MARKET_CAP_BUCKETS: MarketCapBucket[] = [
  { id: 'mega',    label: 'Mega (>$200B)',      min: 200e9,  max: Infinity },
  { id: 'large',   label: 'Large ($10B–$200B)', min: 10e9,   max: 200e9 },
  { id: 'mid',     label: 'Mid ($2B–$10B)',      min: 2e9,    max: 10e9 },
  { id: 'small',   label: 'Small ($300M–$2B)',   min: 300e6,  max: 2e9 },
  { id: 'micro',   label: 'Micro (<$300M)',      min: 0,      max: 300e6 },
  { id: 'unknown', label: 'Unknown / N/A',       min: -1,     max: -1 },
];

export const TAB_LABELS: Record<StockSubTab, string> = {
  overview: 'Overview', summary: 'Summary', profile: 'Profile',
  charting: 'Charting', statistics: 'Statistics',
  financials: 'Financials', holders: 'Holders', analysis: 'Analysis',
  historical: 'Historical', options: 'Options',
};

export function classifyMarketCap(mcNum: number): string {
  if (isNaN(mcNum) || mcNum < 0) return 'unknown';
  for (const b of MARKET_CAP_BUCKETS) {
    if (b.id === 'unknown') continue;
    if (mcNum >= b.min && mcNum < b.max) return b.id;
  }
  return 'unknown';
}

// ── Range check helper ──────────────────────────────────────

function inRange(value: number, range: RangeFilter): boolean {
  if (range.min === '' && range.max === '') return true;
  if (isNaN(value)) return false;
  const min = range.min !== '' ? parseFloat(range.min) : -Infinity;
  const max = range.max !== '' ? parseFloat(range.max) : Infinity;
  if (isNaN(min) || isNaN(max)) return true;
  return value >= min && value <= max;
}

export function isRangeActive(r: RangeFilter): boolean {
  return r.min !== '' || r.max !== '';
}

// ── Sort field → metric value ───────────────────────────────

function getSortValue(entry: StockCatalogEntry, field: SortField): number | string {
  const m = entry.metrics;
  switch (field) {
    case 'symbol': return entry.symbol;
    case 'name': return entry.name;
    case 'sector': return entry.sector;
    case 'marketCap': return m.marketCapNum;
    case 'trailingPE': return m.trailingPE;
    case 'forwardPE': return m.forwardPE;
    case 'pegRatio': return m.pegRatio;
    case 'priceBook': return m.priceBook;
    case 'priceSales': return m.priceSales;
    case 'profitMargin': return m.profitMargin;
    case 'operatingMargin': return m.operatingMargin;
    case 'returnOnAssets': return m.returnOnAssets;
    case 'returnOnEquity': return m.returnOnEquity;
    case 'revenue': return m.revenue;
    case 'netIncome': return m.netIncome;
    case 'dilutedEPS': return m.dilutedEPS;
    case 'revenueGrowth': return m.revenueGrowthQoQ;
    case 'earningsGrowth': return m.earningsGrowthQoQ;
    case 'dividendYield': return m.dividendYield;
    case 'payoutRatio': return m.payoutRatio;
    case 'debtToEquity': return m.debtToEquity;
    case 'currentRatio': return m.currentRatio;
    case 'beta': return m.beta;
    case 'fiftyTwoWeekChange': return m.fiftyTwoWeekChange;
    case 'heldByInsiders': return m.heldByInsiders;
    case 'heldByInstitutions': return m.heldByInstitutions;
    case 'shortPercentFloat': return m.shortPercentFloat;
    case 'employees': return m.employees;
    default: return entry.symbol;
  }
}

// ── Filter + Sort Logic ─────────────────────────────────────

export function applyFilters(
  catalog: StockCatalogEntry[],
  query: string,
  filters: CatalogFilters,
): StockCatalogEntry[] {
  let results = [...catalog];

  if (query.trim()) {
    const terms = query.toLowerCase().trim().split(/\s+/);
    results = results.filter((entry) => {
      const haystack = [
        entry.symbol, entry.name, entry.sector, entry.industry,
        entry.marketCap, entry.metrics.country,
      ].join(' ').toLowerCase();
      return terms.every((t) => haystack.includes(t));
    });
  }

  if (filters.sectors.size > 0)
    results = results.filter((e) => filters.sectors.has(e.sector));
  if (filters.industries.size > 0)
    results = results.filter((e) => filters.industries.has(e.industry));
  if (filters.countries.size > 0)
    results = results.filter((e) => filters.countries.has(e.metrics.country));
  if (filters.marketCapBuckets.size > 0)
    results = results.filter((e) =>
      filters.marketCapBuckets.has(classifyMarketCap(e.metrics.marketCapNum)));
  if (filters.requiredTabs.size > 0)
    results = results.filter((e) =>
      [...filters.requiredTabs].every((tab) => e.availableTabs.includes(tab)));

  if (filters.hasDividend === 'yes')
    results = results.filter((e) => e.metrics.hasDividend);
  else if (filters.hasDividend === 'no')
    results = results.filter((e) => !e.metrics.hasDividend);

  if (isRangeActive(filters.trailingPE))
    results = results.filter((e) => inRange(e.metrics.trailingPE, filters.trailingPE));
  if (isRangeActive(filters.forwardPE))
    results = results.filter((e) => inRange(e.metrics.forwardPE, filters.forwardPE));
  if (isRangeActive(filters.pegRatio))
    results = results.filter((e) => inRange(e.metrics.pegRatio, filters.pegRatio));
  if (isRangeActive(filters.priceBook))
    results = results.filter((e) => inRange(e.metrics.priceBook, filters.priceBook));
  if (isRangeActive(filters.priceSales))
    results = results.filter((e) => inRange(e.metrics.priceSales, filters.priceSales));
  if (isRangeActive(filters.evEbitda))
    results = results.filter((e) => inRange(e.metrics.evEbitda, filters.evEbitda));

  if (isRangeActive(filters.profitMargin))
    results = results.filter((e) => inRange(e.metrics.profitMargin, filters.profitMargin));
  if (isRangeActive(filters.operatingMargin))
    results = results.filter((e) => inRange(e.metrics.operatingMargin, filters.operatingMargin));
  if (isRangeActive(filters.returnOnAssets))
    results = results.filter((e) => inRange(e.metrics.returnOnAssets, filters.returnOnAssets));
  if (isRangeActive(filters.returnOnEquity))
    results = results.filter((e) => inRange(e.metrics.returnOnEquity, filters.returnOnEquity));

  if (isRangeActive(filters.revenueGrowthQoQ))
    results = results.filter((e) => inRange(e.metrics.revenueGrowthQoQ, filters.revenueGrowthQoQ));
  if (isRangeActive(filters.earningsGrowthQoQ))
    results = results.filter((e) => inRange(e.metrics.earningsGrowthQoQ, filters.earningsGrowthQoQ));

  if (isRangeActive(filters.dividendYield))
    results = results.filter((e) => inRange(e.metrics.dividendYield, filters.dividendYield));
  if (isRangeActive(filters.payoutRatio))
    results = results.filter((e) => inRange(e.metrics.payoutRatio, filters.payoutRatio));

  if (isRangeActive(filters.debtToEquity))
    results = results.filter((e) => inRange(e.metrics.debtToEquity, filters.debtToEquity));
  if (isRangeActive(filters.currentRatio))
    results = results.filter((e) => inRange(e.metrics.currentRatio, filters.currentRatio));

  if (isRangeActive(filters.beta))
    results = results.filter((e) => inRange(e.metrics.beta, filters.beta));
  if (isRangeActive(filters.fiftyTwoWeekChange))
    results = results.filter((e) => inRange(e.metrics.fiftyTwoWeekChange, filters.fiftyTwoWeekChange));

  if (isRangeActive(filters.heldByInsiders))
    results = results.filter((e) => inRange(e.metrics.heldByInsiders, filters.heldByInsiders));
  if (isRangeActive(filters.heldByInstitutions))
    results = results.filter((e) => inRange(e.metrics.heldByInstitutions, filters.heldByInstitutions));
  if (isRangeActive(filters.shortPercentFloat))
    results = results.filter((e) => inRange(e.metrics.shortPercentFloat, filters.shortPercentFloat));

  if (isRangeActive(filters.employees))
    results = results.filter((e) => inRange(e.metrics.employees, filters.employees));

  results.sort((a, b) => {
    const va = getSortValue(a, filters.sortBy);
    const vb = getSortValue(b, filters.sortBy);
    let cmp: number;
    if (typeof va === 'string' && typeof vb === 'string') {
      cmp = va.localeCompare(vb);
    } else {
      const na = typeof va === 'number' ? va : NaN;
      const nb = typeof vb === 'number' ? vb : NaN;
      if (isNaN(na) && isNaN(nb)) cmp = 0;
      else if (isNaN(na)) cmp = 1;
      else if (isNaN(nb)) cmp = -1;
      else cmp = na - nb;
    }
    return filters.sortDir === 'desc' ? -cmp : cmp;
  });

  return results;
}

// ── Active filter count ─────────────────────────────────────

export function activeFilterCount(filters: CatalogFilters): number {
  let c = 0;
  if (filters.sectors.size > 0) c++;
  if (filters.industries.size > 0) c++;
  if (filters.countries.size > 0) c++;
  if (filters.marketCapBuckets.size > 0) c++;
  if (filters.requiredTabs.size > 0) c++;
  if (filters.hasDividend !== 'any') c++;
  const rangeKeys: (keyof CatalogFilters)[] = [
    'trailingPE', 'forwardPE', 'pegRatio', 'priceBook', 'priceSales', 'evEbitda',
    'profitMargin', 'operatingMargin', 'returnOnAssets', 'returnOnEquity',
    'revenueGrowthQoQ', 'earningsGrowthQoQ',
    'dividendYield', 'payoutRatio', 'debtToEquity', 'currentRatio',
    'beta', 'fiftyTwoWeekChange',
    'heldByInsiders', 'heldByInstitutions', 'shortPercentFloat', 'employees',
  ];
  for (const k of rangeKeys) {
    if (isRangeActive(filters[k] as RangeFilter)) c++;
  }
  if (filters.sortBy !== 'symbol' || filters.sortDir !== 'asc') c++;
  return c;
}
