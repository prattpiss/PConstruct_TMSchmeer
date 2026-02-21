/* ============================================================
   MOCK DATA ADAPTER
   ============================================================
   Generates realistic dummy financial time series for
   development and testing. No real data sources needed yet.

   Later replaced by real API adapters — same interface.
   ============================================================ */

import type {
  DataSet,
  TimeSeries,
  TimeSeriesSchema,
  DataPoint,
  ColumnMeta,
} from '../../domain';

// ── Helpers ─────────────────────────────────────────────────

let idCounter = 0;
const uid = (prefix: string) => `${prefix}_${++idCounter}_${Date.now().toString(36)}`;

/** Simple seeded pseudo-random (reproducible) */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Generate trading days (skip weekends) */
function tradingDays(startDate: Date, count: number): number[] {
  const days: number[] = [];
  const d = new Date(startDate);
  while (days.length < count) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) {
      days.push(d.getTime());
    }
    d.setDate(d.getDate() + 1);
  }
  return days;
}

/** Geometric Brownian Motion for realistic price paths */
function generatePriceSeries(
  days: number[],
  startPrice: number,
  annualReturn: number,
  annualVol: number,
  seed: number,
): number[] {
  const rng = seededRandom(seed);
  const dt = 1 / 252;
  const drift = (annualReturn - 0.5 * annualVol ** 2) * dt;
  const diffusion = annualVol * Math.sqrt(dt);
  const prices: number[] = [startPrice];

  for (let i = 1; i < days.length; i++) {
    // Box-Muller for normal distribution
    const u1 = rng();
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const prevPrice = prices[i - 1];
    prices.push(prevPrice * Math.exp(drift + diffusion * z));
  }
  return prices;
}

// ── Mock Assets ─────────────────────────────────────────────

interface MockAssetConfig {
  ticker: string;
  name: string;
  startPrice: number;
  annualReturn: number;
  annualVol: number;
  seed: number;
}

const MOCK_ASSETS: MockAssetConfig[] = [
  { ticker: 'AAPL',  name: 'Apple Inc.',           startPrice: 150, annualReturn: 0.12, annualVol: 0.25, seed: 42 },
  { ticker: 'MSFT',  name: 'Microsoft Corp.',      startPrice: 280, annualReturn: 0.15, annualVol: 0.22, seed: 43 },
  { ticker: 'GOOGL', name: 'Alphabet Inc.',        startPrice: 120, annualReturn: 0.10, annualVol: 0.28, seed: 44 },
  { ticker: 'AMZN',  name: 'Amazon.com Inc.',      startPrice: 130, annualReturn: 0.08, annualVol: 0.30, seed: 45 },
  { ticker: 'JPM',   name: 'JPMorgan Chase & Co.', startPrice: 145, annualReturn: 0.09, annualVol: 0.20, seed: 46 },
  { ticker: 'GS',    name: 'Goldman Sachs Group',  startPrice: 350, annualReturn: 0.11, annualVol: 0.24, seed: 47 },
  { ticker: 'BRK.B', name: 'Berkshire Hathaway B', startPrice: 310, annualReturn: 0.10, annualVol: 0.15, seed: 48 },
  { ticker: 'V',     name: 'Visa Inc.',            startPrice: 230, annualReturn: 0.13, annualVol: 0.19, seed: 49 },
];

// ── Public API ──────────────────────────────────────────────

/** Generate a complete mock DataSet with multiple assets */
export function generateMockDataSet(
  numDays: number = 504, // ~2 years of trading days
  startDate: Date = new Date('2024-01-02'),
): DataSet {
  const days = tradingDays(startDate, numDays);

  const series: TimeSeries[] = MOCK_ASSETS.map((asset) => {
    const prices = generatePriceSeries(days, asset.startPrice, asset.annualReturn, asset.annualVol, asset.seed);

    // Calculate returns
    const returns: (number | null)[] = [null];
    for (let i = 1; i < prices.length; i++) {
      returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
    }

    const columns: ColumnMeta[] = [
      {
        id: `${asset.ticker}_price`,
        label: `${asset.ticker} Price`,
        scaleLevel: 'ratio',
        dataType: 'price',
        currency: 'USD',
        decimals: 2,
      },
      {
        id: `${asset.ticker}_return`,
        label: `${asset.ticker} Return`,
        scaleLevel: 'ratio',
        dataType: 'return',
        decimals: 4,
        unit: '%',
      },
    ];

    const schema: TimeSeriesSchema = {
      id: uid('schema'),
      name: `${asset.ticker} - ${asset.name}`,
      assetClass: 'equity',
      frequency: 'daily',
      calendar: 'NYSE',
      currency: 'USD',
      missingDataPolicy: 'ffill',
      columns,
      schemaVersion: 1,
    };

    const data: DataPoint[] = days.map((ts, i) => ({
      timestamp: ts,
      values: {
        [`${asset.ticker}_price`]: Math.round(prices[i] * 100) / 100,
        [`${asset.ticker}_return`]: returns[i] !== null ? Math.round(returns[i]! * 10000) / 10000 : null,
      },
    }));

    return { schema, data };
  });

  return {
    id: uid('ds'),
    name: 'US Equities (Mock)',
    layer: 'raw',
    series,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}
