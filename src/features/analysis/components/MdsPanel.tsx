/* ============================================================
   MULTIDIMENSIONAL SCALING (MDS) PANEL
   ============================================================
   MDS output: coordinate plot, stress diagnostics, and
   Shepard diagram data.
   ============================================================ */

import { type FC, useRef, useEffect } from 'react';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

export interface MdsResult {
  labels: string[];
  dimensions: number; // 2 or 3
  coordinates: number[][]; // [observation][dimension]
  stress: number;
  distanceMetric: string;
  type: 'metric' | 'nonmetric';
  n: number;
  generated_code?: string;
}

interface Props {
  result: MdsResult;
}

export const MdsPanel: FC<Props> = ({ result }) => {
  const { labels, dimensions, coordinates, stress, distanceMetric, type, n, generated_code } = result;
  const scatterRef = useRef<HTMLCanvasElement>(null);

  const stressColor = stress < 0.05 ? 'var(--color-positive)' : stress < 0.1 ? 'var(--color-accent)' : stress < 0.2 ? 'var(--color-warning)' : 'var(--color-negative)';
  const stressLabel = stress < 0.05 ? 'Excellent' : stress < 0.1 ? 'Good' : stress < 0.2 ? 'Acceptable' : 'Poor';

  // ── MDS 2D Scatter Canvas ──
  useEffect(() => {
    const canvas = scatterRef.current;
    if (!canvas || coordinates.length === 0 || dimensions < 2) return;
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

    const pad = { top: 36, right: 20, bottom: 44, left: 52 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    // Data ranges
    const xs = coordinates.map(c => c[0]);
    const ys = coordinates.map(c => c[1]);
    let xMin = Math.min(...xs);
    let xMax = Math.max(...xs);
    let yMin = Math.min(...ys);
    let yMax = Math.max(...ys);
    const xPad = (xMax - xMin) * 0.12 || 1;
    const yPad = (yMax - yMin) * 0.12 || 1;
    xMin -= xPad; xMax += xPad;
    yMin -= yPad; yMax += yPad;

    const toX = (v: number) => pad.left + (v - xMin) / (xMax - xMin) * plotW;
    const toY = (v: number) => pad.top + (1 - (v - yMin) / (yMax - yMin)) * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 0.5;
    const nGrid = 5;
    for (let i = 0; i <= nGrid; i++) {
      const xv = xMin + (xMax - xMin) * i / nGrid;
      const yv = yMin + (yMax - yMin) * i / nGrid;
      ctx.beginPath(); ctx.moveTo(toX(xv), pad.top); ctx.lineTo(toX(xv), pad.top + plotH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad.left, toY(yv)); ctx.lineTo(pad.left + plotW, toY(yv)); ctx.stroke();
    }

    // Zero axes if in range
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    if (xMin <= 0 && xMax >= 0) {
      ctx.beginPath(); ctx.moveTo(toX(0), pad.top); ctx.lineTo(toX(0), pad.top + plotH); ctx.stroke();
    }
    if (yMin <= 0 && yMax >= 0) {
      ctx.beginPath(); ctx.moveTo(pad.left, toY(0)); ctx.lineTo(pad.left + plotW, toY(0)); ctx.stroke();
    }

    // Points
    const colors = ['#42a5f5', '#26a69a', '#ab47bc', '#ef5350', '#ffa726', '#8d6e63', '#66bb6a', '#78909c', '#ec407a', '#29b6f6'];
    for (let i = 0; i < coordinates.length; i++) {
      const px = toX(coordinates[i][0]);
      const py = toY(coordinates[i][1]);
      const color = colors[i % colors.length];

      // Dot
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Label
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const lbl = (labels[i] || `P${i+1}`);
      const truncated = lbl.length > 14 ? lbl.slice(0, 13) + '..' : lbl;
      ctx.fillText(truncated, px + 7, py - 3);
    }

    // Axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= nGrid; i++) {
      const xv = xMin + (xMax - xMin) * i / nGrid;
      ctx.fillText(xv.toFixed(2), toX(xv), pad.top + plotH + 4);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= nGrid; i++) {
      const yv = yMin + (yMax - yMin) * i / nGrid;
      ctx.fillText(yv.toFixed(2), pad.left - 6, toY(yv));
    }

    // Axis titles
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Dimension 1', pad.left + plotW / 2, h - 6);
    ctx.save();
    ctx.translate(12, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Dimension 2', 0, 0);
    ctx.restore();

    // Title
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`MDS Configuration (Stress: ${stress.toFixed(4)})`, w / 2, 8);
  }, [coordinates, labels, dimensions, stress]);

  return (
    <div className="analysis-output__block">
      {/* Summary */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Multidimensional Scaling ({type === 'metric' ? 'Metric' : 'Non-Metric'}, {dimensions}D)
          <InfoTip text={STAT_INFO.mdsGuide} title="MDS" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Type</th>
              <th>N</th>
              <th>Dimensions</th>
              <th>Distance</th>
              <th>Stress <InfoTip text={STAT_INFO.mdsStress} title="Stress" /></th>
              <th>Quality</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{type === 'metric' ? 'Classical (Metric)' : 'Non-Metric'}</td>
              <td className="num">{n}</td>
              <td className="num">{dimensions}D</td>
              <td>{distanceMetric}</td>
              <td className="num" style={{ color: stressColor, fontWeight: 600 }}>{fmt(stress, 4)}</td>
              <td style={{ color: stressColor }}>{stressLabel}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* MDS 2D Scatter Plot */}
      {dimensions >= 2 && (
        <div className="analysis-output__section">
          <h4 className="analysis-output__section-title">Configuration Plot</h4>
          <canvas
            ref={scatterRef}
            style={{
              width: '100%',
              height: '380px',
              borderRadius: 'var(--radius-md, 6px)',
              border: '1px solid var(--border-primary, rgba(255,255,255,0.08))',
              background: '#1a1a2e',
            }}
          />
        </div>
      )}

      {/* Coordinates */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Object Coordinates</h4>
        <div className="analysis-output__scroll" style={{ maxHeight: 400 }}>
          <table className="analysis-output__table">
            <thead>
              <tr>
                <th>Label</th>
                {Array.from({ length: dimensions }, (_, d) => <th key={d}>Dim {d + 1}</th>)}
              </tr>
            </thead>
            <tbody>
              {labels.map((l, i) => (
                <tr key={l}>
                  <td>{l}</td>
                  {Array.from({ length: dimensions }, (_, d) => (
                    <td key={d} className="num">{fmt(coordinates[i]?.[d] ?? 0, 4)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {generated_code && (
        <details className="analysis-output__code-block">
          <summary>Generated Code</summary>
          <pre><code>{generated_code}</code></pre>
        </details>
      )}
    </div>
  );
};
