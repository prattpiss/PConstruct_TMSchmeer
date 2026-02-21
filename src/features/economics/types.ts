/* ============================================================
   ECONOMIC TOOLS — Type Definitions
   ============================================================ */

// ── Parameter Types ─────────────────────────────────────────

export interface EconParamOption {
  value: string;
  label: string;
  labelDe?: string;
}

export interface EconToolParam {
  id: string;
  label: string;
  labelDe: string;
  type: 'number' | 'select' | 'variable' | 'multiVariable' | 'toggle' | 'text';
  /** Options for 'select' type */
  options?: EconParamOption[];
  /** Default value */
  default?: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  required?: boolean;
  unit?: string;
  tooltip?: string;
  tooltipDe?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Group label for related params */
  group?: string;
  groupDe?: string;
}

// ── Tool Definition ─────────────────────────────────────────

export type EconCategory = 'Mikroökonomik' | 'Makroökonomik' | 'Finanzökonomik';

export interface EconTool {
  id: string;
  label: string;
  labelDe: string;
  icon: string;
  category: EconCategory;
  subcategory: string;
  subcategoryDe: string;
  description: string;
  descriptionDe: string;
  params: EconToolParam[];
  /** Whether the engine is implemented */
  enabled: boolean;
}

// ── Result Types ────────────────────────────────────────────

export interface EconResultTable {
  title: string;
  titleDe?: string;
  headers: string[];
  headersDe?: string[];
  rows: (string | number)[][];
  /** Column alignment: 'l' = left, 'r' = right, 'c' = center */
  align?: ('l' | 'r' | 'c')[];
  /** If true, the section renders collapsed by default */
  collapsed?: boolean;
  /** Per-cell background colors [row][col], e.g. for heatmaps */
  cellColors?: (string | undefined)[][];
}

export interface EconResultChart {
  type: 'line' | 'bar' | 'hbar' | 'scatter' | 'area';
  title: string;
  titleDe?: string;
  xLabel?: string;
  yLabel?: string;
  /** Category labels for x-axis (e.g., asset names for bar charts) */
  xTickLabels?: string[];
  series: {
    label: string;
    data: { x: number; y: number; tooltip?: string }[];
    color?: string;
    /** Override rendering within parent chart (e.g. 'line' series inside a scatter chart) */
    seriesType?: 'line' | 'scatter';
  }[];
  /** If true, the section renders collapsed by default */
  collapsed?: boolean;
}

export interface EconResultKPI {
  label: string;
  labelDe?: string;
  value: string | number;
  unit?: string;
  color?: 'positive' | 'negative' | 'neutral' | 'warning';
}

export interface EconToolResult {
  toolId: string;
  toolLabel: string;
  toolLabelDe?: string;
  timestamp: number;
  kpis?: EconResultKPI[];
  tables?: EconResultTable[];
  charts?: EconResultChart[];
  formula?: string;     // LaTeX formula
  notes?: string;
  notesDe?: string;
}

// ── Engine Registry ─────────────────────────────────────────

export type EconComputeFn = (
  params: Record<string, number | string | boolean>,
  dataVars?: Record<string, number[]>,
) => EconToolResult;
