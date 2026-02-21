/* ============================================================
   DATA SCRAPER VIEW
   ============================================================
   Configure, run and monitor data scraping jobs from
   various online sources. Results flow into Data Store.
   ============================================================ */

import { type FC } from 'react';
import { Panel } from '../../components';

export const DataScraperView: FC = () => {
  return (
    <div className="view-grid view-grid--data-scraper">
      {/* ── Sources ───────────────────────────────────── */}
      <Panel
        title="Sources"
        subtitle="Available scrapers"
        className="view-grid__sources"
      >
        <p className="placeholder-text">
          List of configured data sources and scraper definitions
          will appear here.
        </p>
      </Panel>

      {/* ── Configuration ─────────────────────────────── */}
      <Panel
        title="Configuration"
        subtitle="Scraper settings"
        className="view-grid__config"
        defaultCollapsed
      >
        <p className="placeholder-text">
          Scraper parameters, schedules and filters will be
          configurable here.
        </p>
      </Panel>

      {/* ── Output / Results ──────────────────────────── */}
      <Panel
        title="Output"
        subtitle="Scraped data"
        className="view-grid__output"
      >
        <p className="placeholder-text">
          Scraped data results and job logs will be displayed here.
        </p>
      </Panel>
    </div>
  );
};
