/* ============================================================
   PRICE CHART — TradingView Lightweight Charts
   ============================================================
   Candlestick chart with volume overlay for historical data.
   Fully theme-aware via design tokens.
   ============================================================ */

import { type FC, useEffect, useRef, useMemo } from 'react';
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
  ColorType,
} from 'lightweight-charts';
import type { HistoricalRow } from '../../../domain/stockData.types';
import { getSemanticColors } from './chartUtils';

/** Safely parse a display-number string → number */
const num = (v: string | undefined | null): number =>
  parseFloat(String(v ?? '0').replace(/,/g, '')) || 0;

interface PriceChartProps {
  rows: HistoricalRow[];
  height?: number;
}

/** Parse "Feb 12, 2025" or "MM/DD/YYYY" → YYYY-MM-DD */
function parseDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '1970-01-01';
  return d.toISOString().slice(0, 10);
}

export const PriceChart: FC<PriceChartProps> = ({ rows, height = 350 }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  // Sort chronologically and convert
  const { candleData, volumeData } = useMemo(() => {
    const sorted = [...rows].reverse(); // rows are newest-first → reverse
    const colors = getSemanticColors();

    const candles = sorted.map((r) => ({
      time: parseDate(r.date) as Time,
      open: num(r.open),
      high: num(r.high),
      low: num(r.low),
      close: num(r.close),
    }));

    const volumes = sorted.map((r) => {
      const close = num(r.close);
      const open = num(r.open);
      return {
        time: parseDate(r.date) as Time,
        value: num(r.volume),
        color: close >= open
          ? colors.positive + '60'
          : colors.negative + '60',
      };
    });

    return { candleData: candles, volumeData: volumes };
  }, [rows]);

  useEffect(() => {
    if (!containerRef.current) return;
    const colors = getSemanticColors();

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: colors.textMuted,
        fontFamily: 'var(--font-mono, monospace)',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: colors.border + '40' },
        horzLines: { color: colors.border + '40' },
      },
      crosshair: {
        vertLine: { color: colors.accent + '80', width: 1, style: 2 },
        horzLine: { color: colors.accent + '80', width: 1, style: 2 },
      },
      rightPriceScale: {
        borderColor: colors.border,
      },
      timeScale: {
        borderColor: colors.border,
        timeVisible: false,
      },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: colors.positive,
      downColor: colors.negative,
      borderDownColor: colors.negative,
      borderUpColor: colors.positive,
      wickDownColor: colors.negative + 'cc',
      wickUpColor: colors.positive + 'cc',
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    });

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    candleSeries.setData(candleData);
    volumeSeries.setData(volumeData);

    chart.timeScale().fitContent();

    chartRef.current = chart;
    candleRef.current = candleSeries;
    volumeRef.current = volumeSeries;

    // Resize observer
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candleData, volumeData, height]);

  return (
    <div className="chart-container chart-container--price">
      <div ref={containerRef} style={{ width: '100%', height }} />
    </div>
  );
};
