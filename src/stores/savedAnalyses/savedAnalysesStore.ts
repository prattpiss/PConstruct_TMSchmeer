/* ============================================================
   SAVED ANALYSES STORE — Persist & browse analysis results
   ============================================================
   Supports saving:
   - Individual analyses (single EconToolResult + metadata)
   - Sessions (collections of analyses with a shared name)
   Both are persisted to localStorage.
   ============================================================ */

import { create } from 'zustand';
import type { EconToolResult } from '../../features/economics/types';

// ── Types ───────────────────────────────────────────────────

export type AnalysisCategory =
  | 'deskriptiv'
  | 'korrelation'
  | 'regression'
  | 'vergleich'
  | 'dimensionsreduktion'
  | 'klassifikation'
  | 'portfoliooptimierung'
  | 'finanzökonomik'
  | 'makroökonomik'
  | 'mikroökonomik'
  | 'kombiniert'
  | 'sonstige';

export interface SavedAnalysis {
  /** Unique ID */
  id: string;
  /** User-editable display name */
  name: string;
  /** Auto-generated subtitle (tool, method, assets, date) */
  subtitle: string;
  /** Category for sidebar grouping */
  category: AnalysisCategory;
  /** Original tool ID (e.g. 'econ-60') */
  toolId: string;
  /** Tool label DE */
  toolLabelDe: string;
  /** Parameters used */
  params: Record<string, unknown>;
  /** Serializable econ result data (only for econ tools) */
  result?: EconToolResult;
  /** Statistical method ID (only for stat analyses) */
  statMethodId?: string;
  /** Raw stat computation results (serializable) */
  statResults?: unknown;
  /** Extra stat data (e.g. boxplotData for descriptives) */
  statExtraData?: unknown;
  /** Dataset name used */
  datasetName: string;
  /** Variables used */
  variables: string[];
  /** ISO timestamp */
  createdAt: string;
  /** Optional tags for search */
  tags: string[];
}

export interface SavedSession {
  /** Unique ID */
  id: string;
  /** User-editable display name */
  name: string;
  /** Description */
  description: string;
  /** Category for sidebar grouping */
  category: AnalysisCategory;
  /** Individual analyses in this session */
  analyses: SavedAnalysis[];
  /** ISO timestamp */
  createdAt: string;
  /** Optional tags for search */
  tags: string[];
}

// ── Store State ─────────────────────────────────────────────

interface SavedAnalysesState {
  /** Individual saved analyses */
  analyses: SavedAnalysis[];
  /** Saved sessions (collections) */
  sessions: SavedSession[];

  /** Pending load request: set by sidebar, consumed by dashboard */
  pendingLoad: SavedAnalysis[] | null;

  // ── Actions ──
  saveAnalysis: (analysis: SavedAnalysis) => void;
  saveSession: (session: SavedSession) => void;
  deleteAnalysis: (id: string) => void;
  deleteSession: (id: string) => void;
  renameAnalysis: (id: string, name: string) => void;
  renameSession: (id: string, name: string) => void;
  updateAnalysisTags: (id: string, tags: string[]) => void;
  updateSessionTags: (id: string, tags: string[]) => void;
  /** Request loading analyses into the dashboard */
  requestLoad: (analyses: SavedAnalysis[]) => void;
  /** Mark pending load as consumed */
  consumeLoad: () => void;
  clearAll: () => void;

  /** Import analyses + sessions (merge or replace) */
  importData: (
    analyses: SavedAnalysis[],
    sessions: SavedSession[],
    mode: 'merge' | 'replace',
  ) => void;
}

// ── LocalStorage persistence ────────────────────────────────

const STORAGE_KEY_ANALYSES = 'portfolioConstruct_savedAnalyses';
const STORAGE_KEY_SESSIONS = 'portfolioConstruct_savedSessions';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    console.warn(`[SavedAnalyses] Failed to persist to localStorage (key=${key})`);
  }
}

// ── Store ───────────────────────────────────────────────────

export const useSavedAnalysesStore = create<SavedAnalysesState>((set, get) => ({
  analyses: loadFromStorage<SavedAnalysis[]>(STORAGE_KEY_ANALYSES, []),
  sessions: loadFromStorage<SavedSession[]>(STORAGE_KEY_SESSIONS, []),
  pendingLoad: null,

  saveAnalysis: (analysis) => {
    const next = [...get().analyses, analysis];
    set({ analyses: next });
    saveToStorage(STORAGE_KEY_ANALYSES, next);
  },

  saveSession: (session) => {
    const next = [...get().sessions, session];
    set({ sessions: next });
    saveToStorage(STORAGE_KEY_SESSIONS, next);
  },

  deleteAnalysis: (id) => {
    const next = get().analyses.filter(a => a.id !== id);
    set({ analyses: next });
    saveToStorage(STORAGE_KEY_ANALYSES, next);
    // Also remove from any sessions
    const sessions = get().sessions.map(s => ({
      ...s,
      analyses: s.analyses.filter(a => a.id !== id),
    }));
    set({ sessions });
    saveToStorage(STORAGE_KEY_SESSIONS, sessions);
  },

  deleteSession: (id) => {
    const next = get().sessions.filter(s => s.id !== id);
    set({ sessions: next });
    saveToStorage(STORAGE_KEY_SESSIONS, next);
  },

  renameAnalysis: (id, name) => {
    const next = get().analyses.map(a => a.id === id ? { ...a, name } : a);
    set({ analyses: next });
    saveToStorage(STORAGE_KEY_ANALYSES, next);
  },

  renameSession: (id, name) => {
    const next = get().sessions.map(s => s.id === id ? { ...s, name } : s);
    set({ sessions: next });
    saveToStorage(STORAGE_KEY_SESSIONS, next);
  },

  updateAnalysisTags: (id, tags) => {
    const next = get().analyses.map(a => a.id === id ? { ...a, tags } : a);
    set({ analyses: next });
    saveToStorage(STORAGE_KEY_ANALYSES, next);
  },

  updateSessionTags: (id, tags) => {
    const next = get().sessions.map(s => s.id === id ? { ...s, tags } : s);
    set({ sessions: next });
    saveToStorage(STORAGE_KEY_SESSIONS, next);
  },

  clearAll: () => {
    set({ analyses: [], sessions: [] });
    saveToStorage(STORAGE_KEY_ANALYSES, []);
    saveToStorage(STORAGE_KEY_SESSIONS, []);
  },

  requestLoad: (analyses) => set({ pendingLoad: analyses }),
  consumeLoad: () => set({ pendingLoad: null }),

  importData: (newAnalyses, newSessions, mode) => {
    if (mode === 'replace') {
      set({ analyses: newAnalyses, sessions: newSessions });
      saveToStorage(STORAGE_KEY_ANALYSES, newAnalyses);
      saveToStorage(STORAGE_KEY_SESSIONS, newSessions);
    } else {
      // Merge: skip analyses/sessions whose id already exists
      const existingAnalysisIds = new Set(get().analyses.map(a => a.id));
      const existingSessionIds = new Set(get().sessions.map(s => s.id));
      const mergedAnalyses = [
        ...get().analyses,
        ...newAnalyses.filter(a => !existingAnalysisIds.has(a.id)),
      ];
      const mergedSessions = [
        ...get().sessions,
        ...newSessions.filter(s => !existingSessionIds.has(s.id)),
      ];
      set({ analyses: mergedAnalyses, sessions: mergedSessions });
      saveToStorage(STORAGE_KEY_ANALYSES, mergedAnalyses);
      saveToStorage(STORAGE_KEY_SESSIONS, mergedSessions);
    }
  },
}));

// ── Utility: Auto-generate analysis name ────────────────────

const ECON_METHOD_LABELS: Record<string, string> = {
  analytical: 'Analytisch',
  gradient: 'Gradientenabstieg',
  montecarlo: 'Monte Carlo',
  ratiosmart: 'Score+Gradient',
  bruteforce: 'Brute Force',
  smartbruteforce: 'Smart Brute Force',
};

export function generateAnalysisName(
  toolLabelDe: string,
  params: Record<string, unknown>,
  variables: string[],
): string {
  const now = new Date();
  const date = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

  const parts = [toolLabelDe];

  // Optimization method
  const method = String(params.method ?? '');
  if (method && ECON_METHOD_LABELS[method]) {
    parts.push(ECON_METHOD_LABELS[method]);
  } else if (method) {
    parts.push(method);
  }

  // Risk-free rate
  const rf = params.rf;
  if (rf !== undefined && rf !== null && rf !== '') {
    parts.push(`rf=${(Number(rf) * 100).toFixed(1)}%`);
  }

  // Weight bounds
  const wMin = params.minWeight;
  const wMax = params.maxWeight;
  if (wMin !== undefined || wMax !== undefined) {
    parts.push(`w=[${(Number(wMin ?? 0) * 100).toFixed(0)}–${(Number(wMax ?? 1) * 100).toFixed(0)}%]`);
  }

  // Brute force specific
  if (method === 'bruteforce' || method === 'smartbruteforce') {
    const step = params.stepSize;
    if (step !== undefined) parts.push(`step=${(Number(step) * 100).toFixed(1)}%`);
    const maxC = params.maxCombinations;
    if (maxC !== undefined) parts.push(`max=${Number(maxC).toLocaleString('de-DE')}`);
  }

  // Smart intervention
  if (method === 'smartbruteforce') {
    const smartInt = params.smartIntervention;
    if (smartInt !== undefined && smartInt !== '') parts.push(`smart=${smartInt}%`);
  }

  // Monte Carlo specific
  if (method === 'montecarlo') {
    const sims = params.simulations ?? params.numSimulations;
    if (sims !== undefined) parts.push(`n=${Number(sims).toLocaleString('de-DE')}`);
  }

  // Gradient specific
  if (method === 'gradient') {
    const it = params.iterations ?? params.maxIterations;
    if (it !== undefined) parts.push(`iter=${Number(it).toLocaleString('de-DE')}`);
  }

  // Assets/variables
  const assets = variables.length <= 4
    ? variables.join(', ')
    : `${variables[0]}, ${variables[1]} +${variables.length - 2}`;
  if (assets) parts.push(assets);

  parts.push(`${date} ${time}`);
  return parts.join(' | ');
}

/** Generate descriptive name for stat analyses (title already contains method + params) */
export function generateStatAnalysisName(
  title: string,
  datasetName: string,
): string {
  const now = new Date();
  const date = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `${title} | ${datasetName} | ${date} ${time}`;
}

export function generateSessionName(analysisCount: number): string {
  const now = new Date();
  const date = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `Sitzung (${analysisCount} Analysen) | ${date} ${time}`;
}

/** Derive category from econ tool's category/subcategory */
export function deriveCategory(
  toolCategory?: string,
  toolSubcategoryDe?: string,
): AnalysisCategory {
  const cat = (toolCategory ?? '').toLowerCase();
  const sub = (toolSubcategoryDe ?? '').toLowerCase();

  if (sub.includes('portfolio')) return 'portfoliooptimierung';
  if (cat.includes('finanz')) return 'finanzökonomik';
  if (cat.includes('makro')) return 'makroökonomik';
  if (cat.includes('mikro')) return 'mikroökonomik';
  if (sub.includes('korrelation')) return 'korrelation';
  if (sub.includes('regression')) return 'regression';
  if (sub.includes('deskriptiv')) return 'deskriptiv';
  return 'sonstige';
}

/** Derive category from stat method ID */
export function deriveCategoryFromMethod(methodId: string): AnalysisCategory {
  switch (methodId) {
    case 'descriptives':
    case 'frequencies':
    case 'explore':
    case 'crosstabs':
      return 'deskriptiv';
    case 'bivariate':
    case 'partial':
    case 'covariance':
    case 'cross-corr':
    case 'canonical':
      return 'korrelation';
    case 'linear':
    case 'logistic':
    case 'polynomial':
      return 'regression';
    case 'onesample-t':
    case 'independent-t':
    case 'paired-t':
    case 'oneway-anova':
    case 'manova':
    case 'mann-whitney':
    case 'kruskal':
      return 'vergleich';
    case 'pca':
    case 'factor':
    case 'mds':
      return 'dimensionsreduktion';
    case 'cluster':
    case 'discriminant':
      return 'klassifikation';
    default:
      return 'sonstige';
  }
}

/** Category display labels */
export const CATEGORY_LABELS: Record<AnalysisCategory, string> = {
  deskriptiv: 'Deskriptive Statistik',
  korrelation: 'Korrelation',
  regression: 'Regression',
  vergleich: 'Mittelwertvergleiche & Tests',
  dimensionsreduktion: 'Dimensionsreduktion',
  klassifikation: 'Klassifikation',
  portfoliooptimierung: 'Portfoliooptimierung',
  finanzökonomik: 'Finanzökonomik',
  makroökonomik: 'Makroökonomik',
  mikroökonomik: 'Mikroökonomik',
  kombiniert: 'Kombiniert',
  sonstige: 'Sonstige',
};

// ── File Export / Import ────────────────────────────────────

export interface AnalysesExportPayload {
  _format: 'portfolioConstruct_savedAnalyses';
  _version: 1;
  exportedAt: string;
  analyses: SavedAnalysis[];
  sessions: SavedSession[];
}

/** Download all saved analyses + sessions as a JSON file */
export function exportAnalysesToFile(): void {
  const { analyses, sessions } = useSavedAnalysesStore.getState();
  if (analyses.length === 0 && sessions.length === 0) return;

  const payload: AnalysesExportPayload = {
    _format: 'portfolioConstruct_savedAnalyses',
    _version: 1,
    exportedAt: new Date().toISOString(),
    analyses,
    sessions,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const date = new Date().toISOString().slice(0, 10);
  a.download = `analysen_export_${date}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Validate and import analyses from a JSON file. Returns error message or null on success. */
export function importAnalysesFromFile(
  file: File,
  mode: 'merge' | 'replace',
): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(reader.result as string);

        // Validate format marker
        if (raw?._format !== 'portfolioConstruct_savedAnalyses') {
          resolve('Ungültiges Dateiformat: Kein gültiger Analysen-Export.');
          return;
        }

        const analyses: SavedAnalysis[] = Array.isArray(raw.analyses) ? raw.analyses : [];
        const sessions: SavedSession[] = Array.isArray(raw.sessions) ? raw.sessions : [];

        if (analyses.length === 0 && sessions.length === 0) {
          resolve('Die Datei enthält keine Analysen oder Sitzungen.');
          return;
        }

        // Basic structural validation: check that analyses have required fields
        for (const a of analyses) {
          if (!a.id || !a.name || !a.toolId || !a.createdAt) {
            resolve('Ungültige Datenstruktur: Analyse-Objekte sind unvollständig.');
            return;
          }
        }

        for (const s of sessions) {
          if (!s.id || !s.name || !Array.isArray(s.analyses)) {
            resolve('Ungültige Datenstruktur: Sitzungs-Objekte sind unvollständig.');
            return;
          }
        }

        useSavedAnalysesStore.getState().importData(analyses, sessions, mode);
        resolve(null);
      } catch {
        resolve('Fehler beim Lesen der Datei: Ungültiges JSON.');
      }
    };
    reader.onerror = () => resolve('Fehler beim Lesen der Datei.');
    reader.readAsText(file);
  });
}
