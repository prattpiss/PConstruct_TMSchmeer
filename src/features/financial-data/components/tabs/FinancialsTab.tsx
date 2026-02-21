/* ============================================================
   FINANCIALS TAB — Income / Balance Sheet / Cash Flow
   Tree-structured with collapsible rows + period columns.
   ============================================================ */

import { type FC, useState } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockFinancials, FinancialRow, FinancialStatement, FinancialStatements } from '../../../../domain/stockData.types';
import {
  RevenueChart, WaterfallChart,
  AssetsBreakdown, LiabilitiesBreakdown,
  CashFlowBreakdown, IncomeComposition,
} from '../../charts';

type StatementKey = 'income' | 'balance' | 'cashflow';
type PeriodMode = 'annual' | 'quarterly';

const STATEMENT_LABELS: Record<StatementKey, string> = {
  income: 'Income Statement',
  balance: 'Balance Sheet',
  cashflow: 'Cash Flow',
};

/** Normalize wrapped vs flat financials JSON into a single statements block */
function extractStatements(fin: StockFinancials): FinancialStatements | null {
  if ('data' in fin && Array.isArray(fin.data) && fin.data[0]?.statements) {
    return fin.data[0].statements;
  }
  if ('statements' in fin && fin.statements) {
    return fin.statements;
  }
  return null;
}

export const FinancialsTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);
  const [statementKey, setStatementKey] = useState<StatementKey>('income');
  const [periodMode, setPeriodMode] = useState<PeriodMode>('annual');

  if (!selectedSymbol) return null;
  const raw = cache[selectedSymbol]?.financials;

  // Guard: scraping failures produce `true` or other non-object values
  if (!raw || typeof raw !== 'object') {
    return <div className="tab-empty">No financial data available.</div>;
  }

  const fin = raw as StockFinancials;
  const statements = extractStatements(fin);

  if (!statements) {
    return <div className="tab-empty">No financial data available.</div>;
  }

  const statement: FinancialStatement | undefined =
    (statements[statementKey] as Record<PeriodMode, FinancialStatement>)?.[periodMode];

  if (!statement) {
    return <div className="tab-empty">No {STATEMENT_LABELS[statementKey]} ({periodMode}) data.</div>;
  }

  // Only show top-level rows (level 0) — children are nested
  const topRows = statement.rows_flat.filter((r) => r.level === 0);

  return (
    <div className="financials-tab">
      {/* Toggles */}
      <div className="financials-toggles">
        <div className="toggle-group">
          {(Object.keys(STATEMENT_LABELS) as StatementKey[]).map((key) => (
            <button
              key={key}
              className={`toggle-btn ${statementKey === key ? 'toggle-btn--active' : ''}`}
              onClick={() => setStatementKey(key)}
            >
              {STATEMENT_LABELS[key]}
            </button>
          ))}
        </div>
        <div className="toggle-group">
          <button
            className={`toggle-btn ${periodMode === 'annual' ? 'toggle-btn--active' : ''}`}
            onClick={() => setPeriodMode('annual')}
          >
            Annual
          </button>
          <button
            className={`toggle-btn ${periodMode === 'quarterly' ? 'toggle-btn--active' : ''}`}
            onClick={() => setPeriodMode('quarterly')}
          >
            Quarterly
          </button>
        </div>
      </div>

      {/* ── Inline Charts ─────────────────────────────── */}
      {statementKey === 'income' && (
        <div className="financials-charts">
          <RevenueChart statement={statement} />
          <WaterfallChart statement={statement} />
          <IncomeComposition statement={statement} />
        </div>
      )}
      {statementKey === 'balance' && (
        <div className="financials-charts">
          <AssetsBreakdown statement={statement} />
          <LiabilitiesBreakdown statement={statement} />
        </div>
      )}
      {statementKey === 'cashflow' && (
        <div className="financials-charts">
          <CashFlowBreakdown statement={statement} />
        </div>
      )}

      {/* Table */}
      <div className="financials-table-wrap">
        <table className="data-table data-table--financials">
          <thead>
            <tr>
              <th className="financials-label-col">Item</th>
              {statement.dates.map((d) => (
                <th key={d} className="text-right">{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topRows.map((row) => (
              <FinancialTreeRow key={row.id} row={row} dates={statement.dates} depth={0} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/** Recursive tree row with expand/collapse */
const FinancialTreeRow: FC<{
  row: FinancialRow;
  dates: string[];
  depth: number;
}> = ({ row, dates, depth }) => {
  const [expanded, setExpanded] = useState(depth === 0);
  const hasChildren = row.children.length > 0;

  return (
    <>
      <tr className={`fin-row fin-row--level-${Math.min(depth, 3)}`}>
        <td
          className="fin-row__label"
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          {hasChildren && (
            <button
              className="fin-row__toggle"
              onClick={() => setExpanded(!expanded)}
              aria-label={expanded ? 'Collapse' : 'Expand'}
            >
              {expanded ? '▾' : '▸'}
            </button>
          )}
          <span className={depth === 0 ? 'fw-medium' : ''}>{row.label}</span>
        </td>
        {dates.map((d) => (
          <td key={d} className="text-right mono">
            {row.periods[d] ?? '—'}
          </td>
        ))}
      </tr>
      {expanded &&
        hasChildren &&
        row.children.map((child) => (
          <FinancialTreeRow key={child.id} row={child} dates={dates} depth={depth + 1} />
        ))}
    </>
  );
};
