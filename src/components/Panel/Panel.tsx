/* ============================================================
   PANEL — universal container widget (Composite Pattern)
   ============================================================
   Every widget in the system lives inside a Panel.
   Panel provides: header, content, footer, min-size,
   consistent border, no internal vertical scroll.
   ============================================================ */

import { type FC, type ReactNode, useState, useCallback, useRef, useEffect } from 'react';
import { toPng } from 'html-to-image';
import './Panel.css';

interface PanelAction {
  icon: string;
  label: string;
  onClick: () => void;
}

interface PanelProps {
  /** Panel title (shown in header) */
  title: string;
  /** Optional subtitle / context info */
  subtitle?: string;
  /** Header action buttons (secondary) */
  headerActions?: PanelAction[];
  /** Footer with primary action */
  footer?: ReactNode;
  /** Main content */
  children: ReactNode;
  /** Allow internal scrolling (only for DataGrid / CodeEditor) */
  scrollable?: boolean;
  /** Custom CSS class */
  className?: string;
  /** Loading state — shows indicator */
  loading?: boolean;
  /** Empty state — no data */
  empty?: boolean;
  /** Empty state message */
  emptyMessage?: string;
  /** Allow collapsing (header-only) */
  collapsible?: boolean;
  /** Allow maximizing (full main content area) */
  maximizable?: boolean;
  /** Start collapsed */
  defaultCollapsed?: boolean;
}

export const Panel: FC<PanelProps> = ({
  title,
  subtitle,
  headerActions,
  footer,
  children,
  scrollable = false,
  className = '',
  loading = false,
  empty = false,
  emptyMessage = 'No data available for selected range.',
  collapsible = true,
  maximizable = true,
  defaultCollapsed = false,
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [maximized, setMaximized] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const [screenshotFn, setScreenshotFn] = useState<(() => void) | null>(null);

  const toggleCollapse = useCallback(() => {
    if (maximized) return; // can't collapse while maximized
    setCollapsed((c) => !c);
  }, [maximized]);

  const toggleMaximize = useCallback(() => {
    if (collapsed) setCollapsed(false); // uncollapse when maximizing
    setMaximized((m) => !m);
  }, [collapsed]);

  // Set up screenshot handler in effect so ref access stays outside render
  useEffect(() => {
    setScreenshotFn(() => async () => {
      if (!panelRef.current) return;
      try {
        const dataUrl = await toPng(panelRef.current, {
          backgroundColor: '#1e1e2e',
          pixelRatio: 2,
        });
        const link = document.createElement('a');
        link.download = `${title.replace(/[^a-zA-Z0-9äöüÄÖÜß]/g, '_')}_${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
      } catch {
        // Fallback: silent fail
      }
    });
  }, [title]);

  // Build system actions (collapse + maximize) — prepend to user actions
  const systemActions: PanelAction[] = [];
  if (collapsible) {
    systemActions.push({
      icon: collapsed ? '▸' : '▾',
      label: collapsed ? 'Expand' : 'Collapse',
      onClick: toggleCollapse,
    });
  }
  if (maximizable) {
    systemActions.push({
      icon: maximized ? '⊡' : '⊞',
      label: maximized ? 'Restore' : 'Maximize',
      onClick: toggleMaximize,
    });
  }
  if (screenshotFn) {
    systemActions.push({
      icon: '\u2399',
      label: 'Screenshot speichern',
      onClick: screenshotFn,
    });
  }
  const allActions = [...systemActions, ...(headerActions ?? [])];

  const panelClasses = [
    'panel',
    collapsed ? 'panel--collapsed' : '',
    maximized ? 'panel--maximized' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <section className={panelClasses} ref={panelRef}>
      {/* ── Header ──────────────────────────────────────── */}
      <div
        className="panel__header"
        onDoubleClick={collapsible ? toggleCollapse : undefined}
      >
        <div className="panel__title-group">
          <h3 className="panel__title">{title}</h3>
          {subtitle && !collapsed && (
            <span className="panel__subtitle">{subtitle}</span>
          )}
        </div>
        {allActions.length > 0 && (
          <div className="panel__header-actions">
            {allActions.map((action, i) => (
              <button
                key={i}
                className="panel__header-btn"
                onClick={action.onClick}
                title={action.label}
                aria-label={action.label}
              >
                {action.icon}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Content (hidden when collapsed) ─────────────── */}
      {!collapsed && (
        <div className={`panel__content ${scrollable ? 'panel__content--scrollable' : ''}`}>
          {loading ? (
            <div className="panel__loading">
              <div className="panel__loading-bar" />
            </div>
          ) : empty ? (
            <div className="panel__empty">{emptyMessage}</div>
          ) : (
            children
          )}
        </div>
      )}

      {/* ── Footer (optional, hidden when collapsed) ────── */}
      {footer && !collapsed && <div className="panel__footer">{footer}</div>}
    </section>
  );
};
