/* ============================================================
   RESULTS STORE — Export & persist analysis datasets
   ============================================================
   Stores exported merged datasets from the Analysis Dashboard.
   Each result includes:
   - CSV-serializable data (headers + rows)
   - Metadata (date, dataset name, analysis type, variables)
   - Unique ID for reference

   Persisted to localStorage for session persistence.
   ============================================================ */

import { create } from 'zustand';

// ── Types ───────────────────────────────────────────────────

export interface ExportedResult {
  /** Unique ID */
  id: string;
  /** User-friendly name (auto-generated: date + description) */
  name: string;
  /** ISO timestamp of export */
  exportedAt: string;
  /** Source dataset(s) used */
  sourceDatasets: string[];
  /** Analysis method applied (if any) */
  analysisType: string;
  /** Column headers */
  headers: string[];
  /** Row data (string[][]) for serializability */
  rows: string[][];
  /** Row count */
  rowCount: number;
  /** Column count */
  columnCount: number;
  /** Merge strategy used */
  mergeStrategy: string;
  /** Fill strategy used */
  fillStrategy: string;
  /** Optional tags */
  tags: string[];
}

// ── Store State ─────────────────────────────────────────────

interface ResultsState {
  /** All exported results */
  results: ExportedResult[];
  /** Currently viewed result ID */
  activeResultId: string | null;

  // ── Actions ──
  addResult: (result: ExportedResult) => void;
  removeResult: (id: string) => void;
  renameResult: (id: string, name: string) => void;
  setActiveResult: (id: string | null) => void;
  clearAll: () => void;
  /** Export a result as CSV string */
  getResultAsCsv: (id: string) => string | null;
  /** Download a result as CSV file */
  downloadResultAsCsv: (id: string) => void;
}

// ── LocalStorage persistence ────────────────────────────────

const STORAGE_KEY = 'portfolioConstruct_exportedResults';

function loadFromStorage(): ExportedResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ExportedResult[];
  } catch {
    return [];
  }
}

function saveToStorage(data: ExportedResult[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    console.warn('[ResultsStore] Failed to persist to localStorage');
  }
}

// ── Helpers ─────────────────────────────────────────────────

function generateResultName(
  sourceDatasets: string[],
  analysisType: string,
  date: Date,
): string {
  const dateStr = date.toISOString().slice(0, 10); // YYYY-MM-DD
  const timeStr = date.toTimeString().slice(0, 5).replace(':', ''); // HHmm
  const dsStr = sourceDatasets.length <= 2
    ? sourceDatasets.join(' + ')
    : `${sourceDatasets.length} datasets`;
  const typeStr = analysisType || 'merged';
  return `${dateStr}_${timeStr}_${typeStr}_${dsStr}`;
}

export { generateResultName };

// ── Store ───────────────────────────────────────────────────

export const useResultsStore = create<ResultsState>((set, get) => ({
  results: loadFromStorage(),
  activeResultId: null,

  addResult: (result) => {
    const next = [result, ...get().results]; // newest first
    set({ results: next });
    saveToStorage(next);
  },

  removeResult: (id) => {
    const next = get().results.filter((r) => r.id !== id);
    set({
      results: next,
      activeResultId: get().activeResultId === id ? null : get().activeResultId,
    });
    saveToStorage(next);
  },

  renameResult: (id, name) => {
    const next = get().results.map((r) => (r.id === id ? { ...r, name } : r));
    set({ results: next });
    saveToStorage(next);
  },

  setActiveResult: (id) => {
    set({ activeResultId: id });
  },

  clearAll: () => {
    set({ results: [], activeResultId: null });
    saveToStorage([]);
  },

  getResultAsCsv: (id) => {
    const result = get().results.find((r) => r.id === id);
    if (!result) return null;
    const escape = (s: string) => {
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const lines = [
      result.headers.map(escape).join(','),
      ...result.rows.map((row) => row.map(escape).join(',')),
    ];
    return lines.join('\n');
  },

  downloadResultAsCsv: (id) => {
    const csv = get().getResultAsCsv(id);
    if (!csv) return;
    const result = get().results.find((r) => r.id === id);
    if (!result) return;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.name.replace(/[^a-zA-Z0-9_\-. ]/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
}));
