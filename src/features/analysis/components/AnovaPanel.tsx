/* ============================================================
   ONE-WAY ANOVA PANEL
   ============================================================
   SPSS-style output: Descriptives, ANOVA table, Homogeneity
   of Variances (Levene), Post-Hoc (Bonferroni), Effect Sizes.
   ============================================================ */

import { type FC, useRef, useEffect } from 'react';
import type { AnovaResult } from '../engine/anovaEngine';
import { InfoTip, STAT_INFO } from './InfoTip';

const fmt = (v: number, digits = 4): string => {
  if (!isFinite(v) || isNaN(v)) return '—';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) < 0.001 && v !== 0)) return v.toExponential(digits - 1);
  return v.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
};

const fmtP = (p: number): string => {
  if (isNaN(p)) return '—';
  if (p < 0.001) return '<.001';
  return p.toFixed(3);
};

interface Props {
  result: AnovaResult;
}

export const AnovaPanel: FC<Props> = ({ result }) => {
  const { dependentVar, factorVar, groups, anova, homogeneity, postHoc, etaSquared, omegaSquared, grandMean, nTotal } = result;
  const meansRef = useRef<HTMLCanvasElement>(null);

  // ── Group Means + CI Canvas ──
  useEffect(() => {
    const canvas = meansRef.current;
    if (!canvas || groups.length < 2) return;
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

    const pad = { top: 36, right: 20, bottom: 56, left: 60 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    // Y range from all CI bounds
    const allVals = groups.flatMap(g => [g.ciLower, g.ciUpper, g.mean]);
    allVals.push(grandMean);
    let yMin = Math.min(...allVals);
    let yMax = Math.max(...allVals);
    const yPad = (yMax - yMin) * 0.15 || 1;
    yMin -= yPad;
    yMax += yPad;

    const toY = (v: number) => pad.top + (1 - (v - yMin) / (yMax - yMin)) * plotH;
    const toX = (i: number) => pad.left + (i + 0.5) / groups.length * plotW;

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 0.5;
    const nGridY = 5;
    for (let i = 0; i <= nGridY; i++) {
      const v = yMin + (yMax - yMin) * i / nGridY;
      ctx.beginPath();
      ctx.moveTo(pad.left, toY(v));
      ctx.lineTo(w - pad.right, toY(v));
      ctx.stroke();
    }

    // Grand mean dashed line
    ctx.strokeStyle = '#ffd740';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, toY(grandMean));
    ctx.lineTo(w - pad.right, toY(grandMean));
    ctx.stroke();
    ctx.setLineDash([]);

    // CI error bars + mean dots
    const colors = ['#42a5f5', '#26a69a', '#ab47bc', '#ef5350', '#ffa726', '#8d6e63', '#78909c', '#66bb6a'];
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      const x = toX(i);
      const color = colors[i % colors.length];

      // CI bar
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, toY(g.ciLower));
      ctx.lineTo(x, toY(g.ciUpper));
      ctx.stroke();

      // CI caps
      const capW = 8;
      for (const bound of [g.ciLower, g.ciUpper]) {
        ctx.beginPath();
        ctx.moveTo(x - capW, toY(bound));
        ctx.lineTo(x + capW, toY(bound));
        ctx.stroke();
      }

      // Mean dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, toY(g.mean), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // X labels
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i < groups.length; i++) {
      const label = String(groups[i].group);
      const truncated = label.length > 12 ? label.slice(0, 11) + '...' : label;
      ctx.fillText(truncated, toX(i), pad.top + plotH + 6);
    }
    ctx.font = '11px sans-serif';
    ctx.fillText(factorVar, pad.left + plotW / 2, h - 6);

    // Y labels
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = '10px monospace';
    for (let i = 0; i <= nGridY; i++) {
      const v = yMin + (yMax - yMin) * i / nGridY;
      ctx.fillText(v.toFixed(2), pad.left - 6, toY(v));
    }
    ctx.save();
    ctx.translate(12, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.font = '11px sans-serif';
    ctx.fillText(dependentVar, 0, 0);
    ctx.restore();

    // Title
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Group Means with 95% Confidence Intervals', w / 2, 8);

    // Legend
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd740';
    ctx.fillRect(w - pad.right - 140, pad.top + 6, 10, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(`Grand Mean (${grandMean.toFixed(2)})`, w - pad.right - 126, pad.top + 15);
  }, [groups, grandMean, dependentVar, factorVar]);

  if (nTotal === 0 || groups.length < 2) {
    return (
      <div className="analysis__empty">
        <p>Insufficient data for ANOVA. Need at least 2 groups with 2+ cases each.</p>
      </div>
    );
  }

  return (
    <div className="anova-panel">
      {/* ── Descriptives ── */}
      <div className="analysis__chart-container">
        <div className="analysis__chart-title">
          Descriptives
          <span style={{ fontWeight: 400, fontSize: 'var(--font-size-xs)', marginLeft: 'var(--space-sm)', color: 'var(--color-text-muted)' }}>
            {dependentVar} by {factorVar}
          </span>
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>{factorVar}</th>
                <th>N</th>
                <th>Mean</th>
                <th>Std. Deviation</th>
                <th>Std. Error</th>
                <th colSpan={2}>95% CI for Mean</th>
                <th>Min</th>
                <th>Max</th>
              </tr>
              <tr>
                <th></th><th></th><th></th><th></th><th></th>
                <th>Lower</th><th>Upper</th><th></th><th></th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.group}>
                  <td style={{ textAlign: 'left', fontWeight: 600 }}>{g.group}</td>
                  <td>{g.n}</td>
                  <td>{fmt(g.mean)}</td>
                  <td>{fmt(g.std)}</td>
                  <td>{fmt(g.sem)}</td>
                  <td>{fmt(g.ciLower)}</td>
                  <td>{fmt(g.ciUpper)}</td>
                  <td>{fmt(g.min)}</td>
                  <td>{fmt(g.max)}</td>
                </tr>
              ))}
              <tr style={{ borderTop: '2px solid var(--color-border)', fontWeight: 700 }}>
                <td style={{ textAlign: 'left' }}>Total</td>
                <td>{nTotal}</td>
                <td>{fmt(grandMean)}</td>
                <td></td><td></td><td></td><td></td><td></td><td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Group Means Chart ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Means Plot</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <canvas
            ref={meansRef}
            style={{
              width: '100%',
              height: '320px',
              borderRadius: 'var(--radius-md, 6px)',
              border: '1px solid var(--border-primary, rgba(255,255,255,0.08))',
              background: '#1a1a2e',
            }}
          />
        </div>
      </div>

      {/* ── Test of Homogeneity of Variances ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">
          Test of Homogeneity of Variances
          <InfoTip title="Levene's Test" text={STAT_INFO.leveneTest} />
        </div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th>Levene Statistic</th>
                <th>df1</th>
                <th>df2</th>
                <th>Sig.</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 700 }}>{fmt(homogeneity.f, 3)}</td>
                <td>{homogeneity.df1}</td>
                <td>{homogeneity.df2}</td>
                <td style={{
                  fontWeight: 700,
                  color: homogeneity.pValue < 0.05 ? 'var(--color-negative)' : 'var(--color-positive)',
                }}>
                  {fmtP(homogeneity.pValue)}
                  {homogeneity.homogeneous ? '' : ' ⚠'}
                </td>
              </tr>
            </tbody>
          </table>
          {!homogeneity.homogeneous && (
            <div className="regression-note" style={{ color: 'var(--color-warning)', marginTop: 'var(--space-xs)' }}>
              [!!] Homogeneity of variances violated. Consider Welch's ANOVA or nonparametric test (Kruskal-Wallis).
            </div>
          )}
        </div>
      </div>

      {/* ── ANOVA Table ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">ANOVA</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Source</th>
                <th>Sum of Squares</th>
                <th>df</th>
                <th>Mean Square</th>
                <th>F <InfoTip title="F-Statistic (ANOVA)" text={STAT_INFO.anovaF} /></th>
                <th>Sig.</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Between Groups</td>
                <td>{fmt(anova.ssBetween)}</td>
                <td>{anova.dfBetween}</td>
                <td>{fmt(anova.msBetween)}</td>
                <td style={{ fontWeight: 700 }}>{fmt(anova.f, 3)}</td>
                <td style={{
                  fontWeight: 700,
                  color: anova.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-text-muted)',
                }}>
                  {fmtP(anova.pValue)}
                  {anova.pValue < 0.01 ? ' **' : anova.pValue < 0.05 ? ' *' : ''}
                </td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>Within Groups</td>
                <td>{fmt(anova.ssWithin)}</td>
                <td>{anova.dfWithin}</td>
                <td>{fmt(anova.msWithin)}</td>
                <td></td>
                <td></td>
              </tr>
              <tr style={{ borderTop: '2px solid var(--color-border)' }}>
                <td style={{ textAlign: 'left', fontWeight: 700 }}>Total</td>
                <td>{fmt(anova.ssTotal)}</td>
                <td>{anova.dfTotal}</td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Effect Sizes ── */}
      <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
        <div className="analysis__chart-title">Effect Sizes</div>
        <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)' }}>
          <table className="dist-table dist-table--spss">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Measure</th>
                <th>Value</th>
                <th>Interpretation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>
                  η² (Eta-squared) <InfoTip title="η² (Eta-squared)" text={STAT_INFO.etaSquared} />
                </td>
                <td style={{ fontWeight: 700 }}>{fmt(etaSquared, 3)}</td>
                <td>{etaSquared >= 0.14 ? 'Large' : etaSquared >= 0.06 ? 'Medium' : etaSquared >= 0.01 ? 'Small' : 'Negligible'}</td>
              </tr>
              <tr>
                <td style={{ textAlign: 'left', fontWeight: 600 }}>
                  ω² (Omega-squared) <InfoTip title="ω² (Omega-squared)" text={STAT_INFO.omegaSquared} />
                </td>
                <td style={{ fontWeight: 700 }}>{fmt(omegaSquared, 3)}</td>
                <td>{omegaSquared >= 0.14 ? 'Large' : omegaSquared >= 0.06 ? 'Medium' : omegaSquared >= 0.01 ? 'Small' : 'Negligible'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Post Hoc: Bonferroni ── */}
      {postHoc.length > 0 && (
        <div className="analysis__chart-container" style={{ marginTop: 'var(--space-md)' }}>
          <div className="analysis__chart-title">
            Multiple Comparisons — Bonferroni
            <InfoTip title="Bonferroni Post-Hoc" text={STAT_INFO.bonferroni} />
          </div>
          <div className="analysis__chart-body" style={{ padding: 'var(--space-xs)', overflowX: 'auto' }}>
            <table className="dist-table dist-table--spss">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>(I) Group</th>
                  <th style={{ textAlign: 'left' }}>(J) Group</th>
                  <th>Mean Diff. (I-J)</th>
                  <th>Std. Error</th>
                  <th>Sig.</th>
                  <th colSpan={2}>95% CI</th>
                </tr>
                <tr>
                  <th></th><th></th><th></th><th></th><th></th>
                  <th>Lower</th><th>Upper</th>
                </tr>
              </thead>
              <tbody>
                {postHoc.map((ph, idx) => (
                  <tr key={idx} style={ph.significant ? { background: 'var(--color-bg-highlight, rgba(59,130,246,0.05))' } : undefined}>
                    <td style={{ textAlign: 'left', fontWeight: 600 }}>{ph.groupA}</td>
                    <td style={{ textAlign: 'left' }}>{ph.groupB}</td>
                    <td style={{ fontWeight: 700 }}>
                      {fmt(ph.meanDifference)}
                      {ph.significant && <span style={{ color: 'var(--color-action)', marginLeft: 2 }}>*</span>}
                    </td>
                    <td>{fmt(ph.seDifference)}</td>
                    <td style={{
                      fontWeight: 700,
                      color: ph.pValue < 0.05 ? 'var(--color-positive)' : 'var(--color-text-muted)',
                    }}>
                      {fmtP(ph.pValue)}
                    </td>
                    <td>{fmt(ph.ciLower)}</td>
                    <td>{fmt(ph.ciUpper)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="regression-note" style={{ marginTop: 'var(--space-xs)' }}>
              * The mean difference is significant at the 0.05 level.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
