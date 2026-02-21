/* ============================================================
   DOMAIN TYPES — Alpha Vantage Stored Datasets
   ============================================================
   Hierarchical storage model for locally cached AV data:
   
     AVDataset (top-level container)
       └─ AVDatasetEntry[] (individual endpoint fetches)
            ├─ timeseries/daily/AAPL.json
            ├─ fundamentals/overview/AAPL.json
            ├─ economic/inflation/_.json
            └─ ...
   
   Storage path convention:
     {category}/{function}/{symbol}.json
   
   IndexedDB-backed. Survives page reload, no server needed.
   ============================================================ */

import type { AVEndpointInfo, AVEndpointTier } from './alphaVantage.types';

// ── Dataset (top-level container) ───────────────────────────

export interface AVDataset {
  /** Unique ID (auto-generated) */
  id: string;

  /** User-visible name, e.g. "Alpha Vantage — Feb 2026" */
  name: string;

  /** When this dataset was first created */
  createdAt: string;

  /** When data was last added/updated */
  updatedAt: string;

  /** Number of stored entries */
  entryCount: number;

  /** Unique symbols stored in this dataset */
  symbols: string[];

  /** Unique categories represented */
  categories: string[];

  /** Parent folder ID (null or undefined = root level) */
  parentId?: string | null;
}

// ── Dataset Folder (virtual, stored in IndexedDB) ───────────

export interface AVDatasetFolder {
  /** Unique ID */
  id: string;

  /** Folder name */
  name: string;

  /** Parent folder ID (null = root level) */
  parentId: string | null;

  /** When created */
  createdAt: string;
}

// ── Dataset Entry (one fetched endpoint result) ─────────────

export interface AVDatasetEntry {
  /** Unique ID (auto-generated) */
  id: string;

  /** Parent dataset ID */
  datasetId: string;

  /** Logical path: "{category}/{function}/{symbol}" */
  path: string;

  /** Stock symbol (or "—" for macro endpoints) */
  symbol: string;

  /** Endpoint function name, e.g. "TIME_SERIES_DAILY" */
  endpointFunction: string;

  /** Human-readable label, e.g. "Daily OHLCV" */
  endpointLabel: string;

  /** Endpoint category */
  category: string;

  /** Free or premium */
  tier: AVEndpointTier;

  /** The raw API response data (stored as-is) */
  data: unknown;

  /** Additional params used in the request */
  params: Record<string, string>;

  /** When this entry was fetched from the API */
  fetchedAt: string;

  /** When this entry was saved to IndexedDB */
  savedAt: string;

  /** Byte size estimate for UI display */
  sizeBytes: number;
}

// ── Helpers ─────────────────────────────────────────────────

/** Build the logical storage path for an entry */
export function buildEntryPath(
  endpoint: AVEndpointInfo,
  symbol: string,
): string {
  const safeSymbol = symbol && symbol !== '—' ? symbol : '_global';
  return `${endpoint.category}/${endpoint.function}/${safeSymbol}`;
}

/** Estimate JSON byte size */
export function estimateJsonSize(data: unknown): number {
  try {
    return new Blob([JSON.stringify(data)]).size;
  } catch {
    return 0;
  }
}

/** Format bytes for display */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
