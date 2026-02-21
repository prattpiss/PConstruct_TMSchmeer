/* ============================================================
   TRADINGVIEW PANEL — Embedded Advanced Chart
   ============================================================
   Full TradingView Advanced Chart widget.
   All parameters are driven by the chart config in themeStore.
   Extracted from ChartingView for use in sub-tab layout.
   ============================================================ */

import { type FC, useEffect, useRef } from 'react';
import { useThemeStore } from '../../../stores';

const SCRIPT_SRC = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';

export const TradingViewPanel: FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeId = useThemeStore((s) => s.themeId);
  const chartConfig = useThemeStore((s) => s.chartConfig);
  const tvTheme = themeId === 'bloomberg-dark' ? 'dark' : 'light';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Clear previous widget
    el.innerHTML = '';

    // Build the container structure TradingView expects
    const wrapper = document.createElement('div');
    wrapper.className = 'tradingview-widget-container';
    wrapper.style.height = '100%';
    wrapper.style.width = '100%';

    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';
    widgetDiv.style.height = 'calc(100% - 32px)';
    widgetDiv.style.width = '100%';
    wrapper.appendChild(widgetDiv);

    const copyright = document.createElement('div');
    copyright.className = 'tradingview-widget-copyright';
    copyright.innerHTML = '<a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank"><span class="blue-text">Track all markets on TradingView</span></a>';
    wrapper.appendChild(copyright);

    // Inject config script
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = SCRIPT_SRC;
    script.async = true;
    script.textContent = JSON.stringify({
      allow_symbol_change: true,
      calendar: false,
      details: true,
      hide_side_toolbar: false,
      hide_top_toolbar: false,
      hide_legend: false,
      hide_volume: false,
      hotlist: false,
      locale: 'en',
      save_image: true,
      style: '1',
      withdateranges: false,
      autosize: true,
      theme: tvTheme,
      symbol: chartConfig.symbol,
      interval: chartConfig.interval,
      timezone: chartConfig.timezone,
      backgroundColor: chartConfig.backgroundColor,
      gridColor: chartConfig.gridColor,
      watchlist: chartConfig.watchlist,
      compareSymbols: chartConfig.compareSymbols,
      studies: chartConfig.studies,
    });
    wrapper.appendChild(script);

    el.appendChild(wrapper);
  }, [tvTheme, chartConfig]);

  return <div className="charting-view__container" ref={containerRef} />;
};
