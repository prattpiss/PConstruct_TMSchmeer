/* ============================================================
   DOMAIN TYPES — Workspace, User Preferences & Session
   ============================================================
   Workspace = serializable snapshot of entire UI state.
   Enables: auto-resume, versioning, collaboration, presets.
   ============================================================ */

// ── Panel Layout ────────────────────────────────────────────

export interface PanelLayout {
  id: string;
  type: string;               // widget type identifier
  position: { x: number; y: number; w: number; h: number };
  props?: Record<string, unknown>;
}

export interface LayoutPreset {
  id: string;
  name: string;            // e.g. "Trader View", "Quant View", "Research View"
  panels: PanelLayout[];
}

// ── Workspace (serializable) ────────────────────────────────

export interface Workspace {
  id: string;
  name: string;
  /** Layout schema version for migration */
  version: number;
  layout: PanelLayout[];
  /** IDs of loaded datasets */
  loadedDataSetIds: string[];
  /** Active filters */
  filters: Record<string, unknown>;
  /** Active analysis configurations */
  analysisConfigs: string[];
  /** Viewport / scroll positions */
  viewportSettings: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
}

// ── User Preferences (persisted per account) ────────────────

export type DensityMode = 'compact' | 'comfortable' | 'spacious';

export interface UserPreferences {
  theme: string;                    // theme id
  density: DensityMode;
  fontSize: number;
  /** Open last project on login vs. always home */
  openLastProject: boolean;
  /** Persist loaded datasets locally between sessions */
  persistLocalData: boolean;
  /** Default layout preset id */
  defaultLayoutPreset: string;
  /** Keyboard shortcut overrides */
  shortcuts: Record<string, string>;
  /** Locale */
  locale: string;
}

// ── Session ─────────────────────────────────────────────────

export interface Session {
  userId: string;
  token: string;
  preferences: UserPreferences;
  lastProjectId?: string;
  activeWorkspaceId?: string;
}

// ── Viewport ────────────────────────────────────────────────

export type ViewportMode = 'fixed' | 'scrollable';

// ── Navigation ──────────────────────────────────────────────

export type NavigationView =
  | 'overview'
  | 'data-explorer'
  | 'financial-data'
  | 'charting'
  | 'data-scraper'
  | 'analysis-dashboard'
  | 'dataset-inspector'
  | 'portfolio-builder'
  | 'reporting'
  | 'settings';
