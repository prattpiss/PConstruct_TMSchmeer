/* ============================================================
   SECTIONED HELP CONTENT — Renders InfoTip text in styled cards
   ============================================================
   Parses the ━━ TITLE convention used in analysisHelpContent.ts
   and renders each section inside a collapsible container card.

   The first block (before any ━━ header) becomes the intro
   (always visible, not collapsible).

   Every section card is collapsible (click header to toggle).
   An "Expand All / Collapse All" button sits at the top.

   Section types determine accent colors via CSS modifier classes.

   Usage:
     <SectionedHelpContent text={STAT_INFO.descriptivesGuide} />
   ============================================================ */

import { type FC, useMemo, useState, useCallback } from 'react';
import { MathText } from './MathText';

interface Props {
  text: string;
  className?: string;
}

type SectionType =
  | 'formula'
  | 'example'
  | 'data'
  | 'howto'
  | 'interpretation'
  | 'context'
  | 'warning'
  | 'target'
  | 'hypothesis'
  | 'result'
  | 'tip'
  | 'advantage'
  | 'strategy'
  | 'takeaway'
  | 'variables'
  | 'default';

interface Section {
  title: string | null; // null = intro (no header)
  content: string;
  type: SectionType;
}

/** Classify a section title into a type for color-coded styling */
function classifySection(title: string): SectionType {
  const t = title.toUpperCase();
  if (t.includes('TAKEAWAY') || t.includes('REMEMBER'))                              return 'takeaway';
  if (t.includes('VARIABLES USED'))                                                   return 'variables';
  if (t.includes('CALCULATION') || t.includes('FORMULA') || t.includes('MODEL'))      return 'formula';
  if (t.includes('EXAMPLE') || t.includes('WORKED'))                                  return 'example';
  if (t.includes('DATA REQ'))                                                         return 'data';
  if (t.includes('HOW TO USE') || t.includes('IN THIS APP'))                          return 'howto';
  if (t.includes('INTERPRET'))                                                        return 'interpretation';
  if (t.includes('PORTFOLIO') || t.includes('CONTEXT'))                               return 'context';
  if (t.includes('PITFALL') || t.includes('COMMON'))                                  return 'warning';
  if (t.includes('WHEN TO USE') || t.includes('WHAT YOU GET'))                        return 'target';
  if (t.includes('METHOD') || t.includes('HYPOTHES'))                                 return 'hypothesis';
  if (t.includes('RESULT'))                                                           return 'result';
  if (t.includes('TIP') || t.includes('HINT'))                                        return 'tip';
  if (t.includes('ADVANTAGE'))                                                        return 'advantage';
  if (t.includes('STRATEG'))                                                          return 'strategy';
  return 'default';
}

/** Split raw help text on ━━ TITLE lines */
function parseSections(raw: string): Section[] {
  const lines = raw.split('\n');
  const sections: Section[] = [];
  let currentTitle: string | null = null;
  let currentLines: string[] = [];

  for (const line of lines) {
    const headerMatch = line.match(/^━━\s+(.+)$/);
    if (headerMatch) {
      const content = currentLines.join('\n').trim();
      if (content || currentTitle !== null) {
        sections.push({
          title: currentTitle,
          content,
          type: currentTitle ? classifySection(currentTitle) : 'default',
        });
      }
      currentTitle = headerMatch[1].trim();
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  const content = currentLines.join('\n').trim();
  if (content || currentTitle !== null) {
    sections.push({
      title: currentTitle,
      content,
      type: currentTitle ? classifySection(currentTitle) : 'default',
    });
  }

  return sections;
}

/** Default-collapsed section types (start collapsed) */
const DEFAULT_COLLAPSED: Set<SectionType> = new Set(['variables']);

/** Single collapsible card */
const CollapsibleCard: FC<{
  title: string;
  content: string;
  type: SectionType;
  expanded: boolean;
  onToggle: () => void;
}> = ({ title, content, type, expanded, onToggle }) => (
  <div className={`sectioned-help__card sectioned-help__card--${type}`}>
    <button
      className="sectioned-help__card-header sectioned-help__card-header--collapsible"
      onClick={onToggle}
      aria-expanded={expanded}
      type="button"
    >
      <span className="sectioned-help__card-marker" aria-hidden="true" />
      <span className="sectioned-help__card-title">{title}</span>
      <span className={`sectioned-help__chevron ${expanded ? 'sectioned-help__chevron--open' : ''}`} aria-hidden="true">
        {'\u25B8'}
      </span>
    </button>
    {expanded && (
      <div className="sectioned-help__card-body">
        <MathText text={content} />
      </div>
    )}
  </div>
);

export const SectionedHelpContent: FC<Props> = ({ text, className }) => {
  const sections = useMemo(() => parseSections(text), [text]);
  const namedSections = useMemo(() => sections.filter(s => s.title !== null), [sections]);

  // Track which sections are expanded by index; default: all open except DEFAULT_COLLAPSED types
  const [expandedSet, setExpandedSet] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    sections.forEach((sec, i) => {
      if (sec.title !== null && !DEFAULT_COLLAPSED.has(sec.type)) {
        initial.add(i);
      }
    });
    return initial;
  });

  const allExpanded = namedSections.length > 0 && namedSections.every((_, idx) => {
    const realIdx = sections.indexOf(namedSections[idx]);
    return expandedSet.has(realIdx);
  });

  const toggleAll = useCallback(() => {
    if (allExpanded) {
      setExpandedSet(new Set());
    } else {
      const all = new Set<number>();
      sections.forEach((sec, i) => { if (sec.title !== null) all.add(i); });
      setExpandedSet(all);
    }
  }, [allExpanded, sections]);

  const toggleSection = useCallback((idx: number) => {
    setExpandedSet(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, []);

  return (
    <div className={`sectioned-help ${className ?? ''}`}>
      {/* Expand / Collapse All toggle */}
      {namedSections.length > 1 && (
        <div className="sectioned-help__toolbar">
          <button
            className="sectioned-help__expand-btn"
            onClick={toggleAll}
            type="button"
          >
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </button>
        </div>
      )}

      {sections.map((sec, i) => {
        if (sec.title === null) {
          return sec.content ? (
            <div key={i} className="sectioned-help__intro">
              <MathText text={sec.content} />
            </div>
          ) : null;
        }

        return (
          <CollapsibleCard
            key={i}
            title={sec.title}
            content={sec.content}
            type={sec.type}
            expanded={expandedSet.has(i)}
            onToggle={() => toggleSection(i)}
          />
        );
      })}
    </div>
  );
};
