'use client';

import { useCallback, useEffect, useState } from 'react';
import MatchCard from '@/components/MatchCard';
import Modal from '@/components/Modal';
import CompatRing from '@/components/CompatRing';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { COURSES, INTENSITIES, GOALS } from '@/lib/catalog';

const ACCENT_BY_COLOR = { violet:'#7c5cfc', pink:'#ff4fd8', cyan:'#3ee6c4', amber:'#ffb648' };
function initials(n) { return (n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }

function ProfileModal({ match, onClose, onConnect }) {
  if (!match) return null;
  const { user, score, breakdown, sharedCourses, connectionStatus, connectionDirection } = match;
  const avColor = ACCENT_BY_COLOR[user?.avatarColor] || '#7c5cfc';
  const courses = (() => { try { return JSON.parse(user?.courses || '[]'); } catch { return []; } })();
  const avail = (() => { try { return JSON.parse(user?.availability || '{}'); } catch { return {}; } })();
  const freeDays = Object.keys(avail).filter(d => avail[d]?.length > 0);

  let connectLabel = 'Connect';
  let connectDisabled = false;
  if (connectionStatus === 'pending') {
    connectLabel = connectionDirection === 'outgoing' ? 'Requested' : 'Respond';
    connectDisabled = connectionDirection === 'outgoing';
  } else if (connectionStatus === 'accepted') {
    connectLabel = 'Connected ✓'; connectDisabled = true;
  }

  const goalLabel = GOALS.find(g => g.key === user?.goal)?.label || user?.goal;
  const styleLabel = (() => {
    const map = { visual:'Visual', verbal:'Verbal', handsOn:'Hands-on', group:'Group' };
    return map[user?.learningStyle] || user?.learningStyle;
  })();
  const intensityLabel = INTENSITIES.find(i => i.key === user?.intensity)?.label || user?.intensity;

  return (
    <Modal open onClose={onClose} title="Student Profile" maxWidth={520}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          <button className="btn btn-primary" disabled={connectDisabled}
            onClick={() => { onConnect(match); onClose(); }}>{connectLabel}</button>
        </>
      }
    >
      <div className="profile-modal-top">
        <div className="profile-modal-av" style={{ background: avColor }}>{initials(user?.name)}</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{user?.name}</div>
          <div style={{ fontSize: '.8rem', color: 'var(--text-2)' }}>{user?.major} · {user?.year}</div>
        </div>
        <div style={{ marginLeft: 'auto' }}><CompatRing score={score} size={60} /></div>
      </div>

      {user?.bio && <div className="profile-bio">{user.bio}</div>}

      <div style={{ display:'flex', gap:'.6rem', flexWrap:'wrap', marginBottom:'1.2rem' }}>
        {styleLabel && <span className="tag">{styleLabel}</span>}
        {intensityLabel && <span className="tag">{intensityLabel}</span>}
        {goalLabel && <span className="tag">{goalLabel}</span>}
      </div>

      <div className="profile-section-title">Courses</div>
      <div className="match-courses">
        {courses.map(c => (
          <span key={c} className="tag"
            style={sharedCourses?.includes(c) ? { borderColor:'var(--accent)', color:'var(--accent)' } : {}}>
            {c}
          </span>
        ))}
      </div>

      {freeDays.length > 0 && (
        <>
          <div className="profile-section-title">Available</div>
          <div className="match-courses">
            {freeDays.map(d => (
              <span key={d} className="tag">{d}: {avail[d].join(', ')}</span>
            ))}
          </div>
        </>
      )}

      <div className="profile-section-title">Why you match — signal breakdown</div>
      <div className="signal-grid">
        {breakdown?.map(b => (
          <div key={b.key} className="breakdown-row">
            <span style={{ width: 140 }}>{b.label}</span>
            <div className="breakdown-track"><div className="breakdown-fill" style={{ width:`${b.percent}%` }} /></div>
            <span className="breakdown-pct">{b.percent}%</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export default function MatchesPage() {
  const toast = useToast();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
  const [filterIntensity, setFilterIntensity] = useState('');
  const [filterGoal, setFilterGoal] = useState('');
  const [profileMatch, setProfileMatch] = useState(null);

  const load = useCallback(async () => {
    try {
      const { matches } = await api.get('/api/matches');
      setMatches(matches);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleConnect(match) {
    try {
      await api.post('/api/connections', { recipientId: match.userId });
      toast(`Connection request sent to ${match.user.name}!`, 'var(--cyan)');
      load();
    } catch (err) {
      toast(err.message, 'var(--pink)');
    }
  }

  const filtered = matches.filter(m => {
    const u = m.user;
    if (q && !u.name.toLowerCase().includes(q.toLowerCase()) &&
        !JSON.parse(u.courses || '[]').some(c => c.toLowerCase().includes(q.toLowerCase()))) return false;
    if (filterCourse && !JSON.parse(u.courses || '[]').includes(filterCourse)) return false;
    if (filterIntensity && u.intensity !== filterIntensity) return false;
    if (filterGoal && u.goal !== filterGoal) return false;
    return true;
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Find your match</h1>
          <p>Discover students who study like you do — ranked by real compatibility.</p>
        </div>
      </div>

      <div className="filter-row">
        <input type="text" placeholder="Search by name or course…"
          value={q} onChange={e => setQ(e.target.value)}
          style={{ padding:'.6rem 1rem', borderRadius:'11px', background:'var(--surface)', border:'1px solid var(--line)', fontSize:'.82rem', minWidth:220, color:'var(--text-0)', outline:'none' }} />
        <select value={filterCourse} onChange={e => setFilterCourse(e.target.value)}>
          <option value="">Any course</option>
          {COURSES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
        </select>
        <select value={filterIntensity} onChange={e => setFilterIntensity(e.target.value)}>
          <option value="">Any intensity</option>
          {INTENSITIES.map(i => <option key={i.key} value={i.key}>{i.label}</option>)}
        </select>
        <select value={filterGoal} onChange={e => setFilterGoal(e.target.value)}>
          <option value="">Any goal</option>
          {GOALS.map(g => <option key={g.key} value={g.key}>{g.label}</option>)}
        </select>
      </div>

      {loading ? (
        <p style={{ color:'var(--text-2)' }}>Loading matches…</p>
      ) : filtered.length === 0 ? (
        <p style={{ color:'var(--text-2)' }}>No students match those filters yet.</p>
      ) : (
        <div className="full-grid">
          {filtered.map(m => (
            <MatchCard key={m.userId} match={m} onConnect={handleConnect} onViewProfile={setProfileMatch} />
          ))}
        </div>
      )}

      <ProfileModal match={profileMatch} onClose={() => setProfileMatch(null)} onConnect={handleConnect} />
    </>
  );
}
