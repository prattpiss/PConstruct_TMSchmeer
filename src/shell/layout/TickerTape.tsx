/* ============================================================
   TICKER TAPE — full-width TradingView ticker strip
   ============================================================ */

import { type FC, useEffect, useRef } from 'react';
import { useThemeStore } from '../../stores';
import './TickerTape.css';

const SCRIPT_SRC = 'https://widgets.tradingview-widget.com/w/en/tv-ticker-tape.js';

export const TickerTape: FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tickerSymbols = useThemeStore((s) => s.tickerSymbols);
  const themeId = useThemeStore((s) => s.themeId);
  const symbolsStr = tickerSymbols.join(',');
  const tvTheme = themeId === 'bloomberg-dark' ? 'dark' : 'light';

  useEffect(() => {
    // Load the TradingView custom-element script once
    if (!document.querySelector(`script[src="${SCRIPT_SRC}"]`)) {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = SCRIPT_SRC;
      document.head.appendChild(script);
    }
  }, []);

  // Re-create the widget when symbols or theme change
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Remove previous widget
    el.innerHTML = '';

    const tape = document.createElement('tv-ticker-tape');
    tape.setAttribute('symbols', symbolsStr);
    tape.setAttribute('item-size', 'compact');
    tape.setAttribute('show-hover', '');
    tape.setAttribute('theme', tvTheme);
    el.appendChild(tape);
  }, [symbolsStr, tvTheme]);

  return <div className="ticker-tape" ref={containerRef} />;
};
