/* ============================================================
   DOMAIN TYPES — Analysis & Statistics Module System
   ============================================================
   Every statistical method is a plugin (Module).
   UI reads input_schema + metadata to render controls.
   ============================================================ */

// ── Analysis Modes ──────────────────────────────────────────

export type AnalysisMode =
  | 'descriptive'
  | 'eda'
  | 'inferential'
  | 'predictive'
  | 'optimization'
  | 'risk_attribution';

// ── Module System (Plugin Architecture) ─────────────────────

export interface ModuleParamDef {
  key: string;
  label: string;
  type: 'number' | 'string' | 'boolean' | 'select' | 'multi-select' | 'variable';
  default?: unknown;
  options?: Array<{ value: string; label: string }>;
  /** Minimum (for numbers) */
  min?: number;
  /** Maximum (for numbers) */
  max?: number;
  /** Required scale levels for variable-type params */
  requiredScaleLevel?: Array<'nominal' | 'ordinal' | 'interval' | 'ratio'>;
  required?: boolean;
  advanced?: boolean; // hidden under "Advanced" disclosure
}

export interface AnalysisModuleMeta {
  id: string;
  name: string;
  description: string;
  mode: AnalysisMode;
  /** Minimum variables required */
  minVariables: number;
  /** Maximum variables allowed (-1 = unlimited) */
  maxVariables: number;
  /** Input parameters definition — drives the UI */
  inputSchema: ModuleParamDef[];
  /** Keys of outputs this module produces */
  outputKeys: string[];
  /** Tags for search/filter */
  tags: string[];
  /** Version for schema migration */
  version: number;
}

// ── Analysis Execution ──────────────────────────────────────

export type AnalysisStatus = 'idle' | 'running' | 'completed' | 'error';

export interface AnalysisRun {
  id: string;
  moduleId: string;
  parameters: Record<string, unknown>;
  /** IDs of columns used */
  variableIds: string[];
  /** Data snapshot reference */
  dataSetId: string;
  /** Generated code representation */
  generatedCode: string;
  status: AnalysisStatus;
  results?: Record<string, unknown>;
  error?: string;
  startedAt?: number;
  completedAt?: number;
}
