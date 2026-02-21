/* ============================================================
   SPLIT CHART VIEW
   ============================================================
   Side-by-side layout:
     Left  → TradingView Advanced Chart
     Right → Data Visualizer
   Resizable via a drag handle.
   ============================================================ */

import { type FC, useState, useCallback, useRef } from 'react';
import { TradingViewPanel } from './TradingViewPanel';
import { DataVisualizerPanel } from './DataVisualizerPanel';

export const SplitChartView: FC = () => {
  const [leftWidth, setLeftWidth] = useState(50); // percentage
  const dragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;

    const onMove = (ev: MouseEvent) => {
      if (!dragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setLeftWidth(Math.max(20, Math.min(80, pct)));
    };

    const onUp = () => {
      dragging.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, []);

  return (
    <div className="split-chart" ref={containerRef}>
      <div className="split-chart__left" style={{ width: `${leftWidth}%` }}>
        <TradingViewPanel />
      </div>
      <div
        className="split-chart__handle"
        onMouseDown={onMouseDown}
        title="Drag to resize"
      />
      <div className="split-chart__right" style={{ width: `${100 - leftWidth}%` }}>
        <DataVisualizerPanel />
      </div>
    </div>
  );
};
