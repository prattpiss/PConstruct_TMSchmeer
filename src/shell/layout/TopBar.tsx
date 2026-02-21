/* ============================================================
   TOP BAR — global navigation + system status
   ============================================================ */

import { type FC } from 'react';
import { useUIStore, useThemeStore } from '../../stores';
import type { NavigationView } from '../../domain';
import './TopBar.css';

const NAV_ITEMS: Array<{ view: NavigationView; label: string; shortcut: string }> = [
  { view: 'overview',             label: 'Overview',   shortcut: 'F1' },
  { view: 'data-explorer',        label: 'Explorer',   shortcut: 'F2' },
  { view: 'financial-data',       label: 'Fin-Data',   shortcut: 'F3' },
  { view: 'charting',             label: 'Charting',   shortcut: 'F4' },
  { view: 'data-scraper',         label: 'Scraper',    shortcut: 'F5' },
  { view: 'analysis-dashboard',   label: 'Analysis',   shortcut: 'F6' },
  { view: 'dataset-inspector',    label: 'Inspector',  shortcut: 'F9' },
  { view: 'portfolio-builder',    label: 'Portfolio',  shortcut: 'F7' },
  { view: 'reporting',            label: 'Reports',    shortcut: 'F8' },
  { view: 'settings',             label: 'Settings',   shortcut: 'F10' },
];

export const TopBar: FC = () => {
  const activeView = useUIStore((s) => s.activeView);
  const setActiveView = useUIStore((s) => s.setActiveView);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  const themeId = useThemeStore((s) => s.themeId);
  const setTheme = useThemeStore((s) => s.setTheme);
  const density = useThemeStore((s) => s.density);
  const setDensity = useThemeStore((s) => s.setDensity);
  const viewportMode = useThemeStore((s) => s.viewportMode);
  const setViewportMode = useThemeStore((s) => s.setViewportMode);

  const toggleTheme = () => {
    setTheme(themeId === 'bloomberg-dark' ? 'light' : 'bloomberg-dark');
  };

  const cycleDensity = () => {
    const order = ['compact', 'comfortable', 'spacious'] as const;
    const idx = order.indexOf(density);
    setDensity(order[(idx + 1) % order.length]);
  };

  const toggleViewport = () => {
    setViewportMode(viewportMode === 'fixed' ? 'scrollable' : 'fixed');
  };

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          className="topbar__menu-btn"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          title="Toggle Sidebar"
        >
          ☰
        </button>
        <span className="topbar__brand">PConstruct</span>
      </div>

      <nav className="topbar__nav">
        {NAV_ITEMS.map(({ view, label, shortcut }) => (
          <button
            key={view}
            className={`topbar__nav-item ${activeView === view ? 'topbar__nav-item--active' : ''}`}
            onClick={() => setActiveView(view)}
            title={`${label} (${shortcut})`}
          >
            <span className="topbar__nav-label">{label}</span>
            <span className="topbar__nav-shortcut">{shortcut}</span>
          </button>
        ))}
      </nav>

      <div className="topbar__right">
        {/* Quick actions — shortcuts to settings */}
        <button className="topbar__quick-btn" onClick={toggleTheme} title="Toggle Theme">
          {themeId === 'bloomberg-dark' ? '◑' : '◐'}
        </button>
        <button className="topbar__quick-btn" onClick={cycleDensity} title={`Density: ${density}`}>
          {density === 'compact' ? '▤' : density === 'comfortable' ? '▥' : '▦'}
        </button>
        <button className="topbar__quick-btn" onClick={toggleViewport} title={`Viewport: ${viewportMode}`}>
          {viewportMode === 'fixed' ? '⊟' : '⊞'}
        </button>
      </div>
    </header>
  );
};
