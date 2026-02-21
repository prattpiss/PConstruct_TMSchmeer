/* ============================================================
   DATA STATE — loaded datasets, time series, caching
   ============================================================ */

import { create } from 'zustand';
import type { DataSet } from '../../domain';

interface DataState {
  /** All loaded datasets keyed by id */
  dataSets: Record<string, DataSet>;
  /** Currently active dataset id */
  activeDataSetId: string | null;

  // ── Actions ─────────────────────────────────────────────
  loadDataSet: (ds: DataSet) => void;
  removeDataSet: (id: string) => void;
  setActiveDataSet: (id: string | null) => void;
  clearAll: () => void;
}

export const useDataStore = create<DataState>((set) => ({
  dataSets: {},
  activeDataSetId: null,

  loadDataSet: (ds) =>
    set((s) => ({
      dataSets: { ...s.dataSets, [ds.id]: ds },
    })),

  removeDataSet: (id) =>
    set((s) => {
      const next = { ...s.dataSets };
      delete next[id];
      return {
        dataSets: next,
        activeDataSetId: s.activeDataSetId === id ? null : s.activeDataSetId,
      };
    }),

  setActiveDataSet: (id) => set({ activeDataSetId: id }),

  clearAll: () => set({ dataSets: {}, activeDataSetId: null }),
}));
