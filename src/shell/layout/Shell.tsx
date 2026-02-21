/* ============================================================
   APP SHELL — top-level layout container
   ============================================================
   Structure:
   ┌──────────────────────────────────────────────┐
   │  TopBar (global nav + status)                │
   ├────────┬─────────────────────────────────────┤
   │        │                                     │
   │ Side   │     Main Content Area               │
   │ bar    │     (routed views)                  │
   │        │                                     │
   ├────────┴─────────────────────────────────────┤
   │  StatusBar (data status, calc status)        │
   └──────────────────────────────────────────────┘
   ============================================================ */

import { type FC } from 'react';
import { TickerTape } from './TickerTape';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { StatusBar } from './StatusBar';
import { MainContent } from './MainContent';
import { useUIStore, useThemeStore } from '../../stores';
import './Shell.css';

export const Shell: FC = () => {
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const tickerVisible = useThemeStore((s) => s.tickerTapeVisible);

  return (
    <div
      className="shell"
      data-sidebar={sidebarCollapsed ? 'collapsed' : 'expanded'}
      data-ticker={tickerVisible ? 'visible' : 'hidden'}
    >
      {tickerVisible && <TickerTape />}
      <TopBar />
      <Sidebar />
      <MainContent />
      <StatusBar />
    </div>
  );
};
