/* ============================================================
   SUMMARY SPARKLINE — mini line chart for Summary tab
   ============================================================
   Shows a compact 30-day price sparkline with % change badge.
   ============================================================ */

import { type FC, useMemo } from 'react';
import {
  AreaChart, Area, BarChart, Bar, ResponsiveContainer, YAxis,
} from 'recharts';
import type { HistoricalRow } from '../../../domain/stockData.types';
import { getSemanticColors } from './chartUtils';

/** Safely parse a display-number string (e.g. "1,234.56" or "-") → number */
const num = (v: string | undefined | null): number =>
  parseFloat(String(v ?? '0').replace(/,/g, '')) || 0;

interface SparklineProps {
  rows: HistoricalRow[];
  days?: number;
  height?: number;
}

export const PriceSparkline: FC<SparklineProps> = ({ rows, days = 60, height = 80 }) => {
  const { data, pctChange, isPositive } = useMemo(() => {
    // rows are newest-first, take last N days and reverse
    const slice = rows.slice(0, days).reverse();
    const data = slice.map((r) => ({
      close: num(r.close),
    }));

    if (data.length < 2) return { data, pctChange: 0, isPositive: true };

    const first = data[0].close;
    const last = data[data.length - 1].close;
    const pctChange = first > 0 ? ((last - first) / first) * 100 : 0;

    return { data, pctChange, isPositive: pctChange >= 0 };
  }, [rows, days]);

  const semantic = getSemanticColors();
  const color = isPositive ? semantic.positive : semantic.negative;

  if (data.length < 2) return null;

  return (
    <div className="sparkline-card">
      <div className="sparkline-card__header">
        <span className="sparkline-card__label">Price ({days}d)</span>
        <span
          className="sparkline-card__badge"
          style={{
            color,
            background: color + '18',
          }}
        >
          {isPositive ? '▲' : '▼'} {Math.abs(pctChange).toFixed(1)}%
        </span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`spark-grad-${isPositive ? 'pos' : 'neg'}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <YAxis domain={['dataMin', 'dataMax']} hide />
          <Area
            type="monotone"
            dataKey="close"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#spark-grad-${isPositive ? 'pos' : 'neg'})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ============================================================
   VOLUME SPARKLINE — mini bar chart
   ============================================================ */

export const VolumeSparkline: FC<SparklineProps> = ({ rows, days = 30, height = 60 }) => {
  const data = useMemo(() => {
    const slice = rows.slice(0, days).reverse();
    return slice.map((r) => ({
      vol: num(r.volume),
    }));
  }, [rows, days]);

  const semantic = getSemanticColors();

  if (data.length < 2) return null;

  return (
    <div className="sparkline-card">
      <div className="sparkline-card__header">
        <span className="sparkline-card__label">Volume ({days}d)</span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <Bar dataKey="vol" fill={semantic.accent + '60'} radius={[1, 1, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
