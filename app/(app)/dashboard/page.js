'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import MatchCard from '@/components/MatchCard';
import Modal from '@/components/Modal';
import CompatRing from '@/components/CompatRing';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

function useCountUp(target, active) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active || target === 0) { setV(target); return; }
    const t0 = performance.now();
    const dur = 800;
    let raf;
    function frame(t) {
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);
  return v;
}

function StatCard({ icon, value, label, active }) {
  const displayed = useCountUp(value, active);
  return (
    <div className="stat-card">
      <div className="si">{icon}</div>
      <b>{displayed}</b>
      <span>{label}</span>
    </div>
  );
}

function greeting(name) {
  const h = new Date().getHours();
  const part = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
  return `Good ${part}, ${name?.split(' ')[0] || 'there'} 👋`;
}

const ICON_BRAIN = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3"/>
    <path d="M15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3"/>
    <path d="M9 4v16M15 4v16"/>
  </svg>
);
const ICON_GROUP = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="8" r="3"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/>
    <circle cx="17" cy="8" r="2.6"/><path d="M16 13.2c2.6.5 4.6 2.4 5 5.8"/>
  </svg>
);
const ICON_CAL = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>
  </svg>
);

const ACCENT_BY_COLOR = { violet:'#7c5cfc', pink:'#ff4fd8', cyan:'#3ee6c4', amber:'#ffb648' };
function initials(name) { return (name||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }

// ── AI Assistant floating button ──
function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'bot', text: "Hey! I'm your Cohorta assistant. Ask me about matches, sessions, or who's in a course." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setMessages(prev => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const res = await api.post('/api/assistant', { message: text });
      setMessages(prev => [...prev, { role: 'bot', text: res.reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'bot', text: "Sorry, I couldn't reach the server." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-panel">
      {open && (
        <div className="ai-window">
          <div className="ai-window-head">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><path d="M12 8v4l2 2"/>
            </svg>
            <span>Ask Cohorta AI</span>
          </div>
          <div className="ai-messages">
            {messages.map((m, i) => (
              <div key={i} className={`ai-msg ${m.role}`} style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
            ))}
            {loading && <div className="ai-msg bot" style={{ color: 'var(--text-2)' }}>Thinking…</div>}
            <div ref={bottomRef} />
          </div>
          <div className="ai-input-row">
            <input
              placeholder="Ask anything…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
            />
            <button onClick={send} aria-label="Send">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M22 2L11 13M22 2L15 22 11 13 2 9l20-7z"/>
              </svg>
            </button>
          </div>
        </div>
      )}
      <button className="ai-fab" onClick={() => setOpen(o => !o)} aria-label="Open AI assistant">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
        </svg>
      </button>
    </div>
  );
}

// ── Profile detail modal ──
function ProfileModal({ match, onClose, onConnect }) {
  if (!match) return null;
  const { user, score, breakdown, sharedCourses, connectionStatus, connectionDirection } = match;
  const avColor = ACCENT_BY_COLOR[user?.avatarColor] || '#7c5cfc';
  const courses = (() => { try { return JSON.parse(user?.courses || '[]'); } catch { return []; } })();
  const avail = (() => { try { return JSON.parse(user?.availability || '{}'); } catch { return {}; } })();
  const sharedDays = Object.keys(avail).filter(d => avail[d]?.length > 0);

  let connectLabel = 'Connect';
  let connectDisabled = false;
  if (connectionStatus === 'pending') {
    connectLabel = connectionDirection === 'outgoing' ? 'Requested' : 'Respond';
    connectDisabled = connectionDirection === 'outgoing';
  } else if (connectionStatus === 'accepted') {
    connectLabel = 'Connected ✓'; connectDisabled = true;
  }

  return (
    <Modal open onClose={onClose} title="Student Profile"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          <button className="btn btn-primary" disabled={connectDisabled} onClick={() => { onConnect(match); onClose(); }}>
            {connectLabel}
          </button>
        </>
      }
    >
      <div className="profile-modal-top">
        <div className="profile-modal-av" style={{ background: avColor }}>{initials(user?.name)}</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{user?.name}</div>
          <div style={{ fontSize: '.8rem', color: 'var(--text-2)' }}>{user?.major} · {user?.year}</div>
        </div>
        <div style={{ marginLeft: 'auto' }}><CompatRing score={score} size={56} /></div>
      </div>

      {user?.bio && <div className="profile-bio">{user.bio}</div>}

      <div className="profile-section-title">Courses</div>
      <div className="match-courses">
        {courses.map(c => (
          <span key={c} className="tag" style={sharedCourses?.includes(c) ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : {}}>{c}</span>
        ))}
      </div>

      {sharedDays.length > 0 && (
        <>
          <div className="profile-section-title">Available days</div>
          <div className="match-courses">
            {sharedDays.map(d => <span key={d} className="tag">{d}</span>)}
          </div>
        </>
      )}

      <div className="profile-section-title">Compatibility breakdown</div>
      <div className="signal-grid">
        {breakdown?.map(b => (
          <div key={b.key} className="breakdown-row">
            <span style={{ width: 130 }}>{b.label}</span>
            <div className="breakdown-track"><div className="breakdown-fill" style={{ width: `${b.percent}%` }} /></div>
            <span className="breakdown-pct">{b.percent}%</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export default function DashboardPage() {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [matches, setMatches] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [groups, setGroups] = useState([]);
  const [statsActive, setStatsActive] = useState(false);
  const [profileMatch, setProfileMatch] = useState(null);
  const statsRef = useRef(null);

  const load = useCallback(async () => {
    const [meRes, matchRes, sessRes, groupRes] = await Promise.all([
      api.get('/api/auth/me'),
      api.get('/api/matches'),
      api.get('/api/sessions'),
      api.get('/api/groups'),
    ]);
    setUser(meRes.user);
    setMatches(matchRes.matches);
    setSessions(sessRes.sessions);
    setGroups(groupRes.groups);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const node = statsRef.current;
    if (!node) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setStatsActive(true); }, { threshold: 0.4 });
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  async function handleConnect(match) {
    try {
      await api.post('/api/connections', { recipientId: match.userId });
      toast(`Connection request sent to ${match.user.name}!`, 'var(--cyan)');
      const { matches: updated } = await api.get('/api/matches');
      setMatches(updated);
    } catch (err) {
      toast(err.message, 'var(--pink)');
    }
  }

  const goodMatches = matches.filter(m => m.score >= 55);
  const upcomingSessions = sessions.filter(s => new Date(s.date) >= new Date()).slice(0, 4);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{user ? greeting(user.name) : 'Loading…'}</h1>
          <p>Here&apos;s what&apos;s happening with your study circle.</p>
        </div>
      </div>

      <div className="stat-row" ref={statsRef}>
        <StatCard icon={ICON_BRAIN} value={goodMatches.length} label="Study matches available" active={statsActive} />
        <StatCard icon={ICON_GROUP} value={groups.length} label="Active groups" active={statsActive} />
        <StatCard icon={ICON_CAL}   value={upcomingSessions.length} label="Upcoming sessions" active={statsActive} />
      </div>

      <div className="section-title">
        <h2>Recommended matches</h2>
        <Link href="/matches" style={{ fontSize: '.82rem', color: 'var(--accent)' }}>See all →</Link>
      </div>
      <div className="hscroll">
        {matches.slice(0, 6).map(m => (
          <MatchCard key={m.userId} match={m} onConnect={handleConnect} onViewProfile={setProfileMatch} />
        ))}
      </div>

      <div className="section-title">
        <h2>Upcoming sessions</h2>
        <Link href="/schedule" style={{ fontSize: '.82rem', color: 'var(--accent)' }}>See schedule →</Link>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '.7rem' }}>
        {upcomingSessions.length === 0 ? (
          <p style={{ color: 'var(--text-2)', fontSize: '.85rem' }}>No upcoming sessions yet.</p>
        ) : upcomingSessions.map(s => {
          const d = new Date(s.date);
          return (
            <div key={s.id} className="session-card">
              <div className="session-date">
                <b>{d.getDate()}</b>
                <span>{d.toLocaleString('en-US', { month: 'short' }).toUpperCase()}</span>
              </div>
              <div className="session-info">
                <b>{s.title}</b>
                <span>{s.groupName} · {d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}{s.location ? ` · ${s.location}` : ''}</span>
              </div>
              {s.link && (
                <a href={s.link} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">Join</a>
              )}
            </div>
          );
        })}
      </div>

      <ProfileModal match={profileMatch} onClose={() => setProfileMatch(null)} onConnect={handleConnect} />
      <AIAssistant />
    </>
  );
}
