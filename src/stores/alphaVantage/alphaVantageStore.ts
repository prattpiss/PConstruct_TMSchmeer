/* ============================================================
   ALPHA VANTAGE STORE
   ============================================================
   Manages Alpha Vantage API state:
     • API key + connection config
     • Saved key list (multiple keys, selectable)
     • Connection testing
     • Cached responses per symbol
     • Rate limit tracking
   ============================================================ */

import { create } from 'zustand';
import type { AVConfig } from '../../services/alphaVantage/alphaVantageAdapter';
import {
  testConnection,
  getRemainingRequests,
  setRateLimit,
  type AVConnectionResult,
  type AVTier,
} from '../../services/alphaVantage/alphaVantageAdapter';

// ── Saved Key Entry ─────────────────────────────────────────

export interface SavedApiKey {
  id: string;
  label: string;
  key: string;
  tier: AVTier;
}

// ── Store Interface ─────────────────────────────────────────

interface AlphaVantageState {
  /** Current API configuration */
  config: AVConfig;

  /** Connection state */
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error';

  /** Error message from last connection attempt */
  errorMessage: string;

  /** Remaining API calls in current window */
  remainingCalls: number;

  /** ISO timestamp of last successful request */
  lastTestedAt: string | null;

  /** Saved API key list */
  savedKeys: SavedApiKey[];

  // ── Actions ───────────────────────────────────────────

  /** Set the API key */
  setApiKey: (key: string) => void;

  /** Set the tier (free / premium) and update rate limits */
  setTier: (tier: AVTier) => void;

  /** Test the connection with the current API key */
  testApiConnection: () => Promise<AVConnectionResult>;

  /** Disconnect / clear config */
  disconnect: () => void;

  /** Refresh remaining calls count */
  refreshRemainingCalls: () => void;

  /** Add a key to the saved list */
  addSavedKey: (label: string, key: string, tier: AVTier) => void;

  /** Remove a key from the saved list */
  removeSavedKey: (id: string) => void;

  /** Update label/tier of a saved key */
  updateSavedKey: (id: string, updates: Partial<Pick<SavedApiKey, 'label' | 'tier'>>) => void;

  /** Select a saved key — sets it as active and connects */
  selectSavedKey: (id: string) => Promise<AVConnectionResult>;
}

// ── localStorage persistence for API credentials ───────────

const LS_KEY = 'PortfolioConstruct_AVCredentials';
const LS_KEY_LIST = 'PortfolioConstruct_AVKeyList';

interface StoredCredentials {
  apiKey: string;
  tier: AVTier;
}

function loadCredentials(): StoredCredentials {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredCredentials;
      if (parsed.apiKey) return parsed;
    }
  } catch { /* ignore */ }
  return { apiKey: '', tier: 'free' };
}

function saveCredentials(creds: StoredCredentials): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(creds));
  } catch { /* ignore */ }
}

function clearCredentials(): void {
  try {
    localStorage.removeItem(LS_KEY);
  } catch { /* ignore */ }
}

function loadSavedKeys(): SavedApiKey[] {
  try {
    const raw = localStorage.getItem(LS_KEY_LIST);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedApiKey[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch { /* ignore */ }
  return [];
}

function persistSavedKeys(keys: SavedApiKey[]): void {
  try {
    localStorage.setItem(LS_KEY_LIST, JSON.stringify(keys));
  } catch { /* ignore */ }
}

function generateKeyId(): string {
  return `key_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const initialCreds = loadCredentials();
const initialSavedKeys = loadSavedKeys();

export const useAlphaVantageStore = create<AlphaVantageState>((set, get) => ({
  config: { apiKey: initialCreds.apiKey, tier: initialCreds.tier },
  connectionStatus: 'disconnected',
  errorMessage: '',
  remainingCalls: initialCreds.tier === 'premium' ? 500 : 25,
  lastTestedAt: null,
  savedKeys: initialSavedKeys,

  setApiKey: (key) => {
    const { config } = get();
    saveCredentials({ apiKey: key, tier: config.tier });
    set((s) => ({
      config: { ...s.config, apiKey: key },
      connectionStatus: key ? s.connectionStatus : 'disconnected',
    }));
  },

  setTier: (tier) => {
    const { config } = get();
    const maxRequests = tier === 'premium' ? 500 : 25;
    setRateLimit(maxRequests);
    saveCredentials({ apiKey: config.apiKey, tier });
    set((s) => ({
      config: { ...s.config, tier },
      remainingCalls: getRemainingRequests(),
    }));
  },

  testApiConnection: async () => {
    const { config } = get();

    if (!config.apiKey) {
      const result: AVConnectionResult = { ok: false, message: 'No API key provided' };
      set({ connectionStatus: 'error', errorMessage: result.message });
      return result;
    }

    set({ connectionStatus: 'connecting', errorMessage: '' });

    const result = await testConnection(config);

    set({
      connectionStatus: result.ok ? 'connected' : 'error',
      errorMessage: result.ok ? '' : result.message,
      remainingCalls: result.remaining ?? getRemainingRequests(),
      lastTestedAt: result.ok ? new Date().toISOString() : get().lastTestedAt,
    });

    return result;
  },

  disconnect: () => {
    clearCredentials();
    set({
      config: { apiKey: '', tier: 'free' },
      connectionStatus: 'disconnected',
      errorMessage: '',
    });
  },

  refreshRemainingCalls: () => {
    set({ remainingCalls: getRemainingRequests() });
  },

  addSavedKey: (label, key, tier) => {
    const entry: SavedApiKey = { id: generateKeyId(), label, key, tier };
    const updated = [...get().savedKeys, entry];
    persistSavedKeys(updated);
    set({ savedKeys: updated });
  },

  removeSavedKey: (id) => {
    const updated = get().savedKeys.filter((k) => k.id !== id);
    persistSavedKeys(updated);
    set({ savedKeys: updated });
  },

  updateSavedKey: (id, updates) => {
    const updated = get().savedKeys.map((k) =>
      k.id === id ? { ...k, ...updates } : k,
    );
    persistSavedKeys(updated);
    set({ savedKeys: updated });
  },

  selectSavedKey: async (id) => {
    const entry = get().savedKeys.find((k) => k.id === id);
    if (!entry) {
      return { ok: false, message: 'Key not found' };
    }

    // Apply key + tier
    const maxRequests = entry.tier === 'premium' ? 500 : 25;
    setRateLimit(maxRequests);
    saveCredentials({ apiKey: entry.key, tier: entry.tier });
    set({
      config: { apiKey: entry.key, tier: entry.tier },
      connectionStatus: 'connecting',
      errorMessage: '',
      remainingCalls: maxRequests,
    });

    // Auto-test
    const result = await testConnection({ apiKey: entry.key, tier: entry.tier });
    set({
      connectionStatus: result.ok ? 'connected' : 'error',
      errorMessage: result.ok ? '' : result.message,
      remainingCalls: result.remaining ?? getRemainingRequests(),
      lastTestedAt: result.ok ? new Date().toISOString() : get().lastTestedAt,
    });

    return result;
  },
}));
