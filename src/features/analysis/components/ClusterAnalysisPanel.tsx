/* ============================================================
   CLUSTER ANALYSIS PANEL
   ============================================================
   K-Means & Hierarchical clustering output: cluster assignments,
   centroids, silhouette scores, scatter visualization, and
   automatic K evaluation charts (Elbow + Silhouette).
   ============================================================ */

import { type FC, useRef, useEffect } from 'react';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

export interface KEvaluationEntry {
  k: number;
  wcss: number;
  silhouette: number;
}

export interface ClusterAnalysisResult {
  method: 'k-means' | 'hierarchical';
  mode?: 'manual' | 'auto';
  variables: string[];
  k: number;
  n: number;
  clusterSizes: number[];
  centroids: number[][]; // [cluster][variable]
  withinSS: number[];
  totalWithinSS: number;
  betweenSS: number;
  avgSilhouette: number;
  silhouettePerCluster: number[];
  assignments: number[]; // cluster index per observation
  projected2D: [number, number][]; // PCA-projected 2D coordinates per observation
  projectedCentroids: [number, number][]; // PCA-projected 2D centroids
  kEvaluation?: KEvaluationEntry[]; // auto mode: evaluation per K
  generated_code?: string;
}

interface Props {
  result: ClusterAnalysisResult;
}

export const ClusterAnalysisPanel: FC<Props> = ({ result }) => {
  const { method, mode, variables, k, n, clusterSizes, centroids, withinSS, totalWithinSS, betweenSS, avgSilhouette, silhouettePerCluster, projected2D, projectedCentroids, assignments, kEvaluation, generated_code } = result;

  const totalSS = totalWithinSS + betweenSS;
  const varExplained = totalSS > 0 ? (betweenSS / totalSS) * 100 : 0;

  // ── K-Evaluation chart (Elbow + Silhouette) via Canvas ──
  const evalCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = evalCanvasRef.current;
    if (!canvas || !kEvaluation || kEvaluation.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = 'var(--bg-primary, #1a1a2e)';
    ctx.fillRect(0, 0, W, H);

    // We draw TWO charts side by side: Elbow (left) + Silhouette (right)
    const halfW = Math.floor(W / 2);
    const margin = { top: 30, right: 16, bottom: 40, left: 50 };

    const drawChart = (
      entries: KEvaluationEntry[],
      getValue: (e: KEvaluationEntry) => number,
      offsetX: number,
      chartW: number,
      title: string,
      yLabel: string,
      color: string,
      highlightK: number,
    ) => {
      const plotW = chartW - margin.left - margin.right;
      const plotH = H - margin.top - margin.bottom;
      const vals = entries.map(getValue);
      const ks = entries.map(e => e.k);
      const kMin = Math.min(...ks); const kMax = Math.max(...ks);
      let vMin = Math.min(...vals); let vMax = Math.max(...vals);
      const vPad = (vMax - vMin) * 0.1 || 0.1;
      vMin -= vPad; vMax += vPad;

      const xS = (kk: number) => offsetX + margin.left + ((kk - kMin) / (kMax - kMin || 1)) * plotW;
      const yS = (v: number) => margin.top + plotH - ((v - vMin) / (vMax - vMin || 1)) * plotH;

      // Grid
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const y = margin.top + (plotH / 4) * i;
        ctx.beginPath(); ctx.moveTo(offsetX + margin.left, y); ctx.lineTo(offsetX + margin.left + plotW, y); ctx.stroke();
      }

      // Line
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      entries.forEach((e, i) => {
        const x = xS(e.k), y = yS(vals[i]);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Points
      entries.forEach((e, i) => {
        const x = xS(e.k), y = yS(vals[i]);
        const isChosen = e.k === highlightK;
        ctx.beginPath();
        ctx.arc(x, y, isChosen ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isChosen ? '#ffd740' : color;
        ctx.fill();
        if (isChosen) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });

      // X tick labels (K values)
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '10px var(--font-mono, monospace)';
      ctx.textAlign = 'center';
      entries.forEach(e => {
        ctx.fillText(`${e.k}`, xS(e.k), H - margin.bottom + 16);
      });

      // Y axis min/max
      ctx.textAlign = 'right';
      ctx.fillText(vMax.toFixed(2), offsetX + margin.left - 4, margin.top + 10);
      ctx.fillText(vMin.toFixed(2), offsetX + margin.left - 4, margin.top + plotH);

      // Title
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 11px var(--font-sans, sans-serif)';
      ctx.textAlign = 'center';
      ctx.fillText(title, offsetX + margin.left + plotW / 2, 16);

      // X axis label
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '10px var(--font-sans, sans-serif)';
      ctx.fillText('K', offsetX + margin.left + plotW / 2, H - 4);

      // Y axis label
      ctx.save();
      ctx.translate(offsetX + 12, margin.top + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(yLabel, 0, 0);
      ctx.restore();
    };

    // Elbow (WCSS) — left half
    drawChart(kEvaluation, e => e.wcss, 0, halfW, 'Elbow-Methode (WCSS)', 'WCSS', '#42a5f5', k);
    // Silhouette — right half
    drawChart(kEvaluation, e => e.silhouette, halfW, W - halfW, 'Silhouette-Score', 'Score', '#26a69a', k);

    // Draw chosen-K label
    ctx.fillStyle = '#ffd740';
    ctx.font = 'bold 10px var(--font-sans, sans-serif)';
    ctx.textAlign = 'center';
    ctx.fillText(`Gewählt: K=${k}`, W / 2, H - margin.bottom + 32);
  }, [kEvaluation, k]);

  // ── Cluster scatter plot via Canvas ──
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !projected2D || projected2D.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // Clear
    ctx.fillStyle = 'var(--bg-primary, #1a1a2e)';
    ctx.fillRect(0, 0, W, H);

    // Compute bounds
    const margin = { top: 30, right: 20, bottom: 40, left: 50 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;

    let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    for (const [px, py] of projected2D) {
      if (px < xMin) xMin = px; if (px > xMax) xMax = px;
      if (py < yMin) yMin = py; if (py > yMax) yMax = py;
    }
    const xPad = (xMax - xMin) * 0.1 || 1;
    const yPad = (yMax - yMin) * 0.1 || 1;
    xMin -= xPad; xMax += xPad; yMin -= yPad; yMax += yPad;

    const xScale = (v: number) => margin.left + ((v - xMin) / (xMax - xMin)) * plotW;
    const yScale = (v: number) => margin.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const x = margin.left + (plotW / 5) * i;
      ctx.beginPath(); ctx.moveTo(x, margin.top); ctx.lineTo(x, margin.top + plotH); ctx.stroke();
      const y = margin.top + (plotH / 5) * i;
      ctx.beginPath(); ctx.moveTo(margin.left, y); ctx.lineTo(margin.left + plotW, y); ctx.stroke();
    }

    // Cluster colors
    const CLUSTER_COLORS = [
      '#42a5f5', '#ef5350', '#26a69a', '#ff9800', '#ab47bc',
      '#66bb6a', '#ec407a', '#29b6f6', '#ffa726', '#8d6e63',
      '#78909c', '#d4e157', '#5c6bc0', '#26c6da', '#f44336',
    ];

    // Draw points (smaller for large N, bigger for small N)
    const radius = n > 200 ? 2 : n > 50 ? 3 : 4;
    for (let i = 0; i < projected2D.length; i++) {
      const [px, py] = projected2D[i];
      const ci = assignments[i] ?? 0;
      const color = CLUSTER_COLORS[ci % CLUSTER_COLORS.length];
      ctx.beginPath();
      ctx.arc(xScale(px), yScale(py), radius, 0, Math.PI * 2);
      ctx.fillStyle = color + 'cc'; // slight transparency
      ctx.fill();
    }

    // Draw centroids as larger diamonds
    if (projectedCentroids && projectedCentroids.length > 0) {
      for (let ci = 0; ci < projectedCentroids.length; ci++) {
        const [cx, cy] = projectedCentroids[ci];
        const color = CLUSTER_COLORS[ci % CLUSTER_COLORS.length];
        const sx = xScale(cx), sy = yScale(cy);
        const s = 7;
        ctx.beginPath();
        ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s, sy); ctx.lineTo(sx, sy + s); ctx.lineTo(sx - s, sy);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Axes labels
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '11px var(--font-mono, monospace)';
    ctx.textAlign = 'center';
    ctx.fillText('PC 1', margin.left + plotW / 2, H - 6);
    ctx.save();
    ctx.translate(14, margin.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('PC 2', 0, 0);
    ctx.restore();

    // Title
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 12px var(--font-sans, sans-serif)';
    ctx.textAlign = 'center';
    ctx.fillText(`Cluster Scatter (K=${k}, PCA-Projektion)`, W / 2, 16);

    // Legend
    const legendX = margin.left + plotW - 10;
    let legendY = margin.top + 12;
    ctx.textAlign = 'right';
    ctx.font = '10px var(--font-sans, sans-serif)';
    for (let ci = 0; ci < k; ci++) {
      const color = CLUSTER_COLORS[ci % CLUSTER_COLORS.length];
      ctx.fillStyle = color;
      ctx.fillRect(legendX + 4, legendY - 6, 10, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(`C${ci + 1} (n=${clusterSizes[ci]})`, legendX, legendY + 2);
      legendY += 14;
    }
  }, [projected2D, projectedCentroids, assignments, k, n, clusterSizes]);

  return (
    <div className="analysis-output__block">
      {/* Summary */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Cluster Analysis ({method === 'k-means' ? 'K-Means' : 'Hierarchical'}, K = {k}{mode === 'auto' ? ' — Automatisch bestimmt' : ''})
          <InfoTip text={STAT_INFO.clusterAnalysisGuide} title="Cluster Analysis" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Modus</th>
              <th>Methode</th>
              <th>K</th>
              <th>N</th>
              <th>Avg. Silhouette <InfoTip text={STAT_INFO.silhouetteScore} title="Silhouette Score" /></th>
              <th>Between SS / Total SS</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ color: mode === 'auto' ? 'var(--color-accent)' : undefined }}>
                {mode === 'auto' ? 'Auto' : 'Manuell'}
              </td>
              <td>{method === 'k-means' ? 'K-Means++' : 'Ward\'s Hierarchical'}</td>
              <td className="num">{k}</td>
              <td className="num">{n}</td>
              <td className="num" style={{ color: avgSilhouette > 0.5 ? 'var(--color-positive)' : avgSilhouette > 0.25 ? 'var(--color-warning)' : 'var(--color-negative)' }}>
                {fmt(avgSilhouette, 3)}
              </td>
              <td className="num">{fmt(varExplained, 1)}%</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* K-Evaluation Charts (auto mode) */}
      {kEvaluation && kEvaluation.length > 0 && (
        <div className="analysis-output__section">
          <h4 className="analysis-output__section-title">
            K-Evaluation: Elbow + Silhouette (K = 2..{kEvaluation[kEvaluation.length - 1].k})
            <InfoTip
              text="Die Elbow-Methode zeigt den Within-Cluster Sum of Squares (WCSS) pro K. Der 'Knick' deutet auf ein geeignetes K hin. Der Silhouette-Score misst die Trennungsqualität der Cluster (höher = besser). Das gelb markierte K wurde als optimal bestimmt (max. Silhouette)."
              title="K-Evaluation"
            />
          </h4>
          <canvas
            ref={evalCanvasRef}
            style={{
              width: '100%',
              height: '260px',
              borderRadius: 'var(--radius-md, 6px)',
              border: '1px solid var(--border-primary, rgba(255,255,255,0.08))',
              background: 'var(--bg-primary, #1a1a2e)',
            }}
          />
          <table className="analysis-output__table" style={{ marginTop: 'var(--space-sm, 6px)' }}>
            <thead>
              <tr>
                <th>K</th>
                <th>WCSS</th>
                <th>Silhouette</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {kEvaluation.map(e => (
                <tr key={e.k} style={e.k === k ? { background: 'color-mix(in srgb, var(--color-accent, #42a5f5) 15%, transparent)' } : undefined}>
                  <td className="num" style={e.k === k ? { fontWeight: 700, color: 'var(--color-accent)' } : undefined}>{e.k}</td>
                  <td className="num">{fmt(e.wcss, 2)}</td>
                  <td className="num" style={{ color: e.silhouette > 0.5 ? 'var(--color-positive)' : e.silhouette > 0.25 ? 'var(--color-warning)' : 'var(--color-negative)' }}>
                    {fmt(e.silhouette, 4)}
                  </td>
                  <td>{e.k === k ? 'Optimal' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Cluster Scatter Visualization */}
      {projected2D && projected2D.length > 0 && (
        <div className="analysis-output__section">
          <h4 className="analysis-output__section-title">Cluster Scatter Plot (PCA 2D-Projektion)</h4>
          <canvas
            ref={canvasRef}
            style={{
              width: '100%',
              height: '380px',
              borderRadius: 'var(--radius-md, 6px)',
              border: '1px solid var(--border-primary, rgba(255,255,255,0.08))',
              background: 'var(--bg-primary, #1a1a2e)',
            }}
          />
        </div>
      )}

      {/* Cluster Details */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Cluster Centroids & Size</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Cluster</th>
              <th>N</th>
              <th>% of Total</th>
              {variables.map((v) => <th key={v}>{v}</th>)}
              <th>Within SS</th>
              <th>Silhouette</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: k }, (_, ci) => (
              <tr key={ci}>
                <td style={{ fontWeight: 600 }}>Cluster {ci + 1}</td>
                <td className="num">{clusterSizes[ci]}</td>
                <td className="num">{fmt((clusterSizes[ci] / n) * 100, 1)}%</td>
                {centroids[ci].map((c, vi) => (
                  <td key={vi} className="num">{fmt(c, 3)}</td>
                ))}
                <td className="num">{fmt(withinSS[ci], 2)}</td>
                <td className="num" style={{ color: silhouettePerCluster[ci] > 0.5 ? 'var(--color-positive)' : 'var(--color-warning)' }}>
                  {fmt(silhouettePerCluster[ci], 3)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
