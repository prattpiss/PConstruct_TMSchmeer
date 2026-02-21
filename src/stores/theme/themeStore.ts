/* ============================================================
   THEME STATE — active theme, density, font size
   ============================================================ */

import { create } from 'zustand';
import type { DensityMode, ViewportMode } from '../../domain';

/** Default symbols for the TradingView Ticker Tape */
export const DEFAULT_TICKER_SYMBOLS = [
  'FOREXCOM:SPXUSD','FOREXCOM:NSXUSD','FOREXCOM:DJI',
  'FX:EURUSD','BITSTAMP:BTCUSD','BITSTAMP:ETHUSD',
  'CMCMARKETS:GOLD','NASDAQ:NVDA','NASDAQ:TSLA','NASDAQ:AAPL',
  'NASDAQ:PLTR','NASDAQ:MSFT','NASDAQ:AMZN','NASDAQ:META',
  'NASDAQ:AMD','NASDAQ:NFLX','NASDAQ:GOOGL','NASDAQ:MSTR',
  'NASDAQ:COIN','AMEX:IWM','AMEX:GLD','AMEX:SLV',
  'NASDAQ:IBIT','NASDAQ:SMH','AMEX:VOO','MCX:CRUDEOIL1!',
  'TICKMILL:EURUSD','FX:USDJPY','FX:GBPUSD','OANDA:USDJPY',
  'BITSTAMP:BTCUSD','BITSTAMP:ETHUSD','COINBASE:SOLUSD',
  'BITSTAMP:XRPUSD','PEPPERSTONE:NAS100','NSE:NIFTY',
  'TVC:DXY','TVC:VIX','TVC:NI225','SPREADEX:NIKKEI',
  'TVC:US10Y','TVC:US02Y','TVC:US30Y','TVC:JP10Y',
  'TVC:US20Y','TVC:US05Y','TVC:DE10Y','TVC:GB10Y',
  'TVC:JP02Y','TVC:JP30Y','TVC:CH10Y','TVC:DE02Y',
  'FRED:M2SL','ECONOMICS:EUINTR','ECONOMICS:JPINTR','ECONOMICS:USINTR',
];

/** TradingView Advanced Chart configuration */
export interface ChartConfig {
  symbol: string;
  interval: string;
  watchlist: string[];
  compareSymbols: Array<{ symbol: string; position: string }>;
  studies: string[];
  backgroundColor: string;
  gridColor: string;
  timezone: string;
}

export const DEFAULT_CHART_CONFIG: ChartConfig = {
  symbol: 'NASDAQ:AAPL',
  interval: '240',
  watchlist: ['BITSTAMP:BTCUSD'],
  compareSymbols: [{ symbol: 'NASDAQ:MSTR', position: 'SameScale' }],
  studies: ['STD;MACD', 'STD;RSI'],
  backgroundColor: 'rgba(15, 15, 15, 1)',
  gridColor: 'rgba(242, 242, 242, 0.28)',
  timezone: 'Europe/Berlin',
};

interface ThemeState {
  themeId: string;
  density: DensityMode;
  fontSize: number;
  viewportMode: ViewportMode;
  tickerTapeVisible: boolean;
  tickerSymbols: string[];
  chartConfig: ChartConfig;

  setTheme: (id: string) => void;
  setDensity: (d: DensityMode) => void;
  setFontSize: (size: number) => void;
  setViewportMode: (mode: ViewportMode) => void;
  setTickerTapeVisible: (visible: boolean) => void;
  setTickerSymbols: (symbols: string[]) => void;
  resetTickerSymbols: () => void;
  setChartConfig: (config: Partial<ChartConfig>) => void;
  resetChartConfig: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  themeId: 'bloomberg-dark',
  density: 'comfortable',
  fontSize: 13,
  viewportMode: 'fixed',
  tickerTapeVisible: true,
  tickerSymbols: DEFAULT_TICKER_SYMBOLS,
  chartConfig: DEFAULT_CHART_CONFIG,

  setTheme: (id) => set({ themeId: id }),
  setDensity: (d) => set({ density: d }),
  setFontSize: (size) => set({ fontSize: size }),
  setViewportMode: (mode) => set({ viewportMode: mode }),
  setTickerTapeVisible: (visible) => set({ tickerTapeVisible: visible }),
  setTickerSymbols: (symbols) => set({ tickerSymbols: symbols }),
  resetTickerSymbols: () => set({ tickerSymbols: DEFAULT_TICKER_SYMBOLS }),
  setChartConfig: (partial) => set({ chartConfig: { ...get().chartConfig, ...partial } }),
  resetChartConfig: () => set({ chartConfig: DEFAULT_CHART_CONFIG }),
}));
