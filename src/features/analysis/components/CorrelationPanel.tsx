/* ============================================================
   CORRELATION PANEL
   ============================================================
   Renders correlation matrix as a heatmap table with
   significance stars, SPSS-style.
   ============================================================ */

import { type FC, useState, useRef, useEffect } from 'react';
import type { CorrelationResult, CorrelationMethod } from '../engine/correlationEngine';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

const fmtP = (p: number): string => {
  if (isNaN(p)) return '—';
  if (p < 0.001) return '<.001';
  return p.toFixed(3);
};

interface Props {
  result: CorrelationResult;
}

/** Color for correlation value: red for negative, blue for positive */
function corrColor(r: number): string {
  if (isNaN(r)) return 'transparent';
  const absR = Math.min(Math.abs(r), 1);
  const alpha = (absR * 0.6).toFixed(2);
  if (r > 0) return `rgba(59, 130, 246, ${alpha})`; // blue
  if (r < 0) return `rgba(239, 68, 68, ${alpha})`; // red
  return 'transparent';
}

const METHOD_LABELS: Record<CorrelationMethod, string> = {
  pearson: 'Pearson',
  spearman: 'Spearman',
  kendall: "Kendall's tau-b",
};

export const CorrelationPanel: FC<Props> = ({ result }) => {
  const [showPValues, setShowPValues] = useState(true);
  const [showN, setShowN] = useState(false);
  const heatRef = useRef<HTMLCanvasElement>(null);

  const { labels, matrix, k, method } = result;

  // ── Canvas Heatmap ──
  useEffect(() => {
    const canvas = heatRef.current;
    if (!canvas || k === 0) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = rect.width * dpr;
    const H = rect.height * dpr;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const pad = { top: 36, right: 60, bottom: 20, left: 80 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const cellW = plotW / k;
    const cellH = plotH / k;

    // Draw cells
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) {
        const r = matrix[i][j].r;
        const x = pad.left + j * cellW;
        const y = pad.top + i * cellH;

        // Color: blue positive, red negative, intensity by |r|
        const absR = Math.min(Math.abs(r), 1);
        if (r > 0) {
          ctx.fillStyle = `rgba(59, 130, 246, ${(absR * 0.8 + 0.1).toFixed(2)})`;
        } else if (r < 0) {
          ctx.fillStyle = `rgba(239, 68, 68, ${(absR * 0.8 + 0.1).toFixed(2)})`;
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
        }
        ctx.fillRect(x, y, cellW, cellH);

        // Cell border
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, cellW, cellH);

        // Value text (only if cells large enough)
        if (cellW > 30 && cellH > 20) {
          const fontSize = Math.max(8, Math.min(12, cellW / 5));
          ctx.font = `${fontSize}px monospace`;
          ctx.fillStyle = absR > 0.5 ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.7)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const stars = i === j ? '' : matrix[i][j].sig01 ? '**' : matrix[i][j].sig05 ? '*' : '';
          ctx.fillText(r.toFixed(2) + stars, x + cellW / 2, y + cellH / 2);
        }
      }
    }

    // Row labels (left)
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const labelFont = Math.max(8, Math.min(11, cellH / 2));
    ctx.font = `${labelFont}px sans-serif`;
    for (let i = 0; i < k; i++) {
      const lbl = labels[i].length > 10 ? labels[i].slice(0, 9) + '..' : labels[i];
      ctx.fillText(lbl, pad.left - 4, pad.top + i * cellH + cellH / 2);
    }

    // Column labels (top, rotated)
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let j = 0; j < k; j++) {
      const lbl = labels[j].length > 10 ? labels[j].slice(0, 9) + '..' : labels[j];
      const cx = pad.left + j * cellW + cellW / 2;
      ctx.save();
      ctx.translate(cx, pad.top - 4);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(lbl, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // Color scale bar (right side)
    const barX = w - pad.right + 14;
    const barW = 14;
    const barH = plotH;
    const gradient = ctx.createLinearGradient(barX, pad.top, barX, pad.top + barH);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.9)');  // +1 top
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)'); // 0 middle
    gradient.addColorStop(1, 'rgba(239, 68, 68, 0.9)');   // -1 bottom
    ctx.fillStyle = gradient;
    ctx.fillRect(barX, pad.top, barW, barH);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(barX, pad.top, barW, barH);

    // Scale labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('+1', barX + barW + 3, pad.top + 4);
    ctx.fillText(' 0', barX + barW + 3, pad.top + barH / 2);
    ctx.fillText('-1', barX + barW + 3, pad.top + barH - 4);

    // Title
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${METHOD_LABELS[method]} Correlation Heatmap`, w / 2, 8);
  }, [labels, matrix, k, method]);

  return (
    <div className="corr-panel">
      {/* Header */}
      <div className="corr-panel__header">
        <span className="corr-panel__method">{METHOD_LABELS[method]} Correlations <InfoTip text={STAT_INFO[method]} /></span>
        <div className="corr-panel__toggles">
          <label className="corr-panel__toggle">
            <input type="checkbox" checked={showPValues} onChange={() => setShowPValues((v) => !v)} />
            <span>p-values</span>
          </label>
          <label className="corr-panel__toggle">
            <input type="checkbox" checked={showN} onChange={() => setShowN((v) => !v)} />
            <span>N</span>
          </label>
        </div>
      </div>

      {/* Canvas Heatmap */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Heatmap</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <canvas
            ref={heatRef}
            style={{
              width: '100%',
              height: `${Math.max(280, k * 36 + 60)}px`,
              borderRadius: 'var(--radius-md, 6px)',
              border: '1px solid var(--border-primary, rgba(255,255,255,0.08))',
              background: '#1a1a2e',
            }}
          />
        </div>
      </div>

      {/* Correlation Matrix Table */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">Correlations <InfoTip text={STAT_INFO.corrHeatmap} /></div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--corr">
            <thead>
              <tr>
                <th></th>
                <th></th>
                {labels.map((l) => (
                  <th key={l} className="corr-col-header">{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((rowLabel, i) => (
                <CorrelationRow
                  key={rowLabel}
                  rowLabel={rowLabel}
                  rowIdx={i}
                  matrix={matrix}
                  k={k}
                  showPValues={showPValues}
                  showN={showN}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="corr-panel__legend">
        <span>** p &lt; 0.01 <InfoTip text={STAT_INFO.significance} /></span>
        <span>* p &lt; 0.05</span>
        <span className="corr-panel__legend-color">
          <span style={{ display: 'inline-block', width: 12, height: 12, background: 'rgba(59, 130, 246, 0.4)', borderRadius: 2, marginRight: 4 }} />
          Positive
        </span>
        <span className="corr-panel__legend-color">
          <span style={{ display: 'inline-block', width: 12, height: 12, background: 'rgba(239, 68, 68, 0.4)', borderRadius: 2, marginRight: 4 }} />
          Negative
        </span>
      </div>
    </div>
  );
};

// ── Row Component ───────────────────────────────────────────

const CorrelationRow: FC<{
  rowLabel: string;
  rowIdx: number;
  matrix: CorrelationResult['matrix'];
  k: number;
  showPValues: boolean;
  showN: boolean;
}> = ({ rowLabel, rowIdx, matrix, k, showPValues, showN }) => {
  const subRows: { label: string; cells: React.ReactNode[] }[] = [];

  // r row
  const rCells = [];
  for (let j = 0; j < k; j++) {
    const entry = matrix[rowIdx][j];
    const r = entry.r;
    const stars = rowIdx === j ? '' : entry.sig01 ? '**' : entry.sig05 ? '*' : '';
    rCells.push(
      <td
        key={j}
        className="corr-cell"
        style={{ background: corrColor(r), fontWeight: rowIdx === j ? 700 : 400 }}
      >
        {fmt(r, 3)}{stars}
      </td>,
    );
  }
  subRows.push({ label: `${METHOD_LABELS.pearson} Corr.`, cells: rCells });

  // p-value row
  if (showPValues) {
    const pCells = [];
    for (let j = 0; j < k; j++) {
      const entry = matrix[rowIdx][j];
      pCells.push(
        <td key={j} className="corr-cell corr-cell--secondary">
          {rowIdx === j ? '' : fmtP(entry.pValue)}
        </td>,
      );
    }
    subRows.push({ label: 'Sig. (2-tailed)', cells: pCells });
  }

  // N row
  if (showN) {
    const nCells = [];
    for (let j = 0; j < k; j++) {
      nCells.push(
        <td key={j} className="corr-cell corr-cell--secondary">{matrix[rowIdx][j].n}</td>,
      );
    }
    subRows.push({ label: 'N', cells: nCells });
  }

  return (
    <>
      {subRows.map((sub, si) => (
        <tr key={`${rowIdx}-${si}`} className={si === 0 ? 'corr-row--primary' : 'corr-row--secondary'}>
          {si === 0 && <td className="corr-row-label" rowSpan={subRows.length}>{rowLabel}</td>}
          <td className="corr-sub-label">{sub.label}</td>
          {sub.cells}
        </tr>
      ))}
    </>
  );
};
