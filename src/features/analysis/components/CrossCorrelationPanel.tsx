/* ============================================================
   CROSS-CORRELATION (CCF) PANEL
   ============================================================
   Time-lagged cross-correlation between two time series.
   Shows CCF plot with confidence bands and significant lags.
   ============================================================ */

import { type FC, useState, useRef, useEffect } from 'react';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  return v.toFixed(digits);
};

export interface CrossCorrelationResult {
  seriesX: string;
  seriesY: string;
  n: number;
  maxLag: number;
  lags: number[];      // e.g. [-20, -19, ..., 0, ..., 19, 20]
  ccfValues: number[];  // CCF at each lag
  confBound: number;    // ±1.96/√N
  significantLags: { lag: number; ccf: number }[];
  generated_code?: string;
}

interface Props {
  result: CrossCorrelationResult;
}

export const CrossCorrelationPanel: FC<Props> = ({ result }) => {
  const { seriesX, seriesY, n, lags, ccfValues, confBound, significantLags, generated_code } = result;
  const [showAll] = useState(false);
  const corrRef = useRef<HTMLCanvasElement>(null);

  // ── Correlogram Canvas ──
  useEffect(() => {
    const canvas = corrRef.current;
    if (!canvas || lags.length === 0) return;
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

    const pad = { top: 36, right: 20, bottom: 50, left: 52 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    // Y range symmetric around 0
    const maxAbs = Math.max(...ccfValues.map(Math.abs), confBound) * 1.15;
    const yMin = -maxAbs;
    const yMax = maxAbs;

    const toX = (i: number) => pad.left + (i + 0.5) / lags.length * plotW;
    const toY = (v: number) => pad.top + (1 - (v - yMin) / (yMax - yMin)) * plotH;

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 0.5;
    const gridSteps = [-1, -0.5, 0, 0.5, 1].filter(v => v >= yMin && v <= yMax);
    for (const v of gridSteps) {
      ctx.beginPath();
      ctx.moveTo(pad.left, toY(v));
      ctx.lineTo(w - pad.right, toY(v));
      ctx.stroke();
    }

    // Zero line
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, toY(0));
    ctx.lineTo(w - pad.right, toY(0));
    ctx.stroke();

    // Confidence bands
    ctx.strokeStyle = '#ffd740';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    for (const bound of [confBound, -confBound]) {
      ctx.beginPath();
      ctx.moveTo(pad.left, toY(bound));
      ctx.lineTo(w - pad.right, toY(bound));
      ctx.stroke();
    }
    // CI fill
    ctx.fillStyle = 'rgba(255, 215, 64, 0.06)';
    ctx.fillRect(pad.left, toY(confBound), plotW, toY(-confBound) - toY(confBound));
    ctx.setLineDash([]);

    // Bars
    const barW = Math.max(2, plotW / lags.length * 0.6);
    const zeroY = toY(0);
    for (let i = 0; i < lags.length; i++) {
      const ccf = ccfValues[i];
      const sig = Math.abs(ccf) > confBound;
      const x = toX(i) - barW / 2;
      const y = toY(ccf);
      const barH = zeroY - y;
      ctx.fillStyle = sig
        ? (ccf > 0 ? 'rgba(66, 165, 245, 0.85)' : 'rgba(239, 83, 80, 0.85)')
        : 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(x, ccf > 0 ? y : zeroY, barW, Math.abs(barH));
      // Border for significant
      if (sig) {
        ctx.strokeStyle = ccf > 0 ? '#42a5f5' : '#ef5350';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, ccf > 0 ? y : zeroY, barW, Math.abs(barH));
      }
    }

    // X Axis labels (show subset)
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const step = Math.max(1, Math.floor(lags.length / 20));
    for (let i = 0; i < lags.length; i += step) {
      ctx.fillText(String(lags[i]), toX(i), pad.top + plotH + 6);
    }
    // X axis label
    ctx.font = '11px sans-serif';
    ctx.fillText('Lag', pad.left + plotW / 2, h - 6);

    // Y Axis labels
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '10px monospace';
    for (const v of gridSteps) {
      ctx.fillText(v.toFixed(1), pad.left - 6, toY(v));
    }
    // Y axis label
    ctx.save();
    ctx.translate(12, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.font = '11px sans-serif';
    ctx.fillText('CCF', 0, 0);
    ctx.restore();

    // Title
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Cross-Correlation Function (Correlogram)', w / 2, 8);

    // Legend
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    const lx = pad.left + 8;
    let ly = pad.top + 6;
    const legendItems = [
      { color: '#42a5f5', label: 'Positive (sig.)' },
      { color: '#ef5350', label: 'Negative (sig.)' },
      { color: '#ffd740', label: `95% CI (\u00B1${confBound.toFixed(3)})` },
    ];
    for (const item of legendItems) {
      ctx.fillStyle = item.color;
      ctx.fillRect(lx, ly, 10, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(item.label, lx + 14, ly + 9);
      ly += 14;
    }
  }, [lags, ccfValues, confBound]);

  if (n === 0 || lags.length === 0) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for cross-correlation. Need at least 50 paired observations.</p>
      </div>
    );
  }

  return (
    <div className="analysis-output__block">
      {/* Summary */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">
          Cross-Correlation: {seriesX} × {seriesY}
          <InfoTip text={STAT_INFO.crossCorrelationGuide} title="Cross-Correlation (CCF)" />
        </h4>
        <table className="analysis-output__table">
          <thead>
            <tr>
              <th>Series X</th>
              <th>Series Y</th>
              <th>N</th>
              <th>Max Lag</th>
              <th>95% Bound</th>
              <th>Sig. Lags</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{seriesX}</td>
              <td>{seriesY}</td>
              <td className="num">{n}</td>
              <td className="num">{result.maxLag}</td>
              <td className="num">±{fmt(confBound, 3)}</td>
              <td className="num">{significantLags.length}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Correlogram Canvas */}
      <div className="analysis-output__section">
        <h4 className="analysis-output__section-title">Correlogram</h4>
        <canvas
          ref={corrRef}
          style={{
            width: '100%',
            height: '300px',
            borderRadius: 'var(--radius-md, 6px)',
            border: '1px solid var(--border-primary, rgba(255,255,255,0.08))',
            background: '#1a1a2e',
          }}
        />
      </div>

      {/* Significant Lags */}
      {significantLags.length > 0 && (
        <div className="analysis-output__section">
          <h4 className="analysis-output__section-title">
            Significant Lags <InfoTip text={STAT_INFO.ccfLag} title="Lag" />
          </h4>
          <table className="analysis-output__table">
            <thead>
              <tr>
                <th>Lag</th>
                <th>CCF <InfoTip text={STAT_INFO.ccfCoeff} title="CCF Coefficient" /></th>
                <th>Interpretation</th>
              </tr>
            </thead>
            <tbody>
              {significantLags.map((s) => (
                <tr key={s.lag}>
                  <td className="num">{s.lag}</td>
                  <td className="num" style={{ color: s.ccf > 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}>
                    {fmt(s.ccf, 3)}
                  </td>
                  <td>
                    {s.lag > 0 ? `${seriesX} leads ${seriesY} by ${s.lag}` :
                     s.lag < 0 ? `${seriesY} leads ${seriesX} by ${Math.abs(s.lag)}` :
                     'Contemporaneous'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Full CCF values (collapsible) */}
      <details className="analysis-output__section" open={showAll}>
        <summary className="analysis-output__section-title" style={{ cursor: 'pointer' }}>
          Full CCF Table
        </summary>
        <div className="analysis-output__scroll" style={{ maxHeight: 300 }}>
          <table className="analysis-output__table">
            <thead>
              <tr>
                <th>Lag</th>
                <th>CCF</th>
                <th>Sig?</th>
              </tr>
            </thead>
            <tbody>
              {lags.map((lag, i) => {
                const ccf = ccfValues[i];
                const sig = Math.abs(ccf) > confBound;
                return (
                  <tr key={lag} style={sig ? { fontWeight: 600 } : undefined}>
                    <td className="num">{lag}</td>
                    <td className="num" style={{ color: sig ? (ccf > 0 ? 'var(--color-positive)' : 'var(--color-negative)') : undefined }}>
                      {fmt(ccf, 3)}
                    </td>
                    <td>{sig ? '**' : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>

      {generated_code && (
        <details className="analysis-output__code-block">
          <summary>Generated Code</summary>
          <pre><code>{generated_code}</code></pre>
        </details>
      )}
    </div>
  );
};
