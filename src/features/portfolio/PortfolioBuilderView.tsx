/* ============================================================
   PORTFOLIO BUILDER VIEW
   ============================================================
   Construct, optimize, and analyze portfolios.
   Constraints, weights, frontier, risk/return.
   ============================================================ */

import { type FC } from 'react';
import { Panel } from '../../components';

export const PortfolioBuilderView: FC = () => {
  return (
    <div className="view-grid view-grid--portfolio">
      <Panel
        title="Portfolio Composition"
        subtitle="Positions & Weights"
        className="view-grid__composition"
        empty
        emptyMessage="Add assets to build a portfolio."
      >
        <div />
      </Panel>

      <Panel
        title="Constraints"
        className="view-grid__constraints"
        empty
        emptyMessage="Define weight bounds, group constraints, etc."
      >
        <div />
      </Panel>

      <Panel
        title="Optimization"
        subtitle="Objective & Frontier"
        className="view-grid__optimization"
        empty
        emptyMessage="Configure an optimization objective to begin."
      >
        <div />
      </Panel>

      <Panel
        title="Risk & Attribution"
        className="view-grid__risk"
        empty
        emptyMessage="Optimize or load a portfolio to see risk decomposition."
      >
        <div />
      </Panel>
    </div>
  );
};
