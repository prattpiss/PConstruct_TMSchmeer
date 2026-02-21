/* ============================================================
   STOCK DATA STORE
   ============================================================
   Manages selected stock, loaded data, and active sub-tab.
   Lazy-loads individual JSON files when a tab is selected.
   ============================================================ */

import { create } from 'zustand';
import type {
  StockCatalogEntry,
  StockSubTab,
  StockDataFiles,
} from '../../domain/stockData.types';
import { loadStockCatalog, fetchStockFile } from '../../features/financial-data/stockDataAdapter';

interface StockDataState {
  /** Catalog (all tickers with lightweight info) */
  catalog: StockCatalogEntry[];
  catalogLoading: boolean;

  /** Currently selected ticker */
  selectedSymbol: string | null;

  /** Active sub-tab within the detail view */
  activeSubTab: StockSubTab;

  /** Cache of loaded JSON files per symbol */
  cache: Record<string, Partial<StockDataFiles>>;

  /** Loading state for individual file fetches */
  fileLoading: Record<string, boolean>;

  // ── Actions ─────────────────────────────────────────────

  /** Load the catalog (all tickers) */
  loadCatalog: () => Promise<void>;

  /** Select a stock and load its summary tab */
  selectStock: (symbol: string) => Promise<void>;

  /** Switch sub-tab and lazy-load data if not cached */
  setSubTab: (tab: StockSubTab) => Promise<void>;

  /** Get cached data for current stock */
  getCurrentData: <K extends keyof StockDataFiles>(key: K) => StockDataFiles[K] | null;

  /** Load a specific data file for any symbol without changing active selection */
  loadFileForSymbol: (symbol: string, key: keyof StockDataFiles) => Promise<void>;
}

export const useStockDataStore = create<StockDataState>((set, get) => ({
  catalog: [],
  catalogLoading: false,
  selectedSymbol: null,
  activeSubTab: 'overview',
  cache: {},
  fileLoading: {},

  loadCatalog: async () => {
    set({ catalogLoading: true });
    const catalog = await loadStockCatalog();
    set({ catalog, catalogLoading: false });
  },

  selectStock: async (symbol) => {
    set({ selectedSymbol: symbol, activeSubTab: 'overview' });

    // Load summary + profile if not cached
    const { cache } = get();
    const symbolCache = cache[symbol] ?? {};

    const toLoad: Array<keyof StockDataFiles> = [];
    if (!symbolCache.summary) toLoad.push('summary');
    if (!symbolCache.profile) toLoad.push('profile');
    if (!symbolCache.historical) toLoad.push('historical');

    if (toLoad.length > 0) {
      const loadingKeys = Object.fromEntries(toLoad.map((k) => [`${symbol}:${k}`, true]));
      set((s) => ({ fileLoading: { ...s.fileLoading, ...loadingKeys } }));

      const results = await Promise.all(
        toLoad.map(async (key) => {
          const data = await fetchStockFile(symbol, key);
          return [key, data] as const;
        }),
      );

      set((s) => {
        const newCache = { ...s.cache };
        newCache[symbol] = { ...(newCache[symbol] ?? {}), ...Object.fromEntries(results) };
        const newLoading = { ...s.fileLoading };
        toLoad.forEach((k) => delete newLoading[`${symbol}:${k}`]);
        return { cache: newCache, fileLoading: newLoading };
      });
    }
  },

  setSubTab: async (tab) => {
    const { selectedSymbol, cache } = get();
    set({ activeSubTab: tab });

    if (!selectedSymbol) return;

    // Map sub-tab to file key
    const fileKey = tab as keyof StockDataFiles;
    const symbolCache = cache[selectedSymbol] ?? {};

    if (!symbolCache[fileKey]) {
      const loadKey = `${selectedSymbol}:${fileKey}`;
      set((s) => ({ fileLoading: { ...s.fileLoading, [loadKey]: true } }));

      const data = await fetchStockFile(selectedSymbol, fileKey);

      set((s) => {
        const newCache = { ...s.cache };
        newCache[selectedSymbol!] = { ...(newCache[selectedSymbol!] ?? {}), [fileKey]: data };
        const newLoading = { ...s.fileLoading };
        delete newLoading[loadKey];
        return { cache: newCache, fileLoading: newLoading };
      });
    }
  },

  getCurrentData: <K extends keyof StockDataFiles>(key: K): StockDataFiles[K] | null => {
    const { selectedSymbol, cache } = get();
    if (!selectedSymbol) return null;
    return (cache[selectedSymbol]?.[key] ?? null) as StockDataFiles[K] | null;
  },

  loadFileForSymbol: async (symbol, key) => {
    const symbolCache = get().cache[symbol] ?? {};
    if (symbolCache[key]) return; // already loaded

    const loadKey = `${symbol}:${key}`;
    set((s) => ({ fileLoading: { ...s.fileLoading, [loadKey]: true } }));

    const data = await fetchStockFile(symbol, key);

    set((s) => {
      const newCache = { ...s.cache };
      newCache[symbol] = { ...(newCache[symbol] ?? {}), [key]: data };
      const newLoading = { ...s.fileLoading };
      delete newLoading[loadKey];
      return { cache: newCache, fileLoading: newLoading };
    });
  },
}));
