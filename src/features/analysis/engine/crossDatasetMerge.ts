/* ============================================================
   CROSS-DATASET MERGE — Date-Alignment Merge Utility
   ============================================================
   When users select variables from different datasets, this
   utility aligns them by date to create a unified analysis
   dataset.

   Strategies:
     1. Date alignment (inner join on common dates)
     2. Date alignment with fill (union + fill missing)
        - forward-fill: last known value carried forward
        - interpolation: linear interpolation between knowns
        - mean-fill: fill gaps with column mean
     3. Row-count match (if same length, assume aligned)
     4. Truncation to shortest (fallback)
   ============================================================ */

import type { AnalysisColumn, AnalysisDataSet } from '../hooks/useAnalysisData';
import { detectScale } from '../engine/dataNormalization';
import { type VariableKey, parseVarKey } from '../variableKey';

/* ── Types ──────────────────────────────────────────────────── */

/** How to handle missing dates when merging datasets of different lengths */
export type FillStrategy = 'inner' | 'forward-fill' | 'interpolation' | 'mean-fill';

export const FILL_STRATEGY_LABELS: Record<FillStrategy, { label: string; description: string }> = {
  'inner':         { label: 'Inner Join',       description: 'Only dates present in ALL datasets (drops rows)' },
  'forward-fill':  { label: 'Forward Fill',     description: 'Fill gaps with last known value (LOCF)' },
  'interpolation': { label: 'Interpolation',    description: 'Linear interpolation between known values' },
  'mean-fill':     { label: 'Mean Fill',        description: 'Fill gaps with the column mean' },
};

export interface MergedAnalysisData {
  /** Merged columns, ready for analysis */
  columns: AnalysisColumn[];
  /** Number of rows after merge */
  rowCount: number;
  /** Merge strategy used */
  strategy: 'date-align' | 'date-align-fill' | 'row-match' | 'truncate' | 'single-dataset';
  /** Fill strategy applied (if date-align-fill) */
  fillStrategy?: FillStrategy;
  /** Informational messages about the merge */
  messages: string[];
  /** Source dataset names involved */
  sourceDatasets: string[];
  /** Common dates (if date-alignment was used) */
  dates?: string[];
}

/* ── Helpers ─────────────────────────────────────────────────── */

function normDate(d: string): string {
  if (!d) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
  const dt = new Date(d);
  if (!isNaN(dt.getTime())) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
  return d;
}

/* ── Fill functions ──────────────────────────────────────────── */

/** Forward-fill (LOCF): carry last known value forward */
function forwardFill(values: number[]): number[] {
  const result = [...values];
  let last = NaN;
  for (let i = 0; i < result.length; i++) {
    if (!isNaN(result[i])) {
      last = result[i];
    } else if (!isNaN(last)) {
      result[i] = last;
    }
  }
  // Backward fill for leading NaN
  let first = NaN;
  for (let i = 0; i < result.length; i++) {
    if (!isNaN(result[i])) { first = result[i]; break; }
  }
  if (!isNaN(first)) {
    for (let i = 0; i < result.length; i++) {
      if (isNaN(result[i])) result[i] = first;
      else break;
    }
  }
  return result;
}

/** Linear interpolation between known values */
function linearInterpolate(values: number[]): number[] {
  const result = [...values];
  // Find first and last valid
  let firstValid = -1, lastValid = -1;
  for (let i = 0; i < result.length; i++) {
    if (!isNaN(result[i])) { if (firstValid < 0) firstValid = i; lastValid = i; }
  }
  if (firstValid < 0) return result;
  // Fill leading with first valid
  for (let i = 0; i < firstValid; i++) result[i] = result[firstValid];
  // Fill trailing with last valid
  for (let i = lastValid + 1; i < result.length; i++) result[i] = result[lastValid];
  // Interpolate interior gaps
  let gapStart = -1;
  for (let i = firstValid; i <= lastValid; i++) {
    if (isNaN(result[i])) {
      if (gapStart < 0) gapStart = i;
    } else if (gapStart >= 0) {
      const before = result[gapStart - 1];
      const after = result[i];
      const gapLen = i - gapStart + 1;
      for (let j = gapStart; j < i; j++) {
        const t = (j - gapStart + 1) / gapLen;
        result[j] = before + t * (after - before);
      }
      gapStart = -1;
    }
  }
  return result;
}

/** Fill NaN with column mean */
function meanFill(values: number[]): number[] {
  const valid = values.filter((v) => !isNaN(v));
  if (valid.length === 0) return [...values];
  const mean = valid.reduce((s, v) => s + v, 0) / valid.length;
  return values.map((v) => isNaN(v) ? mean : v);
}

function applyFill(values: number[], strategy: FillStrategy): number[] {
  switch (strategy) {
    case 'forward-fill': return forwardFill(values);
    case 'interpolation': return linearInterpolate(values);
    case 'mean-fill': return meanFill(values);
    default: return values;
  }
}

/* ── Main merge function ─────────────────────────────────────── */

/**
 * Merges selected columns from multiple datasets into a single
 * analysis-ready column set, aligning by date when possible.
 * 
 * @param fillStrategy - How to handle datasets with different date ranges:
 *   - 'inner': Only keep dates present in ALL datasets (default)
 *   - 'forward-fill': Union of all dates, fill gaps with last known value
 *   - 'interpolation': Union of all dates, fill gaps with linear interpolation
 *   - 'mean-fill': Union of all dates, fill gaps with column mean
 */
export function mergeSelectedVariables(
  selectedKeys: Set<VariableKey>,
  datasets: AnalysisDataSet[],
  fillStrategy: FillStrategy = 'inner',
): MergedAnalysisData {
  const messages: string[] = [];

  // Group selected keys by dataset
  const byDataset = new Map<string, string[]>();
  for (const key of selectedKeys) {
    const { datasetId, columnId } = parseVarKey(key);
    if (!byDataset.has(datasetId)) byDataset.set(datasetId, []);
    byDataset.get(datasetId)!.push(columnId);
  }
  const sourceDatasets: string[] = [];

  // Resolve datasets
  const resolvedGroups: Array<{
    dataset: AnalysisDataSet;
    columnIds: string[];
  }> = [];

  for (const [dsId, colIds] of byDataset.entries()) {
    const ds = datasets.find((d) => d.id === dsId);
    if (!ds) {
      messages.push(`Dataset "${dsId}" not found — skipped.`);
      continue;
    }
    sourceDatasets.push(ds.name);
    resolvedGroups.push({ dataset: ds, columnIds: colIds });
  }

  if (resolvedGroups.length === 0) {
    return { columns: [], rowCount: 0, strategy: 'single-dataset', messages: ['No datasets found.'], sourceDatasets };
  }

  // ── Single dataset: no merge needed ──
  if (resolvedGroups.length === 1) {
    const { dataset, columnIds } = resolvedGroups[0];
    const columns = columnIds
      .map((cid) => dataset.columns.find((c) => c.id === cid))
      .filter((c): c is AnalysisColumn => !!c);
    messages.push(`Single dataset: ${dataset.name} (${dataset.rowCount} rows)`);
    return {
      columns,
      rowCount: dataset.rowCount,
      strategy: 'single-dataset',
      messages,
      sourceDatasets,
      dates: dataset.dates,
    };
  }

  // ── Multiple datasets: try date alignment ──
  const datedGroups = resolvedGroups.filter((g) => g.dataset.dates && g.dataset.dates.length > 0);
  const undatedGroups = resolvedGroups.filter((g) => !g.dataset.dates || g.dataset.dates.length === 0);
  const allHaveDates = undatedGroups.length === 0;
  const someHaveDates = datedGroups.length > 0;

  if (allHaveDates) {
    if (fillStrategy === 'inner') {
      return dateAlignMerge(resolvedGroups, messages, sourceDatasets);
    }
    return dateAlignFillMerge(resolvedGroups, messages, sourceDatasets, fillStrategy);
  }

  // ── Mixed: some time-series + some cross-sectional (no dates) ──
  if (someHaveDates) {
    return mixedMerge(datedGroups, undatedGroups, messages, sourceDatasets, fillStrategy);
  }

  // ── No dates at all: check if all have same row count ──
  const rowCounts = resolvedGroups.map((g) => g.dataset.rowCount);
  const allSameRowCount = rowCounts.every((r) => r === rowCounts[0]);

  if (allSameRowCount) {
    return rowMatchMerge(resolvedGroups, messages, sourceDatasets);
  }

  // ── Last resort: truncate to shortest ──
  return truncateMerge(resolvedGroups, messages, sourceDatasets);
}

/* ── Strategy 1: Date Alignment (inner join on dates) ───────── */

function dateAlignMerge(
  groups: Array<{ dataset: AnalysisDataSet; columnIds: string[] }>,
  messages: string[],
  sourceDatasets: string[],
): MergedAnalysisData {
  // Normalize all date columns
  const normalizedDates = groups.map((g) =>
    (g.dataset.dates ?? []).map(normDate),
  );

  // Find common dates (inner join)
  let commonDates: Set<string> = new Set(normalizedDates[0]);
  for (let i = 1; i < normalizedDates.length; i++) {
    const otherDates = new Set(normalizedDates[i]);
    const intersection = new Set<string>();
    for (const d of commonDates) {
      if (otherDates.has(d)) intersection.add(d);
    }
    commonDates = intersection;
  }

  // Sort dates chronologically
  const sortedDates = [...commonDates].sort();
  const mergedRowCount = sortedDates.length;

  if (mergedRowCount === 0) {
    messages.push('⚠ No common dates found across selected datasets. Cannot merge.');
    return { columns: [], rowCount: 0, strategy: 'date-align', messages, sourceDatasets };
  }

  // Build date→index maps for each dataset
  const dateIndexMaps = normalizedDates.map((dates) => {
    const map = new Map<string, number>();
    dates.forEach((d, i) => {
      if (!map.has(d)) map.set(d, i); // first occurrence
    });
    return map;
  });

  // Extract aligned columns
  const mergedColumns: AnalysisColumn[] = [];

  for (let gi = 0; gi < groups.length; gi++) {
    const { dataset, columnIds } = groups[gi];
    const dateMap = dateIndexMaps[gi];
    const dsShort = dataset.symbol ?? dataset.name.split(/\s*[—–-]\s*/)[0] ?? 'DS';

    for (const cid of columnIds) {
      const srcCol = dataset.columns.find((c) => c.id === cid);
      if (!srcCol) continue;

      // Remap values to common date order
      const alignedValues = sortedDates.map((date) => {
        const idx = dateMap.get(date);
        if (idx === undefined) return NaN;
        return srcCol.values[idx] ?? NaN;
      });

      const valid = alignedValues.filter((v) => !isNaN(v));
      const label = groups.length > 1 ? `${dsShort}:${srcCol.label}` : srcCol.label;

      mergedColumns.push({
        id: `${dataset.id}::${cid}`,
        label,
        values: alignedValues,
        validCount: valid.length,
        missingCount: alignedValues.length - valid.length,
        source: dataset.symbol ?? dataset.name,
        scale: srcCol.scale ?? detectScale(srcCol.label, alignedValues),
      });
    }
  }

  // Report
  const totalOriginalRows = groups.map((g) => g.dataset.rowCount);
  messages.push(
    `Date-aligned merge: ${mergedRowCount} common dates from ${groups.length} datasets.`,
  );
  groups.forEach((g, i) => {
    const dropped = totalOriginalRows[i] - mergedRowCount;
    if (dropped > 0) {
      messages.push(`  ${g.dataset.name}: ${totalOriginalRows[i]} → ${mergedRowCount} rows (${dropped} dropped)`);
    }
  });

  return {
    columns: mergedColumns,
    rowCount: mergedRowCount,
    strategy: 'date-align',
    messages,
    sourceDatasets,
    dates: sortedDates,
  };
}

/* ── Strategy 2: Date Alignment with Fill (union of dates) ── */

function dateAlignFillMerge(
  groups: Array<{ dataset: AnalysisDataSet; columnIds: string[] }>,
  messages: string[],
  sourceDatasets: string[],
  fillStrategy: FillStrategy,
): MergedAnalysisData {
  // Normalize all date columns
  const normalizedDates = groups.map((g) =>
    (g.dataset.dates ?? []).map(normDate),
  );

  // Union of all dates
  const allDatesSet = new Set<string>();
  for (const dates of normalizedDates) {
    for (const d of dates) allDatesSet.add(d);
  }
  const sortedDates = [...allDatesSet].sort();
  const mergedRowCount = sortedDates.length;

  if (mergedRowCount === 0) {
    messages.push('⚠ No dates found across selected datasets.');
    return { columns: [], rowCount: 0, strategy: 'date-align-fill', fillStrategy, messages, sourceDatasets };
  }

  // Build date→index maps for each dataset
  const dateIndexMaps = normalizedDates.map((dates) => {
    const map = new Map<string, number>();
    dates.forEach((d, i) => { if (!map.has(d)) map.set(d, i); });
    return map;
  });

  // Extract and fill columns
  const mergedColumns: AnalysisColumn[] = [];

  for (let gi = 0; gi < groups.length; gi++) {
    const { dataset, columnIds } = groups[gi];
    const dateMap = dateIndexMaps[gi];
    const dsShort = dataset.symbol ?? dataset.name.split(/\s*[—–-]\s*/)[0] ?? 'DS';

    for (const cid of columnIds) {
      const srcCol = dataset.columns.find((c) => c.id === cid);
      if (!srcCol) continue;

      // Map values to union date order (NaN where date not present in this dataset)
      const rawValues = sortedDates.map((date) => {
        const idx = dateMap.get(date);
        if (idx === undefined) return NaN;
        return srcCol.values[idx] ?? NaN;
      });

      // Apply fill strategy
      const filledValues = applyFill(rawValues, fillStrategy);
      const valid = filledValues.filter((v) => !isNaN(v));
      const label = groups.length > 1 ? `${dsShort}:${srcCol.label}` : srcCol.label;

      mergedColumns.push({
        id: `${dataset.id}::${cid}`,
        label,
        values: filledValues,
        validCount: valid.length,
        missingCount: filledValues.length - valid.length,
        source: dataset.symbol ?? dataset.name,
        scale: srcCol.scale ?? detectScale(srcCol.label, filledValues),
      });
    }
  }

  const stratLabel = FILL_STRATEGY_LABELS[fillStrategy].label;
  messages.push(
    `Date-aligned merge (${stratLabel}): ${mergedRowCount} dates from ${groups.length} datasets.`,
  );
  const innerCount = normalizedDates.reduce(
    (acc, dates) => { const s = new Set(dates); return new Set([...acc].filter(d => s.has(d))); },
    new Set(normalizedDates[0]),
  ).size;
  if (innerCount < mergedRowCount) {
    messages.push(`  Inner join would have ${innerCount} rows — fill added ${mergedRowCount - innerCount} rows.`);
  }

  return {
    columns: mergedColumns,
    rowCount: mergedRowCount,
    strategy: 'date-align-fill',
    fillStrategy,
    messages,
    sourceDatasets,
    dates: sortedDates,
  };
}

/* ── Strategy 3: Row-count match (assume aligned) ──────────── */

function rowMatchMerge(
  groups: Array<{ dataset: AnalysisDataSet; columnIds: string[] }>,
  messages: string[],
  sourceDatasets: string[],
): MergedAnalysisData {
  const mergedColumns: AnalysisColumn[] = [];
  const rowCount = groups[0].dataset.rowCount;

  for (const { dataset, columnIds } of groups) {
    const dsShort = dataset.symbol ?? dataset.name.split(/\s*[—–-]\s*/)[0] ?? 'DS';
    for (const cid of columnIds) {
      const srcCol = dataset.columns.find((c) => c.id === cid);
      if (!srcCol) continue;
      mergedColumns.push({
        id: `${dataset.id}::${cid}`,
        label: groups.length > 1 ? `${dsShort}:${srcCol.label}` : srcCol.label,
        values: [...srcCol.values],
        validCount: srcCol.validCount,
        missingCount: srcCol.missingCount,
        source: dataset.symbol ?? dataset.name,
        scale: srcCol.scale,
      });
    }
  }

  messages.push(`Row-count match: all datasets have ${rowCount} rows — assumed aligned.`);
  messages.push('⚠ No date columns available. Rows are matched by position.');

  return { columns: mergedColumns, rowCount, strategy: 'row-match', messages, sourceDatasets };
}

/* ── Strategy 3: Truncate to shortest ──────────────────────── */

function truncateMerge(
  groups: Array<{ dataset: AnalysisDataSet; columnIds: string[] }>,
  messages: string[],
  sourceDatasets: string[],
): MergedAnalysisData {
  const minRows = Math.min(...groups.map((g) => g.dataset.rowCount));
  const mergedColumns: AnalysisColumn[] = [];

  for (const { dataset, columnIds } of groups) {
    const dsShort = dataset.symbol ?? dataset.name.split(/\s*[—–-]\s*/)[0] ?? 'DS';
    for (const cid of columnIds) {
      const srcCol = dataset.columns.find((c) => c.id === cid);
      if (!srcCol) continue;
      const truncatedValues = srcCol.values.slice(0, minRows);
      const valid = truncatedValues.filter((v) => !isNaN(v));
      mergedColumns.push({
        id: `${dataset.id}::${cid}`,
        label: groups.length > 1 ? `${dsShort}:${srcCol.label}` : srcCol.label,
        values: truncatedValues,
        validCount: valid.length,
        missingCount: truncatedValues.length - valid.length,
        source: dataset.symbol ?? dataset.name,
        scale: srcCol.scale,
      });
    }
  }

  messages.push(`⚠ Truncate merge: datasets have different row counts. Truncated to ${minRows} rows.`);
  groups.forEach((g) => {
    if (g.dataset.rowCount > minRows) {
      messages.push(`  ${g.dataset.name}: ${g.dataset.rowCount} → ${minRows} rows (${g.dataset.rowCount - minRows} dropped)`);
    }
  });

  return { columns: mergedColumns, rowCount: minRows, strategy: 'truncate', messages, sourceDatasets };
}

/* ── Strategy 5: Mixed merge (time-series + cross-sectional) ── */

/**
 * Handles the case where some datasets have dates (time-series: prices, financials)
 * and others don't (cross-sectional: catalog metrics, sector aggregates).
 *
 * Approach:
 *  1. Merge the dated (time-series) datasets among themselves using the chosen
 *     fill strategy (inner / forward-fill / interpolation / mean-fill).
 *  2. Broadcast each cross-sectional column across all resulting rows as a
 *     constant — the value is the same for every time-step. If the cross-sectional
 *     dataset has more than one row, the first value is used as the representative.
 */
function mixedMerge(
  datedGroups: Array<{ dataset: AnalysisDataSet; columnIds: string[] }>,
  undatedGroups: Array<{ dataset: AnalysisDataSet; columnIds: string[] }>,
  messages: string[],
  sourceDatasets: string[],
  fillStrategy: FillStrategy,
): MergedAnalysisData {
  // Step 1: Merge dated datasets with date alignment
  let datedResult: MergedAnalysisData;
  if (datedGroups.length === 1) {
    // Single dated dataset — just extract its columns directly
    const { dataset, columnIds } = datedGroups[0];
    const columns = columnIds
      .map((cid) => dataset.columns.find((c) => c.id === cid))
      .filter((c): c is AnalysisColumn => !!c);
    datedResult = {
      columns,
      rowCount: dataset.rowCount,
      strategy: 'single-dataset',
      messages: [],
      sourceDatasets: [dataset.name],
      dates: dataset.dates,
    };
  } else if (fillStrategy === 'inner') {
    datedResult = dateAlignMerge(datedGroups, [], []);
  } else {
    datedResult = dateAlignFillMerge(datedGroups, [], [], fillStrategy);
  }

  const mergedRowCount = datedResult.rowCount;
  if (mergedRowCount === 0) {
    messages.push('⚠ Kein gemeinsamer Zeitraum zwischen den Zeitreihen-Datasets gefunden.');
    return { columns: [], rowCount: 0, strategy: 'date-align-fill', fillStrategy, messages, sourceDatasets };
  }

  // Copy dated columns
  const mergedColumns: AnalysisColumn[] = [...datedResult.columns];

  // Step 2: Broadcast undated (cross-sectional) columns across all time-steps
  for (const { dataset, columnIds } of undatedGroups) {
    const dsShort = dataset.symbol ?? dataset.name.split(/\s*[—–-]\s*/)[0] ?? 'DS';
    for (const cid of columnIds) {
      const srcCol = dataset.columns.find((c) => c.id === cid);
      if (!srcCol) continue;

      // Use the first valid value as the constant (cross-sectional = one snapshot)
      const firstValid = srcCol.values.find((v) => !isNaN(v)) ?? NaN;
      const broadcastValues = Array.from({ length: mergedRowCount }, () => firstValid);

      mergedColumns.push({
        id: `${dataset.id}::${cid}`,
        label: `${dsShort}:${srcCol.label}`,
        values: broadcastValues,
        validCount: isNaN(firstValid) ? 0 : mergedRowCount,
        missingCount: isNaN(firstValid) ? mergedRowCount : 0,
        source: dataset.symbol ?? dataset.name,
        scale: srcCol.scale ?? detectScale(srcCol.label, broadcastValues),
      });
    }

    messages.push(
      `"${dataset.name}" hat keine Zeitachse → Werte werden als Konstante über ${mergedRowCount} Zeitpunkte wiederholt.`,
    );
  }

  // Surface info from the dated merge
  if (datedResult.messages.length > 0) {
    messages.push(...datedResult.messages);
  }

  const strategyUsed = datedGroups.length > 1 ? (datedResult.strategy as MergedAnalysisData['strategy']) : 'date-align-fill';

  messages.push(
    `Mixed Merge: ${datedGroups.length} Zeitreihe(n) + ${undatedGroups.length} Querschnittsdaten → ${mergedRowCount} Zeilen` +
    (fillStrategy !== 'inner' ? ` (${FILL_STRATEGY_LABELS[fillStrategy].label})` : '') + '.',
  );

  return {
    columns: mergedColumns,
    rowCount: mergedRowCount,
    strategy: strategyUsed,
    fillStrategy,
    messages,
    sourceDatasets,
    dates: datedResult.dates,
  };
}
