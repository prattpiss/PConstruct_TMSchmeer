/* ============================================================
   DOMAIN TYPES — Time Series & Asset Data Model
   ============================================================
   Unified schema for all financial time series data.
   These types are the single source of truth.
   ============================================================ */

// ── Temporal ────────────────────────────────────────────────

export type Frequency =
  | 'tick'
  | '1min'
  | '5min'
  | '15min'
  | '1h'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'annual';

export type Calendar = 'NYSE' | 'LSE' | 'EUREX' | 'TARGET2' | 'CUSTOM';

export type MissingDataPolicy = 'ffill' | 'bfill' | 'interpolate' | 'drop' | 'zero';

// ── Asset Classification ────────────────────────────────────

export type AssetClass =
  | 'equity'
  | 'fixed_income'
  | 'commodity'
  | 'fx'
  | 'derivative'
  | 'crypto'
  | 'fund'
  | 'index'
  | 'alternative';

export type Currency = string; // ISO 4217 (EUR, USD, GBP, ...)

// ── Scale Levels (drives which statistics are available) ────

export type ScaleLevel = 'nominal' | 'ordinal' | 'interval' | 'ratio';

// ── Financial Data Type ─────────────────────────────────────

export type FinancialDataType =
  | 'price'
  | 'return'
  | 'log_return'
  | 'volatility'
  | 'volume'
  | 'factor'
  | 'spread'
  | 'yield'
  | 'ratio'
  | 'score'
  | 'custom';

// ── Core: Column Metadata (First-Class Citizen) ─────────────

export interface ColumnMeta {
  /** Unique column identifier */
  id: string;
  /** Display name */
  label: string;
  /** Scale level — determines available statistical methods */
  scaleLevel: ScaleLevel;
  /** Financial interpretation of the data */
  dataType: FinancialDataType;
  /** Unit for display formatting */
  unit?: string;
  /** Number of decimal places for display */
  decimals?: number;
  /** Currency (ISO 4217) */
  currency?: Currency;
  /** Source of this data */
  source?: string;
}

// ── Core: Time Series Schema ────────────────────────────────

export interface TimeSeriesSchema {
  /** Unique series identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Asset class */
  assetClass: AssetClass;
  /** Data frequency */
  frequency: Frequency;
  /** Trading calendar */
  calendar: Calendar;
  /** Base currency */
  currency: Currency;
  /** How to handle gaps */
  missingDataPolicy: MissingDataPolicy;
  /** Column definitions */
  columns: ColumnMeta[];
  /** Schema version for migration support */
  schemaVersion: number;
}

// ── Core: Data Point ────────────────────────────────────────

export interface DataPoint {
  timestamp: number;   // Unix timestamp (ms)
  values: Record<string, number | null>;
}

// ── Core: Time Series (the actual data container) ───────────

export interface TimeSeries {
  schema: TimeSeriesSchema;
  data: DataPoint[];
  /** Optional scenario/dimension tag */
  scenario?: string;
}

// ── Data Layer Classification ───────────────────────────────

export type DataLayerType = 'raw' | 'transformed' | 'modeled';

export interface DataSet {
  id: string;
  name: string;
  layer: DataLayerType;
  series: TimeSeries[];
  createdAt: number;
  updatedAt: number;
}
