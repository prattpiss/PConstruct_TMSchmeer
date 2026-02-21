/* ============================================================
   PROFILE TAB — Company info, executives, governance, events
   ============================================================ */

import { type FC } from 'react';
import { useStockDataStore } from '../../../../stores';
import type { StockProfile } from '../../../../domain/stockData.types';

export const ProfileTab: FC = () => {
  const selectedSymbol = useStockDataStore((s) => s.selectedSymbol);
  const cache = useStockDataStore((s) => s.cache);

  if (!selectedSymbol) return null;
  const profile = cache[selectedSymbol]?.profile as StockProfile | null | undefined;

  if (!profile) {
    return <div className="tab-empty">No profile data available.</div>;
  }

  const cp = profile.company_profile;
  const gov = profile.corporate_governance;

  return (
    <div className="profile-tab">
      {/* Company Info */}
      <div className="profile-section">
        <h3 className="profile-section__title">Company Info</h3>
        <div className="kv-grid">
          <div className="kv-grid__row">
            <span className="kv-grid__label">Address</span>
            <span className="kv-grid__value">{cp.address}</span>
          </div>
          {cp.phone && (
            <div className="kv-grid__row">
              <span className="kv-grid__label">Phone</span>
              <span className="kv-grid__value mono">{cp.phone}</span>
            </div>
          )}
          {cp.website && (
            <div className="kv-grid__row">
              <span className="kv-grid__label">Website</span>
              <span className="kv-grid__value">
                <a href={cp.website} target="_blank" rel="noopener noreferrer">{cp.website}</a>
              </span>
            </div>
          )}
          <div className="kv-grid__row">
            <span className="kv-grid__label">Sector</span>
            <span className="kv-grid__value">{cp.sector}</span>
          </div>
          <div className="kv-grid__row">
            <span className="kv-grid__label">Industry</span>
            <span className="kv-grid__value">{cp.industry}</span>
          </div>
          <div className="kv-grid__row">
            <span className="kv-grid__label">Employees</span>
            <span className="kv-grid__value mono">{cp.full_time_employees_display}</span>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="profile-section">
        <h3 className="profile-section__title">Description</h3>
        <p className="profile-description">{profile.description}</p>
      </div>

      {/* Key Executives */}
      <div className="profile-section">
        <h3 className="profile-section__title">Key Executives</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Title</th>
              <th className="text-right">Pay</th>
              <th className="text-right">Born</th>
            </tr>
          </thead>
          <tbody>
            {profile.key_executives.map((exec, i) => (
              <tr key={i}>
                <td>{exec.name}</td>
                <td className="text-muted">{exec.title}</td>
                <td className="text-right mono">{exec.pay_display ?? '—'}</td>
                <td className="text-right mono">{exec.year_born ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Corporate Governance */}
      {gov && (
        <div className="profile-section">
          <h3 className="profile-section__title">Corporate Governance</h3>
          <div className="governance-scores">
            {gov.quality_score != null && (
              <div className="governance-score">
                <span className="governance-score__label">Overall</span>
                <span className="governance-score__value mono">{gov.quality_score}</span>
              </div>
            )}
            {gov.pillar_scores && (
              <>
                <div className="governance-score">
                  <span className="governance-score__label">Audit</span>
                  <span className="governance-score__value mono">{gov.pillar_scores.audit}</span>
                </div>
                <div className="governance-score">
                  <span className="governance-score__label">Board</span>
                  <span className="governance-score__value mono">{gov.pillar_scores.board}</span>
                </div>
                <div className="governance-score">
                  <span className="governance-score__label">Rights</span>
                  <span className="governance-score__value mono">{gov.pillar_scores.shareholder_rights}</span>
                </div>
                <div className="governance-score">
                  <span className="governance-score__label">Compensation</span>
                  <span className="governance-score__value mono">{gov.pillar_scores.compensation}</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Events */}
      {((profile.upcoming_events?.length ?? 0) > 0 || (profile.recent_events?.length ?? 0) > 0) && (
        <div className="profile-section">
          <h3 className="profile-section__title">Events</h3>
          {(profile.upcoming_events?.length ?? 0) > 0 && (
            <>
              <h4 className="profile-subsection__title">Upcoming</h4>
              <ul className="event-list">
                {profile.upcoming_events!.map((ev, i) => (
                  <li key={i} className="event-list__item">
                    <span className="event-list__date mono">{ev.date}</span>
                    <span className="event-list__title">{ev.title}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {(profile.recent_events?.length ?? 0) > 0 && (
            <>
              <h4 className="profile-subsection__title">Recent</h4>
              <ul className="event-list">
                {profile.recent_events!.slice(0, 5).map((ev, i) => (
                  <li key={i} className="event-list__item">
                    <span className="event-list__date mono">{ev.date}</span>
                    <span className="event-list__title">{ev.title}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
};
