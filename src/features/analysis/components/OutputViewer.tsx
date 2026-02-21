/* ============================================================
   OUTPUT VIEWER — SPSS-style Stackable Results
   ============================================================
   Each analysis "run" produces an OutputBlock that gets appended.
   Blocks are collapsible and can be cleared individually.
   Outline navigation toggles between top-bar and sidebar mode.
   ============================================================ */

import { type FC, type ReactNode, useState, useRef, useEffect, useCallback } from 'react';

// ── Types ───────────────────────────────────────────────────

export interface OutputBlock {
  /** Unique block ID */
  id: string;
  /** Timestamp of creation */
  timestamp: number;
  /** Block title (e.g. "Descriptive Statistics") */
  title: string;
  /** Analysis type identifier */
  type: 'descriptive' | 'frequency' | 'explore' | 'correlation' | 'regression' | 'ttest' | 'anova' | 'custom';
  /** Dataset used */
  datasetName: string;
  /** Variables used */
  variables: string[];
  /** Render function for the content */
  content: ReactNode;
  /** Optional generated code */
  code?: string;
}

interface Props {
  /** All accumulated output blocks */
  blocks: OutputBlock[];
  /** Callback to remove a block */
  onRemoveBlock: (id: string) => void;
  /** Callback to clear all blocks */
  onClearAll: () => void;
  /** Callback to save a single block */
  onSaveBlock?: (id: string) => void;
  /** Callback to save all blocks as a session */
  onSaveAll?: () => void;
}

type OutlineMode = 'top' | 'side';

// ── Main Component ──────────────────────────────────────────

export const OutputViewer: FC<Props> = ({ blocks, onRemoveBlock, onClearAll, onSaveBlock, onSaveAll }) => {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [codeVisibleIds, setCodeVisibleIds] = useState<Set<string>>(new Set());
  const [maximizedBlockId, setMaximizedBlockId] = useState<string | null>(null);
  const [outlineMode, setOutlineMode] = useState<OutlineMode>('top');
  const [outlineCollapsed, setOutlineCollapsed] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Auto-collapse new blocks (adjust state during render)
  const [prevBlockCount, setPrevBlockCount] = useState(0);
  if (blocks.length > prevBlockCount) {
    const existingIds = new Set([...collapsedIds, ...seenIds]);
    const newBlockIds = blocks
      .filter(b => !existingIds.has(b.id) && !seenIds.has(b.id))
      .map(b => b.id);

    if (newBlockIds.length > 0) {
      setCollapsedIds(prev => {
        const next = new Set(prev);
        for (const id of newBlockIds) next.add(id);
        return next;
      });
    }
    setPrevBlockCount(blocks.length);
  }

  // Auto-scroll to newest block
  useEffect(() => {
    if (blocks.length > 0 && !maximizedBlockId) {
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, [blocks.length, maximizedBlockId]);

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        // Mark as seen when expanded
        setSeenIds(s => { const n = new Set(s); n.add(id); return n; });
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleCode = useCallback((id: string) => {
    setCodeVisibleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const scrollToBlock = useCallback((id: string) => {
    setActiveBlockId(id);
    setMaximizedBlockId(null);
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setSeenIds(prev => { const n = new Set(prev); n.add(id); return n; });
    // Use requestAnimationFrame to let DOM update first
    requestAnimationFrame(() => {
      document.getElementById(`output-block-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const toggleMaximize = useCallback((id: string) => {
    setMaximizedBlockId((prev) => prev === id ? null : id);
    setSeenIds(prev => { const n = new Set(prev); n.add(id); return n; });
  }, []);

  if (blocks.length === 0) {
    return (
      <div className="output-viewer output-viewer--empty">
        <div className="output-viewer__placeholder">
          <span className="output-viewer__placeholder-icon">Output</span>
          <p>Output Viewer</p>
          <p className="output-viewer__placeholder-hint">
            Fuehre eine Analyse aus um Ergebnisse hier zu sehen. Ergebnisse werden gestapelt.
          </p>
        </div>
      </div>
    );
  }

  // If a block is maximized, render only that block fullscreen
  if (maximizedBlockId) {
    const block = blocks.find(b => b.id === maximizedBlockId);
    if (!block) {
      setMaximizedBlockId(null);
      return null;
    }
    const showCode = codeVisibleIds.has(block.id);
    const time = new Date(block.timestamp);
    const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}:${time.getSeconds().toString().padStart(2, '0')}`;
    const idx = blocks.indexOf(block);

    return (
      <div className="output-viewer output-viewer--maximized">
        <div className="output-block output-block--maximized-full">
          <div className="output-block__header">
            <span className="output-block__num">{idx + 1}.</span>
            <span className="output-block__title">{block.title}</span>
            <span className="output-block__meta">
              {block.datasetName} {'\u00B7'} {block.variables.length} var{block.variables.length !== 1 ? 's' : ''} {'\u00B7'} {timeStr}
            </span>
            <div className="output-block__actions" onClick={(e) => e.stopPropagation()}>
              {block.code && (
                <button className="output-block__action-btn" onClick={() => toggleCode(block.id)} title="Toggle code">
                  {'</>'}
                </button>
              )}
              {onSaveBlock && (
                <button className="output-block__action-btn" onClick={() => onSaveBlock(block.id)} title="Analyse speichern">
                  {'[S]'}
                </button>
              )}
              <button
                className="output-block__action-btn"
                onClick={() => setMaximizedBlockId(null)}
                title="Restore"
              >
                {'\u229F'}
              </button>
            </div>
          </div>
          <div className="output-block__body output-block__body--maximized">
            {block.content}
            {showCode && block.code && (
              <div className="output-block__code">
                <div className="output-block__code-header">
                  <span>Generated Code (Python)</span>
                  <button className="output-block__code-copy" onClick={() => navigator.clipboard.writeText(block.code!)}>
                    Copy
                  </button>
                </div>
                <pre className="output-block__code-body"><code>{block.code}</code></pre>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isTopMode = outlineMode === 'top';

  return (
    <div className={`output-viewer ${isTopMode ? 'output-viewer--top' : 'output-viewer--side'}`}>
      {/* ── Outline ──── */}
      {!outlineCollapsed && (
        <div className={`output-viewer__outline ${isTopMode ? 'output-viewer__outline--top' : 'output-viewer__outline--side'}`}>
          <div className="output-viewer__outline-header">
            <span>Output ({blocks.length})</span>
            <div className="output-viewer__outline-actions">
              {onSaveAll && blocks.length > 0 && (
                <button
                  className="output-viewer__outline-toggle-btn"
                  onClick={onSaveAll}
                  title="Alle Analysen als Sitzung speichern"
                >
                  {'[S+]'}
                </button>
              )}
              <button
                className="output-viewer__outline-toggle-btn"
                onClick={() => setOutlineMode(isTopMode ? 'side' : 'top')}
                title={isTopMode ? 'Als Seitenleiste' : 'Als Kopfleiste'}
              >
                {isTopMode ? '\u2759' : '\u2501'}
              </button>
              <button
                className="output-viewer__outline-toggle-btn"
                onClick={() => setOutlineCollapsed(true)}
                title="Uebersicht einklappen"
              >
                {'\u2212'}
              </button>
              <button className="output-viewer__clear-btn" onClick={onClearAll} title="Alle loeschen">
                {'\u2715'}
              </button>
            </div>
          </div>
          <div className={`output-viewer__outline-list ${isTopMode ? 'output-viewer__outline-list--top' : 'output-viewer__outline-list--side'}`}>
            {blocks.map((block, i) => (
              <button
                key={block.id}
                className={`output-viewer__outline-item ${activeBlockId === block.id ? 'output-viewer__outline-item--active' : ''}`}
                onClick={() => scrollToBlock(block.id)}
              >
                <span className="output-viewer__outline-num">{i + 1}</span>
                {!seenIds.has(block.id) && <span className="output-block__new-badge">NEU</span>}
                <span className="output-viewer__outline-title">{block.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Collapsed bar (show expand button) ──── */}
      {outlineCollapsed && (
        <div className="output-viewer__outline-collapsed">
          <button
            className="output-viewer__outline-toggle-btn"
            onClick={() => setOutlineCollapsed(false)}
            title="Uebersicht einblenden"
          >
            Output ({blocks.length}) {'\u25BE'}
          </button>
          <button className="output-viewer__clear-btn" onClick={onClearAll} title="Alle loeschen">
            {'\u2715'}
          </button>
        </div>
      )}

      {/* ── Content Panel ──── */}
      <div className="output-viewer__content" ref={contentRef}>
        {blocks.map((block, i) => {
          const isCollapsed = collapsedIds.has(block.id);
          const isNew = !seenIds.has(block.id);
          const showCode = codeVisibleIds.has(block.id);
          const time = new Date(block.timestamp);
          const timeStr = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}:${time.getSeconds().toString().padStart(2, '0')}`;

          return (
            <div
              key={block.id}
              id={`output-block-${block.id}`}
              className={`output-block ${activeBlockId === block.id ? 'output-block--active' : ''}`}
            >
              <div className="output-block__header" onClick={() => toggleCollapse(block.id)}>
                <span className="output-block__chevron" style={{ transform: isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)' }}>
                  {'\u25BE'}
                </span>
                <span className="output-block__num">{i + 1}.</span>
                {isNew && <span className="output-block__new-badge">NEU</span>}
                <span className="output-block__title">{block.title}</span>
                <span className="output-block__meta">
                  {block.datasetName} {'\u00B7'} {block.variables.length} var{block.variables.length !== 1 ? 's' : ''} {'\u00B7'} {timeStr}
                </span>
                <div className="output-block__actions" onClick={(e) => e.stopPropagation()}>
                  {block.code && (
                    <button className="output-block__action-btn" onClick={() => toggleCode(block.id)} title="Toggle code">
                      {'</>'}
                    </button>
                  )}
                  {onSaveBlock && (
                    <button className="output-block__action-btn" onClick={() => onSaveBlock(block.id)} title="Analyse speichern">
                      {'[S]'}
                    </button>
                  )}
                  <button
                    className="output-block__action-btn"
                    onClick={() => toggleMaximize(block.id)}
                    title="Grossbild"
                  >
                    {'\u229E'}
                  </button>
                  <button
                    className="output-block__action-btn output-block__action-btn--danger"
                    onClick={() => onRemoveBlock(block.id)}
                    title="Entfernen"
                  >
                    {'\u2715'}
                  </button>
                </div>
              </div>

              {!isCollapsed && (
                <div className="output-block__body">
                  {block.content}

                  {showCode && block.code && (
                    <div className="output-block__code">
                      <div className="output-block__code-header">
                        <span>Generated Code (Python)</span>
                        <button
                          className="output-block__code-copy"
                          onClick={() => navigator.clipboard.writeText(block.code!)}
                        >
                          Copy
                        </button>
                      </div>
                      <pre className="output-block__code-body"><code>{block.code}</code></pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Indicator when more blocks are below the fold */}
        <div ref={bottomRef} style={{ minHeight: 1 }} />
      </div>
    </div>
  );
};
