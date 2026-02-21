/* ============================================================
   ALPHA VANTAGE — IndexedDB Storage Service
   ============================================================
   Persistent local storage for AV datasets using IndexedDB.
   
   DB Schema:
     ObjectStore "datasets"  → AVDataset records
     ObjectStore "entries"   → AVDatasetEntry records
       Index: "by-dataset"   → datasetId
       Index: "by-path"      → [datasetId, path]  (unique per dataset)
   
   Auto-opens on first call, creates stores if missing.
   ============================================================ */

import type { AVDataset, AVDatasetEntry, AVDatasetFolder } from '../../domain/avDataset.types';

// ── Constants ───────────────────────────────────────────────

const DB_NAME = 'PortfolioConstruct_AVData';
const DB_VERSION = 2;
const STORE_DATASETS = 'datasets';
const STORE_ENTRIES = 'entries';
const STORE_FOLDERS = 'folders';

// ── DB Connection ───────────────────────────────────────────

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      const oldVersion = (event as IDBVersionChangeEvent).oldVersion;

      // V1 stores
      if (oldVersion < 1) {
        // Datasets store
        if (!db.objectStoreNames.contains(STORE_DATASETS)) {
          db.createObjectStore(STORE_DATASETS, { keyPath: 'id' });
        }

        // Entries store
        if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
          const entryStore = db.createObjectStore(STORE_ENTRIES, { keyPath: 'id' });
          entryStore.createIndex('by-dataset', 'datasetId', { unique: false });
          entryStore.createIndex('by-path', ['datasetId', 'path'], { unique: true });
        }
      }

      // V2: folders store
      if (oldVersion < 2) {
        if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
          db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

// ── Generic helpers ─────────────────────────────────────────

function txPromise<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

function txPromiseAll<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>[],
): Promise<void> {
  return openDB().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const requests = fn(store);
        let remaining = requests.length;
        if (remaining === 0) { resolve(); return; }
        for (const req of requests) {
          req.onsuccess = () => { remaining--; if (remaining === 0) resolve(); };
          req.onerror = () => reject(req.error);
        }
      }),
  );
}

// ============================================================
// DATASET OPERATIONS
// ============================================================

/** Get all stored datasets, ordered by updatedAt desc */
export async function getAllDatasets(): Promise<AVDataset[]> {
  const all = await txPromise<AVDataset[]>(
    STORE_DATASETS, 'readonly', (s) => s.getAll(),
  );
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Get one dataset by ID */
export async function getDataset(id: string): Promise<AVDataset | undefined> {
  return txPromise<AVDataset | undefined>(
    STORE_DATASETS, 'readonly', (s) => s.get(id),
  );
}

/** Create or update a dataset */
export async function putDataset(dataset: AVDataset): Promise<void> {
  await txPromise(STORE_DATASETS, 'readwrite', (s) => s.put(dataset));
}

/** Delete a dataset and all its entries */
export async function deleteDataset(id: string): Promise<void> {
  // First, delete all entries for this dataset
  const entries = await getEntriesByDataset(id);
  if (entries.length > 0) {
    await txPromiseAll(
      STORE_ENTRIES, 'readwrite',
      (s) => entries.map((e) => s.delete(e.id)),
    );
  }
  // Then delete the dataset itself
  await txPromise(STORE_DATASETS, 'readwrite', (s) => s.delete(id));
}

// ============================================================
// ENTRY OPERATIONS
// ============================================================

/** Get all entries for a dataset */
export async function getEntriesByDataset(datasetId: string): Promise<AVDatasetEntry[]> {
  return openDB().then(
    (db) =>
      new Promise<AVDatasetEntry[]>((resolve, reject) => {
        const tx = db.transaction(STORE_ENTRIES, 'readonly');
        const store = tx.objectStore(STORE_ENTRIES);
        const index = store.index('by-dataset');
        const req = index.getAll(datasetId);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

/** Get one entry by dataset + path (upsert key) */
export async function getEntryByPath(
  datasetId: string,
  path: string,
): Promise<AVDatasetEntry | undefined> {
  return openDB().then(
    (db) =>
      new Promise<AVDatasetEntry | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_ENTRIES, 'readonly');
        const store = tx.objectStore(STORE_ENTRIES);
        const index = store.index('by-path');
        const req = index.get([datasetId, path]);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

/** Save (upsert) an entry — overwrites if same dataset+path */
export async function putEntry(entry: AVDatasetEntry): Promise<void> {
  // Check if there's an existing entry at the same path
  const existing = await getEntryByPath(entry.datasetId, entry.path);
  if (existing) {
    // Update: keep original ID
    entry.id = existing.id;
  }
  await txPromise(STORE_ENTRIES, 'readwrite', (s) => s.put(entry));
}

/** Delete an entry by ID */
export async function deleteEntry(id: string): Promise<void> {
  await txPromise(STORE_ENTRIES, 'readwrite', (s) => s.delete(id));
}

// ============================================================
// HIGH-LEVEL: SAVE FETCHED DATA
// ============================================================

/** Generate a unique ID */
function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Default dataset name */
function defaultDatasetName(): string {
  const d = new Date();
  return `Alpha Vantage — ${d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
}

/**
 * Save a fetched AV result to a dataset.
 * If datasetId is provided → append to existing.
 * If not → create a new dataset.
 * Returns the dataset ID.
 */
export async function saveToDataset(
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
): Promise<string> {
  const { estimateJsonSize, buildEntryPath } = await import('../../domain/avDataset.types');
  const { AV_ENDPOINTS } = await import('../../domain/alphaVantage.types');

  const now = new Date().toISOString();
  const endpointInfo = AV_ENDPOINTS.find((e) => e.function === result.endpointFunction);

  // Path for this entry
  const path = endpointInfo
    ? buildEntryPath(endpointInfo, result.symbol)
    : `${result.category}/${result.endpointFunction}/${result.symbol || '_global'}`;

  // Resolve or create dataset
  let dsId: string = datasetId ?? '';
  let dataset: AVDataset | undefined;

  if (dsId) {
    dataset = await getDataset(dsId);
  }

  if (!dataset) {
    dsId = uid();
    dataset = {
      id: dsId,
      name: datasetName ?? defaultDatasetName(),
      createdAt: now,
      updatedAt: now,
      entryCount: 0,
      symbols: [],
      categories: [],
    };
  }

  // Build entry
  const entry: AVDatasetEntry = {
    id: uid(),
    datasetId: dsId,
    path,
    symbol: result.symbol,
    endpointFunction: result.endpointFunction,
    endpointLabel: result.endpointLabel,
    category: result.category,
    tier: result.tier,
    data: result.data,
    params: result.params,
    fetchedAt: result.fetchedAt,
    savedAt: now,
    sizeBytes: estimateJsonSize(result.data),
  };

  // Persist entry
  await putEntry(entry);

  // Update dataset metadata
  const allEntries = await getEntriesByDataset(dsId);
  const uniqueSymbols = [...new Set(allEntries.map((e) => e.symbol).filter((s) => s && s !== '—'))];
  const uniqueCategories = [...new Set(allEntries.map((e) => e.category))];

  dataset.updatedAt = now;
  dataset.entryCount = allEntries.length;
  dataset.symbols = uniqueSymbols;
  dataset.categories = uniqueCategories;

  await putDataset(dataset);

  return dsId;
}

/**
 * Get full dataset info including entry count and size summary
 */
export async function getDatasetSummary(datasetId: string): Promise<{
  dataset: AVDataset;
  entries: AVDatasetEntry[];
  totalSizeBytes: number;
} | null> {
  const dataset = await getDataset(datasetId);
  if (!dataset) return null;

  const entries = await getEntriesByDataset(datasetId);
  const totalSizeBytes = entries.reduce((sum, e) => sum + e.sizeBytes, 0);

  return { dataset, entries, totalSizeBytes };
}

// ============================================================
// DATASET RENAME & MOVE
// ============================================================

/** Rename a dataset */
export async function renameDataset(id: string, newName: string): Promise<void> {
  const ds = await getDataset(id);
  if (!ds) return;
  ds.name = newName;
  ds.updatedAt = new Date().toISOString();
  await putDataset(ds);
}

/** Move a dataset into a folder (or root if parentId is null) */
export async function moveDataset(id: string, parentId: string | null): Promise<void> {
  const ds = await getDataset(id);
  if (!ds) return;
  ds.parentId = parentId;
  ds.updatedAt = new Date().toISOString();
  await putDataset(ds);
}

// ============================================================
// FOLDER OPERATIONS
// ============================================================

/** Get all folders */
export async function getAllFolders(): Promise<AVDatasetFolder[]> {
  return txPromise<AVDatasetFolder[]>(STORE_FOLDERS, 'readonly', (s) => s.getAll());
}

/** Create a folder */
export async function createFolder(name: string, parentId: string | null = null): Promise<string> {
  const id = `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const folder: AVDatasetFolder = {
    id,
    name,
    parentId,
    createdAt: new Date().toISOString(),
  };
  await txPromise(STORE_FOLDERS, 'readwrite', (s) => s.put(folder));
  return id;
}

/** Rename a folder */
export async function renameFolder(id: string, newName: string): Promise<void> {
  const folder = await txPromise<AVDatasetFolder | undefined>(STORE_FOLDERS, 'readonly', (s) => s.get(id));
  if (!folder) return;
  folder.name = newName;
  await txPromise(STORE_FOLDERS, 'readwrite', (s) => s.put(folder));
}

/** Move a folder into another folder (or root) */
export async function moveFolder(id: string, parentId: string | null): Promise<void> {
  const folder = await txPromise<AVDatasetFolder | undefined>(STORE_FOLDERS, 'readonly', (s) => s.get(id));
  if (!folder) return;
  folder.parentId = parentId;
  await txPromise(STORE_FOLDERS, 'readwrite', (s) => s.put(folder));
}

/** Delete a folder and move its children to root */
export async function deleteFolder(id: string): Promise<void> {
  // Move all datasets in this folder to root
  const allDs = await getAllDatasets();
  for (const ds of allDs) {
    if (ds.parentId === id) {
      ds.parentId = null;
      await putDataset(ds);
    }
  }
  // Move all sub-folders to root
  const allFolders = await getAllFolders();
  for (const f of allFolders) {
    if (f.parentId === id) {
      f.parentId = null;
      await txPromise(STORE_FOLDERS, 'readwrite', (s) => s.put(f));
    }
  }
  // Delete the folder itself
  await txPromise(STORE_FOLDERS, 'readwrite', (s) => s.delete(id));
}

// ============================================================
// DATABASE INFO
// ============================================================

/** Get database size estimate and metadata */
export async function getDatabaseInfo(): Promise<{
  dbName: string;
  version: number;
  datasetCount: number;
  entryCount: number;
  folderCount: number;
  estimatedSizeBytes: number;
}> {
  const datasets = await getAllDatasets();
  const folders = await getAllFolders();
  let totalEntries = 0;
  let totalSize = 0;
  for (const ds of datasets) {
    const entries = await getEntriesByDataset(ds.id);
    totalEntries += entries.length;
    totalSize += entries.reduce((sum, e) => sum + e.sizeBytes, 0);
  }
  return {
    dbName: DB_NAME,
    version: DB_VERSION,
    datasetCount: datasets.length,
    entryCount: totalEntries,
    folderCount: folders.length,
    estimatedSizeBytes: totalSize,
  };
}

/** Delete entire database */
export async function clearDatabase(): Promise<void> {
  // Close existing connection
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
  return new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
