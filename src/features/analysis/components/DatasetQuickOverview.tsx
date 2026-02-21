/* ============================================================
   DATASET QUICK OVERVIEW
   ============================================================
   Collapsible panel showing a summary of all loaded datasets,
   grouped by sector, industry, or source type. Provides
   at-a-glance stats per dataset and per group, enabling
   quick exploration before detailed analysis.
   ============================================================ */

import { type FC, useState, useMemo, useCallback } from 'react';
import type { AnalysisDataSet } from '../hooks/useAnalysisData';
import { InfoTip, STAT_INFO } from './InfoTip';

interface Props {
  datasets: AnalysisDataSet[];
  onSelectDataset?: (dsId: string) => void;
  primaryDatasetId?: string | null;
}

type OverviewGrouping = 'sector' | 'sourceType' | 'category';

const GROUPING_LABELS: Record<OverviewGrouping, string> = {
  sector: 'Sector',
  sourceType: 'Source Type',
  category: 'Category',
};

const SOURCE_TYPE_LABELS: Record<string, string> = {
  stock: 'Stock Data',
  av: 'Alpha Vantage',
  dataset: 'Custom Dataset',
};

function computeQuickStats(values: number[]) {
  const valid = values.filter((v) => !isNaN(v));
  if (valid.length === 0) return { mean: NaN, std: NaN, min: NaN, max: NaN, n: 0 };
  const n = valid.length;
  const mean = valid.reduce((s, v) => s + v, 0) / n;
  const variance = n > 1 ? valid.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
  return {
    mean,
    std: Math.sqrt(variance),
    min: Math.min(...valid),
    max: Math.max(...valid),
    n,
  };
}

function fmtNum(v: number, dec = 2): string {
  if (isNaN(v) || !isFinite(v)) return '—';
  if (Math.abs(v) >= 1e9) return (v / 1e9).toFixed(1) + 'B';
  if (Math.abs(v) >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (Math.abs(v) >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return v.toFixed(dec);
}

export const DatasetQuickOverview: FC<Props> = ({ datasets, onSelectDataset, primaryDatasetId }) => {
  const [expanded, setExpanded] = useState(false);
  const [groupBy, setGroupBy] = useState<OverviewGrouping>('sector');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  // Group datasets
  const groups = useMemo(() => {
    const map = new Map<string, { label: string; datasets: AnalysisDataSet[]; totalVars: number; totalRows: number }>();

    for (const ds of datasets) {
      let key: string;
      let label: string;
      switch (groupBy) {
        case 'sector':
          key = ds.sector || '__none__';
          label = ds.sector || 'No Sector';
          break;
        case 'sourceType':
          key = ds.sourceType;
          label = SOURCE_TYPE_LABELS[ds.sourceType] || ds.sourceType;
          break;
        case 'category':
          key = ds.category;
          label = ds.category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          break;
      }
      if (!map.has(key)) {
        map.set(key, { label, datasets: [], totalVars: 0, totalRows: 0 });
      }
      const g = map.get(key)!;
      g.datasets.push(ds);
      g.totalVars += ds.columns.length;
      g.totalRows = Math.max(g.totalRows, ds.rowCount);
    }

    return [...map.entries()]
      .sort(([a], [b]) => {
        if (a === '__none__') return 1;
        if (b === '__none__') return -1;
        return a.localeCompare(b);
      })
      .map(([key, val]) => ({ key, ...val }));
  }, [datasets, groupBy]);

  // Quick summary of all datasets
  const totalSummary = useMemo(() => {
    const sectors = new Set<string>();
    const industries = new Set<string>();
    let totalVars = 0;
    for (const ds of datasets) {
      if (ds.sector) sectors.add(ds.sector);
      if (ds.industry) industries.add(ds.industry);
      totalVars += ds.columns.length;
    }
    return {
      datasets: datasets.length,
      sectors: sectors.size,
      industries: industries.size,
      totalVars,
    };
  }, [datasets]);

  const toggleGroup = useCallback((key: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }, []);

  if (datasets.length === 0) return null;

  return (
    <div className="ds-overview">
      <button
        className="ds-overview__header"
        onClick={() => setExpanded(!expanded)}
      >
        <span className="ds-overview__chevron" style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
          {'\u25BE'}
        </span>
        <span className="ds-overview__title">Quick Overview</span>
        <span className="ds-overview__summary">
          {totalSummary.datasets} datasets · {totalSummary.totalVars} vars
          {totalSummary.sectors > 0 && ` · ${totalSummary.sectors} sectors`}
        </span>
        <InfoTip title="Dataset Overview" text={STAT_INFO.datasetOverviewGuide} />
      </button>

      {expanded && (
        <div className="ds-overview__body">
          {/* Grouping tabs */}
          <div className="ds-overview__tabs">
            {(Object.keys(GROUPING_LABELS) as OverviewGrouping[]).map((mode) => (
              <button
                key={mode}
                className={`ds-overview__tab ${groupBy === mode ? 'ds-overview__tab--active' : ''}`}
                onClick={() => setGroupBy(mode)}
              >
                {GROUPING_LABELS[mode]}
              </button>
            ))}
          </div>

          {/* Groups */}
          <div className="ds-overview__groups">
            {groups.map((group) => (
              <div key={group.key} className="ds-overview__group">
                <button
                  className="ds-overview__group-header"
                  onClick={() => toggleGroup(group.key)}
                >
                  <span className="ds-overview__group-chevron" style={{ transform: expandedGroups.has(group.key) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
                    {'\u25BE'}
                  </span>
                  <span className="ds-overview__group-label">{group.label}</span>
                  <span className="ds-overview__group-meta">
                    {group.datasets.length} ds · {group.totalVars} vars
                  </span>
                </button>

                {expandedGroups.has(group.key) && (
                  <div className="ds-overview__group-body">
                    {group.datasets.map((ds) => {
                      // Quick stats for first numeric column with substantial data
                      const mainCol = ds.columns.find((c) => c.validCount > 5) ?? ds.columns[0];
                      const stats = mainCol ? computeQuickStats(mainCol.values) : null;

                      return (
                        <button
                          key={ds.id}
                          className={`ds-overview__ds-row ${ds.id === primaryDatasetId ? 'ds-overview__ds-row--primary' : ''}`}
                          onClick={() => onSelectDataset?.(ds.id)}
                          title={`${ds.name}\n${ds.columns.length} variables, ${ds.rowCount} rows${ds.sector ? `\nSector: ${ds.sector}` : ''}${ds.industry ? `\nIndustry: ${ds.industry}` : ''}`}
                        >
                          <span className="ds-overview__ds-name">{ds.symbol || ds.name.slice(0, 12)}</span>
                          <span className="ds-overview__ds-type">{ds.category.replace(/-/g, ' ').slice(0, 10)}</span>
                          <span className="ds-overview__ds-vars">{ds.columns.length}v</span>
                          <span className="ds-overview__ds-rows">{ds.rowCount}r</span>
                          {stats && stats.n > 0 && (
                            <span className="ds-overview__ds-stats" title={`${mainCol!.label}: μ=${fmtNum(stats.mean)}, σ=${fmtNum(stats.std)}`}>
                              μ{fmtNum(stats.mean, 1)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
