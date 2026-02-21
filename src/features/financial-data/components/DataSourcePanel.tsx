/* ============================================================
   DATA SOURCE PANEL
   ============================================================
   Left-most sidebar in Financial Data view.
   Two collapsible sections: "Uploaded Data" and "API Data".
   Each source is clickable → activates that dataset.
   API sources show connection config (API key, status, etc.)
   Saved AV datasets support folders, rename, and drag-to-move.
   ============================================================ */

import { type FC, useMemo, useState, useCallback, useEffect } from 'react';
import { useDataSourceStore } from '../../../stores';
import { useAlphaVantageStore } from '../../../stores/alphaVantage/alphaVantageStore';
import { useAVDatasetStore } from '../../../stores/avDataset/avDatasetStore';
import { useResultsStore } from '../../../stores/results/resultsStore';
import type { AVDatasetFolder } from '../../../domain/avDataset.types';

export const DataSourcePanel: FC = () => {
  const sources = useDataSourceStore((s) => s.sources);
  const activeSourceId = useDataSourceStore((s) => s.activeSourceId);
  const selectSource = useDataSourceStore((s) => s.selectSource);

  // ── AV Datasets (persisted in IndexedDB) ──────────
  const avDatasets = useAVDatasetStore((s) => s.datasets);
  const avFolders = useAVDatasetStore((s) => s.folders);
  const avLoaded = useAVDatasetStore((s) => s.loaded);
  const loadDatasets = useAVDatasetStore((s) => s.loadDatasets);
  const browseDataset = useAVDatasetStore((s) => s.browseDataset);
  const activeDatasetId = useAVDatasetStore((s) => s.activeDatasetId);
  const renameDataset = useAVDatasetStore((s) => s.renameDataset);
  const moveDataset = useAVDatasetStore((s) => s.moveDataset);
  const deleteDatasetAction = useAVDatasetStore((s) => s.deleteDataset);
  const createFolder = useAVDatasetStore((s) => s.createFolder);
  const renameFolder = useAVDatasetStore((s) => s.renameFolder);
  const deleteFolder = useAVDatasetStore((s) => s.deleteFolder);

  // Auto-load datasets from IndexedDB on mount
  useEffect(() => {
    if (!avLoaded) loadDatasets();
  }, [avLoaded, loadDatasets]);

  const uploaded = useMemo(
    () => sources.filter((s) => s.origin === 'uploaded'),
    [sources],
  );
  const apiSources = useMemo(
    () => sources.filter((s) => s.origin === 'api'),
    [sources],
  );

  // Section collapse state
  const [uploadedCollapsed, setUploadedCollapsed] = useState(false);
  const [apiCollapsed, setApiCollapsed] = useState(false);
  const [savedCollapsed, setSavedCollapsed] = useState(false);
  const [resultsCollapsed, setResultsCollapsed] = useState(false);

  // ── Exported Results ──────────────────────────────
  const exportedResults = useResultsStore((s) => s.results);
  const removeResult = useResultsStore((s) => s.removeResult);
  const downloadResultAsCsv = useResultsStore((s) => s.downloadResultAsCsv);

  // Rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const startRename = useCallback((id: string, currentName: string) => {
    setRenamingId(id);
    setRenameValue(currentName);
  }, []);

  const commitRename = useCallback(async () => {
    if (!renamingId || !renameValue.trim()) {
      setRenamingId(null);
      return;
    }
    if (renamingId.startsWith('folder-')) {
      await renameFolder(renamingId, renameValue.trim());
    } else {
      await renameDataset(renamingId, renameValue.trim());
    }
    setRenamingId(null);
  }, [renamingId, renameValue, renameDataset, renameFolder]);

  const cancelRename = useCallback(() => {
    setRenamingId(null);
  }, []);

  // New folder
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const handleCreateFolder = useCallback(async () => {
    if (!newFolderName.trim()) {
      setCreatingFolder(false);
      return;
    }
    await createFolder(newFolderName.trim());
    setNewFolderName('');
    setCreatingFolder(false);
  }, [newFolderName, createFolder]);

  // Move dataset to folder
  const handleMoveToFolder = useCallback(async (datasetId: string, folderId: string | null) => {
    await moveDataset(datasetId, folderId);
  }, [moveDataset]);

  return (
    <div className="datasource-panel">
      {/* ── Uploaded Data ─────────────────────────────── */}
      <section className="datasource-section">
        <button
          className="datasource-section__toggle"
          onClick={() => setUploadedCollapsed(!uploadedCollapsed)}
        >
          <span className="datasource-section__chevron">{uploadedCollapsed ? '▸' : '▾'}</span>
          <span className="datasource-section__icon">◆</span>
          <span className="datasource-section__title-text">Uploaded Data</span>
          <span className="datasource-section__count">{uploaded.length}</span>
        </button>

        {!uploadedCollapsed && (
          <>
            {uploaded.length === 0 ? (
              <p className="datasource-empty">No uploaded datasets</p>
            ) : (
              <ul className="datasource-list">
                {uploaded.map((src) => (
                  <li key={src.id}>
                    <button
                      className={`datasource-item ${
                        activeSourceId === src.id && !activeDatasetId ? 'datasource-item--active' : ''
                      }`}
                      onClick={() => selectSource(src.id)}
                    >
                      <span className="datasource-item__icon">{src.icon ?? '◇'}</span>
                      <div className="datasource-item__info">
                        <span className="datasource-item__label">{src.label}</span>
                        <span className="datasource-item__meta">
                          {src.itemCount} items · {src.path}
                        </span>
                      </div>
                      {activeSourceId === src.id && !activeDatasetId && (
                        <span className="datasource-item__active-dot" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <button className="datasource-add" title="Upload new dataset">
              <span className="datasource-add__icon">+</span>
              <span className="datasource-add__text">Add Dataset</span>
            </button>
          </>
        )}
      </section>

      {/* ── Saved API Data ────────────────────────────── */}
      {(avDatasets.length > 0 || avFolders.length > 0) && (
        <section className="datasource-section">
          <button
            className="datasource-section__toggle"
            onClick={() => setSavedCollapsed(!savedCollapsed)}
          >
            <span className="datasource-section__chevron">{savedCollapsed ? '▸' : '▾'}</span>
            <span className="datasource-section__icon">◆</span>
            <span className="datasource-section__title-text">Saved API Data</span>
            <span className="datasource-section__count">{avDatasets.length}</span>
          </button>

          {!savedCollapsed && (
            <>
              {/* Folder tree */}
              <SavedDataTree
                datasets={avDatasets}
                folders={avFolders}
                activeDatasetId={activeDatasetId}
                renamingId={renamingId}
                renameValue={renameValue}
                onBrowse={browseDataset}
                onStartRename={startRename}
                onRenameChange={setRenameValue}
                onCommitRename={commitRename}
                onCancelRename={cancelRename}
                onMove={handleMoveToFolder}
                onDeleteDataset={deleteDatasetAction}
                onDeleteFolder={deleteFolder}
              />

              {/* New folder button */}
              {creatingFolder ? (
                <div className="datasource-new-folder">
                  <input
                    className="datasource-rename-input"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateFolder();
                      if (e.key === 'Escape') setCreatingFolder(false);
                    }}
                    autoFocus
                    placeholder="Folder name…"
                    spellCheck={false}
                  />
                  <button className="datasource-inline-btn" onClick={handleCreateFolder}>OK</button>
                  <button className="datasource-inline-btn" onClick={() => setCreatingFolder(false)}>×</button>
                </div>
              ) : (
                <button
                  className="datasource-add"
                  onClick={() => { setCreatingFolder(true); setNewFolderName(''); }}
                  title="Create folder"
                >
                  <span className="datasource-add__icon">+</span>
                  <span className="datasource-add__text">New Folder</span>
                </button>
              )}
            </>
          )}
        </section>
      )}

      {/* ── API Connectors ──────────────────────────── */}
      <section className="datasource-section">
        <button
          className="datasource-section__toggle"
          onClick={() => setApiCollapsed(!apiCollapsed)}
        >
          <span className="datasource-section__chevron">{apiCollapsed ? '▸' : '▾'}</span>
          <span className="datasource-section__icon">◆</span>
          <span className="datasource-section__title-text">API Connectors</span>
          <span className="datasource-section__count">{apiSources.length}</span>
        </button>

        {!apiCollapsed && (
          <>
            {apiSources.length === 0 ? (
              <p className="datasource-empty">No API sources configured</p>
            ) : (
              <ul className="datasource-list">
                {apiSources.map((src) => (
                  <li key={src.id}>
                    <button
                      className={`datasource-item ${
                        activeSourceId === src.id ? 'datasource-item--active' : ''
                      }`}
                      onClick={() => selectSource(src.id)}
                    >
                      <span className="datasource-item__icon">{src.icon ?? '◇'}</span>
                      <div className="datasource-item__info">
                        <span className="datasource-item__label">{src.label}</span>
                        <span className="datasource-item__meta">
                          {src.description ?? `${src.itemCount} items`}
                        </span>
                      </div>
                      {activeSourceId === src.id && (
                        <span className="datasource-item__active-dot" />
                      )}
                    </button>

                    {/* Alpha Vantage inline config */}
                    {src.apiConfig?.provider === 'alpha-vantage' && (
                      <AlphaVantageConfig />
                    )}
                  </li>
                ))}
              </ul>
            )}

            <button className="datasource-add" title="Connect API source">
              <span className="datasource-add__icon">+</span>
              <span className="datasource-add__text">Connect API</span>
            </button>
          </>
        )}
      </section>

      {/* ── Exported Results ──────────────────────────── */}
      {exportedResults.length > 0 && (
        <section className="datasource-section">
          <button
            className="datasource-section__toggle"
            onClick={() => setResultsCollapsed(!resultsCollapsed)}
          >
            <span className="datasource-section__chevron">{resultsCollapsed ? '▸' : '▾'}</span>
            <span className="datasource-section__icon">📊</span>
            <span className="datasource-section__title-text">Results</span>
            <span className="datasource-section__count">{exportedResults.length}</span>
          </button>

          {!resultsCollapsed && (
            <ul className="datasource-list">
              {exportedResults.map((result) => (
                <li key={result.id}>
                  <div
                    className="datasource-item"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', cursor: 'default' }}
                  >
                    <span className="datasource-item__icon">📄</span>
                    <div className="datasource-item__info" style={{ flex: 1, minWidth: 0 }}>
                      <span className="datasource-item__label" style={{ fontSize: 11 }}>
                        {result.name}
                      </span>
                      <span className="datasource-item__meta">
                        {result.rowCount} × {result.columnCount} · {new Date(result.exportedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <button
                      onClick={() => downloadResultAsCsv(result.id)}
                      title="Download CSV"
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, padding: '0 2px' }}
                    >
                      ⬇
                    </button>
                    <button
                      onClick={() => removeResult(result.id)}
                      title="Remove"
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, padding: '0 2px' }}
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};

// ── Saved Data Tree ─────────────────────────────────────────

const SavedDataTree: FC<{
  datasets: ReturnType<typeof useAVDatasetStore.getState>['datasets'];
  folders: AVDatasetFolder[];
  activeDatasetId: string | null;
  renamingId: string | null;
  renameValue: string;
  onBrowse: (id: string) => void;
  onStartRename: (id: string, name: string) => void;
  onRenameChange: (val: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onMove: (datasetId: string, folderId: string | null) => void;
  onDeleteDataset: (id: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
}> = ({
  datasets, folders, activeDatasetId, renamingId, renameValue,
  onBrowse, onStartRename, onRenameChange, onCommitRename, onCancelRename,
  onMove, onDeleteDataset, onDeleteFolder,
}) => {
  // Collapsed folders
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  // Context menu
  const [contextMenu, setContextMenu] = useState<{ id: string; type: 'dataset' | 'folder'; x: number; y: number } | null>(null);
  // Move target picker
  const [movingId, setMovingId] = useState<string | null>(null);

  const toggleFolder = useCallback((id: string) => {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleContext = useCallback((e: React.MouseEvent, id: string, type: 'dataset' | 'folder') => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ id, type, x: e.clientX, y: e.clientY });
  }, []);

  const closeContext = useCallback(() => setContextMenu(null), []);

  // Root level items
  const rootFolders = folders.filter((f) => !f.parentId);
  const rootDatasets = datasets.filter((d) => !d.parentId);

  // Datasets in a folder
  const datasetsInFolder = (folderId: string) =>
    datasets.filter((d) => d.parentId === folderId);

  // Sub-folders in a folder
  const subFolders = (parentId: string) =>
    folders.filter((f) => f.parentId === parentId);

  const renderDatasetItem = (ds: typeof datasets[0]) => (
    <li key={ds.id}>
      <button
        className={`datasource-item ${activeDatasetId === ds.id ? 'datasource-item--active' : ''}`}
        onClick={() => onBrowse(ds.id)}
        onContextMenu={(e) => handleContext(e, ds.id, 'dataset')}
      >
        <span className="datasource-item__icon">◇</span>
        <div className="datasource-item__info">
          {renamingId === ds.id ? (
            <input
              className="datasource-rename-input"
              value={renameValue}
              onChange={(e) => onRenameChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onCommitRename();
                if (e.key === 'Escape') onCancelRename();
              }}
              onBlur={onCommitRename}
              autoFocus
              onClick={(e) => e.stopPropagation()}
              spellCheck={false}
            />
          ) : (
            <span className="datasource-item__label">{ds.name}</span>
          )}
          <span className="datasource-item__meta">
            {ds.entryCount} entries · {ds.symbols.length} symbols
          </span>
        </div>
        {activeDatasetId === ds.id && (
          <span className="datasource-item__active-dot" />
        )}
      </button>
    </li>
  );

  const renderFolder = (folder: AVDatasetFolder, depth = 0) => {
    const isCollapsed = collapsedFolders.has(folder.id);
    const children = datasetsInFolder(folder.id);
    const childFolders = subFolders(folder.id);

    return (
      <li key={folder.id} className="datasource-folder" style={{ paddingLeft: depth * 12 }}>
        <button
          className="datasource-folder__header"
          onClick={() => toggleFolder(folder.id)}
          onContextMenu={(e) => handleContext(e, folder.id, 'folder')}
        >
          <span className="datasource-section__chevron">{isCollapsed ? '▸' : '▾'}</span>
          <span className="datasource-folder__icon">◆</span>
          {renamingId === folder.id ? (
            <input
              className="datasource-rename-input"
              value={renameValue}
              onChange={(e) => onRenameChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onCommitRename();
                if (e.key === 'Escape') onCancelRename();
              }}
              onBlur={onCommitRename}
              autoFocus
              onClick={(e) => e.stopPropagation()}
              spellCheck={false}
            />
          ) : (
            <span className="datasource-folder__name">{folder.name}</span>
          )}
          <span className="datasource-section__count">{children.length}</span>
        </button>

        {!isCollapsed && (
          <ul className="datasource-list datasource-list--nested">
            {childFolders.map((cf) => renderFolder(cf, depth + 1))}
            {children.map(renderDatasetItem)}
          </ul>
        )}
      </li>
    );
  };

  return (
    <>
      <ul className="datasource-list">
        {rootFolders.map((f) => renderFolder(f))}
        {rootDatasets.map(renderDatasetItem)}
      </ul>

      {/* Move-to-folder picker */}
      {movingId && (
        <div className="datasource-overlay" onClick={() => setMovingId(null)}>
          <div className="datasource-move-picker" onClick={(e) => e.stopPropagation()}>
            <h4 className="datasource-move-picker__title">Move to …</h4>
            <button
              className="datasource-move-picker__item"
              onClick={async () => { await onMove(movingId, null); setMovingId(null); }}
            >
              / Root
            </button>
            {folders.map((f) => (
              <button
                key={f.id}
                className="datasource-move-picker__item"
                onClick={async () => { await onMove(movingId, f.id); setMovingId(null); }}
              >
                ◆ {f.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Context menu */}
      {contextMenu && (
        <div className="datasource-overlay" onClick={closeContext}>
          <div
            className="datasource-context-menu"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="datasource-context-menu__item"
              onClick={() => {
                const item = contextMenu.type === 'folder'
                  ? folders.find((f) => f.id === contextMenu.id)
                  : datasets.find((d) => d.id === contextMenu.id);
                if (item) onStartRename(contextMenu.id, item.name);
                closeContext();
              }}
            >
              Rename
            </button>
            {contextMenu.type === 'dataset' && (
              <button
                className="datasource-context-menu__item"
                onClick={() => { setMovingId(contextMenu.id); closeContext(); }}
              >
                Move to Folder
              </button>
            )}
            <button
              className="datasource-context-menu__item datasource-context-menu__item--danger"
              onClick={async () => {
                if (contextMenu.type === 'folder') await onDeleteFolder(contextMenu.id);
                else await onDeleteDataset(contextMenu.id);
                closeContext();
              }}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </>
  );
};

// ── Alpha Vantage Config Sub-Component ──────────────────────

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  disconnected: { label: 'Disconnected', className: 'av-status--disconnected' },
  connecting:   { label: 'Connecting…', className: 'av-status--connecting' },
  connected:    { label: 'Connected', className: 'av-status--connected' },
  error:        { label: 'Error', className: 'av-status--error' },
};

const AlphaVantageConfig: FC = () => {
  const apiKey = useAlphaVantageStore((s) => s.config.apiKey);
  const tier = useAlphaVantageStore((s) => s.config.tier);
  const connectionStatus = useAlphaVantageStore((s) => s.connectionStatus);
  const errorMessage = useAlphaVantageStore((s) => s.errorMessage);
  const remainingCalls = useAlphaVantageStore((s) => s.remainingCalls);
  const setApiKey = useAlphaVantageStore((s) => s.setApiKey);
  const setTier = useAlphaVantageStore((s) => s.setTier);
  const testApiConnection = useAlphaVantageStore((s) => s.testApiConnection);
  const disconnect = useAlphaVantageStore((s) => s.disconnect);

  // Key list
  const savedKeys = useAlphaVantageStore((s) => s.savedKeys);
  const addSavedKey = useAlphaVantageStore((s) => s.addSavedKey);
  const removeSavedKey = useAlphaVantageStore((s) => s.removeSavedKey);
  const selectSavedKey = useAlphaVantageStore((s) => s.selectSavedKey);

  const [keyInput, setKeyInput] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);

  // Key list UI state
  const [keyListOpen, setKeyListOpen] = useState(false);
  const [addingKey, setAddingKey] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [newKeyTier, setNewKeyTier] = useState<'free' | 'premium'>('free');

  const handleConnect = useCallback(async () => {
    setApiKey(keyInput);
    await testApiConnection();
  }, [keyInput, setApiKey, testApiConnection]);

  const handleDisconnect = useCallback(() => {
    setKeyInput('');
    disconnect();
  }, [disconnect]);

  const handleAddKey = useCallback(() => {
    if (!newKeyLabel.trim() || !newKeyValue.trim()) return;
    addSavedKey(newKeyLabel.trim(), newKeyValue.trim(), newKeyTier);
    setNewKeyLabel('');
    setNewKeyValue('');
    setNewKeyTier('free');
    setAddingKey(false);
  }, [newKeyLabel, newKeyValue, newKeyTier, addSavedKey]);

  const handleSaveCurrentKey = useCallback(() => {
    if (!apiKey) return;
    const label = `Key ${savedKeys.length + 1} (${tier})`;
    addSavedKey(label, apiKey, tier);
  }, [apiKey, tier, savedKeys.length, addSavedKey]);

  const handleSelectKey = useCallback(async (id: string) => {
    const entry = savedKeys.find((k) => k.id === id);
    if (entry) {
      setKeyInput(entry.key);
    }
    await selectSavedKey(id);
  }, [savedKeys, selectSavedKey]);

  const status = STATUS_LABELS[connectionStatus] ?? STATUS_LABELS.disconnected;

  // Mask a key for display: show first 4 + last 4 chars
  const maskKey = (k: string) =>
    k.length > 10 ? `${k.slice(0, 4)}••••${k.slice(-4)}` : '••••••••';

  return (
    <div className="av-config">
      {/* Status row */}
      <div className="av-config__status-row">
        <span className={`av-status ${status.className}`}>
          <span className="av-status__dot" />
          {status.label}
        </span>
        {connectionStatus === 'connected' && (
          <span className="av-config__remaining">
            {remainingCalls} calls left
          </span>
        )}
      </div>

      {/* API Key input */}
      <div className="av-config__key-row">
        <input
          type={showKey ? 'text' : 'password'}
          className="av-config__input"
          placeholder="API Key"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          spellCheck={false}
          autoComplete="off"
        />
        <button
          className="av-config__toggle-vis"
          onClick={() => setShowKey((v) => !v)}
          title={showKey ? 'Hide key' : 'Show key'}
        >
          {showKey ? '○' : '●'}
        </button>
      </div>

      {/* Tier selector */}
      <div className="av-config__tier-row">
        <label className="av-config__tier-label">Tier:</label>
        <select
          className="av-config__tier-select"
          value={tier}
          onChange={(e) => setTier(e.target.value as 'free' | 'premium')}
        >
          <option value="free">Free (25/day)</option>
          <option value="premium">Premium (500/day)</option>
        </select>
      </div>

      {/* Action buttons */}
      <div className="av-config__actions">
        {connectionStatus === 'connected' ? (
          <button className="av-config__btn av-config__btn--disconnect" onClick={handleDisconnect}>
            Disconnect
          </button>
        ) : (
          <button
            className="av-config__btn av-config__btn--connect"
            onClick={handleConnect}
            disabled={!keyInput || connectionStatus === 'connecting'}
          >
            {connectionStatus === 'connecting' ? 'Testing…' : 'Connect'}
          </button>
        )}
        {apiKey && connectionStatus === 'connected' && (
          <button
            className="av-config__btn av-config__btn--save-key"
            onClick={handleSaveCurrentKey}
            title="Save current key to list"
          >
            + Save Key
          </button>
        )}
      </div>

      {/* Error message */}
      {connectionStatus === 'error' && errorMessage && (
        <p className="av-config__error">{errorMessage}</p>
      )}

      {/* Get free key link */}
      {connectionStatus === 'disconnected' && (
        <a
          className="av-config__get-key"
          href="https://www.alphavantage.co/support/#api-key"
          target="_blank"
          rel="noopener noreferrer"
        >
          Get free API key →
        </a>
      )}

      {/* ── Saved Key List ─────────────────────────────── */}
      <div className="av-keylist">
        <button
          className="av-keylist__toggle"
          onClick={() => setKeyListOpen(!keyListOpen)}
        >
          <span className="datasource-section__chevron">{keyListOpen ? '▾' : '▸'}</span>
          <span className="av-keylist__toggle-text">
            API Keys ({savedKeys.length})
          </span>
        </button>

        {keyListOpen && (
          <div className="av-keylist__body">
            {savedKeys.length === 0 && !addingKey && (
              <p className="av-keylist__empty">No saved keys yet</p>
            )}

            {savedKeys.map((sk) => {
              const isActive = apiKey === sk.key;
              return (
                <div
                  key={sk.id}
                  className={`av-keylist__item ${isActive ? 'av-keylist__item--active' : ''}`}
                >
                  <div className="av-keylist__item-info">
                    <span className="av-keylist__item-label">{sk.label}</span>
                    <span className="av-keylist__item-meta">
                      {maskKey(sk.key)} · {sk.tier === 'premium' ? 'Premium' : 'Free'}
                    </span>
                  </div>
                  <div className="av-keylist__item-actions">
                    {!isActive && (
                      <button
                        className="av-keylist__item-btn av-keylist__item-btn--use"
                        onClick={() => handleSelectKey(sk.id)}
                        title="Use this key"
                      >
                        Use
                      </button>
                    )}
                    {isActive && (
                      <span className="av-keylist__item-active-badge">Active</span>
                    )}
                    <button
                      className="av-keylist__item-btn av-keylist__item-btn--remove"
                      onClick={() => removeSavedKey(sk.id)}
                      title="Remove from list"
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Add new key form */}
            {addingKey ? (
              <div className="av-keylist__add-form">
                <input
                  className="av-keylist__add-input"
                  placeholder="Label (z.B. 'Free Key 1')"
                  value={newKeyLabel}
                  onChange={(e) => setNewKeyLabel(e.target.value)}
                  autoFocus
                  spellCheck={false}
                />
                <input
                  className="av-keylist__add-input"
                  placeholder="API Key"
                  value={newKeyValue}
                  onChange={(e) => setNewKeyValue(e.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                />
                <div className="av-keylist__add-row">
                  <select
                    className="av-keylist__add-tier"
                    value={newKeyTier}
                    onChange={(e) => setNewKeyTier(e.target.value as 'free' | 'premium')}
                  >
                    <option value="free">Free</option>
                    <option value="premium">Premium</option>
                  </select>
                  <button
                    className="av-keylist__add-btn"
                    onClick={handleAddKey}
                    disabled={!newKeyLabel.trim() || !newKeyValue.trim()}
                  >
                    Add
                  </button>
                  <button
                    className="av-keylist__add-btn av-keylist__add-btn--cancel"
                    onClick={() => { setAddingKey(false); setNewKeyLabel(''); setNewKeyValue(''); }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="av-keylist__new-btn"
                onClick={() => setAddingKey(true)}
              >
                + Add Key
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
