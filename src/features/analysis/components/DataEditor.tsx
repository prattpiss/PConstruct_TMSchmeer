/* ============================================================
   DATA EDITOR — SPSS-style with Toolbar, Data View + Variable View
   ============================================================
   Toolbar mirrors SPSS Data Editor:
     Sort Asc/Desc | Find | Go To Case | Go To Variable
     | Compute Variable | Select Cases | Value Labels | Grid
   
   Bottom tabs switch between:
     Data View     → spreadsheet grid (cases × variables)
     Variable View → variable metadata table
   ============================================================ */

import { type FC, useState, useMemo, useCallback, useRef, useEffect } from 'react';
import type { AnalysisDataSet, AnalysisColumn } from '../hooks/useAnalysisData';
import {
  useDataEditorStore,
  type ComputedVariable,
  type SortDirection,
  type CaseFilter,
  type MeasureLevel,
  type VariableRole,
  type VariableAlignment,
  type VariableType,
  type ValueLabels,
  type MissingValueSpec,
  type VariableMeta,
} from '../../../stores/dataEditor/dataEditorStore';

// ── Types ───────────────────────────────────────────────────

type EditorTab = 'data' | 'variable';

interface Props {
  dataset: AnalysisDataSet;
  /** Maximum rows to render in data view (for performance) */
  maxRows?: number;
  /** Callback to open the import data dialog */
  onImportData?: () => void;
}

// ── Scale labels ────────────────────────────────────────────

// ── Scale icons (used in column headers) ────────────────────

const SCALE_ICON: Record<string, string> = {
  ratio: '\ud83d\udccf', interval: '\ud83d\udccf', ordinal: '\ud83d\udcc9', nominal: '\ud83c\udff7\ufe0f',
};

// ── Formatting ──────────────────────────────────────────────

function fmtVal(v: number): string {
  if (!isFinite(v) || isNaN(v)) return '';
  if (Math.abs(v) >= 1e9) return v.toExponential(2);
  return v.toLocaleString(undefined, { maximumFractionDigits: 6 });
}

function inferDecimals(values: number[]): number {
  if (values.length === 0) return 2;
  let maxDec = 0;
  const sample = values.slice(0, 100);
  for (const v of sample) {
    const s = String(v);
    const dot = s.indexOf('.');
    if (dot >= 0) maxDec = Math.max(maxDec, s.length - dot - 1);
  }
  return Math.min(maxDec, 6);
}

function inferWidth(values: number[], decimals: number): number {
  if (values.length === 0) return 8;
  let maxLen = 0;
  const sample = values.slice(0, 100);
  for (const v of sample) maxLen = Math.max(maxLen, v.toFixed(decimals).length);
  return Math.max(maxLen, 8);
}

// ── Compute Variable Expression Evaluator ───────────────────

function evaluateExpression(
  expression: string,
  columns: AnalysisColumn[],
  rowCount: number,
): number[] {
  const result: number[] = new Array(rowCount).fill(NaN);
  const expr = expression.trim();

  // Build a variable lookup map: label -> values
  const varMap = new Map<string, number[]>();
  for (const col of columns) {
    varMap.set(col.label.toLowerCase(), col.values);
    varMap.set(col.id.toLowerCase(), col.values);
  }

  try {
    // Pattern: "var1 / var2" or "var1 - var2" or "var1 * var2" or "var1 + var2"
    const binaryMatch = expr.match(/^(.+?)\s*([+\-*/])\s*(.+)$/);
    if (binaryMatch) {
      const [, leftExpr, op, rightExpr] = binaryMatch;
      const leftVals = resolveOperand(leftExpr.trim(), varMap, rowCount);
      const rightVals = resolveOperand(rightExpr.trim(), varMap, rowCount);
      if (leftVals && rightVals) {
        for (let i = 0; i < rowCount; i++) {
          const a = leftVals[i], b = rightVals[i];
          if (isNaN(a) || isNaN(b)) continue;
          switch (op) {
            case '+': result[i] = a + b; break;
            case '-': result[i] = a - b; break;
            case '*': result[i] = a * b; break;
            case '/': result[i] = b !== 0 ? a / b : NaN; break;
          }
        }
        return result;
      }
    }

    // Pattern: "LN(var)" or "LOG(var)"
    const lnMatch = expr.match(/^(?:LN|LOG)\((.+)\)$/i);
    if (lnMatch) {
      const vals = resolveOperand(lnMatch[1].trim(), varMap, rowCount);
      if (vals) {
        for (let i = 0; i < rowCount; i++) {
          result[i] = vals[i] > 0 ? Math.log(vals[i]) : NaN;
        }
        return result;
      }
    }

    // Pattern: "ABS(var)"
    const absMatch = expr.match(/^ABS\((.+)\)$/i);
    if (absMatch) {
      const vals = resolveOperand(absMatch[1].trim(), varMap, rowCount);
      if (vals) {
        for (let i = 0; i < rowCount; i++) result[i] = Math.abs(vals[i]);
        return result;
      }
    }

    // Pattern: "SQRT(var)"
    const sqrtMatch = expr.match(/^SQRT\((.+)\)$/i);
    if (sqrtMatch) {
      const vals = resolveOperand(sqrtMatch[1].trim(), varMap, rowCount);
      if (vals) {
        for (let i = 0; i < rowCount; i++) result[i] = vals[i] >= 0 ? Math.sqrt(vals[i]) : NaN;
        return result;
      }
    }

    // Pattern: "LAG(var, n)" — lag function (shift by n)
    const lagMatch = expr.match(/^LAG\((.+),\s*(\d+)\)$/i);
    if (lagMatch) {
      const vals = resolveOperand(lagMatch[1].trim(), varMap, rowCount);
      const n = parseInt(lagMatch[2], 10);
      if (vals && n > 0) {
        for (let i = n; i < rowCount; i++) result[i] = vals[i - n];
        return result;
      }
    }

    // Pattern: "RETURNS(var)" — simple returns: (x[t] - x[t-1]) / x[t-1]
    const retMatch = expr.match(/^RETURNS?\((.+)\)$/i);
    if (retMatch) {
      const vals = resolveOperand(retMatch[1].trim(), varMap, rowCount);
      if (vals) {
        for (let i = 1; i < rowCount; i++) {
          if (vals[i - 1] !== 0 && !isNaN(vals[i]) && !isNaN(vals[i - 1])) {
            result[i] = (vals[i] - vals[i - 1]) / vals[i - 1];
          }
        }
        return result;
      }
    }

    // Pattern: "LOGRETURNS(var)" — log returns: ln(x[t] / x[t-1])
    const logRetMatch = expr.match(/^LOGRETURNS?\((.+)\)$/i);
    if (logRetMatch) {
      const vals = resolveOperand(logRetMatch[1].trim(), varMap, rowCount);
      if (vals) {
        for (let i = 1; i < rowCount; i++) {
          if (vals[i - 1] > 0 && vals[i] > 0) {
            result[i] = Math.log(vals[i] / vals[i - 1]);
          }
        }
        return result;
      }
    }

    // Pattern: "MEAN(var1, var2, ...)" — row-wise mean
    const meanMatch = expr.match(/^MEAN\((.+)\)$/i);
    if (meanMatch) {
      const argNames = meanMatch[1].split(',').map((s) => s.trim());
      const allVals = argNames.map((n) => resolveOperand(n, varMap, rowCount)).filter(Boolean) as number[][];
      if (allVals.length > 0) {
        for (let i = 0; i < rowCount; i++) {
          const valid = allVals.map((v) => v[i]).filter((x) => !isNaN(x));
          result[i] = valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : NaN;
        }
        return result;
      }
    }

    // Pattern: "ZSCORE(var)" — z-score standardization
    const zMatch = expr.match(/^ZSCORE\((.+)\)$/i);
    if (zMatch) {
      const vals = resolveOperand(zMatch[1].trim(), varMap, rowCount);
      if (vals) {
        const valid = vals.filter((v) => !isNaN(v));
        if (valid.length > 1) {
          const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
          const std = Math.sqrt(valid.reduce((a, v) => a + (v - mean) ** 2, 0) / (valid.length - 1));
          if (std > 0) {
            for (let i = 0; i < rowCount; i++) {
              result[i] = !isNaN(vals[i]) ? (vals[i] - mean) / std : NaN;
            }
          }
        }
        return result;
      }
    }

    // Fallback: try as a single variable reference
    const singleVals = resolveOperand(expr, varMap, rowCount);
    if (singleVals) return singleVals.slice();

  } catch {
    // Expression evaluation failed — return NaN array
  }

  return result;
}

function resolveOperand(
  token: string,
  varMap: Map<string, number[]>,
  rowCount: number,
): number[] | null {
  // Try as a variable reference
  const vals = varMap.get(token.toLowerCase());
  if (vals) return vals;

  // Try as a numeric constant
  const num = parseFloat(token);
  if (!isNaN(num)) return new Array(rowCount).fill(num);

  return null;
}

// ── Toolbar Dialog Types ────────────────────────────────────

type ToolbarDialog = 'none' | 'find' | 'goto-case' | 'goto-variable' | 'compute' | 'select-cases' | 'recode' | 'rank' | 'aggregate';

// ── Main Component ──────────────────────────────────────────

export const DataEditor: FC<Props> = ({ dataset, maxRows = 500, onImportData }) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('data');
  const [activeDialog, setActiveDialog] = useState<ToolbarDialog>('none');
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null);

  // Store access
  const {
    sortColumnId, sortDirection, setSort, clearSort,
    caseFilter, filterActive, setCaseFilter,
    showValueLabels, toggleValueLabels,
    showGridlines, toggleGridlines,
    computedVariables,
    addComputedVariable,
    removeComputedVariable,
  } = useDataEditorStore();

  // Get computed variables for this dataset
  const datasetComputed = useMemo(
    () => computedVariables[dataset.id] ?? [],
    [computedVariables, dataset.id],
  );

  // Merge computed variables into columns
  const allColumns: AnalysisColumn[] = useMemo(() => {
    const base = [...dataset.columns];
    for (const cv of datasetComputed) {
      base.push({
        id: cv.id,
        label: cv.name,
        values: cv.values,
        validCount: cv.values.filter((v) => !isNaN(v)).length,
        missingCount: cv.values.filter((v) => isNaN(v)).length,
        source: 'computed',
        scale: { scaleLevel: cv.measure === 'scale' ? 'ratio' : cv.measure, dataType: 'custom', confidence: 1, reason: 'User-computed variable' },
      });
    }
    return base;
  }, [dataset.columns, datasetComputed]);

  // Apply sorting
  const sortIndices = useMemo(() => {
    const indices = Array.from({ length: dataset.rowCount }, (_, i) => i);
    if (!sortColumnId) return indices;
    const col = allColumns.find((c) => c.id === sortColumnId);
    if (!col) return indices;
    indices.sort((a, b) => {
      const va = col.values[a] ?? NaN;
      const vb = col.values[b] ?? NaN;
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return 1;
      if (isNaN(vb)) return -1;
      return sortDirection === 'asc' ? va - vb : vb - va;
    });
    return indices;
  }, [sortColumnId, sortDirection, allColumns, dataset.rowCount]);

  // Apply filter
  const filteredIndices = useMemo(() => {
    if (!filterActive || !caseFilter) return sortIndices;
    const col = allColumns.find((c) => c.id === caseFilter.columnId);
    if (!col) return sortIndices;
    return sortIndices.filter((i) => {
      const v = col.values[i];
      if (isNaN(v)) return caseFilter.operator === 'not-missing' ? false : false;
      switch (caseFilter.operator) {
        case 'eq': return v === caseFilter.value;
        case 'neq': return v !== caseFilter.value;
        case 'gt': return v > caseFilter.value;
        case 'gte': return v >= caseFilter.value;
        case 'lt': return v < caseFilter.value;
        case 'lte': return v <= caseFilter.value;
        case 'between': return v >= caseFilter.value && v <= (caseFilter.value2 ?? caseFilter.value);
        case 'not-missing': return !isNaN(v);
        default: return true;
      }
    });
  }, [filterActive, caseFilter, sortIndices, allColumns]);

  // Sort by selected column
  const handleSortAsc = useCallback(() => {
    if (selectedColumn) setSort(selectedColumn, 'asc');
  }, [selectedColumn, setSort]);

  const handleSortDesc = useCallback(() => {
    if (selectedColumn) setSort(selectedColumn, 'desc');
  }, [selectedColumn, setSort]);

  // Toolbar button handler
  const openDialog = useCallback((d: ToolbarDialog) => {
    setActiveDialog((prev) => (prev === d ? 'none' : d));
  }, []);

  const closeDialog = useCallback(() => setActiveDialog('none'), []);

  // Handle compute variable submission
  const handleComputeVariable = useCallback(
    (name: string, label: string, expression: string) => {
      const values = evaluateExpression(expression, allColumns, dataset.rowCount);
      const cv: ComputedVariable = {
        id: `computed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        label: label || name,
        expression,
        values,
        sourceDatasetId: dataset.id,
        createdAt: Date.now(),
        type: 'numeric',
        decimals: inferDecimals(values.filter((v) => !isNaN(v))),
        measure: 'scale',
        width: 10,
      };
      addComputedVariable(dataset.id, cv);
      closeDialog();
    },
    [allColumns, dataset.rowCount, dataset.id, addComputedVariable, closeDialog],
  );

  // Handle select cases
  const handleSelectCases = useCallback(
    (filter: CaseFilter | null) => {
      setCaseFilter(filter);
      closeDialog();
    },
    [setCaseFilter, closeDialog],
  );

  // Handle generic computed result (recode, rank, aggregate)
  const handleAddComputedResult = useCallback(
    (name: string, label: string, expression: string, values: number[], measure: 'scale' | 'ordinal' | 'nominal' = 'scale') => {
      const cv: ComputedVariable = {
        id: `computed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        label: label || name,
        expression,
        values,
        sourceDatasetId: dataset.id,
        createdAt: Date.now(),
        type: 'numeric',
        decimals: inferDecimals(values.filter((v) => !isNaN(v))),
        measure,
        width: 10,
      };
      addComputedVariable(dataset.id, cv);
      closeDialog();
    },
    [dataset.id, addComputedVariable, closeDialog],
  );

  return (
    <div className="data-editor">
      {/* ── Toolbar ── */}
      <DataEditorToolbar
        selectedColumn={selectedColumn}
        onSortAsc={handleSortAsc}
        onSortDesc={handleSortDesc}
        onClearSort={clearSort}
        onOpenFind={() => openDialog('find')}
        onGotoCase={() => openDialog('goto-case')}
        onGotoVariable={() => openDialog('goto-variable')}
        onComputeVariable={() => openDialog('compute')}
        onSelectCases={() => openDialog('select-cases')}
        onRecode={() => openDialog('recode')}
        onRank={() => openDialog('rank')}
        onAggregate={() => openDialog('aggregate')}
        onImportData={onImportData}
        onToggleValueLabels={toggleValueLabels}
        onToggleGridlines={toggleGridlines}
        showValueLabels={showValueLabels}
        showGridlines={showGridlines}
        sortActive={sortColumnId !== null}
        filterActive={filterActive}
        computedCount={datasetComputed.length}
      />

      {/* ── Active Dialog ── */}
      {activeDialog !== 'none' && (
        <div className="de-dialog-bar">
          {activeDialog === 'find' && (
            <FindBar
              columns={allColumns}
              selectedColumn={selectedColumn}
              onClose={closeDialog}
            />
          )}
          {activeDialog === 'goto-case' && (
            <GoToCaseBar
              totalCases={filteredIndices.length}
              onClose={closeDialog}
            />
          )}
          {activeDialog === 'goto-variable' && (
            <GoToVariableBar
              columns={allColumns}
              onClose={closeDialog}
            />
          )}
          {activeDialog === 'compute' && (
            <ComputeVariableDialog
              columns={allColumns}
              onCompute={handleComputeVariable}
              onClose={closeDialog}
            />
          )}
          {activeDialog === 'select-cases' && (
            <SelectCasesDialog
              columns={allColumns}
              currentFilter={caseFilter}
              onApply={handleSelectCases}
              onClose={closeDialog}
            />
          )}
          {activeDialog === 'recode' && (
            <RecodeDialog
              columns={allColumns}
              rowCount={dataset.rowCount}
              onApply={handleAddComputedResult}
              onClose={closeDialog}
            />
          )}
          {activeDialog === 'rank' && (
            <RankCasesDialog
              columns={allColumns}
              rowCount={dataset.rowCount}
              onApply={handleAddComputedResult}
              onClose={closeDialog}
            />
          )}
          {activeDialog === 'aggregate' && (
            <AggregateDialog
              columns={allColumns}
              rowCount={dataset.rowCount}
              onApply={handleAddComputedResult}
              onClose={closeDialog}
            />
          )}
        </div>
      )}

      {/* ── Tab Content ── */}
      <div className={`data-editor__body ${showGridlines ? '' : 'data-editor__body--no-grid'}`}>
        {activeTab === 'data' ? (
          <DataViewGrid
            dataset={dataset}
            columns={allColumns}
            indices={filteredIndices}
            maxRows={maxRows}
            selectedColumn={selectedColumn}
            onSelectColumn={setSelectedColumn}
            sortColumnId={sortColumnId}
            sortDirection={sortDirection}
            showGridlines={showGridlines}
          />
        ) : (
          <VariableViewGrid
            columns={allColumns}
            computedVars={datasetComputed}
            datasetId={dataset.id}
            onRemoveComputed={(id) => removeComputedVariable(dataset.id, id)}
          />
        )}
      </div>

      {/* ── Bottom Tab Bar (SPSS-style) ── */}
      <div className="data-editor__tabs">
        <button
          className={`data-editor__tab ${activeTab === 'data' ? 'data-editor__tab--active' : ''}`}
          onClick={() => setActiveTab('data')}
        >
          Data View
        </button>
        <button
          className={`data-editor__tab ${activeTab === 'variable' ? 'data-editor__tab--active' : ''}`}
          onClick={() => setActiveTab('variable')}
        >
          Variable View
        </button>
        <div className="data-editor__tab-info">
          {filterActive
            ? `${filteredIndices.length} of ${dataset.rowCount} cases`
            : `${dataset.rowCount} cases`}
          , {allColumns.length} variables
          {datasetComputed.length > 0 && ` (${datasetComputed.length} computed)`}
          {dataset.symbol && ` \u2014 ${dataset.symbol}`}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// TOOLBAR COMPONENT
// ═══════════════════════════════════════════════════════════

interface ToolbarProps {
  selectedColumn: string | null;
  onSortAsc: () => void;
  onSortDesc: () => void;
  onClearSort: () => void;
  onOpenFind: () => void;
  onGotoCase: () => void;
  onGotoVariable: () => void;
  onComputeVariable: () => void;
  onSelectCases: () => void;
  onRecode: () => void;
  onRank: () => void;
  onAggregate: () => void;
  onImportData?: () => void;
  onToggleValueLabels: () => void;
  onToggleGridlines: () => void;
  showValueLabels: boolean;
  showGridlines: boolean;
  sortActive: boolean;
  filterActive: boolean;
  computedCount: number;
}

const DataEditorToolbar: FC<ToolbarProps> = ({
  selectedColumn, onSortAsc, onSortDesc, onClearSort,
  onOpenFind, onGotoCase, onGotoVariable,
  onComputeVariable, onSelectCases, onRecode, onRank, onAggregate, onImportData,
  onToggleValueLabels, onToggleGridlines,
  showValueLabels, showGridlines,
  sortActive, filterActive, computedCount,
}) => (
  <div className="de-toolbar">
    {/* Sort Group */}
    <div className="de-toolbar__group">
      <button
        className="de-toolbar__btn"
        onClick={onSortAsc}
        disabled={!selectedColumn}
        title="Sort Ascending (select a column first)"
      >
        <span className="de-toolbar__icon">A&#8595;Z</span>
      </button>
      <button
        className="de-toolbar__btn"
        onClick={onSortDesc}
        disabled={!selectedColumn}
        title="Sort Descending (select a column first)"
      >
        <span className="de-toolbar__icon">Z&#8595;A</span>
      </button>
      {sortActive && (
        <button className="de-toolbar__btn de-toolbar__btn--active" onClick={onClearSort} title="Clear Sort">
          <span className="de-toolbar__icon">{'\u2717'}</span>
        </button>
      )}
    </div>

    <div className="de-toolbar__sep" />

    {/* Navigation Group */}
    <div className="de-toolbar__group">
      <button className="de-toolbar__btn" onClick={onOpenFind} title="Find (Ctrl+F)">
        <span className="de-toolbar__icon">{'\ud83d\udd0d'}</span>
        <span className="de-toolbar__label">Find</span>
      </button>
      <button className="de-toolbar__btn" onClick={onGotoCase} title="Go to Case">
        <span className="de-toolbar__icon">{'\u2193'}</span>
        <span className="de-toolbar__label">Case</span>
      </button>
      <button className="de-toolbar__btn" onClick={onGotoVariable} title="Go to Variable">
        <span className="de-toolbar__icon">{'\u2192'}</span>
        <span className="de-toolbar__label">Var</span>
      </button>
    </div>

    <div className="de-toolbar__sep" />

    {/* Transform Group */}
    <div className="de-toolbar__group">
      <button className="de-toolbar__btn" onClick={onComputeVariable} title="Compute Variable...">
        <span className="de-toolbar__icon">fx</span>
        <span className="de-toolbar__label">Compute</span>
        {computedCount > 0 && <span className="de-toolbar__badge">{computedCount}</span>}
      </button>
      <button className="de-toolbar__btn" onClick={onRecode} title="Recode into Different Variables (Bins, Quintiles)">
        <span className="de-toolbar__icon">{"\u2942"}</span>
        <span className="de-toolbar__label">Recode</span>
      </button>
      <button className="de-toolbar__btn" onClick={onRank} title="Rank Cases (Percentiles, Ntiles)">
        <span className="de-toolbar__icon">{"\u2116"}</span>
        <span className="de-toolbar__label">Rank</span>
      </button>
      <button className="de-toolbar__btn" onClick={onAggregate} title="Aggregate Data (Group-by Summaries)">
        <span className="de-toolbar__icon">{"\u03A3"}</span>
        <span className="de-toolbar__label">Aggregate</span>
      </button>
      <button
        className={`de-toolbar__btn ${filterActive ? 'de-toolbar__btn--active' : ''}`}
        onClick={onSelectCases}
        title="Select Cases..."
      >
        <span className="de-toolbar__icon">{'\u29bf'}</span>
        <span className="de-toolbar__label">Filter</span>
      </button>
    </div>

    <div className="de-toolbar__sep" />

    {/* Data Group */}
    {onImportData && (
      <>
        <div className="de-toolbar__group">
          <button className="de-toolbar__btn" onClick={onImportData} title="Daten importieren (CSV, JSON, API)">
            <span className="de-toolbar__icon">{'\u2b07'}</span>
            <span className="de-toolbar__label">Import</span>
          </button>
        </div>
        <div className="de-toolbar__sep" />
      </>
    )}

    {/* Display Group */}
    <div className="de-toolbar__group">
      <button
        className={`de-toolbar__btn ${showValueLabels ? 'de-toolbar__btn--active' : ''}`}
        onClick={onToggleValueLabels}
        title="Toggle Value Labels"
      >
        <span className="de-toolbar__icon">{'{}'}</span>
      </button>
      <button
        className={`de-toolbar__btn ${showGridlines ? '' : 'de-toolbar__btn--active'}`}
        onClick={onToggleGridlines}
        title="Toggle Gridlines"
      >
        <span className="de-toolbar__icon">{'\u2591'}</span>
      </button>
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════
// FIND BAR
// ═══════════════════════════════════════════════════════════

const FindBar: FC<{
  columns: AnalysisColumn[];
  selectedColumn: string | null;
  onClose: () => void;
}> = ({ columns, selectedColumn, onClose }) => {
  const [searchText, setSearchText] = useState('');
  const [searchCol, setSearchCol] = useState(selectedColumn ?? columns[0]?.id ?? '');
  const [matchMode, setMatchMode] = useState<'contains' | 'exact'>('contains');
  const [resultInfo, setResultInfo] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleSearch = useCallback(() => {
    if (!searchText.trim()) return;
    const col = columns.find((c) => c.id === searchCol);
    if (!col) return;

    const needle = searchText.toLowerCase();
    let count = 0;
    let firstRow = -1;
    for (let i = 0; i < col.values.length; i++) {
      const cellText = fmtVal(col.values[i]).toLowerCase();
      const matches = matchMode === 'exact' ? cellText === needle : cellText.includes(needle);
      if (matches) {
        count++;
        if (firstRow < 0) firstRow = i + 1;
      }
    }
    setResultInfo(count > 0 ? `${count} match${count > 1 ? 'es' : ''}, first at row ${firstRow}` : 'No matches');
  }, [searchText, searchCol, matchMode, columns]);

  return (
    <div className="de-dialog de-dialog--find">
      <div className="de-dialog__title">Find</div>
      <div className="de-dialog__row">
        <input
          ref={inputRef}
          className="de-dialog__input"
          placeholder="Search value..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <select
          className="de-dialog__select"
          value={searchCol}
          onChange={(e) => setSearchCol(e.target.value)}
        >
          {columns.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
        <select
          className="de-dialog__select de-dialog__select--narrow"
          value={matchMode}
          onChange={(e) => setMatchMode(e.target.value as 'contains' | 'exact')}
        >
          <option value="contains">Contains</option>
          <option value="exact">Exact</option>
        </select>
        <button className="de-dialog__btn" onClick={handleSearch}>Search</button>
      </div>
      {resultInfo && <div className="de-dialog__info">{resultInfo}</div>}
      <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// GO TO CASE BAR
// ═══════════════════════════════════════════════════════════

const GoToCaseBar: FC<{ totalCases: number; onClose: () => void }> = ({ totalCases, onClose }) => {
  const [caseNum, setCaseNum] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { setGoToCase } = useDataEditorStore();

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleGo = useCallback(() => {
    const n = parseInt(caseNum, 10);
    if (n >= 1 && n <= totalCases) {
      setGoToCase(n);
    }
  }, [caseNum, totalCases, setGoToCase]);

  return (
    <div className="de-dialog de-dialog--goto">
      <div className="de-dialog__title">Go to Case</div>
      <div className="de-dialog__row">
        <input
          ref={inputRef}
          className="de-dialog__input de-dialog__input--narrow"
          placeholder={`1 - ${totalCases}`}
          value={caseNum}
          onChange={(e) => setCaseNum(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleGo()}
          type="number"
          min={1}
          max={totalCases}
        />
        <button className="de-dialog__btn" onClick={handleGo}>Go</button>
        <span className="de-dialog__info">{totalCases} cases</span>
      </div>
      <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// GO TO VARIABLE BAR
// ═══════════════════════════════════════════════════════════

const GoToVariableBar: FC<{ columns: AnalysisColumn[]; onClose: () => void }> = ({ columns, onClose }) => {
  const [varName, setVarName] = useState('');
  const { setGoToVariable } = useDataEditorStore();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleGo = useCallback(() => {
    if (varName.trim()) setGoToVariable(varName.trim());
  }, [varName, setGoToVariable]);

  const filtered = useMemo(
    () => columns.filter((c) => c.label.toLowerCase().includes(varName.toLowerCase())),
    [columns, varName],
  );

  return (
    <div className="de-dialog de-dialog--goto-var">
      <div className="de-dialog__title">Go to Variable</div>
      <div className="de-dialog__row">
        <input
          ref={inputRef}
          className="de-dialog__input"
          placeholder="Variable name..."
          value={varName}
          onChange={(e) => setVarName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleGo()}
          list="de-var-list"
        />
        <datalist id="de-var-list">
          {filtered.slice(0, 20).map((c) => (
            <option key={c.id} value={c.label} />
          ))}
        </datalist>
        <button className="de-dialog__btn" onClick={handleGo}>Go</button>
        <span className="de-dialog__info">{columns.length} variables</span>
      </div>
      <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// COMPUTE VARIABLE DIALOG
// ═══════════════════════════════════════════════════════════

const FORMULA_PRESETS = [
  { label: 'Simple Returns', template: 'RETURNS({var})', desc: '(x[t] - x[t-1]) / x[t-1]' },
  { label: 'Log Returns', template: 'LOGRETURNS({var})', desc: 'ln(x[t] / x[t-1])' },
  { label: 'Z-Score', template: 'ZSCORE({var})', desc: '(x - mean) / std' },
  { label: 'Natural Log', template: 'LN({var})', desc: 'ln(x)' },
  { label: 'Square Root', template: 'SQRT({var})', desc: '\u221ax' },
  { label: 'Absolute', template: 'ABS({var})', desc: '|x|' },
  { label: 'Lag 1', template: 'LAG({var}, 1)', desc: 'x[t-1]' },
  { label: 'Row Mean', template: 'MEAN({var1}, {var2})', desc: 'mean(x1, x2)' },
  { label: 'Ratio', template: '{var1} / {var2}', desc: 'x1 / x2' },
  { label: 'Difference', template: '{var1} - {var2}', desc: 'x1 - x2' },
];

const ComputeVariableDialog: FC<{
  columns: AnalysisColumn[];
  onCompute: (name: string, label: string, expression: string) => void;
  onClose: () => void;
}> = ({ columns, onCompute, onClose }) => {
  const [targetName, setTargetName] = useState('');
  const [targetLabel, setTargetLabel] = useState('');
  const [expression, setExpression] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nameRef.current?.focus(); }, []);

  const canCompute = targetName.trim().length > 0 && expression.trim().length > 0;

  const applyPreset = useCallback((idx: number) => {
    setSelectedPreset(idx);
    const p = FORMULA_PRESETS[idx];
    let tmpl = p.template;
    // Replace {var} with the first column name, {var1}/{var2} with first two
    if (columns.length > 0) {
      tmpl = tmpl.replace('{var}', columns[0].label);
      tmpl = tmpl.replace('{var1}', columns[0].label);
    }
    if (columns.length > 1) {
      tmpl = tmpl.replace('{var2}', columns[1].label);
    }
    setExpression(tmpl);
    if (!targetName) setTargetName(p.label.replace(/\s+/g, '_').toLowerCase());
  }, [columns, targetName]);

  const insertVariable = useCallback((name: string) => {
    setExpression((prev) => prev ? `${prev} ${name}` : name);
  }, []);

  return (
    <div className="de-dialog de-dialog--compute">
      <div className="de-dialog__header">
        <div className="de-dialog__title">Compute Variable</div>
        <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
      </div>

      <div className="de-compute__layout">
        {/* Left: Target + Expression */}
        <div className="de-compute__main">
          <div className="de-compute__target">
            <label className="de-compute__label">Target Variable:</label>
            <input
              ref={nameRef}
              className="de-dialog__input"
              placeholder="new_variable_name"
              value={targetName}
              onChange={(e) => setTargetName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
              maxLength={64}
            />
            <label className="de-compute__label">Label:</label>
            <input
              className="de-dialog__input"
              placeholder="Optional label..."
              value={targetLabel}
              onChange={(e) => setTargetLabel(e.target.value)}
            />
          </div>

          <label className="de-compute__label">Numeric Expression:</label>
          <textarea
            className="de-compute__expr"
            placeholder="e.g. RETURNS(Close) or Close / Open"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            rows={3}
          />

          <div className="de-compute__presets">
            <span className="de-compute__presets-label">Presets:</span>
            <div className="de-compute__preset-grid">
              {FORMULA_PRESETS.map((p, i) => (
                <button
                  key={i}
                  className={`de-compute__preset ${selectedPreset === i ? 'de-compute__preset--active' : ''}`}
                  onClick={() => applyPreset(i)}
                  title={p.desc}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="de-compute__actions">
            <button
              className="de-dialog__btn de-dialog__btn--primary"
              onClick={() => canCompute && onCompute(targetName, targetLabel, expression)}
              disabled={!canCompute}
            >
              Compute
            </button>
            <button className="de-dialog__btn" onClick={onClose}>Cancel</button>
          </div>
        </div>

        {/* Right: Variable List */}
        <div className="de-compute__varlist">
          <div className="de-compute__varlist-title">Variables</div>
          <div className="de-compute__varlist-items">
            {columns.map((col) => (
              <button
                key={col.id}
                className="de-compute__var-item"
                onClick={() => insertVariable(col.label)}
                title={`Insert "${col.label}" into expression`}
              >
                <span className="de-compute__var-icon">
                  {SCALE_ICON[col.scale?.scaleLevel ?? 'ratio'] ?? '\ud83d\udccf'}
                </span>
                {col.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// SELECT CASES DIALOG
// ═══════════════════════════════════════════════════════════

const OPERATORS: { value: CaseFilter['operator']; label: string }[] = [
  { value: 'gt',  label: '>' },
  { value: 'gte', label: '\u2265' },
  { value: 'lt',  label: '<' },
  { value: 'lte', label: '\u2264' },
  { value: 'eq',  label: '=' },
  { value: 'neq', label: '\u2260' },
  { value: 'between', label: 'Between' },
  { value: 'not-missing', label: 'Not Missing' },
];

const SelectCasesDialog: FC<{
  columns: AnalysisColumn[];
  currentFilter: CaseFilter | null;
  onApply: (filter: CaseFilter | null) => void;
  onClose: () => void;
}> = ({ columns, currentFilter, onApply, onClose }) => {
  const [colId, setColId] = useState(currentFilter?.columnId ?? columns[0]?.id ?? '');
  const [operator, setOperator] = useState<CaseFilter['operator']>(currentFilter?.operator ?? 'gt');
  const [value, setValue] = useState(String(currentFilter?.value ?? ''));
  const [value2, setValue2] = useState(String(currentFilter?.value2 ?? ''));

  const handleApply = useCallback(() => {
    const numVal = parseFloat(value);
    if (operator === 'not-missing') {
      onApply({ columnId: colId, operator, value: 0 });
    } else if (!isNaN(numVal)) {
      const filter: CaseFilter = { columnId: colId, operator, value: numVal };
      if (operator === 'between') {
        filter.value2 = parseFloat(value2) || numVal;
      }
      onApply(filter);
    }
  }, [colId, operator, value, value2, onApply]);

  return (
    <div className="de-dialog de-dialog--filter">
      <div className="de-dialog__header">
        <div className="de-dialog__title">Select Cases</div>
        <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
      </div>
      <div className="de-dialog__row">
        <select className="de-dialog__select" value={colId} onChange={(e) => setColId(e.target.value)}>
          {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select
          className="de-dialog__select de-dialog__select--narrow"
          value={operator}
          onChange={(e) => setOperator(e.target.value as CaseFilter['operator'])}
        >
          {OPERATORS.map((op) => (
            <option key={op.value} value={op.value}>{op.label}</option>
          ))}
        </select>
        {operator !== 'not-missing' && (
          <input
            className="de-dialog__input de-dialog__input--narrow"
            type="number"
            placeholder="Value"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
        {operator === 'between' && (
          <>
            <span className="de-dialog__info">and</span>
            <input
              className="de-dialog__input de-dialog__input--narrow"
              type="number"
              placeholder="Value 2"
              value={value2}
              onChange={(e) => setValue2(e.target.value)}
            />
          </>
        )}
      </div>
      <div className="de-dialog__row">
        <button className="de-dialog__btn de-dialog__btn--primary" onClick={handleApply}>
          Apply Filter
        </button>
        <button className="de-dialog__btn" onClick={() => onApply(null)}>
          Clear Filter
        </button>
        <button className="de-dialog__btn" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// RECODE DIALOG — Bins, Quintiles, Custom Cutpoints
// ═══════════════════════════════════════════════════════════

type RecodeMethod = 'equal-width' | 'equal-count' | 'custom' | 'visual-cutpoints';

const RECODE_PRESETS = [
  { label: 'Quintile (5)', method: 'equal-count' as RecodeMethod, bins: 5 },
  { label: 'Decile (10)', method: 'equal-count' as RecodeMethod, bins: 10 },
  { label: 'Tercile (3)', method: 'equal-count' as RecodeMethod, bins: 3 },
  { label: 'Quartile (4)', method: 'equal-count' as RecodeMethod, bins: 4 },
  { label: 'Equal Width (5)', method: 'equal-width' as RecodeMethod, bins: 5 },
  { label: 'Binary (Median split)', method: 'equal-count' as RecodeMethod, bins: 2 },
];

function computeRecode(
  values: number[],
  method: RecodeMethod,
  bins: number,
  customCuts: number[],
): { recoded: number[]; cutpoints: number[]; labels: string[] } {
  const valid = values.map((v, i) => ({ v, i })).filter((x) => !isNaN(x.v));
  const result = new Array(values.length).fill(NaN);
  let cutpoints: number[] = [];
  const labels: string[] = [];

  if (valid.length === 0) return { recoded: result, cutpoints, labels };

  const sorted = [...valid].sort((a, b) => a.v - b.v);

  if (method === 'equal-count') {
    // Quantile-based bins
    cutpoints = [];
    for (let i = 1; i < bins; i++) {
      const idx = Math.floor((i / bins) * sorted.length);
      cutpoints.push(sorted[Math.min(idx, sorted.length - 1)].v);
    }
    // De-duplicate cutpoints
    cutpoints = [...new Set(cutpoints)];
  } else if (method === 'equal-width') {
    const min = sorted[0].v;
    const max = sorted[sorted.length - 1].v;
    const step = (max - min) / bins;
    for (let i = 1; i < bins; i++) cutpoints.push(min + step * i);
  } else if (method === 'custom' || method === 'visual-cutpoints') {
    cutpoints = [...customCuts].sort((a, b) => a - b);
  }

  // Assign bin labels
  const effectiveBins = cutpoints.length + 1;
  for (let b = 0; b < effectiveBins; b++) {
    const lo = b === 0 ? '-∞' : cutpoints[b - 1].toFixed(2);
    const hi = b === cutpoints.length ? '+∞' : cutpoints[b].toFixed(2);
    labels.push(`${b + 1}: [${lo}, ${hi})`);
  }

  // Assign values to bins (1-indexed)
  for (const { v, i } of valid) {
    let bin = 1;
    for (const cp of cutpoints) {
      if (v >= cp) bin++;
      else break;
    }
    result[i] = Math.min(bin, effectiveBins);
  }

  return { recoded: result, cutpoints, labels };
}

const RecodeDialog: FC<{
  columns: AnalysisColumn[];
  rowCount: number;
  onApply: (name: string, label: string, expression: string, values: number[], measure: 'scale' | 'ordinal' | 'nominal') => void;
  onClose: () => void;
}> = ({ columns, rowCount, onApply, onClose }) => {
  const [sourceCol, setSourceCol] = useState(columns[0]?.id ?? '');
  const [targetName, setTargetName] = useState('');
  const [method, setMethod] = useState<RecodeMethod>('equal-count');
  const [bins, setBins] = useState(5);
  const [customCuts, setCustomCuts] = useState('');

  // Preview
  const source = columns.find((c) => c.id === sourceCol);
  const preview = useMemo(() => {
    if (!source) return null;
    const cuts = method === 'custom' ? customCuts.split(',').map(Number).filter((n) => !isNaN(n)) : [];
    return computeRecode(source.values, method, bins, cuts);
  }, [source, method, bins, customCuts]);

  const autoName = useMemo(() => {
    if (targetName) return targetName;
    const base = source?.label ?? 'var';
    const suffix = method === 'equal-count' ? `Q${bins}` : method === 'equal-width' ? `EW${bins}` : 'R';
    return `${base}_${suffix}`;
  }, [targetName, source, method, bins]);

  const handleApply = useCallback(() => {
    if (!source || !preview) return;
    const cuts = method === 'custom' ? customCuts.split(',').map(Number).filter((n) => !isNaN(n)) : [];
    const expr = method === 'custom'
      ? `RECODE(${source.label}, [${cuts.join(',')}])`
      : `RECODE(${source.label}, ${method}, ${bins})`;
    onApply(autoName, `Recode of ${source.label}`, expr, preview.recoded, 'ordinal');
  }, [source, preview, method, bins, customCuts, autoName, onApply]);

  return (
    <div className="de-dialog de-dialog--recode">
      <div className="de-dialog__header">
        <div className="de-dialog__title">Recode into Different Variable</div>
        <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
      </div>

      <div className="de-recode__layout">
        {/* Left: Config */}
        <div className="de-recode__config">
          <div className="de-recode__field">
            <label className="de-recode__label">Source Variable:</label>
            <select className="de-dialog__select" value={sourceCol} onChange={(e) => setSourceCol(e.target.value)}>
              {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>

          <div className="de-recode__field">
            <label className="de-recode__label">Target Name:</label>
            <input
              className="de-dialog__input"
              placeholder={autoName}
              value={targetName}
              onChange={(e) => setTargetName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
            />
          </div>

          <div className="de-recode__field">
            <label className="de-recode__label">Method:</label>
            <div className="de-recode__methods">
              {(['equal-count', 'equal-width', 'custom'] as RecodeMethod[]).map((m) => (
                <label key={m} className="de-recode__radio">
                  <input type="radio" name="recode-method" checked={method === m} onChange={() => setMethod(m)} />
                  {m === 'equal-count' ? 'Equal Count (Quantile)' : m === 'equal-width' ? 'Equal Width' : 'Custom Cutpoints'}
                </label>
              ))}
            </div>
          </div>

          {method !== 'custom' && (
            <div className="de-recode__field">
              <label className="de-recode__label">Number of Bins:</label>
              <input
                className="de-dialog__input de-dialog__input--narrow"
                type="number" min={2} max={100}
                value={bins}
                onChange={(e) => setBins(Math.max(2, parseInt(e.target.value, 10) || 5))}
              />
            </div>
          )}

          {method === 'custom' && (
            <div className="de-recode__field">
              <label className="de-recode__label">Cutpoints (comma-separated):</label>
              <input
                className="de-dialog__input"
                placeholder="e.g. 0, 25, 50, 75"
                value={customCuts}
                onChange={(e) => setCustomCuts(e.target.value)}
              />
            </div>
          )}

          <div className="de-recode__presets">
            <span className="de-recode__presets-label">Presets:</span>
            {RECODE_PRESETS.map((p) => (
              <button
                key={p.label}
                className="de-recode__preset"
                onClick={() => { setMethod(p.method); setBins(p.bins); }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="de-compute__actions">
            <button
              className="de-dialog__btn de-dialog__btn--primary"
              onClick={handleApply}
              disabled={!source}
            >Recode</button>
            <button className="de-dialog__btn" onClick={onClose}>Cancel</button>
          </div>
        </div>

        {/* Right: Preview */}
        <div className="de-recode__preview">
          <div className="de-recode__preview-title">Preview</div>
          {preview && (
            <>
              <div className="de-recode__cuts">
                <span className="de-recode__cuts-label">Cutpoints:</span>
                {preview.cutpoints.length > 0
                  ? preview.cutpoints.map((c, i) => <span key={i} className="de-recode__cut-val">{c.toFixed(4)}</span>)
                  : <span className="de-recode__cuts-none">—</span>}
              </div>
              <div className="de-recode__bin-table">
                <table className="de-recode__table">
                  <thead>
                    <tr><th>Bin</th><th>Range</th><th>Count</th><th>%</th></tr>
                  </thead>
                  <tbody>
                    {preview.labels.map((lbl, i) => {
                      const count = preview.recoded.filter((v) => v === i + 1).length;
                      const pct = rowCount > 0 ? ((count / rowCount) * 100).toFixed(1) : '0';
                      return (
                        <tr key={i}>
                          <td className="de-recode__bin-num">{i + 1}</td>
                          <td className="de-recode__bin-range">{lbl.split(': ')[1]}</td>
                          <td className="de-recode__bin-count">{count}</td>
                          <td className="de-recode__bin-pct">{pct}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// RANK CASES DIALOG — Percentile Ranks, Ntile Groups
// ═══════════════════════════════════════════════════════════

type RankType = 'rank' | 'fractional-rank' | 'percentile' | 'ntile' | 'savage' | 'proportion';

const RANK_TYPES: { value: RankType; label: string; desc: string }[] = [
  { value: 'rank', label: 'Rank', desc: 'Simple rank 1…N' },
  { value: 'fractional-rank', label: 'Fractional Rank', desc: 'Average rank for ties' },
  { value: 'percentile', label: 'Percentile', desc: 'Percentile rank 0…100' },
  { value: 'ntile', label: 'Ntile Groups', desc: 'Assign to N equal groups' },
  { value: 'proportion', label: 'Proportion Estimate', desc: '(rank - 0.5) / N' },
  { value: 'savage', label: 'Savage Score', desc: 'Exponential scores for survival analysis' },
];

type RankDirection = 'ascending' | 'descending';
type TiesMethod = 'mean' | 'low' | 'high' | 'sequential';

function computeRanks(
  values: number[],
  rankType: RankType,
  direction: RankDirection,
  nGroups: number,
  tiesMethod: TiesMethod,
): number[] {
  const result = new Array(values.length).fill(NaN);
  const valid = values.map((v, i) => ({ v, i })).filter((x) => !isNaN(x.v));
  if (valid.length === 0) return result;

  // Sort
  const sorted = [...valid].sort((a, b) => direction === 'ascending' ? a.v - b.v : b.v - a.v);

  // Assign base ranks with tie handling
  const ranks = new Array(sorted.length).fill(0);
  let r = 1;
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && sorted[j].v === sorted[i].v) j++;
    const tieCount = j - i;
    for (let k = i; k < j; k++) {
      switch (tiesMethod) {
        case 'mean': ranks[k] = i + 1 + (tieCount - 1) / 2; break;
        case 'low': ranks[k] = i + 1; break;
        case 'high': ranks[k] = j; break;
        case 'sequential': ranks[k] = r++; break;
      }
    }
    if (tiesMethod !== 'sequential') r = j + 1;
    i = j;
  }

  const n = valid.length;

  // Transform ranks based on type
  for (let k = 0; k < sorted.length; k++) {
    const origIdx = sorted[k].i;
    const rank = ranks[k];
    switch (rankType) {
      case 'rank': result[origIdx] = rank; break;
      case 'fractional-rank': result[origIdx] = rank; break;
      case 'percentile': result[origIdx] = ((rank - 0.5) / n) * 100; break;
      case 'ntile': result[origIdx] = Math.min(Math.ceil((rank / n) * nGroups), nGroups); break;
      case 'proportion': result[origIdx] = (rank - 0.5) / n; break;
      case 'savage': {
        // Savage scores: Sum(1/(n-j), j=0..rank-1)
        let score = 0;
        for (let s = 0; s < rank; s++) score += 1 / (n - s);
        result[origIdx] = score - 1;
        break;
      }
    }
  }

  return result;
}

const RankCasesDialog: FC<{
  columns: AnalysisColumn[];
  rowCount: number;
  onApply: (name: string, label: string, expression: string, values: number[], measure: 'scale' | 'ordinal' | 'nominal') => void;
  onClose: () => void;
}> = ({ columns, rowCount, onApply, onClose }) => {
  const [sourceCol, setSourceCol] = useState(columns[0]?.id ?? '');
  const [rankType, setRankType] = useState<RankType>('percentile');
  const [direction, setDirection] = useState<RankDirection>('ascending');
  const [nGroups, setNGroups] = useState(5);
  const [tiesMethod, setTiesMethod] = useState<TiesMethod>('mean');

  const source = columns.find((c) => c.id === sourceCol);

  const preview = useMemo(() => {
    if (!source) return null;
    return computeRanks(source.values, rankType, direction, nGroups, tiesMethod);
  }, [source, rankType, direction, nGroups, tiesMethod]);

  const autoName = useMemo(() => {
    const base = source?.label ?? 'var';
    const suffixMap: Record<RankType, string> = {
      'rank': 'Rank', 'fractional-rank': 'FRank', 'percentile': 'Pctl',
      'ntile': `N${nGroups}`, 'proportion': 'Prop', 'savage': 'Savage',
    };
    return `${base}_${suffixMap[rankType]}`;
  }, [source, rankType, nGroups]);

  const previewStats = useMemo(() => {
    if (!preview) return null;
    const valid = preview.filter((v) => !isNaN(v));
    if (valid.length === 0) return null;
    return {
      min: Math.min(...valid).toFixed(2),
      max: Math.max(...valid).toFixed(2),
      mean: (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2),
      n: valid.length,
    };
  }, [preview]);

  const handleApply = useCallback(() => {
    if (!source || !preview) return;
    const expr = rankType === 'ntile'
      ? `NTILE(${source.label}, ${nGroups})`
      : `RANK(${source.label}, ${rankType})`;
    const measure = rankType === 'ntile' ? 'ordinal' as const : 'scale' as const;
    onApply(autoName, `${RANK_TYPES.find((r) => r.value === rankType)?.label} of ${source.label}`, expr, preview, measure);
  }, [source, preview, rankType, nGroups, autoName, onApply]);

  return (
    <div className="de-dialog de-dialog--rank">
      <div className="de-dialog__header">
        <div className="de-dialog__title">Rank Cases</div>
        <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
      </div>

      <div className="de-rank__layout">
        <div className="de-rank__config">
          <div className="de-recode__field">
            <label className="de-recode__label">Variable:</label>
            <select className="de-dialog__select" value={sourceCol} onChange={(e) => setSourceCol(e.target.value)}>
              {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>

          <div className="de-recode__field">
            <label className="de-recode__label">Rank Type:</label>
            <div className="de-rank__types">
              {RANK_TYPES.map((rt) => (
                <label key={rt.value} className="de-recode__radio" title={rt.desc}>
                  <input type="radio" name="rank-type" checked={rankType === rt.value} onChange={() => setRankType(rt.value)} />
                  {rt.label}
                </label>
              ))}
            </div>
          </div>

          {rankType === 'ntile' && (
            <div className="de-recode__field">
              <label className="de-recode__label">Number of Groups:</label>
              <input
                className="de-dialog__input de-dialog__input--narrow"
                type="number" min={2} max={100}
                value={nGroups}
                onChange={(e) => setNGroups(Math.max(2, parseInt(e.target.value, 10) || 5))}
              />
            </div>
          )}

          <div className="de-recode__field">
            <label className="de-recode__label">Direction:</label>
            <select className="de-dialog__select de-dialog__select--narrow" value={direction} onChange={(e) => setDirection(e.target.value as RankDirection)}>
              <option value="ascending">Ascending (smallest = 1)</option>
              <option value="descending">Descending (largest = 1)</option>
            </select>
          </div>

          <div className="de-recode__field">
            <label className="de-recode__label">Ties:</label>
            <select className="de-dialog__select de-dialog__select--narrow" value={tiesMethod} onChange={(e) => setTiesMethod(e.target.value as TiesMethod)}>
              <option value="mean">Mean of tied ranks</option>
              <option value="low">Lowest rank</option>
              <option value="high">Highest rank</option>
              <option value="sequential">Sequential</option>
            </select>
          </div>

          <div className="de-compute__actions">
            <button className="de-dialog__btn de-dialog__btn--primary" onClick={handleApply} disabled={!source}>
              Create Ranks
            </button>
            <button className="de-dialog__btn" onClick={onClose}>Cancel</button>
          </div>
        </div>

        {/* Preview */}
        <div className="de-recode__preview">
          <div className="de-recode__preview-title">Preview: {autoName}</div>
          {previewStats && (
            <div className="de-rank__stats">
              <span>N = {previewStats.n}</span>
              <span>Min = {previewStats.min}</span>
              <span>Max = {previewStats.max}</span>
              <span>Mean = {previewStats.mean}</span>
            </div>
          )}
          {preview && rankType === 'ntile' && (
            <div className="de-recode__bin-table">
              <table className="de-recode__table">
                <thead>
                  <tr><th>Group</th><th>Count</th><th>%</th></tr>
                </thead>
                <tbody>
                  {Array.from({ length: nGroups }, (_, g) => {
                    const count = preview.filter((v) => v === g + 1).length;
                    const pct = rowCount > 0 ? ((count / rowCount) * 100).toFixed(1) : '0';
                    return (
                      <tr key={g}>
                        <td className="de-recode__bin-num">{g + 1}</td>
                        <td className="de-recode__bin-count">{count}</td>
                        <td className="de-recode__bin-pct">{pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {preview && rankType !== 'ntile' && (
            <div className="de-rank__sample">
              <div className="de-rank__sample-title">First 10 values:</div>
              <table className="de-recode__table">
                <thead><tr><th>#</th><th>Original</th><th>Rank</th></tr></thead>
                <tbody>
                  {Array.from({ length: Math.min(10, rowCount) }, (_, i) => (
                    <tr key={i}>
                      <td className="de-recode__bin-num">{i + 1}</td>
                      <td className="de-recode__bin-count">{fmtVal(source?.values[i] ?? NaN)}</td>
                      <td className="de-recode__bin-count">{fmtVal(preview[i])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// AGGREGATE DIALOG — Group-by Summaries
// ═══════════════════════════════════════════════════════════

type AggFunc = 'mean' | 'sum' | 'min' | 'max' | 'median' | 'std' | 'count' | 'first' | 'last';

const AGG_FUNCTIONS: { value: AggFunc; label: string; desc: string }[] = [
  { value: 'mean',   label: 'Mean',   desc: 'Arithmetic mean' },
  { value: 'sum',    label: 'Sum',    desc: 'Total sum' },
  { value: 'min',    label: 'Min',    desc: 'Minimum value' },
  { value: 'max',    label: 'Max',    desc: 'Maximum value' },
  { value: 'median', label: 'Median', desc: 'Middle value' },
  { value: 'std',    label: 'Std Dev', desc: 'Standard deviation' },
  { value: 'count',  label: 'Count',  desc: 'Number of non-missing' },
  { value: 'first',  label: 'First',  desc: 'First value in group' },
  { value: 'last',   label: 'Last',   desc: 'Last value in group' },
];

function computeAggregate(
  groupCol: number[],
  valueCol: number[],
  aggFunc: AggFunc,
): number[] {
  // Group rows by the group column value
  const groups = new Map<number, number[]>();
  for (let i = 0; i < groupCol.length; i++) {
    const g = groupCol[i];
    if (isNaN(g)) continue;
    const key = g;
    if (!groups.has(key)) groups.set(key, []);
    const vals = valueCol[i];
    if (!isNaN(vals)) groups.get(key)!.push(vals);
  }

  // Compute aggregate for each group
  const aggValues = new Map<number, number>();
  for (const [key, vals] of groups) {
    if (vals.length === 0) { aggValues.set(key, NaN); continue; }
    let result: number;
    switch (aggFunc) {
      case 'mean': result = vals.reduce((a, b) => a + b, 0) / vals.length; break;
      case 'sum': result = vals.reduce((a, b) => a + b, 0); break;
      case 'min': result = Math.min(...vals); break;
      case 'max': result = Math.max(...vals); break;
      case 'median': {
        const s = [...vals].sort((a, b) => a - b);
        const mid = Math.floor(s.length / 2);
        result = s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
        break;
      }
      case 'std': {
        const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
        result = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / (vals.length - 1 || 1));
        break;
      }
      case 'count': result = vals.length; break;
      case 'first': result = vals[0]; break;
      case 'last': result = vals[vals.length - 1]; break;
      default: result = NaN;
    }
    aggValues.set(key, result);
  }

  // Map back to original row length (broadcast group result to every row in that group)
  const output = new Array(groupCol.length).fill(NaN);
  for (let i = 0; i < groupCol.length; i++) {
    const g = groupCol[i];
    if (!isNaN(g) && aggValues.has(g)) {
      output[i] = aggValues.get(g)!;
    }
  }
  return output;
}

const AggregateDialog: FC<{
  columns: AnalysisColumn[];
  rowCount: number;
  onApply: (name: string, label: string, expression: string, values: number[], measure: 'scale' | 'ordinal' | 'nominal') => void;
  onClose: () => void;
}> = ({ columns, onApply, onClose }) => {
  const [groupCol, setGroupCol] = useState(columns[0]?.id ?? '');
  const [valueCol, setValueCol] = useState(columns[1]?.id ?? columns[0]?.id ?? '');
  const [aggFunc, setAggFunc] = useState<AggFunc>('mean');

  const groupSource = columns.find((c) => c.id === groupCol);
  const valueSource = columns.find((c) => c.id === valueCol);

  const preview = useMemo(() => {
    if (!groupSource || !valueSource) return null;
    return computeAggregate(groupSource.values, valueSource.values, aggFunc);
  }, [groupSource, valueSource, aggFunc]);

  const groupSummary = useMemo(() => {
    if (!groupSource || !preview) return null;
    const groups = new Map<number, { count: number; aggVal: number }>();
    for (let i = 0; i < groupSource.values.length; i++) {
      const g = groupSource.values[i];
      if (isNaN(g)) continue;
      if (!groups.has(g)) groups.set(g, { count: 0, aggVal: preview[i] });
      groups.get(g)!.count++;
    }
    return [...groups.entries()]
      .sort((a, b) => a[0] - b[0])
      .slice(0, 20)
      .map(([key, val]) => ({ group: key, count: val.count, value: val.aggVal }));
  }, [groupSource, preview]);

  const autoName = useMemo(() => {
    const g = groupSource?.label ?? 'grp';
    const v = valueSource?.label ?? 'val';
    return `${v}_${aggFunc}_by_${g}`;
  }, [groupSource, valueSource, aggFunc]);

  const handleApply = useCallback(() => {
    if (!groupSource || !valueSource || !preview) return;
    const expr = `AGG(${valueSource.label}, BY=${groupSource.label}, FN=${aggFunc.toUpperCase()})`;
    onApply(autoName, `${aggFunc}(${valueSource.label}) by ${groupSource.label}`, expr, preview, 'scale');
  }, [groupSource, valueSource, preview, aggFunc, autoName, onApply]);

  return (
    <div className="de-dialog de-dialog--aggregate">
      <div className="de-dialog__header">
        <div className="de-dialog__title">Aggregate Data</div>
        <button className="de-dialog__close" onClick={onClose}>{'\u2715'}</button>
      </div>

      <div className="de-agg__layout">
        <div className="de-agg__config">
          <div className="de-recode__field">
            <label className="de-recode__label">Group By (Break Variable):</label>
            <select className="de-dialog__select" value={groupCol} onChange={(e) => setGroupCol(e.target.value)}>
              {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            {groupSource && (
              <span className="de-agg__info">
                {new Set(groupSource.values.filter((v) => !isNaN(v))).size} unique groups
              </span>
            )}
          </div>

          <div className="de-recode__field">
            <label className="de-recode__label">Aggregate Variable:</label>
            <select className="de-dialog__select" value={valueCol} onChange={(e) => setValueCol(e.target.value)}>
              {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>

          <div className="de-recode__field">
            <label className="de-recode__label">Function:</label>
            <div className="de-agg__functions">
              {AGG_FUNCTIONS.map((af) => (
                <button
                  key={af.value}
                  className={`de-agg__func-btn ${aggFunc === af.value ? 'de-agg__func-btn--active' : ''}`}
                  onClick={() => setAggFunc(af.value)}
                  title={af.desc}
                >
                  {af.label}
                </button>
              ))}
            </div>
          </div>

          <div className="de-compute__actions">
            <button
              className="de-dialog__btn de-dialog__btn--primary"
              onClick={handleApply}
              disabled={!groupSource || !valueSource}
            >
              Aggregate
            </button>
            <button className="de-dialog__btn" onClick={onClose}>Cancel</button>
          </div>
        </div>

        {/* Preview */}
        <div className="de-recode__preview">
          <div className="de-recode__preview-title">Group Summary: {autoName}</div>
          {groupSummary && groupSummary.length > 0 && (
            <div className="de-recode__bin-table">
              <table className="de-recode__table">
                <thead>
                  <tr>
                    <th>{groupSource?.label ?? 'Group'}</th>
                    <th>N</th>
                    <th>{aggFunc}({valueSource?.label})</th>
                  </tr>
                </thead>
                <tbody>
                  {groupSummary.map((row) => (
                    <tr key={row.group}>
                      <td className="de-recode__bin-num">{fmtVal(row.group)}</td>
                      <td className="de-recode__bin-count">{row.count}</td>
                      <td className="de-recode__bin-count">{fmtVal(row.value)}</td>
                    </tr>
                  ))}
                  {groupSummary.length >= 20 && (
                    <tr><td colSpan={3} className="de-recode__bin-pct">… showing first 20 groups</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// DATA VIEW GRID
// ═══════════════════════════════════════════════════════════

const DataViewGrid: FC<{
  dataset: AnalysisDataSet;
  columns: AnalysisColumn[];
  indices: number[];
  maxRows: number;
  selectedColumn: string | null;
  onSelectColumn: (id: string | null) => void;
  sortColumnId: string | null;
  sortDirection: SortDirection;
  showGridlines: boolean;
}> = ({ dataset, columns, indices, maxRows, selectedColumn, onSelectColumn, sortColumnId, sortDirection, showGridlines }) => {
  const { dates } = dataset;
  const displayCount = Math.min(indices.length, maxRows);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { goToCaseNumber, goToVariableName, setGoToCase, setGoToVariable } = useDataEditorStore();

  // Rows using sorted/filtered indices
  const rows = useMemo(() => {
    const result: Array<{ idx: number; origIdx: number; date: string; values: number[] }> = [];
    for (let i = 0; i < displayCount; i++) {
      const origIdx = indices[i];
      result.push({
        idx: i + 1,
        origIdx,
        date: dates?.[origIdx] ?? '',
        values: columns.map((c) => c.values[origIdx] ?? NaN),
      });
    }
    return result;
  }, [columns, dates, displayCount, indices]);

  // Handle go-to-case
  useEffect(() => {
    if (goToCaseNumber !== null && scrollRef.current) {
      const rowHeight = 25; // approx row height
      scrollRef.current.scrollTop = (goToCaseNumber - 1) * rowHeight;
      setGoToCase(null);
    }
  }, [goToCaseNumber, setGoToCase]);

  // Handle go-to-variable
  useEffect(() => {
    if (goToVariableName && scrollRef.current) {
      const colIdx = columns.findIndex(
        (c) => c.label.toLowerCase() === goToVariableName.toLowerCase(),
      );
      if (colIdx >= 0) {
        const colWidth = 100; // approx
        scrollRef.current.scrollLeft = colIdx * colWidth;
      }
      setGoToVariable(null);
    }
  }, [goToVariableName, columns, setGoToVariable]);

  if (columns.length === 0) {
    return <div className="data-editor__empty">No variables in this dataset.</div>;
  }

  return (
    <div className="data-editor__scroll" ref={scrollRef}>
      <table className={`data-editor__table ${showGridlines ? '' : 'data-editor__table--no-grid'}`}>
        <thead>
          <tr>
            <th className="data-editor__row-num">#</th>
            {dates && dates.length > 0 && <th className="data-editor__date-col">Date</th>}
            {columns.map((col) => (
              <th
                key={col.id}
                className={`data-editor__col-header ${selectedColumn === col.id ? 'data-editor__col-header--selected' : ''} ${col.source === 'computed' ? 'data-editor__col-header--computed' : ''}`}
                onClick={() => onSelectColumn(selectedColumn === col.id ? null : col.id)}
                title={`${col.label} (${col.scale?.scaleLevel ?? 'unknown'})${sortColumnId === col.id ? ` \u2014 Sorted ${sortDirection}` : ''}`}
              >
                <span className="data-editor__col-name">{col.label}</span>
                {sortColumnId === col.id && (
                  <span className="data-editor__sort-indicator">
                    {sortDirection === 'asc' ? '\u25b2' : '\u25bc'}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.idx}>
              <td className="data-editor__row-num">{row.idx}</td>
              {dates && dates.length > 0 && (
                <td className="data-editor__date-col">{row.date}</td>
              )}
              {row.values.map((v, ci) => (
                <td
                  key={columns[ci].id}
                  className={selectedColumn === columns[ci].id ? 'data-editor__cell--selected' : ''}
                >
                  {fmtVal(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {indices.length > maxRows && (
        <div className="data-editor__truncated">
          Showing {maxRows} of {indices.length} cases. Increase limit or export for full data.
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════
// VARIABLE VIEW GRID — SPSS-style with inline editing
// ═══════════════════════════════════════════════════════════

// ── SPSS Measure / Role / Type dropdowns ─────────────────

const MEASURE_OPTIONS: { value: MeasureLevel; label: string; icon: string }[] = [
  { value: 'scale',   label: 'Scale',   icon: '\ud83d\udccf' },
  { value: 'ordinal', label: 'Ordinal', icon: '\ud83d\udcc9' },
  { value: 'nominal', label: 'Nominal', icon: '\ud83c\udff7\ufe0f' },
];

const ROLE_OPTIONS: { value: VariableRole; label: string }[] = [
  { value: 'input',     label: 'Input' },
  { value: 'target',    label: 'Target' },
  { value: 'both',      label: 'Both' },
  { value: 'none',      label: 'None' },
  { value: 'partition', label: 'Partition' },
  { value: 'split',     label: 'Split' },
];

const TYPE_OPTIONS: { value: VariableType; label: string }[] = [
  { value: 'numeric',    label: 'Numeric' },
  { value: 'comma',      label: 'Comma' },
  { value: 'dot',        label: 'Dot' },
  { value: 'scientific', label: 'Scientific' },
  { value: 'date',       label: 'Date' },
  { value: 'dollar',     label: 'Dollar' },
  { value: 'currency',   label: 'Currency' },
  { value: 'string',     label: 'String' },
];

const ALIGNMENT_OPTIONS: { value: VariableAlignment; label: string; icon: string }[] = [
  { value: 'left',   label: 'Left',   icon: '\u2590' },
  { value: 'center', label: 'Center', icon: '\u2550' },
  { value: 'right',  label: 'Right',  icon: '\u258C' },
];

/** Derive default metadata from auto-detected column properties */
function defaultMeta(col: AnalysisColumn): VariableMeta {
  const valid = col.values.filter((v) => !isNaN(v));
  const sl = col.scale?.scaleLevel ?? 'ratio';
  let measure: MeasureLevel = 'scale';
  if (sl === 'nominal') measure = 'nominal';
  else if (sl === 'ordinal') measure = 'ordinal';
  return {
    label: col.id,
    measure,
    role: 'input',
    type: 'numeric',
    width: inferWidth(valid, inferDecimals(valid)),
    decimals: inferDecimals(valid),
    alignment: 'right',
    valueLabels: {},
    missingValues: { type: 'none' },
  };
}

/** Merge user overrides on top of auto defaults */
function effectiveMeta(col: AnalysisColumn, overrides: Partial<VariableMeta>): VariableMeta {
  return { ...defaultMeta(col), ...overrides };
}

/** Format missing value spec for display */
function fmtMissingSpec(spec: MissingValueSpec): string {
  if (spec.type === 'none') return 'None';
  if (spec.type === 'discrete' && spec.discreteValues) {
    return spec.discreteValues.map(String).join(', ');
  }
  if (spec.type === 'range') {
    return `${spec.rangeLow ?? '?'} — ${spec.rangeHigh ?? '?'}`;
  }
  if (spec.type === 'range-plus-discrete') {
    return `${spec.rangeLow ?? '?'} — ${spec.rangeHigh ?? '?'}, ${spec.discreteValues?.[0] ?? '?'}`;
  }
  return 'None';
}

/** Format value labels for display */
function fmtValueLabels(labels: ValueLabels): string {
  const entries = Object.entries(labels);
  if (entries.length === 0) return 'None';
  if (entries.length <= 3) return entries.map(([k, v]) => `${k}=${v}`).join(', ');
  return `${entries.length} labels`;
}

// ── Value Labels inline editor ───────────────────────────

const ValueLabelsEditor: FC<{
  labels: ValueLabels;
  onChange: (labels: ValueLabels) => void;
  onClose: () => void;
}> = ({ labels, onChange, onClose }) => {
  const [entries, setEntries] = useState<Array<{ key: string; val: string }>>(() => {
    const e = Object.entries(labels).map(([k, v]) => ({ key: k, val: v }));
    return e.length > 0 ? e : [{ key: '', val: '' }];
  });

  const updateEntry = (idx: number, field: 'key' | 'val', value: string) => {
    setEntries((prev) => prev.map((e, i) => i === idx ? { ...e, [field]: value } : e));
  };

  const addEntry = () => setEntries((prev) => [...prev, { key: '', val: '' }]);

  const removeEntry = (idx: number) => setEntries((prev) => prev.filter((_, i) => i !== idx));

  const handleApply = () => {
    const result: ValueLabels = {};
    for (const e of entries) {
      const k = parseFloat(e.key);
      if (!isNaN(k) && e.val.trim()) result[k] = e.val.trim();
    }
    onChange(result);
    onClose();
  };

  return (
    <div className="vv-popup vv-popup--labels">
      <div className="vv-popup__header">
        <span className="vv-popup__title">Value Labels</span>
        <button className="vv-popup__close" onClick={onClose}>{'\u2715'}</button>
      </div>
      <div className="vv-popup__body">
        <div className="vv-popup__header-row">
          <span className="vv-popup__col-header">Value</span>
          <span className="vv-popup__col-header">Label</span>
          <span className="vv-popup__col-header" style={{ width: '24px' }} />
        </div>
        {entries.map((e, i) => (
          <div key={i} className="vv-popup__row">
            <input
              className="vv-popup__input vv-popup__input--key"
              type="number"
              placeholder="0"
              value={e.key}
              onChange={(ev) => updateEntry(i, 'key', ev.target.value)}
            />
            <input
              className="vv-popup__input vv-popup__input--val"
              placeholder="Label text..."
              value={e.val}
              onChange={(ev) => updateEntry(i, 'val', ev.target.value)}
            />
            <button className="vv-popup__remove" onClick={() => removeEntry(i)} title="Remove">{'\u2715'}</button>
          </div>
        ))}
        <button className="vv-popup__add" onClick={addEntry}>+ Add Label</button>
      </div>
      <div className="vv-popup__footer">
        <button className="vv-popup__btn vv-popup__btn--primary" onClick={handleApply}>Apply</button>
        <button className="vv-popup__btn" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
};

// ── Missing Values inline editor ─────────────────────────

const MissingValuesEditor: FC<{
  spec: MissingValueSpec;
  onChange: (spec: MissingValueSpec) => void;
  onClose: () => void;
}> = ({ spec, onChange, onClose }) => {
  const [type, setType] = useState(spec.type);
  const [d1, setD1] = useState(spec.discreteValues?.[0]?.toString() ?? '');
  const [d2, setD2] = useState(spec.discreteValues?.[1]?.toString() ?? '');
  const [d3, setD3] = useState(spec.discreteValues?.[2]?.toString() ?? '');
  const [rLow, setRLow] = useState(spec.rangeLow?.toString() ?? '');
  const [rHigh, setRHigh] = useState(spec.rangeHigh?.toString() ?? '');

  const handleApply = () => {
    if (type === 'none') {
      onChange({ type: 'none' });
    } else if (type === 'discrete') {
      const vals = [d1, d2, d3].map(Number).filter((v) => !isNaN(v));
      onChange({ type: 'discrete', discreteValues: vals });
    } else if (type === 'range') {
      onChange({ type: 'range', rangeLow: parseFloat(rLow) || 0, rangeHigh: parseFloat(rHigh) || 0 });
    } else if (type === 'range-plus-discrete') {
      onChange({
        type: 'range-plus-discrete',
        rangeLow: parseFloat(rLow) || 0,
        rangeHigh: parseFloat(rHigh) || 0,
        discreteValues: [parseFloat(d1) || 0],
      });
    }
    onClose();
  };

  return (
    <div className="vv-popup vv-popup--missing">
      <div className="vv-popup__header">
        <span className="vv-popup__title">Missing Values</span>
        <button className="vv-popup__close" onClick={onClose}>{'\u2715'}</button>
      </div>
      <div className="vv-popup__body">
        <label className="vv-popup__radio">
          <input type="radio" name="mv-type" checked={type === 'none'} onChange={() => setType('none')} />
          No missing values
        </label>
        <label className="vv-popup__radio">
          <input type="radio" name="mv-type" checked={type === 'discrete'} onChange={() => setType('discrete')} />
          Discrete missing values (up to 3)
        </label>
        {type === 'discrete' && (
          <div className="vv-popup__discrete-row">
            <input className="vv-popup__input vv-popup__input--key" placeholder="Value 1" value={d1} onChange={(e) => setD1(e.target.value)} />
            <input className="vv-popup__input vv-popup__input--key" placeholder="Value 2" value={d2} onChange={(e) => setD2(e.target.value)} />
            <input className="vv-popup__input vv-popup__input--key" placeholder="Value 3" value={d3} onChange={(e) => setD3(e.target.value)} />
          </div>
        )}
        <label className="vv-popup__radio">
          <input type="radio" name="mv-type" checked={type === 'range'} onChange={() => setType('range')} />
          Range
        </label>
        {(type === 'range' || type === 'range-plus-discrete') && (
          <div className="vv-popup__range-row">
            <input className="vv-popup__input vv-popup__input--key" placeholder="Low" value={rLow} onChange={(e) => setRLow(e.target.value)} />
            <span className="vv-popup__sep">—</span>
            <input className="vv-popup__input vv-popup__input--key" placeholder="High" value={rHigh} onChange={(e) => setRHigh(e.target.value)} />
          </div>
        )}
        <label className="vv-popup__radio">
          <input type="radio" name="mv-type" checked={type === 'range-plus-discrete'} onChange={() => setType('range-plus-discrete')} />
          Range + 1 discrete
        </label>
        {type === 'range-plus-discrete' && (
          <div className="vv-popup__discrete-row">
            <input className="vv-popup__input vv-popup__input--key" placeholder="Discrete value" value={d1} onChange={(e) => setD1(e.target.value)} />
          </div>
        )}
      </div>
      <div className="vv-popup__footer">
        <button className="vv-popup__btn vv-popup__btn--primary" onClick={handleApply}>Apply</button>
        <button className="vv-popup__btn" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
};

// ── The Variable View Grid ───────────────────────────────

const VariableViewGrid: FC<{
  columns: AnalysisColumn[];
  computedVars: ComputedVariable[];
  datasetId: string;
  onRemoveComputed: (id: string) => void;
}> = ({ columns, computedVars, datasetId, onRemoveComputed }) => {
  const {
    setVariableMeta, setValueLabels, setMissingValues, resetVariableMeta,
  } = useDataEditorStore();
  const variableMetaStore = useDataEditorStore((s) => s.variableMeta);

  // Popup state
  const [editingLabels, setEditingLabels] = useState<string | null>(null);
  const [editingMissing, setEditingMissing] = useState<string | null>(null);
  // Inline editing state
  const [editingCell, setEditingCell] = useState<{ colId: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const editRef = useRef<HTMLInputElement>(null);

  useEffect(() => { editRef.current?.focus(); }, [editingCell]);

  // Build rows
  const varRows = useMemo(() => {
    return columns.map((col) => {
      const key = `${datasetId}::${col.id}`;
      const overrides: Partial<VariableMeta> = variableMetaStore[key] ?? {};
      const meta = effectiveMeta(col, overrides);
      const valid = col.values.filter((v) => !isNaN(v));
      const min = valid.length > 0 ? Math.min(...valid) : NaN;
      const max = valid.length > 0 ? Math.max(...valid) : NaN;
      const isComputed = col.source === 'computed';
      const computedVar = isComputed ? computedVars.find((cv) => cv.id === col.id) : null;
      const hasOverrides = Object.keys(overrides).length > 0;
      return { col, meta, valid: valid.length, missing: col.missingCount, min, max, isComputed, computedVar, hasOverrides };
    });
  }, [columns, computedVars, datasetId, variableMetaStore]);

  // Inline edit commit
  const commitEdit = useCallback((colId: string, field: string, value: string) => {
    const patch: Partial<VariableMeta> = {};
    if (field === 'label') patch.label = value;
    else if (field === 'width') patch.width = parseInt(value, 10) || 8;
    else if (field === 'decimals') patch.decimals = Math.max(0, Math.min(16, parseInt(value, 10) || 0));
    if (Object.keys(patch).length > 0) {
      setVariableMeta(datasetId, colId, patch);
    }
    setEditingCell(null);
  }, [datasetId, setVariableMeta]);

  // Editable cell component
  const EditableCell: FC<{ colId: string; field: string; value: string; className?: string }> =
    ({ colId, field, value, className }) => {
      const isEditing = editingCell?.colId === colId && editingCell?.field === field;
      if (isEditing) {
        return (
          <input
            ref={editRef}
            className="vv-inline-edit"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => commitEdit(colId, field, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitEdit(colId, field, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
          />
        );
      }
      return (
        <span
          className={`vv-editable ${className ?? ''}`}
          onDoubleClick={() => {
            setEditingCell({ colId, field });
            setEditValue(value);
          }}
          title="Double-click to edit"
        >
          {value || '\u2014'}
        </span>
      );
    };

  return (
    <div className="data-editor__scroll">
      <table className="data-editor__table data-editor__table--varview">
        <thead>
          <tr>
            <th className="data-editor__row-num">#</th>
            <th className="vv-th" title="Variable name">Name</th>
            <th className="vv-th" title="Data type format">Type</th>
            <th className="vv-th" title="Display width">Width</th>
            <th className="vv-th" title="Decimal places">Decimals</th>
            <th className="vv-th vv-th--wide" title="Variable description (double-click to edit)">Label</th>
            <th className="vv-th" title="Value labels (click \u2026 to edit)">Values</th>
            <th className="vv-th" title="Missing value definition (click \u2026 to edit)">Missing</th>
            <th className="vv-th" title="Column alignment">Align</th>
            <th className="vv-th" title="Measurement level">Measure</th>
            <th className="vv-th" title="Variable role in analysis">Role</th>
            <th className="vv-th vv-th--stats" title="Valid observations">N</th>
            <th className="vv-th vv-th--stats" title="Missing observations">Miss</th>
            <th className="vv-th vv-th--stats" title="Minimum value">Min</th>
            <th className="vv-th vv-th--stats" title="Maximum value">Max</th>
            <th className="vv-th" title="Data source">Source</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {varRows.map((vr, i) => {
            const mIcon = MEASURE_OPTIONS.find((m) => m.value === vr.meta.measure)?.icon ?? '\ud83d\udccf';
            return (
              <tr
                key={vr.col.id}
                className={`${vr.isComputed ? 'data-editor__row--computed' : ''} ${vr.hasOverrides ? 'vv-row--edited' : ''}`}
              >
                <td className="data-editor__row-num">{i + 1}</td>

                {/* Name */}
                <td className="data-editor__var-name">
                  {mIcon} {vr.col.label}
                </td>

                {/* Type */}
                <td>
                  <select
                    className="vv-select"
                    value={vr.meta.type}
                    onChange={(e) => setVariableMeta(datasetId, vr.col.id, { type: e.target.value as VariableType })}
                  >
                    {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </td>

                {/* Width */}
                <td>
                  <EditableCell colId={vr.col.id} field="width" value={String(vr.meta.width)} />
                </td>

                {/* Decimals */}
                <td>
                  <EditableCell colId={vr.col.id} field="decimals" value={String(vr.meta.decimals)} />
                </td>

                {/* Label */}
                <td>
                  <EditableCell colId={vr.col.id} field="label" value={vr.meta.label} className="vv-editable--label" />
                </td>

                {/* Value Labels */}
                <td className="vv-cell-btn-wrap">
                  <span className="vv-cell-preview" title={fmtValueLabels(vr.meta.valueLabels)}>
                    {fmtValueLabels(vr.meta.valueLabels)}
                  </span>
                  <button
                    className="vv-cell-btn"
                    onClick={() => setEditingLabels(editingLabels === vr.col.id ? null : vr.col.id)}
                    title="Edit value labels"
                  >{'\u2026'}</button>
                  {editingLabels === vr.col.id && (
                    <ValueLabelsEditor
                      labels={vr.meta.valueLabels}
                      onChange={(labels) => setValueLabels(datasetId, vr.col.id, labels)}
                      onClose={() => setEditingLabels(null)}
                    />
                  )}
                </td>

                {/* Missing Values */}
                <td className="vv-cell-btn-wrap">
                  <span className="vv-cell-preview" title={fmtMissingSpec(vr.meta.missingValues)}>
                    {fmtMissingSpec(vr.meta.missingValues)}
                  </span>
                  <button
                    className="vv-cell-btn"
                    onClick={() => setEditingMissing(editingMissing === vr.col.id ? null : vr.col.id)}
                    title="Edit missing values"
                  >{'\u2026'}</button>
                  {editingMissing === vr.col.id && (
                    <MissingValuesEditor
                      spec={vr.meta.missingValues}
                      onChange={(spec) => setMissingValues(datasetId, vr.col.id, spec)}
                      onClose={() => setEditingMissing(null)}
                    />
                  )}
                </td>

                {/* Alignment */}
                <td>
                  <select
                    className="vv-select vv-select--narrow"
                    value={vr.meta.alignment}
                    onChange={(e) => setVariableMeta(datasetId, vr.col.id, { alignment: e.target.value as VariableAlignment })}
                  >
                    {ALIGNMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.icon} {o.label}</option>)}
                  </select>
                </td>

                {/* Measure */}
                <td>
                  <select
                    className="vv-select vv-select--measure"
                    value={vr.meta.measure}
                    onChange={(e) => setVariableMeta(datasetId, vr.col.id, { measure: e.target.value as MeasureLevel })}
                  >
                    {MEASURE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.icon} {o.label}</option>)}
                  </select>
                </td>

                {/* Role */}
                <td>
                  <select
                    className="vv-select"
                    value={vr.meta.role}
                    onChange={(e) => setVariableMeta(datasetId, vr.col.id, { role: e.target.value as VariableRole })}
                  >
                    {ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </td>

                {/* Valid N */}
                <td className="vv-stat">{vr.valid}</td>

                {/* Missing */}
                <td className={`vv-stat ${vr.missing > 0 ? 'data-editor__missing' : ''}`}>{vr.missing}</td>

                {/* Min */}
                <td className="vv-stat">{fmtVal(vr.min)}</td>

                {/* Max */}
                <td className="vv-stat">{fmtVal(vr.max)}</td>

                {/* Source */}
                <td className="data-editor__source">
                  {vr.isComputed ? (
                    <span className="data-editor__computed-badge">computed</span>
                  ) : (
                    vr.col.source
                  )}
                </td>

                {/* Actions */}
                <td className="vv-actions">
                  {vr.hasOverrides && (
                    <button
                      className="vv-reset-btn"
                      onClick={() => resetVariableMeta(datasetId, vr.col.id)}
                      title="Reset to auto-detected defaults"
                    >{'\u21BA'}</button>
                  )}
                  {vr.isComputed && (
                    <button
                      className="data-editor__remove-btn"
                      onClick={() => onRemoveComputed(vr.col.id)}
                      title="Remove computed variable"
                    >{'\u2715'}</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
