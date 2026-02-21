/* ============================================================
   RESULTS CHART PANEL — Browse & visualize exported results
   ============================================================
   Lists all exported results from the results store.
   Shows a data preview table for the selected result.
   ============================================================ */

import { type FC, useState, useMemo } from 'react';
import { useResultsStore } from '../../../stores/results/resultsStore';

export const ResultsChartPanel: FC = () => {
  const results = useResultsStore((s) => s.results);
  const activeResultId = useResultsStore((s) => s.activeResultId);
  const setActiveResult = useResultsStore((s) => s.setActiveResult);
  const downloadResultAsCsv = useResultsStore((s) => s.downloadResultAsCsv);
  const removeResult = useResultsStore((s) => s.removeResult);

  const activeResult = useMemo(
    () => results.find((r) => r.id === activeResultId) ?? null,
    [results, activeResultId],
  );

  // Pagination for large datasets
  const PAGE_SIZE = 100;
  const [page, setPage] = useState(0);
  const totalPages = activeResult ? Math.ceil(activeResult.rowCount / PAGE_SIZE) : 0;
  const visibleRows = activeResult
    ? activeResult.rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
    : [];

  if (results.length === 0) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        height: '100%', color: 'var(--text-secondary)', gap: 12, padding: 32,
      }}>
        <span style={{ fontSize: 40, opacity: 0.3 }}>📊</span>
        <p style={{ margin: 0, fontSize: 14 }}>No exported results yet.</p>
        <p style={{ margin: 0, fontSize: 12, opacity: 0.7 }}>
          Export a dataset from the Analysis Dashboard to see it here.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* ── Result List (left) ─────────────────────── */}
      <div style={{
        width: 260, minWidth: 200, borderRight: '1px solid var(--border-color)',
        overflowY: 'auto', padding: '8px 0',
      }}>
        <div style={{
          padding: '4px 12px 8px', fontSize: 11, fontWeight: 600,
          color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em',
        }}>
          Exported Results ({results.length})
        </div>
        {results.map((r) => (
          <button
            key={r.id}
            onClick={() => { setActiveResult(r.id); setPage(0); }}
            style={{
              display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer',
              padding: '6px 12px', border: 'none',
              background: activeResultId === r.id ? 'var(--accent-bg, rgba(59, 130, 246, 0.15))' : 'transparent',
              borderLeft: activeResultId === r.id ? '3px solid var(--accent-color, #3b82f6)' : '3px solid transparent',
              color: 'var(--text-primary)',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.3, wordBreak: 'break-word' }}>
              {r.name}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>
              {r.rowCount} × {r.columnCount} · {new Date(r.exportedAt).toLocaleString()}
            </div>
          </button>
        ))}
      </div>

      {/* ── Result Detail (right) ──────────────────── */}
      <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        {activeResult ? (
          <>
            {/* Header */}
            <div style={{
              padding: '8px 16px', borderBottom: '1px solid var(--border-color)',
              display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{activeResult.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  {activeResult.rowCount} rows × {activeResult.columnCount} cols ·
                  Sources: {activeResult.sourceDatasets.join(', ')} ·
                  {activeResult.mergeStrategy}
                  {activeResult.fillStrategy !== 'inner' ? ` (${activeResult.fillStrategy})` : ''}
                </div>
              </div>
              <button
                onClick={() => downloadResultAsCsv(activeResult.id)}
                style={{
                  background: 'var(--accent-color, #3b82f6)', border: 'none', color: '#fff',
                  padding: '4px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 12,
                }}
              >
                ⬇ CSV
              </button>
              <button
                onClick={() => { removeResult(activeResult.id); setActiveResult(null); }}
                style={{
                  background: 'none', border: '1px solid var(--border-color)',
                  color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: 4,
                  cursor: 'pointer', fontSize: 12,
                }}
              >
                ×
              </button>
            </div>

            {/* Data Table */}
            <div style={{ flex: 1, overflow: 'auto' }}>
              <table style={{
                width: '100%', borderCollapse: 'collapse', fontSize: 11,
                fontFamily: 'var(--font-mono, monospace)',
              }}>
                <thead>
                  <tr>
                    <th style={{
                      position: 'sticky', top: 0, background: 'var(--bg-secondary, #1e1e2e)',
                      padding: '4px 8px', borderBottom: '2px solid var(--border-color)',
                      textAlign: 'right', color: 'var(--text-secondary)', fontSize: 10,
                      fontWeight: 400, minWidth: 30,
                    }}>
                      #
                    </th>
                    {activeResult.headers.map((h, i) => (
                      <th key={i} style={{
                        position: 'sticky', top: 0, background: 'var(--bg-secondary, #1e1e2e)',
                        padding: '4px 8px', borderBottom: '2px solid var(--border-color)',
                        textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap',
                      }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row, ri) => (
                    <tr key={ri} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{
                        padding: '2px 8px', textAlign: 'right',
                        color: 'var(--text-secondary)', fontSize: 10,
                      }}>
                        {page * PAGE_SIZE + ri + 1}
                      </td>
                      {row.map((cell, ci) => (
                        <td key={ci} style={{
                          padding: '2px 8px', textAlign: 'right',
                          fontVariantNumeric: 'tabular-nums',
                        }}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '6px 16px', borderTop: '1px solid var(--border-color)', fontSize: 12, flexShrink: 0,
              }}>
                <button
                  onClick={() => setPage(Math.max(0, page - 1))}
                  disabled={page === 0}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: page > 0 ? 'pointer' : 'not-allowed' }}
                >
                  ◀
                </button>
                <span style={{ color: 'var(--text-secondary)' }}>
                  Page {page + 1} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                  disabled={page >= totalPages - 1}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: page < totalPages - 1 ? 'pointer' : 'not-allowed' }}
                >
                  ▶
                </button>
              </div>
            )}
          </>
        ) : (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            height: '100%', color: 'var(--text-secondary)', fontSize: 13,
          }}>
            Select a result from the list to preview its data.
          </div>
        )}
      </div>
    </div>
  );
};
