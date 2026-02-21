/* ============================================================
   AV ENDPOINT PICKER
   ============================================================
   Categorized list of all Alpha Vantage endpoints.
   User picks one → triggers a fetch → result goes to parent.
   Premium endpoints are marked with a ★ badge.
   ============================================================ */

import { type FC, useState, useCallback } from 'react';
import { useAlphaVantageStore } from '../../../stores/alphaVantage/alphaVantageStore';
import { AV_ENDPOINTS, type AVEndpointInfo } from '../../../domain/alphaVantage.types';
import * as av from '../../../services/alphaVantage/alphaVantageAdapter';
import type { AVFetchResult } from './AlphaVantageExplorer';

// ── Category metadata ───────────────────────────────────────

const CATEGORY_LABELS: Record<string, { label: string; icon: string }> = {
  timeseries:    { label: 'Time Series',           icon: '◇' },
  fundamentals:  { label: 'Fundamentals',          icon: '◇' },
  intelligence:  { label: 'Alpha Intelligence',    icon: '◇' },
  technicals:    { label: 'Technical Indicators',   icon: '◇' },
  economic:      { label: 'Economic Indicators',    icon: '◇' },
  commodities:   { label: 'Commodities',            icon: '◇' },
  forex:         { label: 'Forex',                  icon: '◇' },
  options:       { label: 'Options',                icon: '◇' },
};

const CATEGORY_ORDER = [
  'timeseries', 'fundamentals', 'intelligence', 'technicals',
  'economic', 'commodities', 'forex', 'options',
];

// ── Endpoints that DON'T need a symbol ──────────────────────

const NO_SYMBOL_ENDPOINTS = new Set([
  'MARKET_STATUS', 'TOP_GAINERS_LOSERS', 'LISTING_STATUS',
  'REAL_GDP', 'INFLATION', 'CPI', 'FEDERAL_FUNDS_RATE',
  'TREASURY_YIELD', 'UNEMPLOYMENT',
  'WTI', 'BRENT', 'NATURAL_GAS', 'COPPER', 'ALUMINUM',
  'EARNINGS_CALENDAR', 'IPO_CALENDAR',
]);

// ── Props ───────────────────────────────────────────────────

interface Props {
  symbol: string;
  onFetch: (result: AVFetchResult) => void;
  onError: (msg: string) => void;
  onLoadingChange: (loading: boolean) => void;
}

export const AVEndpointPicker: FC<Props> = ({
  symbol,
  onFetch,
  onError,
  onLoadingChange,
}) => {
  const config = useAlphaVantageStore((s) => s.config);
  const refreshRemainingCalls = useAlphaVantageStore((s) => s.refreshRemainingCalls);

  const [expandedCategory, setExpandedCategory] = useState<string | null>('timeseries');

  // Group endpoints by category
  const grouped = CATEGORY_ORDER.map((cat) => ({
    key: cat,
    ...CATEGORY_LABELS[cat],
    endpoints: AV_ENDPOINTS.filter((ep) => ep.category === cat),
  }));

  const handleFetch = useCallback(
    async (endpoint: AVEndpointInfo) => {
      const needsSymbol = !NO_SYMBOL_ENDPOINTS.has(endpoint.function);

      if (needsSymbol && !symbol) {
        onError('Please search and select a symbol first.');
        return;
      }

      onLoadingChange(true);
      onError('');

      try {
        const data = await fetchEndpoint(config, endpoint.function, symbol);
        refreshRemainingCalls();
        onFetch({
          endpoint,
          symbol: needsSymbol ? symbol : '—',
          params: { function: endpoint.function, ...(needsSymbol ? { symbol } : {}) },
          data,
          fetchedAt: new Date().toISOString(),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        onError(msg);
      } finally {
        onLoadingChange(false);
      }
    },
    [config, symbol, onFetch, onError, onLoadingChange, refreshRemainingCalls],
  );

  return (
    <div className="av-endpoints">
      <label className="av-endpoints__title">Endpoints</label>
      <div className="av-endpoints__categories">
        {grouped.map((cat) => (
          <div key={cat.key} className="av-endpoints__category">
            <button
              className={`av-endpoints__cat-header ${
                expandedCategory === cat.key ? 'av-endpoints__cat-header--open' : ''
              }`}
              onClick={() =>
                setExpandedCategory((prev) => (prev === cat.key ? null : cat.key))
              }
            >
              <span className="av-endpoints__cat-icon">{cat.icon}</span>
              <span className="av-endpoints__cat-label">{cat.label}</span>
              <span className="av-endpoints__cat-count">{cat.endpoints.length}</span>
              <span className="av-endpoints__cat-chevron">
                {expandedCategory === cat.key ? '▾' : '▸'}
              </span>
            </button>

            {expandedCategory === cat.key && (
              <ul className="av-endpoints__list">
                {cat.endpoints.map((ep) => (
                  <li key={ep.function}>
                    <button
                      className="av-endpoints__item"
                      onClick={() => handleFetch(ep)}
                      title={ep.description}
                    >
                      <div className="av-endpoints__item-info">
                        <span className="av-endpoints__item-label">{ep.label}</span>
                        <span className="av-endpoints__item-desc">{ep.description}</span>
                      </div>
                      {ep.tier === 'premium' && (
                        <span className="av-endpoints__premium-badge">★</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Endpoint dispatcher ─────────────────────────────────────
// Maps endpoint function names to the typed service methods.

async function fetchEndpoint(
  config: av.AVConfig,
  fn: string,
  symbol: string,
): Promise<unknown> {
  switch (fn) {
    // Time Series
    case 'TIME_SERIES_DAILY':         return av.getTimeSeriesDaily(config, symbol);
    case 'TIME_SERIES_WEEKLY':        return av.getTimeSeriesWeekly(config, symbol);
    case 'TIME_SERIES_MONTHLY':       return av.getTimeSeriesMonthly(config, symbol);
    case 'GLOBAL_QUOTE':              return av.getGlobalQuote(config, symbol);
    case 'SYMBOL_SEARCH':             return av.searchSymbol(config, symbol);
    case 'TIME_SERIES_INTRADAY':      return av.getTimeSeriesIntraday(config, symbol);

    // Fundamentals
    case 'OVERVIEW':                  return av.getCompanyOverview(config, symbol);
    case 'INCOME_STATEMENT':          return av.getIncomeStatement(config, symbol);
    case 'BALANCE_SHEET':             return av.getBalanceSheet(config, symbol);
    case 'CASH_FLOW':                 return av.getCashFlow(config, symbol);
    case 'EARNINGS':                  return av.getEarnings(config, symbol);
    case 'DIVIDENDS':                 return av.getDividends(config, symbol);
    case 'SPLITS':                    return av.getSplits(config, symbol);

    // Intelligence
    case 'NEWS_SENTIMENT':            return av.getNewsSentiment(config, symbol);
    case 'TOP_GAINERS_LOSERS':        return av.getTopGainersLosers(config);
    case 'INSIDER_TRANSACTIONS':      return av.getInsiderTransactions(config, symbol);

    // Technicals (defaults: daily, 20 periods, close)
    case 'SMA':                       return av.getSMA(config, { symbol, interval: 'daily', timePeriod: 20, seriesType: 'close' });
    case 'EMA':                       return av.getEMA(config, { symbol, interval: 'daily', timePeriod: 20, seriesType: 'close' });
    case 'RSI':                       return av.getRSI(config, { symbol, interval: 'daily', timePeriod: 14, seriesType: 'close' });
    case 'MACD':                      return av.getMACD(config, { symbol, interval: 'daily', seriesType: 'close' });
    case 'BBANDS':                    return av.getBBANDS(config, { symbol, interval: 'daily', timePeriod: 20, seriesType: 'close' });
    case 'STOCH':                     return av.getSTOCH(config, { symbol, interval: 'daily' });
    case 'ADX':                       return av.getADX(config, { symbol, interval: 'daily', timePeriod: 14 });
    case 'ATR':                       return av.getATR(config, { symbol, interval: 'daily', timePeriod: 14 });
    case 'OBV':                       return av.getOBV(config, { symbol, interval: 'daily' });

    // Economic
    case 'REAL_GDP':                  return av.getRealGDP(config);
    case 'INFLATION':                 return av.getInflation(config);
    case 'CPI':                       return av.getCPI(config);
    case 'FEDERAL_FUNDS_RATE':        return av.getFederalFundsRate(config);
    case 'TREASURY_YIELD':            return av.getTreasuryYield(config);
    case 'UNEMPLOYMENT':              return av.getUnemployment(config);

    // Commodities
    case 'WTI':                       return av.getCrudeOilWTI(config);
    case 'BRENT':                     return av.getCrudeOilBrent(config);
    case 'NATURAL_GAS':               return av.getNaturalGas(config);
    case 'COPPER':                    return av.getCopper(config);
    case 'ALUMINUM':                  return av.getAluminum(config);

    // Options
    case 'REALTIME_OPTIONS':          return av.getRealtimeOptions(config, symbol);
    case 'HISTORICAL_OPTIONS':        return av.getHistoricalOptions(config, symbol);

    // Fallback — generic
    default:
      return av.getTechnical(config, fn, { symbol, interval: 'daily', timePeriod: 14, seriesType: 'close' });
  }
}
