/* ============================================================
   CHART UTILITIES
   ============================================================
   Shared helpers for all financial data charts.
   Reads CSS custom properties to keep charts theme-aware.
   ============================================================ */

/** Read a CSS custom property value from :root */
export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Get the chart color palette from design tokens */
export function getChartColors(): string[] {
  return [
    cssVar('--color-chart-1'),
    cssVar('--color-chart-2'),
    cssVar('--color-chart-3'),
    cssVar('--color-chart-4'),
    cssVar('--color-chart-5'),
    cssVar('--color-chart-6'),
    cssVar('--color-chart-7'),
    cssVar('--color-chart-8'),
  ].map((c) => c || '#888');
}

/** Semantic colors */
export function getSemanticColors() {
  return {
    positive: cssVar('--color-positive') || '#22c55e',
    negative: cssVar('--color-negative') || '#ef4444',
    warning: cssVar('--color-warning') || '#f59e0b',
    accent: cssVar('--color-accent') || '#3b82f6',
    text: cssVar('--color-text-primary') || '#e5e5e5',
    textMuted: cssVar('--color-text-muted') || '#737373',
    border: cssVar('--color-border') || '#333',
    bgElevated: cssVar('--color-bg-elevated') || '#1a1a1a',
    bgSurface: cssVar('--color-bg-surface') || '#111',
  };
}

/** Parse a display string like "1,234.56" or "1.23T" to a number */
export function parseDisplayNumber(val: string): number {
  if (!val || val === '—' || val === 'N/A') return 0;
  const cleaned = val.replace(/,/g, '').trim();
  const multipliers: Record<string, number> = {
    T: 1e12, B: 1e9, M: 1e6, K: 1e3,
  };
  const match = cleaned.match(/^(-?[\d.]+)\s*([TBMK])?$/i);
  if (match) {
    const num = parseFloat(match[1]);
    const mult = match[2] ? multipliers[match[2].toUpperCase()] ?? 1 : 1;
    return num * mult;
  }
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/** Format large numbers for chart axis labels */
export function formatAxisValue(val: number): string {
  const abs = Math.abs(val);
  if (abs >= 1e12) return `${(val / 1e12).toFixed(1)}T`;
  if (abs >= 1e9) return `${(val / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${(val / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${(val / 1e3).toFixed(1)}K`;
  return val.toFixed(0);
}

/** Custom recharts tooltip style matching design tokens */
export function tooltipStyle() {
  return {
    contentStyle: {
      background: cssVar('--color-bg-elevated') || '#1a1a1a',
      border: `1px solid ${cssVar('--color-border') || '#333'}`,
      borderRadius: '4px',
      fontSize: '12px',
      color: cssVar('--color-text-primary') || '#e5e5e5',
    },
    itemStyle: {
      color: cssVar('--color-text-primary') || '#e5e5e5',
    },
    labelStyle: {
      color: cssVar('--color-text-secondary') || '#a3a3a3',
      fontWeight: 600,
    },
  };
}
