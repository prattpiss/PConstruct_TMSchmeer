/* ============================================================
   STATUS BAR — system state visibility
   ============================================================
   Always shows: active data, active filters, calc status.
   "User must ALWAYS see the system state." (Principle #10)
   ============================================================ */

import { type FC } from 'react';
import { useDataStore, useUIStore, useStockDataStore } from '../../stores';
import './StatusBar.css';

export const StatusBar: FC = () => {
  const activeDataSetId = useDataStore((s) => s.activeDataSetId);
  const dataSets = useDataStore((s) => s.dataSets);
  const activeDs = activeDataSetId ? dataSets[activeDataSetId] : null;
  const setActiveView = useUIStore((s) => s.setActiveView);
  const catalogLength = useStockDataStore((s) => s.catalog.length);

  return (
    <footer className="statusbar">
      <div className="statusbar__left">
        <span className="statusbar__item">
          <span className="statusbar__label">Data:</span>
          <span className="statusbar__value">
            {activeDs ? activeDs.name : 'No dataset loaded'}
          </span>
        </span>
        <span className="statusbar__separator">│</span>
        <span className="statusbar__item">
          <span className="statusbar__label">Series:</span>
          <span className="statusbar__value">
            {activeDs ? activeDs.series.length : 0}
          </span>
        </span>
      </div>
      <div className="statusbar__right">
        <button
          className="statusbar__inspector-btn"
          onClick={() => setActiveView('dataset-inspector')}
          title="Open Dataset Inspector — aggregated sector/industry analysis"
        >
          Inspector{catalogLength > 0 ? ` (${catalogLength})` : ''}
        </button>
        <span className="statusbar__separator">│</span>
        <span className="statusbar__item statusbar__item--ready">
          Ready
        </span>
      </div>
    </footer>
  );
};
