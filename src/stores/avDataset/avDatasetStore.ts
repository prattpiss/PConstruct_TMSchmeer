/* ============================================================
   AV DATASET STORE
   ============================================================
   Zustand store managing locally saved Alpha Vantage datasets.
   Syncs with IndexedDB on load and after mutations.
   Supports folders for hierarchical organization.
   ============================================================ */

import { create } from 'zustand';
import type { AVDataset, AVDatasetEntry, AVDatasetFolder } from '../../domain/avDataset.types';
import * as storage from '../../services/avStorage/avStorageService';

// ── Store Interface ─────────────────────────────────────────

interface AVDatasetState {
  /** All locally stored datasets */
  datasets: AVDataset[];

  /** All folders */
  folders: AVDatasetFolder[];

  /** Whether initial load from IndexedDB is done */
  loaded: boolean;

  /** Currently browsed dataset ID (when viewing saved data) */
  activeDatasetId: string | null;

  /** Entries for the currently active dataset */
  activeEntries: AVDatasetEntry[];

  /** Currently selected entry (for preview) */
  activeEntryId: string | null;

  /** Saving in progress flag */
  saving: boolean;

  // ── Actions ─────────────────────────────────────────

  /** Load all datasets and folders from IndexedDB (called on app start) */
  loadDatasets: () => Promise<void>;

  /** Save a fetched result to a dataset */
  saveResult: (
    result: {
      endpointFunction: string;
      endpointLabel: string;
      category: string;
      tier: 'free' | 'premium';
      symbol: string;
      params: Record<string, string>;
      data: unknown;
      fetchedAt: string;
    },
    datasetId?: string,
    datasetName?: string,
  ) => Promise<string>;

  /** Browse a dataset → load its entries */
  browseDataset: (datasetId: string) => Promise<void>;

  /** Select an entry for preview */
  selectEntry: (entryId: string | null) => void;

  /** Delete a dataset and refresh */
  deleteDataset: (datasetId: string) => Promise<void>;

  /** Delete a single entry and refresh parent dataset */
  deleteEntry: (entryId: string) => Promise<void>;

  /** Clear browsing state */
  clearBrowsing: () => void;

  // ── Rename & Move ─────────────────────────────────

  /** Rename a dataset */
  renameDataset: (datasetId: string, newName: string) => Promise<void>;

  /** Move a dataset into a folder (null = root) */
  moveDataset: (datasetId: string, parentId: string | null) => Promise<void>;

  // ── Folder Actions ────────────────────────────────

  /** Create a new folder */
  createFolder: (name: string, parentId?: string | null) => Promise<string>;

  /** Rename a folder */
  renameFolder: (folderId: string, newName: string) => Promise<void>;

  /** Move a folder */
  moveFolder: (folderId: string, parentId: string | null) => Promise<void>;

  /** Delete a folder (children move to root) */
  deleteFolder: (folderId: string) => Promise<void>;
}

export const useAVDatasetStore = create<AVDatasetState>((set, get) => ({
  datasets: [],
  folders: [],
  loaded: false,
  activeDatasetId: null,
  activeEntries: [],
  activeEntryId: null,
  saving: false,

  loadDatasets: async () => {
    try {
      const [datasets, folders] = await Promise.all([
        storage.getAllDatasets(),
        storage.getAllFolders(),
      ]);
      set({ datasets, folders, loaded: true });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to load datasets:', err);
      set({ loaded: true });
    }
  },

  saveResult: async (result, datasetId, datasetName) => {
    set({ saving: true });
    try {
      const id = await storage.saveToDataset(result, datasetId, datasetName);
      const datasets = await storage.getAllDatasets();
      set({ datasets, saving: false });
      return id;
    } catch (err) {
      console.error('[AVDatasetStore] Failed to save:', err);
      set({ saving: false });
      throw err;
    }
  },

  browseDataset: async (datasetId) => {
    try {
      const entries = await storage.getEntriesByDataset(datasetId);
      set({
        activeDatasetId: datasetId,
        activeEntries: entries,
        activeEntryId: null,
      });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to browse dataset:', err);
    }
  },

  selectEntry: (entryId) => {
    set({ activeEntryId: entryId });
  },

  deleteDataset: async (datasetId) => {
    try {
      await storage.deleteDataset(datasetId);
      const datasets = await storage.getAllDatasets();
      const { activeDatasetId } = get();
      set({
        datasets,
        ...(activeDatasetId === datasetId
          ? { activeDatasetId: null, activeEntries: [], activeEntryId: null }
          : {}),
      });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to delete dataset:', err);
    }
  },

  deleteEntry: async (entryId) => {
    try {
      await storage.deleteEntry(entryId);
      const { activeDatasetId } = get();
      if (activeDatasetId) {
        const entries = await storage.getEntriesByDataset(activeDatasetId);
        const datasets = await storage.getAllDatasets();
        set({
          datasets,
          activeEntries: entries,
          activeEntryId: get().activeEntryId === entryId ? null : get().activeEntryId,
        });
      }
    } catch (err) {
      console.error('[AVDatasetStore] Failed to delete entry:', err);
    }
  },

  clearBrowsing: () => {
    set({ activeDatasetId: null, activeEntries: [], activeEntryId: null });
  },

  // ── Rename & Move ─────────────────────────────────

  renameDataset: async (datasetId, newName) => {
    try {
      await storage.renameDataset(datasetId, newName);
      const datasets = await storage.getAllDatasets();
      set({ datasets });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to rename dataset:', err);
    }
  },

  moveDataset: async (datasetId, parentId) => {
    try {
      await storage.moveDataset(datasetId, parentId);
      const datasets = await storage.getAllDatasets();
      set({ datasets });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to move dataset:', err);
    }
  },

  // ── Folder Actions ────────────────────────────────

  createFolder: async (name, parentId = null) => {
    try {
      const id = await storage.createFolder(name, parentId);
      const folders = await storage.getAllFolders();
      set({ folders });
      return id;
    } catch (err) {
      console.error('[AVDatasetStore] Failed to create folder:', err);
      throw err;
    }
  },

  renameFolder: async (folderId, newName) => {
    try {
      await storage.renameFolder(folderId, newName);
      const folders = await storage.getAllFolders();
      set({ folders });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to rename folder:', err);
    }
  },

  moveFolder: async (folderId, parentId) => {
    try {
      await storage.moveFolder(folderId, parentId);
      const folders = await storage.getAllFolders();
      set({ folders });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to move folder:', err);
    }
  },

  deleteFolder: async (folderId) => {
    try {
      await storage.deleteFolder(folderId);
      const [datasets, folders] = await Promise.all([
        storage.getAllDatasets(),
        storage.getAllFolders(),
      ]);
      set({ datasets, folders });
    } catch (err) {
      console.error('[AVDatasetStore] Failed to delete folder:', err);
    }
  },
}));
