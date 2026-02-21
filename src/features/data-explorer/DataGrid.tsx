/* ============================================================
   DATA GRID — spreadsheet-like financial data table
   ============================================================
   Bloomberg-style data display:
   - Fixed header row
   - Fixed first column (date)
   - Monospace, right-aligned numbers
   - Tabular-nums for consistent width
   - Keyboard navigation (arrow keys)
   - Semantic coloring (positive=green, negative=red)
   ============================================================ */

import { type FC, useState, useRef, useEffect } from 'react';
import type { DataSet } from '../../domain';
import './DataGrid.css';

interface DataGridProps {
  dataSet: DataSet;
}

/** Flatten all series into a unified table: Date + all columns */
function buildTable(dataSet: DataSet) {
  // Collect all unique timestamps
  const tsSet = new Set<number>();
  for (const series of dataSet.series) {
    for (const dp of series.data) {
      tsSet.add(dp.timestamp);
    }
  }
  const timestamps = Array.from(tsSet).sort((a, b) => a - b);

  // Collect all columns across all series
  const columns = dataSet.series.flatMap((s) => s.schema.columns);

  // Build value lookup: timestamp -> columnId -> value
  const lookup = new Map<number, Record<string, number | null>>();
  for (const ts of timestamps) {
    lookup.set(ts, {});
  }
  for (const series of dataSet.series) {
    for (const dp of series.data) {
      const row = lookup.get(dp.timestamp);
      if (row) {
        Object.assign(row, dp.values);
      }
    }
  }

  return { timestamps, columns, lookup };
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

function formatValue(val: number | null | undefined, decimals: number = 2, unit?: string): string {
  if (val === null || val === undefined) return '—';
  const formatted = val.toFixed(decimals);
  if (unit === '%') return `${(val * 100).toFixed(Math.max(0, decimals - 2))}%`;
  return formatted;
}

export const DataGrid: FC<DataGridProps> = ({ dataSet }) => {
  const { timestamps, columns, lookup } = buildTable(dataSet);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const tableRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const maxRow = timestamps.length - 1;
    const maxCol = columns.length - 1;
    let { row, col } = selectedCell;

    switch (e.key) {
      case 'ArrowDown':  row = Math.min(row + 1, maxRow); break;
      case 'ArrowUp':    row = Math.max(row - 1, 0);      break;
      case 'ArrowRight': col = Math.min(col + 1, maxCol); break;
      case 'ArrowLeft':  col = Math.max(col - 1, 0);      break;
      case 'Home':       col = 0;                          break;
      case 'End':        col = maxCol;                     break;
      case 'PageDown':   row = Math.min(row + 20, maxRow); break;
      case 'PageUp':     row = Math.max(row - 20, 0);      break;
      default: return;
    }

    e.preventDefault();
    setSelectedCell({ row, col });
  };

  // Auto-scroll selected cell into view
  useEffect(() => {
    const el = tableRef.current?.querySelector('.datagrid__cell--selected');
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedCell]);

  if (timestamps.length === 0) {
    return <div className="datagrid__empty">No data points in dataset.</div>;
  }

  return (
    <div
      className="datagrid"
      ref={tableRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="grid"
      aria-label="Data Grid"
    >
      <table className="datagrid__table">
        <thead>
          <tr>
            <th className="datagrid__th datagrid__th--date">Date</th>
            {columns.map((col) => (
              <th key={col.id} className="datagrid__th" title={`${col.label} (${col.dataType})`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {timestamps.map((ts, rowIdx) => {
            const rowValues = lookup.get(ts) ?? {};
            return (
              <tr
                key={ts}
                className={`datagrid__row ${rowIdx === selectedCell.row ? 'datagrid__row--active' : ''}`}
              >
                <td className="datagrid__cell datagrid__cell--date">
                  {formatDate(ts)}
                </td>
                {columns.map((col, colIdx) => {
                  const val = rowValues[col.id];
                  const isSelected = rowIdx === selectedCell.row && colIdx === selectedCell.col;
                  const isReturn = col.dataType === 'return';
                  let colorClass = '';
                  if (isReturn && val !== null && val !== undefined) {
                    colorClass = val > 0 ? 'datagrid__cell--positive' : val < 0 ? 'datagrid__cell--negative' : '';
                  }

                  return (
                    <td
                      key={col.id}
                      className={`datagrid__cell mono ${colorClass} ${isSelected ? 'datagrid__cell--selected' : ''}`}
                      onClick={() => setSelectedCell({ row: rowIdx, col: colIdx })}
                    >
                      {formatValue(val, col.decimals, col.unit)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
