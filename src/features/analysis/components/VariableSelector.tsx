/* ============================================================
   SPSS-STYLE DUAL-LIST VARIABLE SELECTOR
   ============================================================
   Mimics the classic SPSS dialog pattern:
     Left:   Available variables list (with search + scale icons)
     Center: Arrow buttons to move variables between lists
     Right:  Selected variables (with optional role assignment)
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import type { AnalysisColumn } from '../hooks/useAnalysisData';

// ── Types ───────────────────────────────────────────────────

export type VariableRole = 'dependent' | 'independent' | 'factor' | 'grouping' | 'none';

export interface SelectedVariable {
  column: AnalysisColumn;
  role: VariableRole;
}

interface Props {
  /** All available columns from the active dataset */
  columns: AnalysisColumn[];
  /** Currently selected variable IDs */
  selectedIds: Set<string>;
  /** Callback when selection changes */
  onSelectionChange: (ids: Set<string>) => void;
  /** Whether to show role assignment (for advanced analyses) */
  showRoles?: boolean;
  /** Maximum selectable variables (0 = unlimited) */
  maxSelection?: number;
}

// ── Scale level icons (SPSS-style) ──────────────────────────

const SCALE_ICONS: Record<string, { icon: string; title: string; color: string }> = {
  ratio:   { icon: '\u{1D4AE}', title: 'Scale (Ratio)',   color: 'var(--color-accent)' },      // 𝒮
  interval:{ icon: '\u{1D4AE}', title: 'Scale (Interval)', color: 'var(--color-accent)' },
  ordinal: { icon: '\u25A4',    title: 'Ordinal',          color: 'var(--color-warning)' },     // ▤
  nominal: { icon: '\u2261',    title: 'Nominal',          color: 'var(--color-positive)' },    // ≡
};

function getScaleIcon(col: AnalysisColumn) {
  const level = col.scale?.scaleLevel ?? 'ratio';
  return SCALE_ICONS[level] ?? SCALE_ICONS.ratio;
}

// ── Main Component ──────────────────────────────────────────

export const VariableSelector: FC<Props> = ({
  columns,
  selectedIds,
  onSelectionChange,
  showRoles = false,
  maxSelection = 0,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedAvailable, setHighlightedAvailable] = useState<Set<string>>(new Set());
  const [highlightedSelected, setHighlightedSelected] = useState<Set<string>>(new Set());

  // Available = not selected
  const available = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return columns.filter((c) => {
      if (selectedIds.has(c.id)) return false;
      if (term && !c.label.toLowerCase().includes(term) && !c.id.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [columns, selectedIds, searchTerm]);

  // Selected columns in order
  const selected = useMemo(
    () => columns.filter((c) => selectedIds.has(c.id)),
    [columns, selectedIds],
  );

  // Move highlighted available → selected
  const moveRight = useCallback(() => {
    if (highlightedAvailable.size === 0) return;
    const next = new Set(selectedIds);
    for (const id of highlightedAvailable) {
      if (maxSelection > 0 && next.size >= maxSelection) break;
      next.add(id);
    }
    onSelectionChange(next);
    setHighlightedAvailable(new Set());
  }, [highlightedAvailable, selectedIds, onSelectionChange, maxSelection]);

  // Move highlighted selected → available
  const moveLeft = useCallback(() => {
    if (highlightedSelected.size === 0) return;
    const next = new Set(selectedIds);
    for (const id of highlightedSelected) next.delete(id);
    onSelectionChange(next);
    setHighlightedSelected(new Set());
  }, [highlightedSelected, selectedIds, onSelectionChange]);

  // Move all → selected
  const moveAllRight = useCallback(() => {
    const next = new Set(selectedIds);
    for (const c of available) {
      if (maxSelection > 0 && next.size >= maxSelection) break;
      next.add(c.id);
    }
    onSelectionChange(next);
    setHighlightedAvailable(new Set());
  }, [available, selectedIds, onSelectionChange, maxSelection]);

  // Move all → available (clear selected)
  const moveAllLeft = useCallback(() => {
    onSelectionChange(new Set());
    setHighlightedSelected(new Set());
  }, [onSelectionChange]);

  // Toggle highlight
  const toggleHighlight = useCallback((id: string, side: 'left' | 'right', ctrlKey: boolean) => {
    const setter = side === 'left' ? setHighlightedAvailable : setHighlightedSelected;
    setter((prev) => {
      const next = ctrlKey ? new Set(prev) : new Set<string>();
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    // Clear opposite side
    if (side === 'left') setHighlightedSelected(new Set());
    else setHighlightedAvailable(new Set());
  }, []);

  // Double-click to move instantly
  const doubleClickMove = useCallback((id: string, side: 'left' | 'right') => {
    if (side === 'left') {
      if (maxSelection > 0 && selectedIds.size >= maxSelection) return;
      const next = new Set(selectedIds);
      next.add(id);
      onSelectionChange(next);
    } else {
      const next = new Set(selectedIds);
      next.delete(id);
      onSelectionChange(next);
    }
  }, [selectedIds, onSelectionChange, maxSelection]);

  return (
    <div className="var-dual">
      {/* ── Left: Available Variables ──── */}
      <div className="var-dual__panel">
        <div className="var-dual__panel-header">
          <span className="var-dual__panel-title">Available Variables</span>
          <span className="var-dual__panel-count">{available.length}</span>
        </div>
        <input
          className="var-dual__search"
          type="text"
          placeholder="Filter variables..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="var-dual__list">
          {available.map((col) => {
            const si = getScaleIcon(col);
            const isHL = highlightedAvailable.has(col.id);
            return (
              <div
                key={col.id}
                className={`var-dual__item ${isHL ? 'var-dual__item--highlight' : ''}`}
                onClick={(e) => toggleHighlight(col.id, 'left', e.ctrlKey || e.metaKey)}
                onDoubleClick={() => doubleClickMove(col.id, 'left')}
              >
                <span className="var-dual__item-icon" style={{ color: si.color }} title={si.title}>{si.icon}</span>
                <span className="var-dual__item-label">{col.label}</span>
                <span className="var-dual__item-meta">
                  {col.validCount}
                  {col.missingCount > 0 && <span className="var-dual__item-missing">{col.missingCount}m</span>}
                </span>
              </div>
            );
          })}
          {available.length === 0 && (
            <div className="var-dual__empty">
              {searchTerm ? 'No match' : 'All variables selected'}
            </div>
          )}
        </div>
      </div>

      {/* ── Center: Arrow Buttons ──── */}
      <div className="var-dual__arrows">
        <button
          className="var-dual__arrow-btn"
          onClick={moveRight}
          disabled={highlightedAvailable.size === 0}
          title="Move selected right"
        >
          {'\u25B6'}
        </button>
        <button
          className="var-dual__arrow-btn"
          onClick={moveLeft}
          disabled={highlightedSelected.size === 0}
          title="Move selected left"
        >
          {'\u25C0'}
        </button>
        <button
          className="var-dual__arrow-btn var-dual__arrow-btn--small"
          onClick={moveAllRight}
          disabled={available.length === 0}
          title="Move all right"
        >
          {'\u25B6\u25B6'}
        </button>
        <button
          className="var-dual__arrow-btn var-dual__arrow-btn--small"
          onClick={moveAllLeft}
          disabled={selected.length === 0}
          title="Move all left"
        >
          {'\u25C0\u25C0'}
        </button>
      </div>

      {/* ── Right: Selected Variables ──── */}
      <div className="var-dual__panel">
        <div className="var-dual__panel-header">
          <span className="var-dual__panel-title">
            {showRoles ? 'Analysis Variables' : 'Selected Variables'}
          </span>
          <span className="var-dual__panel-count">{selected.length}</span>
        </div>
        <div className="var-dual__list">
          {selected.map((col) => {
            const si = getScaleIcon(col);
            const isHL = highlightedSelected.has(col.id);
            return (
              <div
                key={col.id}
                className={`var-dual__item ${isHL ? 'var-dual__item--highlight' : ''}`}
                onClick={(e) => toggleHighlight(col.id, 'right', e.ctrlKey || e.metaKey)}
                onDoubleClick={() => doubleClickMove(col.id, 'right')}
              >
                <span className="var-dual__item-icon" style={{ color: si.color }} title={si.title}>{si.icon}</span>
                <span className="var-dual__item-label">{col.label}</span>
              </div>
            );
          })}
          {selected.length === 0 && (
            <div className="var-dual__empty">
              No variables selected
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
