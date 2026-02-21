/* ============================================================
   UI STATE — purely visual, no business logic
   ============================================================
   Sidebar collapsed, active tab, modal state, etc.
   ============================================================ */

import { create } from 'zustand';
import type { NavigationView } from '../../domain';

interface UIState {
  /** Currently active top-level view */
  activeView: NavigationView;
  /** Whether the left sidebar is collapsed */
  sidebarCollapsed: boolean;
  /** ID of the currently focused panel (for keyboard nav) */
  focusedPanelId: string | null;
  /** Command palette open */
  commandPaletteOpen: boolean;

  // ── Actions ─────────────────────────────────────────────
  setActiveView: (view: NavigationView) => void;
  toggleSidebar: () => void;
  setFocusedPanel: (id: string | null) => void;
  toggleCommandPalette: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeView: 'overview',
  sidebarCollapsed: false,
  focusedPanelId: null,
  commandPaletteOpen: false,

  setActiveView: (view) => set({ activeView: view }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setFocusedPanel: (id) => set({ focusedPanelId: id }),
  toggleCommandPalette: () => set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),
}));
