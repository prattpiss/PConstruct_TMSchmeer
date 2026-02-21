/* ============================================================
   AV DATASET BROWSER
   ============================================================
   Displays the contents of a saved Alpha Vantage dataset.
   Shows entries grouped by category → endpoint → symbol.
   Allows viewing individual entry data and deleting entries.
   ============================================================ */

import { type FC, useMemo, useState } from 'react';
import { useAVDatasetStore } from '../../../stores/avDataset/avDatasetStore';
import { formatBytes } from '../../../domain/avDataset.types';
import type { AVDatasetEntry } from '../../../domain/avDataset.types';
import { AVDataViewer } from './AVDataViewer';
import type { AVFetchResult } from './AlphaVantageExplorer';
import { AV_ENDPOINTS } from '../../../domain/alphaVantage.types';
import type { AVEndpointInfo } from '../../../domain/alphaVantage.types';

// ── Category Labels ─────────────────────────────────────────

const CATEGORY_ICONS: Record<string, string> = {
  timeseries:     '◇',
  fundamentals:   '◇',
  intelligence:   '◇',
  economic:       '◇',
  technical:      '◇',
  commodities:    '◇',
  forex:          '◇',
  crypto:         '◇',
};

export const AVDatasetBrowser: FC = () => {
  const activeDatasetId = useAVDatasetStore((s) => s.activeDatasetId);
  const datasets = useAVDatasetStore((s) => s.datasets);
  const activeEntries = useAVDatasetStore((s) => s.activeEntries);
  const activeEntryId = useAVDatasetStore((s) => s.activeEntryId);
  const selectEntry = useAVDatasetStore((s) => s.selectEntry);
  const deleteEntry = useAVDatasetStore((s) => s.deleteEntry);
  const deleteDataset = useAVDatasetStore((s) => s.deleteDataset);
  const clearBrowsing = useAVDatasetStore((s) => s.clearBrowsing);
  const renameDatasetAction = useAVDatasetStore((s) => s.renameDataset);

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmDeleteDataset, setConfirmDeleteDataset] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');

  const dataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? null,
    [datasets, activeDatasetId],
  );

  // Group entries by category
  const grouped = useMemo(() => {
    const map = new Map<string, AVDatasetEntry[]>();
    for (const entry of activeEntries) {
      const cat = entry.category;
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(entry);
    }
    return map;
  }, [activeEntries]);

  // Convert active entry to AVFetchResult for the viewer
  const viewerResult: AVFetchResult | null = useMemo(() => {
    if (!activeEntryId) return null;
    const entry = activeEntries.find((e) => e.id === activeEntryId);
    if (!entry) return null;
    const endpoint = AV_ENDPOINTS.find((ep) => ep.function === entry.endpointFunction);
    return {
      endpoint: endpoint ?? {
        function: entry.endpointFunction,
        label: entry.endpointLabel,
        description: '',
        tier: entry.tier,
        category: entry.category,
      } as AVEndpointInfo,
      symbol: entry.symbol,
      params: entry.params,
      data: entry.data,
      fetchedAt: entry.fetchedAt,
    };
  }, [activeEntryId, activeEntries]);

  const totalSize = useMemo(
    () => activeEntries.reduce((sum, e) => sum + e.sizeBytes, 0),
    [activeEntries],
  );

  if (!dataset) {
    return (
      <div className="av-browser__empty">
        <p>No dataset selected.</p>
      </div>
    );
  }

  return (
    <div className="av-browser">
      {/* ── Sidebar: Entry Tree ──────────────────────── */}
      <aside className="av-browser__sidebar">
        {/* Dataset header */}
        <div className="av-browser__ds-header">
          <button className="av-browser__back" onClick={clearBrowsing} title="Back to sources">
            ← Back
          </button>
          {isRenaming ? (
            <div className="av-browser__rename-row">
              <input
                className="av-browser__rename-input"
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && renameDraft.trim()) {
                    await renameDatasetAction(dataset.id, renameDraft.trim());
                    setIsRenaming(false);
                  }
                  if (e.key === 'Escape') setIsRenaming(false);
                }}
                onBlur={async () => {
                  if (renameDraft.trim()) {
                    await renameDatasetAction(dataset.id, renameDraft.trim());
                  }
                  setIsRenaming(false);
                }}
                autoFocus
                spellCheck={false}
              />
            </div>
          ) : (
            <h3
              className="av-browser__ds-name"
              onDoubleClick={() => { setRenameDraft(dataset.name); setIsRenaming(true); }}
              title="Double-click to rename"
            >
              {dataset.name}
            </h3>
          )}
          <span className="av-browser__ds-meta">
            {dataset.entryCount} entries · {dataset.symbols.length} symbols · {formatBytes(totalSize)}
          </span>
          <span className="av-browser__ds-meta">
            Updated {new Date(dataset.updatedAt).toLocaleDateString()}
          </span>

          {/* Delete dataset */}
          <div className="av-browser__ds-actions">
            <button
              className="av-browser__rename-ds"
              onClick={() => { setRenameDraft(dataset.name); setIsRenaming(true); }}
              title="Rename dataset"
            >
              Rename
            </button>
            {confirmDeleteDataset ? (
              <div className="av-browser__confirm-row">
                <span className="av-browser__confirm-text">Delete entire dataset?</span>
                <button
                  className="av-browser__confirm-yes"
                  onClick={async () => {
                    await deleteDataset(dataset.id);
                    setConfirmDeleteDataset(false);
                  }}
                >
                  Yes
                </button>
                <button
                  className="av-browser__confirm-no"
                  onClick={() => setConfirmDeleteDataset(false)}
                >
                  No
                </button>
              </div>
            ) : (
              <button
                className="av-browser__delete-ds"
                onClick={() => setConfirmDeleteDataset(true)}
                title="Delete dataset"
              >
                Delete Dataset
              </button>
            )}
          </div>
        </div>

        {/* Category groups */}
        <div className="av-browser__tree">
          {activeEntries.length === 0 ? (
            <p className="av-browser__tree-empty">No entries in this dataset.</p>
          ) : (
            Array.from(grouped.entries()).map(([category, entries]) => (
              <CategoryGroup
                key={category}
                category={category}
                entries={entries}
                activeEntryId={activeEntryId}
                onSelect={selectEntry}
                onDelete={(id) => setConfirmDelete(id)}
              />
            ))
          )}
        </div>
      </aside>

      {/* ── Main: Entry viewer ───────────────────────── */}
      <main className="av-browser__main">
        {viewerResult ? (
          <div className="av-browser__viewer-wrap">
            {/* Entry metadata bar */}
            <div className="av-browser__entry-meta">
              <span>
                Saved {new Date(activeEntries.find((e) => e.id === activeEntryId)?.savedAt ?? '').toLocaleString()}
              </span>
              <span className="mono">
                {formatBytes(activeEntries.find((e) => e.id === activeEntryId)?.sizeBytes ?? 0)}
              </span>
            </div>
            <AVDataViewer result={viewerResult} />
          </div>
        ) : (
          <div className="av-browser__no-selection">
            <span className="av-browser__no-selection-icon">◆</span>
            <p>Select an entry from the sidebar to preview its data.</p>
          </div>
        )}
      </main>

      {/* ── Confirm Delete Entry Dialog ──────────────── */}
      {confirmDelete && (
        <div className="av-browser__delete-overlay">
          <div className="av-browser__delete-dialog">
            <p>Delete this entry?</p>
            <div className="av-browser__delete-actions">
              <button
                className="av-browser__confirm-yes"
                onClick={async () => {
                  await deleteEntry(confirmDelete);
                  setConfirmDelete(null);
                }}
              >
                Delete
              </button>
              <button
                className="av-browser__confirm-no"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ── Category Group ──────────────────────────────────────────

const CategoryGroup: FC<{
  category: string;
  entries: AVDatasetEntry[];
  activeEntryId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({ category, entries, activeEntryId, onSelect, onDelete }) => {
  const [collapsed, setCollapsed] = useState(false);
  const icon = CATEGORY_ICONS[category] ?? '◇';

  return (
    <div className="av-tree-group">
      <button
        className="av-tree-group__header"
        onClick={() => setCollapsed(!collapsed)}
      >
        <span className="av-tree-group__chevron">{collapsed ? '▸' : '▾'}</span>
        <span className="av-tree-group__icon">{icon}</span>
        <span className="av-tree-group__label">
          {category.charAt(0).toUpperCase() + category.slice(1)}
        </span>
        <span className="av-tree-group__count">{entries.length}</span>
      </button>

      {!collapsed && (
        <ul className="av-tree-group__entries">
          {entries.map((entry) => (
            <li key={entry.id}>
              <div
                role="button"
                tabIndex={0}
                className={`av-tree-entry ${
                  activeEntryId === entry.id ? 'av-tree-entry--active' : ''
                }`}
                onClick={() => onSelect(entry.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(entry.id); } }}
              >
                <div className="av-tree-entry__info">
                  <span className="av-tree-entry__label">{entry.endpointLabel}</span>
                  <span className="av-tree-entry__symbol mono">
                    {entry.symbol !== '—' ? entry.symbol : 'Global'}
                  </span>
                </div>
                <div className="av-tree-entry__meta">
                  <span className="av-tree-entry__size">{formatBytes(entry.sizeBytes)}</span>
                  <button
                    className="av-tree-entry__delete"
                    onClick={(e) => { e.stopPropagation(); onDelete(entry.id); }}
                    title="Delete entry"
                  >
                    ×
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
