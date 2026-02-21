/* ============================================================
   STOCK HEADER — banner with key metrics for selected stock
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../stores';
import { extractLastPrice } from '../stockDataAdapter';
import type { StockSummary, StockProfile, StockHistorical } from '../../../domain/stockData.types';

export const StockHeader: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);

  if (!selectedSymbol) return null;

  const data = cache[selectedSymbol];
  const summary = data?.summary as StockSummary | null | undefined;
  const profile = data?.profile as StockProfile | null | undefined;
  const historical = data?.historical as StockHistorical | null | undefined;

  const companyName = profile?.company_profile
    ? getShortName(profile)
    : selectedSymbol;

  const sector = profile?.company_profile?.sector ?? '—';
  const industry = profile?.company_profile?.industry ?? '—';
  const lastPrice = extractLastPrice(historical ?? null);

  const valuation = summary?.sections?.valuation_measures?.data;
  const marketCap = valuation?.market_cap?.value ?? '—';
  const trailingPE = valuation?.['trailing_p/e']?.value ?? valuation?.trailing_pe?.value ?? '—';
  const forwardPE = valuation?.['forward_p/e']?.value ?? valuation?.forward_pe?.value ?? '—';

  const highlights = summary?.sections?.financial_highlights?.data;
  const profitMargin = highlights?.profit_margin?.value ?? '—';
  const revenue = highlights?.revenue_ttm?.value ?? '—';
  const eps = highlights?.diluted_eps_ttm?.value ?? '—';

  return (
    <div className="stock-header">
      <div className="stock-header__identity">
        <h2 className="stock-header__symbol">{selectedSymbol}</h2>
        <span className="stock-header__name">{companyName}</span>
        <span className="stock-header__tags">
          <span className="stock-header__tag">{sector}</span>
          <span className="stock-header__tag">{industry}</span>
        </span>
      </div>
      <div className="stock-header__metrics">
        <MetricPill label="Price" value={lastPrice} />
        <MetricPill label="Mkt Cap" value={marketCap} />
        <MetricPill label="P/E" value={trailingPE} />
        <MetricPill label="Fwd P/E" value={forwardPE} />
        <MetricPill label="EPS" value={eps} />
        <MetricPill label="Revenue" value={revenue} />
        <MetricPill label="Margin" value={profitMargin} />
      </div>
    </div>
  );
};

// ── Helpers ──────────────────────────────────────────────────

const MetricPill: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="metric-pill">
    <span className="metric-pill__label">{label}</span>
    <span className="metric-pill__value mono">{value}</span>
  </div>
);

function getShortName(profile: StockProfile): string {
  const desc = profile.description;
  if (!desc) return profile.symbol;
  const match = desc.match(
    /^(.+?)\s+(designs|is|provides|develops|operates|manufactures|engages|offers|focuses|serves)/i,
  );
  return match ? match[1] : desc.slice(0, 50);
}
