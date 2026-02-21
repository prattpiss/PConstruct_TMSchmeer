/* ============================================================
   DOMAIN TYPES — Portfolio & Optimization
   ============================================================ */

export interface Position {
  assetId: string;
  weight: number;
  /** Absolute notional amount (optional) */
  notional?: number;
  /** Asset label for display */
  label?: string;
}

export interface PortfolioConstraint {
  type: 'weight_bound' | 'group_bound' | 'turnover' | 'cardinality' | 'custom';
  params: Record<string, unknown>;
  label: string;
}

export interface Portfolio {
  id: string;
  name: string;
  positions: Position[];
  constraints: PortfolioConstraint[];
  benchmark?: string;
  currency: string;
  createdAt: number;
  updatedAt: number;
}

// ── Optimization ────────────────────────────────────────────

export type ObjectiveType =
  | 'min_variance'
  | 'max_sharpe'
  | 'max_return'
  | 'risk_parity'
  | 'black_litterman'
  | 'custom';

export interface OptimizationConfig {
  id: string;
  objective: ObjectiveType;
  constraints: PortfolioConstraint[];
  parameters: Record<string, unknown>;
  /** Seed for reproducibility */
  seed?: number;
}

export interface OptimizationResult {
  configId: string;
  weights: Record<string, number>;
  metrics: Record<string, number>;
  frontier?: Array<{ risk: number; return: number }>;
  timestamp: number;
  status: 'pending' | 'running' | 'completed' | 'error';
  error?: string;
}
