/* ============================================================
   DATA SOURCE STORE
   ============================================================
   Manages available data sources (uploaded folders, API feeds).
   Tracks which source is active, driving catalog display.
   ============================================================ */

import { create } from 'zustand';
import type { DataSource } from '../../domain/dataSource.types';

// ── Default Sources ─────────────────────────────────────────

const DEFAULT_SOURCES: DataSource[] = [
  {
    id: 'stock_data',
    label: 'Stock Data',
    origin: 'uploaded',
    path: 'stock_data',
    description: 'Yahoo Finance stock data — 10 tickers',
    itemCount: 10,
    addedAt: new Date().toISOString(),
    icon: '▲',
  },
  {
    id: 'bond_data',
    label: 'Bond Data',
    origin: 'uploaded',
    path: 'bond_data',
    description: 'Fixed-income / bond market data',
    itemCount: 0,
    addedAt: new Date().toISOString(),
    icon: '◇',
  },
  {
    id: 'crypto_data',
    label: 'Crypto Data',
    origin: 'uploaded',
    path: 'crypto_data',
    description: 'Cryptocurrency market data',
    itemCount: 0,
    addedAt: new Date().toISOString(),
    icon: '₿',
  },
  {
    id: 'ETF_data',
    label: 'ETF Data',
    origin: 'uploaded',
    path: 'ETF_data',
    description: 'Exchange-traded fund data',
    itemCount: 0,
    addedAt: new Date().toISOString(),
    icon: '▦',
  },
  {
    id: 'macro_data',
    label: 'Macro Data',
    origin: 'uploaded',
    path: 'macro_data',
    description: 'Macroeconomic indicators (GDP, rates, inflation)',
    itemCount: 0,
    addedAt: new Date().toISOString(),
    icon: '▧',
  },
  {
    id: 'options_data',
    label: 'Options Data',
    origin: 'uploaded',
    path: 'options_data',
    description: 'Options & derivatives market data',
    itemCount: 0,
    addedAt: new Date().toISOString(),
    icon: '⊕',
  },
  {
    id: 'realestate_data',
    label: 'Real Estate Data',
    origin: 'uploaded',
    path: 'realestate_data',
    description: 'Real estate / REIT market data',
    itemCount: 0,
    addedAt: new Date().toISOString(),
    icon: '⌂',
  },
  {
    id: 'alpha-vantage',
    label: 'Alpha Vantage',
    origin: 'api',
    path: '',
    description: 'Stocks, fundamentals, technicals, economic data',
    itemCount: 0,
    addedAt: new Date().toISOString(),
    icon: '◆',
    apiConfig: {
      provider: 'alpha-vantage',
      apiKey: '',
      baseUrl: 'https://www.alphavantage.co/query',
      tier: 'free',
      status: 'disconnected',
    },
  },
];

// ── Store Interface ─────────────────────────────────────────

interface DataSourceState {
  /** All registered data sources */
  sources: DataSource[];

  /** Currently active/selected data source id */
  activeSourceId: string;

  // ── Actions ───────────────────────────────────────────

  /** Select a data source */
  selectSource: (id: string) => void;

  /** Add a new data source (uploaded folder) */
  addSource: (source: DataSource) => void;

  /** Remove a data source by id */
  removeSource: (id: string) => void;

  /** Get the currently active source object */
  getActiveSource: () => DataSource | null;
}

export const useDataSourceStore = create<DataSourceState>((set, get) => ({
  sources: DEFAULT_SOURCES,
  activeSourceId: 'stock_data',

  selectSource: (id) => {
    set({ activeSourceId: id });
  },

  addSource: (source) => {
    set((s) => ({
      sources: [...s.sources, source],
    }));
  },

  removeSource: (id) => {
    set((s) => ({
      sources: s.sources.filter((src) => src.id !== id),
      // If removing the active source, fall back to first available
      activeSourceId:
        s.activeSourceId === id
          ? s.sources.find((src) => src.id !== id)?.id ?? ''
          : s.activeSourceId,
    }));
  },

  getActiveSource: () => {
    const { sources, activeSourceId } = get();
    return sources.find((s) => s.id === activeSourceId) ?? null;
  },
}));
