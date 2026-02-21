/* ============================================================
   PCA PANEL
   ============================================================
   Principal Component Analysis output: eigenvalues scree,
   variance explained, loadings, communalities, and KMO.
   ============================================================ */

import { type FC, useState, useRef, useEffect } from 'react';
import { InfoTip, STAT_INFO } from './InfoTip';
import type { PcaResult } from '../engine/pcaEngine';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

interface Props {
  result: PcaResult;
}

export const PcaPanel: FC<Props> = ({ result }) => {
  const { variables, n, nComponents, eigenvalues, varianceExplained, cumulativeVariance, loadings, communalities, kmo, generated_code } = result;
  const [showAll, setShowAll] = useState(false);
  const screeRef = useRef<HTMLCanvasElement>(null);

  // ── Scree Plot via Canvas ──
  useEffect(() => {
    const canvas = screeRef.current;
    if (!canvas || eigenvalues.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);

    const margin = { top: 30, right: 60, bottom: 40, left: 50 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;

    const evMax = Math.max(...eigenvalues, 1) * 1.1;
    const nEV = eigenvalues.length;
    const xS = (i: number) => margin.left + (i / Math.max(nEV - 1, 1)) * plotW;
    const yS = (v: number) => margin.top + plotH - (v / evMax) * plotH;
    const yS2 = (pct: number) => margin.top + plotH - (pct / 100) * plotH;

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const y = margin.top + (plotH / 5) * i;
      ctx.beginPath(); ctx.moveTo(margin.left, y); ctx.lineTo(margin.left + plotW, y); ctx.stroke();
    }

    // Kaiser line at EV = 1
    const kaiserY = yS(1);
    if (kaiserY > margin.top && kaiserY < margin.top + plotH) {
      ctx.strokeStyle = 'rgba(255, 215, 64, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(margin.left, kaiserY); ctx.lineTo(margin.left + plotW, kaiserY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd740';
      ctx.font = '9px var(--font-sans, sans-serif)';
      ctx.textAlign = 'left';
      ctx.fillText('Kaiser (EV=1)', margin.left + 4, kaiserY - 4);
    }

    // Cumulative variance line (right Y axis)
    ctx.strokeStyle = '#26a69a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    cumulativeVariance.forEach((cv, i) => {
      const x = xS(i); const y = yS2(cv);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    // Cumulative dots
    cumulativeVariance.forEach((cv, i) => {
      ctx.beginPath();
      ctx.arc(xS(i), yS2(cv), 3, 0, Math.PI * 2);
      ctx.fillStyle = '#26a69a';
      ctx.fill();
    });

    // Eigenvalue line
    ctx.strokeStyle = '#42a5f5';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    eigenvalues.forEach((ev, i) => {
      const x = xS(i); const y = yS(ev);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    // Eigenvalue dots
    eigenvalues.forEach((ev, i) => {
      ctx.beginPath();
      ctx.arc(xS(i), yS(ev), i < nComponents ? 5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = i < nComponents ? '#42a5f5' : 'rgba(66,165,245,0.4)';
      ctx.fill();
      if (i < nComponents) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });

    // X tick labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px var(--font-mono, monospace)';
    ctx.textAlign = 'center';
    eigenvalues.forEach((_, i) => {
      if (nEV <= 20 || i % Math.ceil(nEV / 20) === 0) {
        ctx.fillText(`${i + 1}`, xS(i), H - margin.bottom + 16);
      }
    });

    // Left Y labels (Eigenvalue)
    ctx.textAlign = 'right';
    ctx.fillStyle = '#42a5f5';
    for (let i = 0; i <= 4; i++) {
      const v = (evMax / 4) * i;
      ctx.fillText(v.toFixed(1), margin.left - 4, yS(v) + 3);
    }

    // Right Y labels (Cumulative %)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#26a69a';
    for (let pct = 0; pct <= 100; pct += 25) {
      ctx.fillText(`${pct}%`, margin.left + plotW + 4, yS2(pct) + 3);
    }

    // Title
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 12px var(--font-sans, sans-serif)';
    ctx.textAlign = 'center';
    ctx.fillText('Scree Plot', W / 2, 16);

    // Axis labels
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px var(--font-sans, sans-serif)';
    ctx.fillText('Component', margin.left + plotW / 2, H - 4);

    // Legend
    ctx.textAlign = 'right';
    ctx.font = '10px var(--font-sans, sans-serif)';
    ctx.fillStyle = '#42a5f5';
    ctx.fillRect(W - margin.right - 10, margin.top + 6, 10, 3);
    ctx.fillText('Eigenvalue', W - margin.right - 14, margin.top + 12);
    ctx.fillStyle = '#26a69a';
    ctx.fillRect(W - margin.right - 10, margin.top + 20, 10, 3);
    ctx.fillText('Cumulative %', W - margin.right - 14, margin.top + 26);
  }, [eigenvalues, cumulativeVariance, nComponents]);

  if (n === 0 || eigenvalues.length === 0) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for PCA. Need at least 3 variables and 3 observations.</p>
      </div>
    );
  }

  const kmoLabel = kmo >= 0.9 ? 'Marvelous' : kmo >= 0.8 ? 'Meritorious' : kmo >= 0.7 ? 'Middling' : kmo >= 0.6 ? 'Mediocre' : kmo >= 0.5 ? 'Miserable' : 'Unacceptable';
  const kmoColor = kmo >= 0.7 ? 'var(--color-positive)' : kmo >= 0.5 ? 'var(--color-warning)' : 'var(--color-negative)';
  const maxEV = Math.max(...eigenvalues, 1);

  return (
    <div className="analysis-output__block">
      {/* KMO & Summary */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Principal Component Analysis (N = {n})
          <InfoTip text={STAT_INFO.pcaGuide} title="PCA" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>KMO</th>
              <th>Assessment</th>
              <th>Variables</th>
              <th>Components Extracted</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="num" style={{ color: kmoColor }}>{fmt(kmo, 3)}</td>
              <td>{kmoLabel}</td>
              <td className="num">{variables.length}</td>
              <td className="num">{nComponents}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Scree Plot */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Scree Plot</h4>
        <canvas
          ref={screeRef}
          style={{
            width: '100%',
            height: '300px',
            borderRadius: 'var(--radius-md, 6px)',
            border: '1px solid var(--border-primary, rgba(255,255,255,0.08))',
            background: '#1a1a2e',
          }}
        />
      </div>

      {/* Eigenvalues & Variance */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Total Variance Explained</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Component</th>
              <th>Eigenvalue</th>
              <th>Scree</th>
              <th>% Variance</th>
              <th>Cumulative %</th>
            </tr>
          </thead>
          <tbody>
            {(showAll ? eigenvalues : eigenvalues.slice(0, nComponents)).map((ev, i) => {
              const barLen = Math.round((ev / maxEV) * 20);
              return (
                <tr key={i} style={{ fontWeight: ev >= 1 ? 600 : 400, opacity: ev < 1 ? 0.65 : 1 }}>
                  <td className="num">{i + 1}</td>
                  <td className="num">{fmt(ev, 3)}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{'█'.repeat(barLen)}{'░'.repeat(20 - barLen)}</td>
                  <td className="num">{fmt(varianceExplained[i], 2)}%</td>
                  <td className="num">{fmt(cumulativeVariance[i], 2)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {eigenvalues.length > nComponents && (
          <button className="analysis-output__toggle" onClick={() => setShowAll(!showAll)}>
            {showAll ? `Show top ${nComponents}` : `Show all ${eigenvalues.length} eigenvalues`}
          </button>
        )}
      </div>

      {/* Component Loadings */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Component Loading Matrix</h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Variable</th>
              {Array.from({ length: nComponents }, (_, i) => (
                <th key={i}>PC{i + 1}</th>
              ))}
              <th>Communality</th>
            </tr>
          </thead>
          <tbody>
            {variables.map((v, j) => (
              <tr key={j}>
                <td>{v}</td>
                {loadings[j]?.map((l, f) => {
                  const absL = Math.abs(l);
                  const color = absL >= 0.7 ? 'var(--color-positive)' : absL >= 0.4 ? 'var(--color-accent)' : 'var(--color-text-muted)';
                  return (
                    <td key={f} className="num" style={{ color, fontWeight: absL >= 0.4 ? 600 : 400 }}>
                      {fmt(l, 3)}
                    </td>
                  );
                })}
                <td className="num">{fmt(communalities[j], 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 4 }}>
          Loadings ≥ 0.70 highlighted green, ≥ 0.40 highlighted blue.
        </p>
      </div>

      {/* Generated Code */}
      {generated_code && (
        <details className="analysis-output__code-block">
          <summary>Generated Code</summary>
          <pre><code>{generated_code}</code></pre>
        </details>
      )}
    </div>
  );
};
