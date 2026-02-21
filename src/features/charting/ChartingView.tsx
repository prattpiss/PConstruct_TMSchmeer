/* ============================================================
   CHARTING VIEW — Sub-Tab Container
   ============================================================
   Three sub-tabs:
     1. TradingView  — full embedded TradingView Advanced Chart
     2. Visualizer   — data visualizer (lightweight-charts + recharts)
     3. Split View   — both side by side
   ============================================================ */

import { type FC, useState } from 'react';
import { TradingViewPanel } from './components/TradingViewPanel';
import { DataVisualizerPanel } from './components/DataVisualizerPanel';
import { SplitChartView } from './components/SplitChartView';
import { ResultsChartPanel } from './components/ResultsChartPanel';
import './ChartingView.css';

type ChartingTab = 'tradingview' | 'visualizer' | 'split' | 'results';

interface TabDef {
  id: ChartingTab;
  label: string;
  shortcut: string;
}

const TABS: TabDef[] = [
  { id: 'tradingview', label: 'TradingView',     shortcut: '1' },
  { id: 'visualizer',  label: 'Data Visualizer', shortcut: '2' },
  { id: 'split',       label: 'Split View',      shortcut: '3' },
  { id: 'results',     label: 'Results',          shortcut: '4' },
];

export const ChartingView: FC = () => {
  const [activeTab, setActiveTab] = useState<ChartingTab>('tradingview');

  return (
    <div className="view-grid view-grid--charting">
      {/* ── Sub-Tab Bar ──────────────────────────────── */}
      <nav className="charting-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`charting-tabs__btn ${
              activeTab === tab.id ? 'charting-tabs__btn--active' : ''
            }`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            <kbd className="charting-tabs__kbd">{tab.shortcut}</kbd>
          </button>
        ))}
      </nav>

      {/* ── Tab Content ──────────────────────────────── */}
      <div className="charting-content">
        {activeTab === 'tradingview' && <TradingViewPanel />}
        {activeTab === 'visualizer' && <DataVisualizerPanel />}
        {activeTab === 'split' && <SplitChartView />}
        {activeTab === 'results' && <ResultsChartPanel />}
      </div>
    </div>
  );
};
