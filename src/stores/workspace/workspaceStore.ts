/* ============================================================
   WORKSPACE STATE — project, layout, loaded data refs
   ============================================================ */

import { create } from 'zustand';
import type { PanelLayout, Workspace, LayoutPreset } from '../../domain';

interface WorkspaceState {
  /** Active workspace (serializable) */
  workspace: Workspace | null;
  /** Available layout presets */
  layoutPresets: LayoutPreset[];

  // ── Actions ─────────────────────────────────────────────
  setWorkspace: (ws: Workspace) => void;
  updateLayout: (panels: PanelLayout[]) => void;
  addPanel: (panel: PanelLayout) => void;
  removePanel: (panelId: string) => void;
  setLayoutPresets: (presets: LayoutPreset[]) => void;
  applyPreset: (presetId: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspace: null,
  layoutPresets: [],

  setWorkspace: (ws) => set({ workspace: ws }),

  updateLayout: (panels) =>
    set((s) => ({
      workspace: s.workspace
        ? { ...s.workspace, layout: panels, updatedAt: Date.now() }
        : null,
    })),

  addPanel: (panel) =>
    set((s) => ({
      workspace: s.workspace
        ? {
            ...s.workspace,
            layout: [...s.workspace.layout, panel],
            updatedAt: Date.now(),
          }
        : null,
    })),

  removePanel: (panelId) =>
    set((s) => ({
      workspace: s.workspace
        ? {
            ...s.workspace,
            layout: s.workspace.layout.filter((p) => p.id !== panelId),
            updatedAt: Date.now(),
          }
        : null,
    })),

  setLayoutPresets: (presets) => set({ layoutPresets: presets }),

  applyPreset: (presetId) => {
    const preset = get().layoutPresets.find((p) => p.id === presetId);
    if (preset) {
      set((s) => ({
        workspace: s.workspace
          ? { ...s.workspace, layout: preset.panels, updatedAt: Date.now() }
          : null,
      }));
    }
  },
}));
