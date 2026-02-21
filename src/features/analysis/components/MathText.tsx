/* ============================================================
   MATH TEXT — Renders text with embedded LaTeX formulas & tables
   ============================================================
   Parses a string for:
     — Inline ($...$) and display ($$...$$) LaTeX math via KaTeX
     — Markdown-style tables (| col | col |) → proper HTML tables
   Everything else is rendered as plain text (white-space: pre-line).

   Usage:
     <MathText text="The mean is $\bar{x} = \frac{\sum x_i}{n}$" />
   ============================================================ */

import { type FC, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface Props {
  text: string;
  className?: string;
}

/**
 * Split text on $$...$$ (display) and $...$ (inline) delimiters,
 * render math via KaTeX, detect markdown tables, leave the rest
 * as plain text.
 */
export const MathText: FC<Props> = ({ text, className }) => {
  const html = useMemo(() => renderMathInText(text), [text]);
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

/* ── Markdown table detection ─────────────────────────────── */

/** Check if a line is a markdown table row (starts with |) */
function isTableRow(line: string): boolean {
  return /^\s*\|/.test(line);
}

/** Check if a line is a markdown separator row (|---|---|) */
function isSeparatorRow(line: string): boolean {
  return /^\s*\|[\s:*-]+(\|[\s:*-]+)*\|\s*$/.test(line);
}

/** Parse alignment from separator row */
function parseAlignments(sep: string): ('left' | 'center' | 'right')[] {
  return sep.split('|').filter(c => c.trim()).map(cell => {
    const t = cell.trim();
    if (t.startsWith(':') && t.endsWith(':')) return 'center';
    if (t.endsWith(':')) return 'right';
    return 'left';
  });
}

/** Parse a row into cells, rendering math inside each cell */
function parseCells(row: string): string[] {
  // Remove leading/trailing pipes and split
  const inner = row.replace(/^\s*\|/, '').replace(/\|\s*$/, '');
  return inner.split('|').map(c => c.trim());
}

/** Render a block of table lines into an HTML <table> */
function renderTable(lines: string[]): string {
  if (lines.length < 2) return lines.map(l => escapeHtml(l)).join('<br/>');

  // Detect header separator (row of |---|---|)
  let headerRowCount = 0;
  let separatorIndex = -1;
  let alignments: ('left' | 'center' | 'right')[] = [];

  for (let i = 0; i < Math.min(lines.length, 3); i++) {
    if (isSeparatorRow(lines[i])) {
      separatorIndex = i;
      alignments = parseAlignments(lines[i]);
      headerRowCount = i; // rows before separator are headers
      break;
    }
  }

  let html = '<table class="math-text-table">';

  // Header rows (before separator)
  if (separatorIndex > 0) {
    html += '<thead>';
    for (let i = 0; i < headerRowCount; i++) {
      const cells = parseCells(lines[i]);
      html += '<tr>';
      cells.forEach((cell, ci) => {
        const align = alignments[ci] || 'left';
        html += `<th style="text-align:${align}">${renderMathInline(cell)}</th>`;
      });
      html += '</tr>';
    }
    html += '</thead>';
  }

  // Body rows (after separator, or all rows if no separator)
  const bodyStart = separatorIndex >= 0 ? separatorIndex + 1 : 0;
  if (bodyStart < lines.length) {
    html += '<tbody>';
    for (let i = bodyStart; i < lines.length; i++) {
      if (isSeparatorRow(lines[i])) continue;
      const cells = parseCells(lines[i]);
      html += '<tr>';
      cells.forEach((cell, ci) => {
        const align = alignments[ci] || 'left';
        html += `<td style="text-align:${align}">${renderMathInline(cell)}</td>`;
      });
      html += '</tr>';
    }
    html += '</tbody>';
  }

  html += '</table>';
  return html;
}

/* ── Regex-based LaTeX parser ─────────────────────────────── */

// Match $$...$$ (display) or $...$ (inline), non-greedy
const MATH_REGEX = /\$\$([\s\S]+?)\$\$|\$([^\n$]+?)\$/g;

/** Render math in a single line/cell (no block splitting) */
function renderMathInline(input: string): string {
  let result = '';
  let lastIndex = 0;

  for (const match of input.matchAll(MATH_REGEX)) {
    const idx = match.index!;
    if (idx > lastIndex) {
      result += escapeHtml(input.slice(lastIndex, idx));
    }
    const displayExpr = match[1];
    const inlineExpr = match[2];

    if (displayExpr !== undefined) {
      try {
        result += katex.renderToString(displayExpr.trim(), { displayMode: true, throwOnError: false, trust: true });
      } catch { result += `<code>${escapeHtml(displayExpr)}</code>`; }
    } else if (inlineExpr !== undefined) {
      try {
        result += katex.renderToString(inlineExpr.trim(), { displayMode: false, throwOnError: false, trust: true });
      } catch { result += `<code>${escapeHtml(inlineExpr)}</code>`; }
    }

    lastIndex = idx + match[0].length;
  }

  if (lastIndex < input.length) {
    result += escapeHtml(input.slice(lastIndex));
  }

  return result;
}

/**
 * Full rendering pipeline:
 * 1. Split text into lines
 * 2. Group consecutive table rows (|...|) into table blocks
 * 3. Render table blocks as <table>, everything else with inline math
 */
function renderMathInText(input: string): string {
  const lines = input.split('\n');
  const result: string[] = [];
  let tableBuffer: string[] = [];

  const flushTable = () => {
    if (tableBuffer.length > 0) {
      result.push(renderTable(tableBuffer));
      tableBuffer = [];
    }
  };

  for (const line of lines) {
    if (isTableRow(line)) {
      tableBuffer.push(line);
    } else {
      flushTable();
      // Regular line — render with math
      result.push(renderMathInline(line));
    }
  }
  flushTable();

  return result.join('<br/>');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
