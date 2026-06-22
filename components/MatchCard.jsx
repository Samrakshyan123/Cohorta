'use client';

import CompatRing from './CompatRing';

const ACCENT_BY_COLOR = {
  violet: '#7c5cfc', pink: '#ff4fd8', cyan: '#3ee6c4', amber: '#ffb648',
};

function initials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

export default function MatchCard({ match, onConnect, onViewProfile }) {
  const { user, score, sharedCourses, connectionStatus, connectionDirection, breakdown } = match;
  const avColor = ACCENT_BY_COLOR[user?.avatarColor] || '#7c5cfc';

  const courses = (() => {
    try { return JSON.parse(user?.courses || '[]'); } catch { return []; }
  })();

  let connectLabel = 'Connect';
  let connectDisabled = false;
  if (connectionStatus === 'pending') {
    connectLabel = connectionDirection === 'outgoing' ? 'Requested' : 'Respond';
    connectDisabled = connectionDirection === 'outgoing';
  } else if (connectionStatus === 'accepted') {
    connectLabel = 'Connected ✓';
    connectDisabled = true;
  }

  return (
    <div className="match-card">
      <div className="match-top">
        <div className="av" style={{ background: avColor, color: '#08090f', fontWeight: 700, fontSize: '.78rem' }}>
          {initials(user?.name)}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: '.95rem' }}>{user?.name}</div>
          <div className="match-meta">{user?.major} · {user?.year}</div>
        </div>
        <CompatRing score={score} />
      </div>

      {sharedCourses?.length > 0 && (
        <div className="match-courses">
          {sharedCourses.slice(0, 3).map(c => (
            <span className="tag" key={c}>{c}</span>
          ))}
          {courses.length > 3 && <span className="tag">+{courses.length - 3}</span>}
        </div>
      )}

      {breakdown && (
        <div className="breakdown-bars">
          {breakdown.slice(0, 3).map(b => (
            <div key={b.key} className="breakdown-row">
              <span>{b.label}</span>
              <div className="breakdown-track">
                <div className="breakdown-fill" style={{ width: `${b.percent}%` }} />
              </div>
              <span className="breakdown-pct">{b.percent}%</span>
            </div>
          ))}
        </div>
      )}

      <div className="match-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => onViewProfile?.(match)}>Profile</button>
        <button
          className={`btn btn-sm ${connectionStatus === 'accepted' ? 'btn-ghost' : 'btn-primary'}`}
          disabled={connectDisabled}
          onClick={() => !connectDisabled && onConnect?.(match)}
        >
          {connectLabel}
        </button>
      </div>
    </div>
  );
}
