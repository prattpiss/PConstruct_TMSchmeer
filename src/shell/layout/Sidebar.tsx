/* ============================================================
   SIDEBAR — contextual tools per active view
   ============================================================ */

import { type FC, useState, useMemo, useRef, useCallback } from 'react';
import { useUIStore } from '../../stores';
import {
  useSavedAnalysesStore,
  CATEGORY_LABELS,
  type AnalysisCategory,
  type SavedAnalysis,
  exportAnalysesToFile,
  importAnalysesFromFile,
} from '../../stores/savedAnalyses/savedAnalysesStore';
import './Sidebar.css';

/* ── Saved Analyses Browser (shown for analysis-dashboard view) ── */

const SavedAnalysesBrowser: FC = () => {
  const analyses = useSavedAnalysesStore(s => s.analyses);
  const sessions = useSavedAnalysesStore(s => s.sessions);
  const deleteAnalysis = useSavedAnalysesStore(s => s.deleteAnalysis);
  const deleteSession = useSavedAnalysesStore(s => s.deleteSession);
  const requestLoad = useSavedAnalysesStore(s => s.requestLoad);

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());
  const [expandedSessionIds, setExpandedSessionIds] = useState<Set<string>>(new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = useCallback(() => {
    if (analyses.length === 0 && sessions.length === 0) return;
    exportAnalysesToFile();
  }, [analyses, sessions]);

  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = await importAnalysesFromFile(file, 'merge');
    if (err) {
      setImportMsg({ text: err, ok: false });
    } else {
      setImportMsg({ text: 'Import erfolgreich.', ok: true });
    }
    // Reset file input so re-selecting same file triggers change
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTimeout(() => setImportMsg(null), 4000);
  }, []);

  const toggleCat = (cat: string) => {
    setExpandedCats(prev => {
      const n = new Set(prev);
      if (n.has(cat)) n.delete(cat); else n.add(cat);
      return n;
    });
  };

  const toggleSession = (id: string) => {
    setExpandedSessionIds(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const q = searchQuery.toLowerCase().trim();

  // Group analyses by category
  const groupedAnalyses = useMemo(() => {
    const filtered = q
      ? analyses.filter(a =>
          a.name.toLowerCase().includes(q) ||
          a.toolLabelDe.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.variables.some(v => v.toLowerCase().includes(q))
        )
      : analyses;

    const groups: Record<string, SavedAnalysis[]> = {};
    for (const a of filtered) {
      (groups[a.category] ??= []).push(a);
    }
    return groups;
  }, [analyses, q]);

  // Filter sessions
  const filteredSessions = useMemo(() => {
    if (!q) return sessions;
    return sessions.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.analyses.some(a => a.name.toLowerCase().includes(q))
    );
  }, [sessions, q]);

  const isEmpty = analyses.length === 0 && sessions.length === 0;

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="sidebar-saved">
      {/* ── Export / Import toolbar ── */}
      <div className="sidebar-saved__toolbar">
        <button
          className="sidebar-saved__toolbar-btn"
          onClick={handleExport}
          disabled={analyses.length === 0 && sessions.length === 0}
          title="Alle Analysen als JSON-Datei exportieren"
        >
          Export
        </button>
        <button
          className="sidebar-saved__toolbar-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Analysen aus einer JSON-Datei importieren (zusammenführen)"
        >
          Import
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={handleImport}
        />
      </div>
      {importMsg && (
        <div className={`sidebar-saved__import-msg ${importMsg.ok ? 'sidebar-saved__import-msg--ok' : 'sidebar-saved__import-msg--err'}`}>
          {importMsg.text}
        </div>
      )}

      <div className="sidebar-saved__search">
        <input
          type="text"
          className="sidebar-saved__search-input"
          placeholder="Analysen suchen…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            className="sidebar-saved__search-clear"
            onClick={() => setSearchQuery('')}
          >
            ✕
          </button>
        )}
      </div>

      {isEmpty && (
        <div className="sidebar-saved__empty">
          <span className="sidebar-saved__empty-icon">[--]</span>
          <p>Noch keine gespeicherten Analysen.</p>
          <p className="sidebar-saved__empty-hint">
            Führe eine Analyse aus und klicke [S] zum Speichern.
          </p>
        </div>
      )}

      {/* ── Sessions Section ── */}
      {filteredSessions.length > 0 && (
        <div className="sidebar-saved__section">
          <div className="sidebar-saved__section-title" onClick={() => toggleCat('__sessions__')}>
            <span className="sidebar-saved__chevron" style={{ transform: expandedCats.has('__sessions__') ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▾</span>
            Sitzungen ({filteredSessions.length})
          </div>
          {expandedCats.has('__sessions__') && filteredSessions.map(session => (
            <div key={session.id} className="sidebar-saved__session">
              <div className="sidebar-saved__session-header" onClick={() => toggleSession(session.id)}>
                <span className="sidebar-saved__chevron" style={{ transform: expandedSessionIds.has(session.id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▾</span>
                <div className="sidebar-saved__session-info">
                  <span className="sidebar-saved__session-name">{session.name}</span>
                  <span className="sidebar-saved__session-meta">
                    {session.analyses.length} Analysen · {formatDate(session.createdAt)}
                  </span>
                </div>
                <div className="sidebar-saved__actions">
                  <button
                    className="sidebar-saved__action-btn"
                    onClick={(e) => { e.stopPropagation(); requestLoad(session.analyses); }}
                    title="Sitzung laden"
                  >▶</button>
                  <button
                    className="sidebar-saved__action-btn sidebar-saved__action-btn--danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirmDeleteId === session.id) {
                        deleteSession(session.id);
                        setConfirmDeleteId(null);
                      } else {
                        setConfirmDeleteId(session.id);
                        setTimeout(() => setConfirmDeleteId(null), 3000);
                      }
                    }}
                    title={confirmDeleteId === session.id ? 'Nochmal klicken zum Bestätigen' : 'Löschen'}
                  >{confirmDeleteId === session.id ? '?' : '✕'}</button>
                </div>
              </div>
              {expandedSessionIds.has(session.id) && (
                <div className="sidebar-saved__session-analyses">
                  {session.analyses.map(a => (
                    <div
                      key={a.id}
                      className="sidebar-saved__item"
                      onClick={() => requestLoad([a])}
                      title={a.name}
                    >
                      <span className="sidebar-saved__item-name">{a.toolLabelDe}</span>
                      <span className="sidebar-saved__item-meta">{formatDate(a.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Individual Analyses by Category ── */}
      {Object.keys(groupedAnalyses).length > 0 && (
        <div className="sidebar-saved__section">
          <div className="sidebar-saved__section-title" onClick={() => toggleCat('__individual__')}>
            <span className="sidebar-saved__chevron" style={{ transform: expandedCats.has('__individual__') ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▾</span>
            Einzelanalysen ({analyses.length})
          </div>
          {expandedCats.has('__individual__') && Object.entries(groupedAnalyses)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([cat, items]) => (
              <div key={cat} className="sidebar-saved__category">
                <div className="sidebar-saved__category-title" onClick={() => toggleCat(cat)}>
                  <span className="sidebar-saved__chevron" style={{ transform: expandedCats.has(cat) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>▾</span>
                  {CATEGORY_LABELS[cat as AnalysisCategory] ?? cat} ({items.length})
                </div>
                {expandedCats.has(cat) && items
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map(a => (
                    <div
                      key={a.id}
                      className="sidebar-saved__item"
                      title={a.name}
                    >
                      <div className="sidebar-saved__item-content" onClick={() => requestLoad([a])}>
                        <span className="sidebar-saved__item-name">{a.name}</span>
                        <span className="sidebar-saved__item-meta">{formatDate(a.createdAt)}</span>
                      </div>
                      <button
                        className="sidebar-saved__action-btn sidebar-saved__action-btn--danger sidebar-saved__action-btn--sm"
                        onClick={() => {
                          if (confirmDeleteId === a.id) {
                            deleteAnalysis(a.id);
                            setConfirmDeleteId(null);
                          } else {
                            setConfirmDeleteId(a.id);
                            setTimeout(() => setConfirmDeleteId(null), 3000);
                          }
                        }}
                        title={confirmDeleteId === a.id ? 'Nochmal klicken zum Bestätigen' : 'Löschen'}
                      >{confirmDeleteId === a.id ? '?' : '✕'}</button>
                    </div>
                  ))
                }
              </div>
            ))
          }
        </div>
      )}
    </div>
  );
};

/* ── Main Sidebar Component ── */

export const Sidebar: FC = () => {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const activeView = useUIStore((s) => s.activeView);

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      <div className="sidebar__content">
        {!collapsed && (
          <>
            <div className="sidebar__section">
              <div className="sidebar__section-title">
                {activeView.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </div>
            </div>
            {activeView === 'analysis-dashboard' ? (
              <SavedAnalysesBrowser />
            ) : (
              <div className="sidebar__placeholder">
                Context tools will appear here based on active view.
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
