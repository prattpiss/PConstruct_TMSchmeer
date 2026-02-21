/* ============================================================
   ECONOMICS PANEL — Generic Tool Output Renderer
   Renders KPIs, tables, charts, and formulas from EconToolResult
   ============================================================ */

import { type FC, useState, useCallback } from 'react';
import type { EconToolResult, EconResultKPI, EconResultTable, EconResultChart } from '../types';
import './EconomicsPanel.css';

// ── KPI Card ────────────────────────────────────────────────

const KPICard: FC<{ kpi: EconResultKPI }> = ({ kpi }) => {
  const colorClass = kpi.color
    ? `econ-kpi--${kpi.color}`
    : '';
  return (
    <div className={`econ-kpi ${colorClass}`}>
      <div className="econ-kpi__label">{kpi.labelDe ?? kpi.label}</div>
      <div className="econ-kpi__value">
        {kpi.value}
        {kpi.unit && <span className="econ-kpi__unit">{kpi.unit}</span>}
      </div>
    </div>
  );
};

// ── Table ───────────────────────────────────────────────────

const ResultTable: FC<{ table: EconResultTable }> = ({ table }) => (
  <div className="econ-table-wrap">
    <div className="econ-table__title">{table.titleDe ?? table.title}</div>
    <table className="econ-table">
      <thead>
        <tr>
          {(table.headersDe ?? table.headers).map((h, i) => (
            <th
              key={i}
              className="econ-table__th"
              style={{ textAlign: table.align?.[i] === 'r' ? 'right' : table.align?.[i] === 'c' ? 'center' : 'left' }}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, ri) => (
          <tr key={ri} className={ri % 2 === 1 ? 'econ-table__row--alt' : ''}>
            {row.map((cell, ci) => {
              const bg = table.cellColors?.[ri]?.[ci];
              return (
                <td
                  key={ci}
                  className="econ-table__td"
                  style={{
                    textAlign: table.align?.[ci] === 'r' ? 'right' : table.align?.[ci] === 'c' ? 'center' : 'left',
                    ...(bg ? { background: bg, color: '#fff', fontWeight: 600 } : {}),
                  }}
                >
                  {cell}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// ── Chart (SVG-based simple renderer) ───────────────────────

const SimpleChart: FC<{ chart: EconResultChart }> = ({ chart }) => {
  const [hiddenSeries, setHiddenSeries] = useState<Set<number>>(new Set());
  const toggleSeries = useCallback((idx: number) => {
    setHiddenSeries(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  }, []);

  const isHBar = chart.type === 'hbar';
  const isCategory = !!(chart.xTickLabels && chart.xTickLabels.length > 0);
  const nCat = isCategory ? chart.xTickLabels!.length : 0;
  const colors = ['var(--color-accent)', 'var(--color-positive)', 'var(--color-warning)', 'var(--color-negative)', '#9c27b0', '#795548'];
  const nSeries = chart.series.length;

  // Visible series (filtered by toggle state)
  const visibleIndices = chart.series.map((_, i) => i).filter(i => !hiddenSeries.has(i));

  /* ── Interactive legend (shared between all chart types) ── */
  const renderLegend = () => {
    if (nSeries <= 1) return null;
    return (
      <div className="econ-chart__legend">
        {chart.series.map((s, si) => {
          const color = s.color ?? colors[si % colors.length];
          const hidden = hiddenSeries.has(si);
          return (
            <button
              key={si}
              type="button"
              className={`econ-chart__legend-item ${hidden ? 'econ-chart__legend-item--hidden' : ''}`}
              onClick={() => toggleSeries(si)}
              title={hidden ? `${s.label} einblenden` : `${s.label} ausblenden`}
            >
              <span
                className="econ-chart__legend-swatch"
                style={{ background: hidden ? 'transparent' : color, borderColor: color }}
              />
              <span className="econ-chart__legend-label">{s.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  /* ── Horizontal bar chart ── */
  if (isHBar && nCat > 0) {
    const labelW = 90;
    const W = 520;
    const rowH = Math.max(18, 28 - nCat);
    const H = Math.max(180, 40 + nCat * rowH + 50);
    const M = { t: 10, r: 20, b: 40, l: labelW };
    const pw = W - M.l - M.r;
    const ph = H - M.t - M.b;

    const visibleData = visibleIndices.flatMap(i => chart.series[i].data);
    if (visibleData.length === 0 && chart.series.flatMap(s => s.data).length === 0) return null;
    let vMin = 0, vMax = 0;
    for (const d of visibleData) { if (d.x < vMin) vMin = d.x; if (d.x > vMax) vMax = d.x; }
    if (vMax < 1) vMax = 1;
    const vPad = (vMax - vMin) * 0.05 || 0.5;
    const vMinP = vMin - vPad, vMaxP = vMax + vPad, vRange = vMaxP - vMinP || 1;

    const scaleV = (v: number) => M.l + ((v - vMinP) / vRange) * pw;
    const catY = (i: number) => M.t + ((i + 0.5) / nCat) * ph;
    const nVis = visibleIndices.length;
    const groupH = (ph / nCat) * 0.75;
    const barH = nVis > 1 ? groupH / nVis : groupH * 0.8;

    return (
      <div className="econ-chart-wrap">
        <div className="econ-chart__title">{chart.titleDe ?? chart.title}</div>
        {renderLegend()}
        <svg viewBox={`0 0 ${W} ${H}`} className="econ-chart__svg">
          <line x1={M.l} y1={M.t} x2={M.l} y2={M.t + ph} stroke="var(--color-border)" strokeWidth="1" />
          <line x1={M.l} y1={M.t + ph} x2={M.l + pw} y2={M.t + ph} stroke="var(--color-border)" strokeWidth="1" />
          {chart.xTickLabels!.map((lbl, i) => (
            <text key={`yl-${i}`} x={M.l - 4} y={catY(i) + 3} fontSize="9" fill="var(--color-text-muted)"
              textAnchor="end" fontFamily="var(--font-mono)">
              {lbl.length > 14 ? lbl.slice(0, 13) + '\u2026' : lbl}
            </text>
          ))}
          {Array.from({ length: 5 }, (_, i) => {
            const val = vMinP + (vRange * i) / 4;
            const x = scaleV(val);
            return (
              <g key={`xt-${i}`}>
                <line x1={x} y1={M.t + ph} x2={x} y2={M.t + ph + 4} stroke="var(--color-border)" />
                <text x={x} y={M.t + ph + 14} fontSize="9" fill="var(--color-text-muted)" textAnchor="middle" fontFamily="var(--font-mono)">
                  {val.toFixed(1)}
                </text>
              </g>
            );
          })}
          {chart.xLabel && (
            <text x={M.l + pw / 2} y={H - 2} fontSize="10" fill="var(--color-text-secondary)" textAnchor="middle">{chart.xLabel}</text>
          )}
          {vMin < 0 && vMax > 0 && (
            <line x1={scaleV(0)} y1={M.t} x2={scaleV(0)} y2={M.t + ph}
              stroke="var(--color-text-muted)" strokeWidth="0.5" strokeDasharray="3,3" />
          )}
          {visibleIndices.map((si, vi) => {
            const s = chart.series[si];
            const color = s.color ?? colors[si % colors.length];
            return (
              <g key={si}>
                {s.data.map((d, di) => {
                  const cy = catY(d.y);
                  const offset = nVis > 1 ? (vi - (nVis - 1) / 2) * barH : 0;
                  const y = cy + offset - barH / 2;
                  const x0 = scaleV(0);
                  const xv = scaleV(d.x);
                  const barLeft = Math.min(x0, xv);
                  const barWidth = Math.max(1, Math.abs(xv - x0));
                  return (
                    <g key={di}>
                      <rect x={barLeft} y={y} width={barWidth} height={barH}
                        fill={color} opacity="0.85" rx="1">
                        <title>{d.tooltip ?? `${s.label}: ${d.x.toFixed(2)}%`}</title>
                      </rect>
                      <text x={xv + (d.x >= 0 ? 3 : -3)} y={y + barH / 2 + 3}
                        fontSize="7.5" fill="var(--color-text-muted)" fontFamily="var(--font-mono)"
                        textAnchor={d.x >= 0 ? 'start' : 'end'}>
                        {d.x.toFixed(1)}%
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  /* ── Standard chart layout (line / bar / scatter / area) ── */
  const W = 520, H = 300;
  const M = { t: 10, r: 20, b: isCategory ? 52 : 40, l: 55 };
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;

  // Use only visible series for axis scaling
  const visibleData = visibleIndices.flatMap(i => chart.series[i].data);
  const allDataFull = chart.series.flatMap(s => s.data);
  if (allDataFull.length === 0) return null;
  // If all hidden, still show axes from full data
  const scaleData = visibleData.length > 0 ? visibleData : allDataFull;

  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (const d of scaleData) {
    if (d.x < xMin) xMin = d.x;
    if (d.x > xMax) xMax = d.x;
    if (d.y < yMin) yMin = d.y;
    if (d.y > yMax) yMax = d.y;
  }
  if (chart.type === 'bar') { if (yMin > 0) yMin = 0; if (yMax < 0) yMax = 0; }
  const yPad = (yMax - yMin) * 0.05 || 0.1;
  const yMinP = yMin - yPad, yMaxP = yMax + yPad, yRangeP = yMaxP - yMinP || 1;
  const xRange = xMax - xMin || 1;

  const nCatStd = isCategory ? chart.xTickLabels!.length : 0;
  const scaleX = isCategory
    ? (v: number) => M.l + ((v + 0.5) / nCatStd) * pw
    : (v: number) => M.l + ((v - xMin) / xRange) * pw;
  const scaleY = (v: number) => M.t + ph - ((v - yMinP) / yRangeP) * ph;

  const totalVisiblePoints = visibleData.length;

  return (
    <div className="econ-chart-wrap">
      <div className="econ-chart__title">{chart.titleDe ?? chart.title}</div>
      {renderLegend()}
      <svg viewBox={`0 0 ${W} ${H}`} className="econ-chart__svg">
        {/* Axes */}
        <line x1={M.l} y1={M.t} x2={M.l} y2={M.t + ph} stroke="var(--color-border)" strokeWidth="1" />
        <line x1={M.l} y1={M.t + ph} x2={M.l + pw} y2={M.t + ph} stroke="var(--color-border)" strokeWidth="1" />

        {/* Y axis labels */}
        {Array.from({ length: 5 }, (_, i) => {
          const val = yMinP + (yRangeP * i) / 4;
          const y = scaleY(val);
          return (
            <g key={`y-${i}`}>
              <line x1={M.l - 4} y1={y} x2={M.l} y2={y} stroke="var(--color-border)" />
              <text x={M.l - 6} y={y + 3} fontSize="9" fill="var(--color-text-muted)" textAnchor="end" fontFamily="var(--font-mono)">
                {val.toFixed(Math.abs(val) < 1 ? 3 : 1)}
              </text>
            </g>
          );
        })}

        {/* X axis labels */}
        {isCategory ? (
          chart.xTickLabels!.map((lbl, i) => (
            <text key={`xl-${i}`} x={scaleX(i)} y={M.t + ph + 14} fontSize="8" fill="var(--color-text-muted)"
              textAnchor="middle" fontFamily="var(--font-mono)">
              {lbl.length > 12 ? lbl.slice(0, 11) + '\u2026' : lbl}
            </text>
          ))
        ) : (
          Array.from({ length: 5 }, (_, i) => {
            const val = xMin + (xRange * i) / 4;
            const x = M.l + (i / 4) * pw;
            return (
              <g key={`x-${i}`}>
                <line x1={x} y1={M.t + ph} x2={x} y2={M.t + ph + 4} stroke="var(--color-border)" />
                <text x={x} y={M.t + ph + 14} fontSize="9" fill="var(--color-text-muted)" textAnchor="middle" fontFamily="var(--font-mono)">
                  {val.toFixed(Math.abs(val) < 1 ? 2 : 1)}
                </text>
              </g>
            );
          })
        )}

        {/* Axis labels */}
        {chart.xLabel && (
          <text x={M.l + pw / 2} y={H - 2} fontSize="10" fill="var(--color-text-secondary)" textAnchor="middle">{chart.xLabel}</text>
        )}
        {chart.yLabel && (
          <text x={12} y={M.t + ph / 2} fontSize="10" fill="var(--color-text-secondary)" textAnchor="middle"
            transform={`rotate(-90, 12, ${M.t + ph / 2})`}>{chart.yLabel}</text>
        )}

        {/* Zero line */}
        {yMin < 0 && yMax > 0 && (
          <line x1={M.l} y1={scaleY(0)} x2={M.l + pw} y2={scaleY(0)}
            stroke="var(--color-text-muted)" strokeWidth="0.5" strokeDasharray="3,3" />
        )}

        {/* Series rendering — only visible */}
        {visibleIndices.map((si) => {
          const s = chart.series[si];
          const sorted = [...s.data].sort((a, b) => a.x - b.x);
          const color = s.color ?? colors[si % colors.length];

          if (chart.type === 'scatter') {
            // Per-series type override: allow 'line' series within scatter chart
            if (s.seriesType === 'line') {
              const path = sorted.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');
              return (
                <g key={si}>
                  <path d={path} fill="none" stroke={color} strokeWidth="2" />
                  {sorted.map((d, di) => (
                    d.tooltip ? <circle key={di} cx={scaleX(d.x)} cy={scaleY(d.y)} r={2} fill={color} opacity={0.6}>
                      <title>{d.tooltip}</title>
                    </circle> : null
                  ))}
                </g>
              );
            }
            const seriesSize = s.data.length;
            const r = totalVisiblePoints > 2000 ? 1.2 : totalVisiblePoints > 500 ? 2 : seriesSize <= 5 ? 4.5 : 3;
            const opacity = totalVisiblePoints > 2000 ? 0.25 : totalVisiblePoints > 500 ? 0.5 : 0.8;
            return (
              <g key={si}>
                {sorted.map((d, di) => (
                  <circle key={di} cx={scaleX(d.x)} cy={scaleY(d.y)} r={r} fill={color} opacity={opacity}>
                    {d.tooltip && <title>{d.tooltip}</title>}
                  </circle>
                ))}
              </g>
            );
          }

          if (chart.type === 'bar') {
            const nVis = visibleIndices.length;
            const groupW = isCategory ? pw / nCatStd * 0.75 : pw / Math.max(1, sorted.length) * 0.7;
            const barW = nVis > 1 ? groupW / nVis : groupW * 0.8;
            const viIdx = visibleIndices.indexOf(si);
            return (
              <g key={si}>
                {sorted.map((d, di) => {
                  const cx = scaleX(d.x);
                  const offset = nVis > 1 ? (viIdx - (nVis - 1) / 2) * barW : 0;
                  const x = cx + offset - barW / 2;
                  const yf = scaleY(d.y);
                  const y0 = scaleY(0);
                  return (
                    <rect key={di} x={x} y={Math.min(yf, y0)} width={barW}
                      height={Math.max(1, Math.abs(yf - y0))} fill={color} opacity="0.85">
                      <title>{d.tooltip ?? `${s.label}: ${d.y.toFixed(2)}%`}</title>
                    </rect>
                  );
                })}
              </g>
            );
          }

          if (chart.type === 'area') {
            const path = sorted.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');
            const yBottom = scaleY(yMinP);
            const closePath = `L${scaleX(sorted[sorted.length - 1].x)},${yBottom} L${scaleX(sorted[0].x)},${yBottom} Z`;
            return (
              <g key={si}>
                <path d={path + ' ' + closePath} fill={color} opacity="0.15" />
                <path d={path} fill="none" stroke={color} strokeWidth="1.5" />
              </g>
            );
          }

          // Line (default)
          const path = sorted.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');
          return <path key={si} d={path} fill="none" stroke={color} strokeWidth="1.5" />;
        })}
      </svg>
    </div>
  );
};

// ── Formula ─────────────────────────────────────────────────

const FormulaBlock: FC<{ formula: string }> = ({ formula }) => (
  <div className="econ-formula">
    <div className="econ-formula__label">Formel</div>
    <div className="econ-formula__content">
      <code>{formula}</code>
    </div>
  </div>
);

// ── Collapsible Section ─────────────────────────────────────

const CollapsibleSection: FC<{
  title: string;
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}> = ({ title, defaultCollapsed = false, children }) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const toggle = useCallback(() => setCollapsed(v => !v), []);

  return (
    <div className={`econ-section ${collapsed ? 'econ-section--collapsed' : ''}`}>
      <button className="econ-section__toggle" onClick={toggle} type="button" aria-expanded={!collapsed}>
        <span className={`econ-section__chevron ${collapsed ? '' : 'econ-section__chevron--open'}`}>{'\u25B8'}</span>
        <span className="econ-section__title">{title}</span>
      </button>
      {!collapsed && <div className="econ-section__body">{children}</div>}
    </div>
  );
};

// ── Main Panel ──────────────────────────────────────────────

interface EconomicsPanelProps {
  result: EconToolResult;
}

export const EconomicsPanel: FC<EconomicsPanelProps> = ({ result }) => {
  return (
    <div className="econ-panel">
      <div className="econ-panel__header">
        <h3 className="econ-panel__title">{result.toolLabelDe ?? result.toolLabel}</h3>
        <span className="econ-panel__id">{result.toolId}</span>
      </div>

      {/* KPIs — always visible */}
      {result.kpis && result.kpis.length > 0 && (
        <div className="econ-panel__kpis">
          {result.kpis.map((kpi, i) => <KPICard key={i} kpi={kpi} />)}
        </div>
      )}

      {/* Tables — each in a collapsible section */}
      {result.tables && result.tables.map((table, i) => (
        <CollapsibleSection key={`t-${i}`} title={table.titleDe ?? table.title} defaultCollapsed={table.collapsed ?? false}>
          <ResultTable table={table} />
        </CollapsibleSection>
      ))}

      {/* Charts — each in a collapsible section */}
      {result.charts && result.charts.map((chart, i) => (
        <CollapsibleSection key={`c-${i}`} title={chart.titleDe ?? chart.title} defaultCollapsed={chart.collapsed ?? false}>
          <SimpleChart chart={chart} />
        </CollapsibleSection>
      ))}

      {/* Formula */}
      {result.formula && <FormulaBlock formula={result.formula} />}

      {/* Notes */}
      {(result.notesDe || result.notes) && (
        <div className="econ-panel__notes">
          {result.notesDe ?? result.notes}
        </div>
      )}
    </div>
  );
};
