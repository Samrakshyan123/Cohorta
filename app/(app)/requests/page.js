'use client';

import { useCallback, useEffect, useState } from 'react';
import CompatRing from '@/components/CompatRing';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

const ACCENT_BY_COLOR = { violet:'#7c5cfc', pink:'#ff4fd8', cyan:'#3ee6c4', amber:'#ffb648' };
function initials(n) { return (n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }

const STATUS_PILL = {
  pending:  { label:'Pending',  style:{ background:'rgba(255,182,72,.15)', color:'var(--amber)' }},
  accepted: { label:'Accepted', style:{ background:'rgba(62,230,196,.15)',  color:'var(--cyan)' }},
  rejected: { label:'Declined', style:{ background:'rgba(255,90,90,.12)',   color:'#ff9090' }},
};

export default function RequestsPage() {
  const toast = useToast();
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('incoming');

  const load = useCallback(async () => {
    try {
      const { connections } = await api.get('/api/connections');
      setConnections(connections);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function respond(id, status) {
    try {
      await api.patch(`/api/connections/${id}`, { status });
      toast(status === 'accepted' ? 'Connection accepted! 🎉' : 'Request declined.', status === 'accepted' ? 'var(--cyan)' : 'var(--pink)');
      load();
    } catch (err) {
      toast(err.message, 'var(--pink)');
    }
  }

  const incoming = connections.filter(c => c.direction === 'incoming');
  const outgoing = connections.filter(c => c.direction === 'outgoing');
  const list = tab === 'incoming' ? incoming : outgoing;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Connection Requests</h1>
          <p>Manage who you connect and study with.</p>
        </div>
      </div>

      <div style={{ display:'flex', gap:'.5rem', marginBottom:'1.8rem' }}>
        {['incoming','outgoing'].map(t => (
          <button key={t} type="button"
            className={`btn btn-sm${tab === t ? ' btn-primary' : ' btn-ghost'}`}
            onClick={() => setTab(t)}
          >
            {t === 'incoming' ? `Incoming (${incoming.length})` : `Outgoing (${outgoing.length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color:'var(--text-2)' }}>Loading…</p>
      ) : list.length === 0 ? (
        <div style={{ textAlign:'center', padding:'4rem 0', color:'var(--text-2)' }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity:.4, marginBottom:'1rem' }}>
            <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
          </svg>
          <p>{tab === 'incoming' ? 'No incoming requests yet.' : 'No outgoing requests yet.'}</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'.9rem' }}>
          {list.map(c => {
            const u = c.otherUser;
            const avColor = ACCENT_BY_COLOR[u?.avatarColor] || '#7c5cfc';
            const pill = STATUS_PILL[c.status] || STATUS_PILL.pending;
            const courses = (() => { try { return JSON.parse(u?.courses || '[]'); } catch { return []; } })();
            return (
              <div key={c.id} className="request-card">
                <div className="av" style={{ background: avColor, color:'#08090f', fontWeight:700, fontSize:'.78rem', width:48, height:48, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  {initials(u?.name)}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:600, fontSize:'.95rem' }}>{u?.name}</div>
                  <div style={{ fontSize:'.78rem', color:'var(--text-2)', marginBottom:'.4rem' }}>
                    {u?.major} · {u?.year}
                  </div>
                  <div className="match-courses">
                    {courses.slice(0,4).map(c => <span key={c} className="tag">{c}</span>)}
                  </div>
                </div>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'.6rem', flexShrink:0 }}>
                  <span className="status-pill" style={pill.style}>{pill.label}</span>
                  {tab === 'incoming' && c.status === 'pending' && (
                    <div style={{ display:'flex', gap:'.4rem' }}>
                      <button className="btn btn-primary btn-sm" onClick={() => respond(c.id,'accepted')}>Accept</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => respond(c.id,'rejected')}>Decline</button>
                    </div>
                  )}
                  <span style={{ fontSize:'.72rem', color:'var(--text-2)' }}>
                    {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
