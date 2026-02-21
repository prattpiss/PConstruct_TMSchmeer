/* ============================================================
   REPORTING VIEW
   ============================================================
   Generate, export, and version reports from analyses.
   ============================================================ */

import { type FC } from 'react';
import { Panel } from '../../components';

export const ReportingView: FC = () => {
  return (
    <div className="view-grid view-grid--reporting">
      <Panel
        title="Report Builder"
        subtitle="Compose report sections"
        className="view-grid__builder"
        empty
        emptyMessage="Add analysis results or charts to build a report."
      >
        <div />
      </Panel>

      <Panel
        title="Preview"
        className="view-grid__preview"
        empty
        emptyMessage="No report content to preview."
      >
        <div />
      </Panel>
    </div>
  );
};
