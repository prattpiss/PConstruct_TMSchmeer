/* ============================================================
   DATA EDITOR STATE — computed variables, sort, filter, display
   ============================================================
   Holds user-generated / derived variables that are accessible
   across ALL features. Also manages Data Editor UI state
   (sorting, filtering, value-label toggle, etc.).
   ============================================================ */

import { create } from 'zustand';

// ── Types ───────────────────────────────────────────────────

export interface ComputedVariable {
  /** Unique id (uuid-style) */
  id: string;
  /** Short variable name (SPSS rules: max 64 chars, no spaces) */
  name: string;
  /** Human-readable label */
  label: string;
  /** The formula / expression used to derive values */
  expression: string;
  /** Computed numeric values, aligned with the source dataset rows */
  values: number[];
  /** Which dataset this variable belongs to */
  sourceDatasetId: string;
  /** Timestamp of creation */
  createdAt: number;
  /** Variable type */
  type: 'numeric' | 'string';
  /** Decimal places to display */
  decimals: number;
  /** Measurement level */
  measure: 'scale' | 'ordinal' | 'nominal';
  /** Column width for display */
  width: number;
}

// ── Variable Metadata (SPSS-style per-variable properties) ──

/** Measurement level matching SPSS terminology */
export type MeasureLevel = 'scale' | 'ordinal' | 'nominal';

/** Variable role for analysis context */
export type VariableRole = 'input' | 'target' | 'both' | 'none' | 'partition' | 'split';

/** Alignment for data display */
export type VariableAlignment = 'left' | 'center' | 'right';

/** Variable type with format info */
export type VariableType = 'numeric' | 'comma' | 'dot' | 'scientific' | 'date' | 'dollar' | 'currency' | 'string';

/** Value label mapping: numeric code → display text */
export type ValueLabels = Record<number, string>;

/** Missing value specification */
export interface MissingValueSpec {
  /** Type of missing definition */
  type: 'none' | 'discrete' | 'range' | 'range-plus-discrete';
  /** Up to 3 discrete missing values */
  discreteValues?: number[];
  /** Range: low */
  rangeLow?: number;
  /** Range: high */
  rangeHigh?: number;
}

/** Full variable metadata — user-editable properties for any variable */
export interface VariableMeta {
  /** Variable label (human-readable description) */
  label: string;
  /** Measurement level */
  measure: MeasureLevel;
  /** Role in analysis */
  role: VariableRole;
  /** Variable type / format */
  type: VariableType;
  /** Display width */
  width: number;
  /** Decimal places */
  decimals: number;
  /** Column alignment */
  alignment: VariableAlignment;
  /** Value labels (numeric code → text) */
  valueLabels: ValueLabels;
  /** Missing values specification */
  missingValues: MissingValueSpec;
}

export type SortDirection = 'asc' | 'desc';

export interface CaseFilter {
  /** Column id to filter on */
  columnId: string;
  /** Operator */
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'between' | 'not-missing';
  /** Value(s) for the condition */
  value: number;
  /** Second value for 'between' */
  value2?: number;
}

interface DataEditorState {
  // ── Computed Variables (persistent, cross-feature) ──────
  /** Computed variables keyed by dataset id */
  computedVariables: Record<string, ComputedVariable[]>;

  // ── Variable Metadata (SPSS-style, keyed by datasetId::columnId) ──
  /** User-overridden variable metadata, keyed by `${datasetId}::${columnId}` */
  variableMeta: Record<string, Partial<VariableMeta>>;

  // ── Sort State ─────────────────────────────────────────
  sortColumnId: string | null;
  sortDirection: SortDirection;

  // ── Filter / Select Cases ──────────────────────────────
  caseFilter: CaseFilter | null;
  filterActive: boolean;

  // ── Display Options ────────────────────────────────────
  showValueLabels: boolean;
  showGridlines: boolean;

  // ── Go-To State ────────────────────────────────────────
  goToCaseNumber: number | null;
  goToVariableName: string | null;

  // ── Actions: Computed Variables ─────────────────────────
  addComputedVariable: (datasetId: string, variable: ComputedVariable) => void;
  removeComputedVariable: (datasetId: string, variableId: string) => void;
  updateComputedVariable: (datasetId: string, variableId: string, patch: Partial<ComputedVariable>) => void;
  getComputedVariables: (datasetId: string) => ComputedVariable[];
  clearComputedVariables: (datasetId: string) => void;

  // ── Actions: Variable Metadata ─────────────────────────
  /** Get effective metadata for a variable (user overrides merged with defaults) */
  getVariableMeta: (datasetId: string, columnId: string) => Partial<VariableMeta>;
  /** Update one or more metadata fields for a variable */
  setVariableMeta: (datasetId: string, columnId: string, patch: Partial<VariableMeta>) => void;
  /** Set value labels for a variable */
  setValueLabels: (datasetId: string, columnId: string, labels: ValueLabels) => void;
  /** Set missing values spec for a variable */
  setMissingValues: (datasetId: string, columnId: string, spec: MissingValueSpec) => void;
  /** Reset all metadata overrides for a variable to auto-detected defaults */
  resetVariableMeta: (datasetId: string, columnId: string) => void;
  /** Reset ALL variable metadata */
  resetAllVariableMeta: () => void;

  // ── Actions: Sort ──────────────────────────────────────
  setSort: (columnId: string | null, direction: SortDirection) => void;
  clearSort: () => void;

  // ── Actions: Filter ────────────────────────────────────
  setCaseFilter: (filter: CaseFilter | null) => void;
  setFilterActive: (active: boolean) => void;

  // ── Actions: Display ───────────────────────────────────
  toggleValueLabels: () => void;
  toggleGridlines: () => void;

  // ── Actions: Navigation ────────────────────────────────
  setGoToCase: (n: number | null) => void;
  setGoToVariable: (name: string | null) => void;
}

export const useDataEditorStore = create<DataEditorState>((set, get) => ({
  // ── Initial State ────────────────────────────────────────
  computedVariables: {},
  variableMeta: {},
  sortColumnId: null,
  sortDirection: 'asc',
  caseFilter: null,
  filterActive: false,
  showValueLabels: false,
  showGridlines: true,
  goToCaseNumber: null,
  goToVariableName: null,

  // ── Computed Variables ───────────────────────────────────

  addComputedVariable: (datasetId, variable) =>
    set((s) => {
      const existing = s.computedVariables[datasetId] ?? [];
      // Replace if same name exists
      const filtered = existing.filter((v) => v.name !== variable.name);
      return {
        computedVariables: {
          ...s.computedVariables,
          [datasetId]: [...filtered, variable],
        },
      };
    }),

  removeComputedVariable: (datasetId, variableId) =>
    set((s) => ({
      computedVariables: {
        ...s.computedVariables,
        [datasetId]: (s.computedVariables[datasetId] ?? []).filter((v) => v.id !== variableId),
      },
    })),

  updateComputedVariable: (datasetId, variableId, patch) =>
    set((s) => ({
      computedVariables: {
        ...s.computedVariables,
        [datasetId]: (s.computedVariables[datasetId] ?? []).map((v) =>
          v.id === variableId ? { ...v, ...patch } : v,
        ),
      },
    })),

  getComputedVariables: (datasetId) => get().computedVariables[datasetId] ?? [],

  clearComputedVariables: (datasetId) =>
    set((s) => ({
      computedVariables: { ...s.computedVariables, [datasetId]: [] },
    })),

  // ── Variable Metadata ───────────────────────────────────

  getVariableMeta: (datasetId, columnId) => {
    const key = `${datasetId}::${columnId}`;
    return get().variableMeta[key] ?? {};
  },

  setVariableMeta: (datasetId, columnId, patch) =>
    set((s) => {
      const key = `${datasetId}::${columnId}`;
      const existing = s.variableMeta[key] ?? {};
      return {
        variableMeta: {
          ...s.variableMeta,
          [key]: { ...existing, ...patch },
        },
      };
    }),

  setValueLabels: (datasetId, columnId, labels) =>
    set((s) => {
      const key = `${datasetId}::${columnId}`;
      const existing = s.variableMeta[key] ?? {};
      return {
        variableMeta: {
          ...s.variableMeta,
          [key]: { ...existing, valueLabels: labels },
        },
      };
    }),

  setMissingValues: (datasetId, columnId, spec) =>
    set((s) => {
      const key = `${datasetId}::${columnId}`;
      const existing = s.variableMeta[key] ?? {};
      return {
        variableMeta: {
          ...s.variableMeta,
          [key]: { ...existing, missingValues: spec },
        },
      };
    }),

  resetVariableMeta: (datasetId, columnId) =>
    set((s) => {
      const key = `${datasetId}::${columnId}`;
      const { [key]: _removed, ...rest } = s.variableMeta;
      void _removed;
      return { variableMeta: rest };
    }),

  resetAllVariableMeta: () => set({ variableMeta: {} }),

  // ── Sort ─────────────────────────────────────────────────

  setSort: (columnId, direction) => set({ sortColumnId: columnId, sortDirection: direction }),

  clearSort: () => set({ sortColumnId: null }),

  // ── Filter ───────────────────────────────────────────────

  setCaseFilter: (filter) => set({ caseFilter: filter, filterActive: filter !== null }),

  setFilterActive: (active) => set({ filterActive: active }),

  // ── Display ──────────────────────────────────────────────

  toggleValueLabels: () => set((s) => ({ showValueLabels: !s.showValueLabels })),

  toggleGridlines: () => set((s) => ({ showGridlines: !s.showGridlines })),

  // ── Navigation ───────────────────────────────────────────

  setGoToCase: (n) => set({ goToCaseNumber: n }),

  setGoToVariable: (name) => set({ goToVariableName: name }),
}));
