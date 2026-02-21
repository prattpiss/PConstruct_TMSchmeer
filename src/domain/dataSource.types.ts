/* ============================================================
   DOMAIN TYPES — Data Sources
   ============================================================
   Describes uploaded datasets and API-connected data sources
   that feed into the Financial Data view and analysis pipeline.
   ============================================================ */

// ── Source Origin ────────────────────────────────────────────

export type DataSourceOrigin = 'uploaded' | 'api';

// ── API Provider ────────────────────────────────────────────

export type ApiProvider = 'alpha-vantage' | 'custom';

// ── API Connection Config ───────────────────────────────────

export interface ApiSourceConfig {
  /** Which provider this API source uses */
  provider: ApiProvider;

  /** User's API key (stored in-memory only, not persisted to disk) */
  apiKey: string;

  /** API base URL (auto-populated per provider) */
  baseUrl: string;

  /** Free or premium tier */
  tier: 'free' | 'premium';

  /** Current connection status */
  status: 'disconnected' | 'connecting' | 'connected' | 'error';

  /** Error message (if status === 'error') */
  errorMessage?: string;

  /** Remaining API calls in current window */
  remainingCalls?: number;

  /** ISO timestamp of last successful request */
  lastRequestAt?: string;
}

// ── Data Source Entry ───────────────────────────────────────

export interface DataSource {
  /** Unique identifier (folder name for uploaded, slug for API) */
  id: string;

  /** Display name shown in the panel */
  label: string;

  /** Where this data comes from */
  origin: DataSourceOrigin;

  /** Folder path relative to public/data/ (for uploaded sources) */
  path: string;

  /** Human-readable description */
  description?: string;

  /** Number of items (stocks, datasets, etc.) inside this source */
  itemCount: number;

  /** ISO timestamp of when this source was added/last updated */
  addedAt: string;

  /** Icon identifier (emoji or icon key) */
  icon?: string;

  /** API-specific configuration (only present when origin === 'api') */
  apiConfig?: ApiSourceConfig;
}
