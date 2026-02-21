/* ============================================================
   OVERVIEW VIEW — TradingView Market Dashboard
   ============================================================
   Full-page dashboard with multiple TradingView widgets:
     • Market Summary (horizontal strip)
     • Market Summary Custom (Stocks / Crypto / Indices)
     • Market Summary Movers (Crypto)
     • Economic Map (GDP world map)
     • Market Overview (tabbed: Indices, Futures, Bonds, Forex)
     • Stock Heatmap (SPX500)
     • Crypto Heatmap
     • ETF Heatmap
     • Forex Cross Rates
     • Forex Heatmap
   ============================================================ */

import { type FC, useEffect, useMemo, useRef } from 'react';
import { useThemeStore } from '../../stores';
import './OverviewView.css';

// ── Script loaders ──────────────────────────────────────────

/** Load a module script (custom elements) once */
function ensureModuleScript(src: string): void {
  if (!document.querySelector(`script[src="${src}"]`)) {
    const s = document.createElement('script');
    s.type = 'module';
    s.src = src;
    document.head.appendChild(s);
  }
}

/** Inject a classic embed widget (script with JSON config) */
function injectEmbedWidget(
  container: HTMLElement,
  scriptSrc: string,
  config: Record<string, unknown>,
  copyrightHtml?: string,
): void {
  container.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'tradingview-widget-container';
  wrapper.style.height = '100%';
  wrapper.style.width = '100%';

  const widgetDiv = document.createElement('div');
  widgetDiv.className = 'tradingview-widget-container__widget';
  widgetDiv.style.height = '100%';
  widgetDiv.style.width = '100%';
  wrapper.appendChild(widgetDiv);

  if (copyrightHtml) {
    const cp = document.createElement('div');
    cp.className = 'tradingview-widget-copyright';
    cp.innerHTML = copyrightHtml;
    wrapper.appendChild(cp);
  }

  const script = document.createElement('script');
  script.type = 'text/javascript';
  script.src = scriptSrc;
  script.async = true;
  script.textContent = JSON.stringify(config);
  wrapper.appendChild(script);

  container.appendChild(wrapper);
}

// ── Custom Element Widget Component ─────────────────────────

const CustomElementWidget: FC<{
  scriptSrc: string;
  tag: string;
  attrs: Record<string, string>;
  className?: string;
}> = ({ scriptSrc, tag, attrs, className }) => {
  const ref = useRef<HTMLDivElement>(null);
  const attrsKey = useMemo(() => JSON.stringify(attrs), [attrs]);

  useEffect(() => {
    ensureModuleScript(scriptSrc);
    const el = ref.current;
    if (!el) return;
    el.innerHTML = '';
    const widget = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      widget.setAttribute(k, v);
    }
    el.appendChild(widget);
  }, [scriptSrc, tag, attrsKey, attrs]);

  return <div className={`ov-widget ${className ?? ''}`} ref={ref} />;
};

// ── Embed Script Widget Component ───────────────────────────

const EmbedWidget: FC<{
  scriptSrc: string;
  config: Record<string, unknown>;
  copyright?: string;
  className?: string;
}> = ({ scriptSrc, config, copyright, className }) => {
  const ref = useRef<HTMLDivElement>(null);
  const configKey = useMemo(() => JSON.stringify(config), [config]);

  useEffect(() => {
    if (ref.current) {
      injectEmbedWidget(ref.current, scriptSrc, config, copyright);
    }
  }, [scriptSrc, configKey, config, copyright]);

  return <div className={`ov-widget ${className ?? ''}`} ref={ref} />;
};

// ── Main Overview View ──────────────────────────────────────

export const OverviewView: FC = () => {
  const themeId = useThemeStore((s) => s.themeId);
  const tvTheme = themeId === 'bloomberg-dark' ? 'dark' : 'light';
  const bgColor = themeId === 'bloomberg-dark' ? '#0F0F0F' : '#FFFFFF';

  return (
    <div className="overview-dashboard">
      {/* ── Top Row: World Markets + Calendar + News ──── */}
      <section className="ov-section ov-section--top3">
        <div className="ov-cell">
          <h2 className="ov-section__title">World Markets</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js"
            config={{
              colorTheme: tvTheme,
              dateRange: '12M',
              locale: 'en',
              isTransparent: false,
              showFloatingTooltip: false,
              plotLineColorGrowing: 'rgba(41, 98, 255, 1)',
              plotLineColorFalling: 'rgba(41, 98, 255, 1)',
              gridLineColor: 'rgba(240, 243, 250, 0)',
              scaleFontColor: '#DBDBDB',
              belowLineFillColorGrowing: 'rgba(41, 98, 255, 0.12)',
              belowLineFillColorFalling: 'rgba(41, 98, 255, 0.12)',
              belowLineFillColorGrowingBottom: 'rgba(41, 98, 255, 0)',
              belowLineFillColorFallingBottom: 'rgba(41, 98, 255, 0)',
              symbolActiveColor: 'rgba(41, 98, 255, 0.12)',
              tabs: [
                {
                  title: 'Indices',
                  symbols: [
                    { s: 'FOREXCOM:SPXUSD', d: 'S&P 500 Index' },
                    { s: 'FOREXCOM:NSXUSD', d: 'US 100 Cash CFD' },
                    { s: 'FOREXCOM:DJI', d: 'Dow Jones Industrial Average Index' },
                    { s: 'INDEX:NKY', d: 'Japan 225' },
                    { s: 'INDEX:DEU40', d: 'DAX Index' },
                    { s: 'FOREXCOM:UKXGBP', d: 'FTSE 100 Index' },
                  ],
                  originalTitle: 'Indices',
                },
                {
                  title: 'Futures',
                  symbols: [
                    { s: 'BMFBOVESPA:ISP1!', d: 'S&P 500' },
                    { s: 'BMFBOVESPA:EUR1!', d: 'Euro' },
                    { s: 'CMCMARKETS:GOLD', d: 'Gold' },
                    { s: 'PYTH:WTI3!', d: 'WTI Crude Oil' },
                    { s: 'BMFBOVESPA:CCM1!', d: 'Corn' },
                  ],
                  originalTitle: 'Futures',
                },
                {
                  title: 'Bonds',
                  symbols: [
                    { s: 'EUREX:FGBL1!', d: 'Euro Bund' },
                    { s: 'EUREX:FBTP1!', d: 'Euro BTP' },
                    { s: 'EUREX:FGBM1!', d: 'Euro BOBL' },
                  ],
                  originalTitle: 'Bonds',
                },
                {
                  title: 'Forex',
                  symbols: [
                    { s: 'FX:EURUSD', d: 'EUR to USD' },
                    { s: 'FX:GBPUSD', d: 'GBP to USD' },
                    { s: 'FX:USDJPY', d: 'USD to JPY' },
                    { s: 'FX:USDCHF', d: 'USD to CHF' },
                    { s: 'FX:AUDUSD', d: 'AUD to USD' },
                    { s: 'FX:USDCAD', d: 'USD to CAD' },
                  ],
                  originalTitle: 'Forex',
                },
              ],
              width: '100%',
              height: '100%',
              showSymbolLogo: true,
              showChart: true,
            }}
            className="ov-widget--top-panel"
          />
        </div>
        <div className="ov-cell">
          <h2 className="ov-section__title">Economic Calendar</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-events.js"
            config={{
              colorTheme: tvTheme,
              isTransparent: false,
              locale: 'en',
              countryFilter: 'ar,au,br,ca,cn,fr,de,in,id,it,jp,kr,mx,ru,sa,za,tr,gb,us,eu',
              importanceFilter: '-1,0,1',
              width: '100%',
              height: '100%',
            }}
            className="ov-widget--top-panel"
          />
        </div>
        <div className="ov-cell">
          <h2 className="ov-section__title">Top Stories</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-timeline.js"
            config={{
              displayMode: 'regular',
              feedMode: 'all_symbols',
              colorTheme: tvTheme,
              isTransparent: false,
              locale: 'en',
              width: '100%',
              height: '100%',
            }}
            className="ov-widget--top-panel"
          />
        </div>
      </section>

      {/* ── Row 1: Market Summary Strip ────────────────── */}
      <section className="ov-section ov-section--full">
        <h2 className="ov-section__title">Market Summary</h2>
        <CustomElementWidget
          scriptSrc="https://widgets.tradingview-widget.com/w/en/tv-market-summary.js"
          tag="tv-market-summary"
          attrs={{
            direction: 'horizontal',
            theme: tvTheme,
            transparent: '',
          }}
          className="ov-widget--summary-strip"
        />
      </section>

      {/* ── Row 2: Custom Market Summary + Crypto Movers ── */}
      <section className="ov-section ov-section--row2">
        <div className="ov-cell">
          <h2 className="ov-section__title">Custom Watchlist</h2>
          <CustomElementWidget
            scriptSrc="https://widgets.tradingview-widget.com/w/en/tv-market-summary.js"
            tag="tv-market-summary"
            attrs={{
              'symbol-sectors': JSON.stringify([
                { sectionName: 'Stocks', symbols: ['NASDAQ:AAPL', 'NASDAQ:ADBE', 'NASDAQ:NVDA', 'NASDAQ:TSLA'] },
                { sectionName: 'Crypto', symbols: ['BITSTAMP:BTCUSD', 'BITSTAMP:ETHUSD', 'CRYPTO:XRPUSD'] },
                { sectionName: 'Indices', symbols: ['FOREXCOM:SPXUSD', 'FOREXCOM:NSXUSD', 'FOREXCOM:DJI', 'FOREXCOM:UKXGBP'] },
              ]),
              'time-frame': '1M',
              'show-time-range': '',
              direction: 'horizontal',
              'item-size': 'compact',
              mode: 'custom',
              theme: tvTheme,
              transparent: '',
            }}
            className="ov-widget--summary-custom"
          />
        </div>
        <div className="ov-cell">
          <h2 className="ov-section__title">Crypto Movers</h2>
          <CustomElementWidget
            scriptSrc="https://widgets.tradingview-widget.com/w/en/tv-market-summary.js"
            tag="tv-market-summary"
            attrs={{
              'time-frame': '1M',
              'show-time-range': '',
              direction: 'horizontal',
              'item-size': 'compact',
              'assets-type': 'crypto',
              theme: tvTheme,
              transparent: '',
            }}
            className="ov-widget--summary-movers"
          />
        </div>
      </section>

      {/* ── Row 3: Economic Map + Market Overview ──────── */}
      <section className="ov-section ov-section--row3">
        <div className="ov-cell">
          <h2 className="ov-section__title">Economic Map (GDP)</h2>
          <CustomElementWidget
            scriptSrc="https://widgets.tradingview-widget.com/w/en/tv-economic-map.js"
            tag="tv-economic-map"
            attrs={{ theme: tvTheme }}
            className="ov-widget--econ-map"
          />
        </div>
        <div className="ov-cell">
          <h2 className="ov-section__title">World Markets</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js"
            config={{
              colorTheme: tvTheme,
              dateRange: '12M',
              locale: 'en',
              isTransparent: false,
              showFloatingTooltip: false,
              plotLineColorGrowing: 'rgba(41, 98, 255, 1)',
              plotLineColorFalling: 'rgba(41, 98, 255, 1)',
              gridLineColor: 'rgba(240, 243, 250, 0)',
              scaleFontColor: '#DBDBDB',
              belowLineFillColorGrowing: 'rgba(41, 98, 255, 0.12)',
              belowLineFillColorFalling: 'rgba(41, 98, 255, 0.12)',
              belowLineFillColorGrowingBottom: 'rgba(41, 98, 255, 0)',
              belowLineFillColorFallingBottom: 'rgba(41, 98, 255, 0)',
              symbolActiveColor: 'rgba(41, 98, 255, 0.12)',
              tabs: [
                {
                  title: 'Indices',
                  symbols: [
                    { s: 'FOREXCOM:SPXUSD', d: 'S&P 500 Index' },
                    { s: 'FOREXCOM:NSXUSD', d: 'US 100 Cash CFD' },
                    { s: 'FOREXCOM:DJI', d: 'Dow Jones' },
                    { s: 'INDEX:NKY', d: 'Japan 225' },
                    { s: 'INDEX:DEU40', d: 'DAX Index' },
                    { s: 'FOREXCOM:UKXGBP', d: 'FTSE 100' },
                  ],
                  originalTitle: 'Indices',
                },
                {
                  title: 'Futures',
                  symbols: [
                    { s: 'BMFBOVESPA:ISP1!', d: 'S&P 500' },
                    { s: 'BMFBOVESPA:EUR1!', d: 'Euro' },
                    { s: 'CMCMARKETS:GOLD', d: 'Gold' },
                    { s: 'PYTH:WTI3!', d: 'WTI Crude Oil' },
                    { s: 'BMFBOVESPA:CCM1!', d: 'Corn' },
                  ],
                  originalTitle: 'Futures',
                },
                {
                  title: 'Bonds',
                  symbols: [
                    { s: 'EUREX:FGBL1!', d: 'Euro Bund' },
                    { s: 'EUREX:FBTP1!', d: 'Euro BTP' },
                    { s: 'EUREX:FGBM1!', d: 'Euro BOBL' },
                  ],
                  originalTitle: 'Bonds',
                },
                {
                  title: 'Forex',
                  symbols: [
                    { s: 'FX:EURUSD', d: 'EUR to USD' },
                    { s: 'FX:GBPUSD', d: 'GBP to USD' },
                    { s: 'FX:USDJPY', d: 'USD to JPY' },
                    { s: 'FX:USDCHF', d: 'USD to CHF' },
                    { s: 'FX:AUDUSD', d: 'AUD to USD' },
                    { s: 'FX:USDCAD', d: 'USD to CAD' },
                  ],
                  originalTitle: 'Forex',
                },
              ],
              width: '100%',
              height: '100%',
              showSymbolLogo: true,
              showChart: true,
            }}
            className="ov-widget--market-overview"
          />
        </div>
      </section>

      {/* ── Row 4: Stock Heatmap + Crypto Heatmap ──────── */}
      <section className="ov-section ov-section--row4">
        <div className="ov-cell">
          <h2 className="ov-section__title">Stock Heatmap (S&P 500)</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-stock-heatmap.js"
            config={{
              dataSource: 'SPX500',
              blockSize: 'market_cap_basic',
              blockColor: 'change',
              grouping: 'sector',
              locale: 'en',
              colorTheme: tvTheme,
              hasTopBar: false,
              isDataSetEnabled: false,
              isZoomEnabled: true,
              hasSymbolTooltip: true,
              isMonoSize: false,
              width: '100%',
              height: '100%',
            }}
            className="ov-widget--heatmap"
          />
        </div>
        <div className="ov-cell">
          <h2 className="ov-section__title">Crypto Heatmap</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-crypto-coins-heatmap.js"
            config={{
              dataSource: 'Crypto',
              blockSize: 'market_cap_calc',
              blockColor: '24h_close_change|5',
              locale: 'en',
              colorTheme: tvTheme,
              hasTopBar: false,
              isDataSetEnabled: false,
              isZoomEnabled: true,
              hasSymbolTooltip: true,
              isMonoSize: false,
              width: '100%',
              height: '100%',
            }}
            className="ov-widget--heatmap"
          />
        </div>
      </section>

      {/* ── Row 5: ETF Heatmap ─────────────────────────── */}
      <section className="ov-section ov-section--full">
        <h2 className="ov-section__title">ETF Heatmap</h2>
        <EmbedWidget
          scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-etf-heatmap.js"
          config={{
            dataSource: 'AllUSEtf',
            blockSize: 'volume',
            blockColor: 'change',
            grouping: 'asset_class',
            locale: 'en',
            colorTheme: tvTheme,
            hasTopBar: false,
            isDataSetEnabled: false,
            isZoomEnabled: true,
            hasSymbolTooltip: true,
            isMonoSize: false,
            width: '100%',
            height: '100%',
          }}
          className="ov-widget--heatmap-full"
        />
      </section>

      {/* ── Row 6: Forex Cross Rates + Forex Heatmap ──── */}
      <section className="ov-section ov-section--row6">
        <div className="ov-cell">
          <h2 className="ov-section__title">Forex Cross Rates</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-forex-cross-rates.js"
            config={{
              colorTheme: tvTheme,
              isTransparent: false,
              locale: 'en',
              currencies: ['EUR', 'USD', 'JPY', 'GBP', 'CHF', 'AUD', 'CAD', 'NZD', 'CNY'],
              backgroundColor: bgColor,
              width: '100%',
              height: '100%',
            }}
            className="ov-widget--forex"
          />
        </div>
        <div className="ov-cell">
          <h2 className="ov-section__title">Forex Heatmap</h2>
          <EmbedWidget
            scriptSrc="https://s3.tradingview.com/external-embedding/embed-widget-forex-heat-map.js"
            config={{
              colorTheme: tvTheme,
              isTransparent: false,
              locale: 'en',
              currencies: ['EUR', 'USD', 'JPY', 'GBP', 'CHF', 'AUD', 'CAD', 'NZD', 'CNY'],
              backgroundColor: bgColor,
              width: '100%',
              height: '100%',
            }}
            className="ov-widget--forex"
          />
        </div>
      </section>
    </div>
  );
};
