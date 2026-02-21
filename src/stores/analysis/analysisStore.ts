/* ============================================================
   ANALYSIS STATE — active runs, results, module registry
   ============================================================ */

import { create } from 'zustand';
import type { AnalysisRun, AnalysisModuleMeta } from '../../domain';

interface AnalysisState {
  /** Registry of available analysis modules (plugins) */
  moduleRegistry: AnalysisModuleMeta[];
  /** Active & historical runs */
  runs: Record<string, AnalysisRun>;
  /** Currently focused run id */
  activeRunId: string | null;

  // ── Actions ─────────────────────────────────────────────
  registerModule: (mod: AnalysisModuleMeta) => void;
  registerModules: (mods: AnalysisModuleMeta[]) => void;
  addRun: (run: AnalysisRun) => void;
  updateRun: (id: string, patch: Partial<AnalysisRun>) => void;
  setActiveRun: (id: string | null) => void;
  clearRuns: () => void;
}

export const useAnalysisStore = create<AnalysisState>((set) => ({
  moduleRegistry: [],
  runs: {},
  activeRunId: null,

  registerModule: (mod) =>
    set((s) => ({
      moduleRegistry: [...s.moduleRegistry.filter((m) => m.id !== mod.id), mod],
    })),

  registerModules: (mods) =>
    set((s) => {
      const ids = new Set(mods.map((m) => m.id));
      return {
        moduleRegistry: [
          ...s.moduleRegistry.filter((m) => !ids.has(m.id)),
          ...mods,
        ],
      };
    }),

  addRun: (run) =>
    set((s) => ({ runs: { ...s.runs, [run.id]: run } })),

  updateRun: (id, patch) =>
    set((s) => ({
      runs: s.runs[id]
        ? { ...s.runs, [id]: { ...s.runs[id], ...patch } }
        : s.runs,
    })),

  setActiveRun: (id) => set({ activeRunId: id }),

  clearRuns: () => set({ runs: {}, activeRunId: null }),
}));
