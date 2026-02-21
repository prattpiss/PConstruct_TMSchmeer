/* ============================================================
   INFO TIP — Click-to-open explanatory popup component
   ============================================================
   Renders a small "ⓘ" icon that opens a modal overlay on click.
   Used throughout analysis panels for statistical traceability.

   Usage:
     <InfoTip text={STAT_INFO.mean} title="Mean" />
     <InfoTip text="Custom explanation text" />
   ============================================================ */

import { type FC, type ReactNode, useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { MathText } from './MathText';
import { SectionedHelpContent } from './SectionedHelpContent';
import { StatGlossary } from './StatGlossary';
import { ANALYSIS_HELP } from './analysisHelpContent';
import { ANALYSIS_HELP_DE } from './analysisHelpContent_de';

export type InfoTipPlacement = 'top' | 'bottom' | 'left' | 'right';

interface Props {
  /** Content displayed in the popup modal */
  text: ReactNode;
  /** Title shown in the popup header */
  title?: string;
  /** Placement — kept for backward compat, unused in modal mode */
  placement?: InfoTipPlacement;
  /** Additional class name for the wrapper */
  className?: string;
  /** Custom icon (default: ⓘ) */
  icon?: string;
  /** Max width — kept for backward compat, unused in modal mode */
  maxWidth?: number;
  /** Show glossary toggle in the modal header (default: true for long content) */
  showGlossary?: boolean;
}

/** Detect whether text has ━━ section headers (long-form guide) */
function hasSections(text: string): boolean {
  return /^━━\s+/m.test(text);
}

/** Reverse-lookup map: EN text → key in ANALYSIS_HELP */
const reverseHelpMap = new Map<string, string>();
for (const [key, val] of Object.entries(ANALYSIS_HELP)) {
  reverseHelpMap.set(val, key);
}

/** Get/set language preference from localStorage */
const LANG_KEY = 'infotip-lang';
function getStoredLang(): 'en' | 'de' {
  try { return (localStorage.getItem(LANG_KEY) as 'en' | 'de') || 'en'; } catch { return 'en'; }
}
function setStoredLang(lang: 'en' | 'de') {
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* noop */ }
}

export const InfoTip: FC<Props> = ({
  text,
  title,
  className = '',
  icon = '\u24D8',
  showGlossary,
}) => {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'content' | 'glossary'>('content');
  const [lang, setLang] = useState<'en' | 'de'>(getStoredLang);

  /* Reset to content view when modal opens */
  useEffect(() => { if (open) setView('content'); }, [open]);

  /* Close on Escape */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  /* Lock body scroll while modal is open */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  const handleOpen = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setOpen(true);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(true);
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(prev => {
      const next = prev === 'en' ? 'de' : 'en';
      setStoredLang(next);
      return next;
    });
  }, []);

  /* Determine whether to show glossary toggle */
  const isLongForm = typeof text === 'string' && hasSections(text);
  const glossaryVisible = showGlossary ?? isLongForm;

  /* Resolve the text to display based on language */
  const resolvedText = useMemo(() => {
    if (lang === 'en' || typeof text !== 'string') return text;
    // Try to find the key for this EN text, then look up DE version
    const key = reverseHelpMap.get(text);
    if (key && ANALYSIS_HELP_DE[key]) return ANALYSIS_HELP_DE[key];
    return text; // fallback to EN if no DE translation exists
  }, [text, lang]);

  /* Check if a German translation is available */
  const hasDe = useMemo(() => {
    if (typeof text !== 'string') return false;
    const key = reverseHelpMap.get(text);
    return !!(key && ANALYSIS_HELP_DE[key]);
  }, [text]);

  const resolvedIsLongForm = typeof resolvedText === 'string' && hasSections(resolvedText);

  /* Render body content */
  const renderBody = () => {
    if (view === 'glossary') {
      return <StatGlossary />;
    }
    if (typeof resolvedText === 'string') {
      return resolvedIsLongForm
        ? <SectionedHelpContent text={resolvedText} />
        : <MathText text={resolvedText} />;
    }
    return resolvedText;
  };

  return (
    <>
      <span
        className={`infotip ${className}`}
        onClick={handleOpen}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-label="Show explanation"
      >
        <span className="infotip__icon">{icon}</span>
      </span>
      {open && createPortal(
        <div className="infotip-modal__backdrop" onClick={() => setOpen(false)}>
          <div className={`infotip-modal ${view === 'glossary' ? 'infotip-modal--wide' : ''}`} onClick={e => e.stopPropagation()}>
            <div className="infotip-modal__header">
              <span className="infotip-modal__title">{title || '\u24d8 Information'}</span>
              <div className="infotip-modal__header-actions">
                {/* Language toggle */}
                {hasDe && (
                  <button
                    className={`infotip-modal__lang-toggle ${lang === 'de' ? 'infotip-modal__lang-toggle--active' : ''}`}
                    onClick={toggleLang}
                    title={lang === 'en' ? 'Auf Deutsch anzeigen' : 'Show in English'}
                  >
                    {lang === 'en' ? 'DE' : 'EN'}
                  </button>
                )}
                {glossaryVisible && (
                  <button
                    className={`infotip-modal__tab ${view === 'glossary' ? 'infotip-modal__tab--active' : ''}`}
                    onClick={() => setView(v => v === 'glossary' ? 'content' : 'glossary')}
                    title="Glossar — Fachbegriffe nachschlagen"
                  >
                    Glossar
                  </button>
                )}
                <button className="infotip-modal__close" onClick={() => setOpen(false)} aria-label="Close">{'\u2715'}</button>
              </div>
            </div>
            <div className={`infotip-modal__body ${view === 'glossary' ? 'infotip-modal__body--glossary' : ''}`}>
              {renderBody()}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};

/* ============================================================
   STAT INFO DICTIONARY — Re-exported from analysisHelpContent
   ============================================================ */

export { ANALYSIS_HELP as STAT_INFO } from './analysisHelpContent';
