'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { COURSES } from '@/lib/catalog';

const ACCENT_BY_COLOR = { violet:'#7c5cfc', pink:'#ff4fd8', cyan:'#3ee6c4', amber:'#ffb648' };
const GROUP_COLORS = ['violet','pink','cyan','amber'];
function initials(n) { return (n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }

function MemberStack({ members }) {
  return (
    <div style={{ display:'flex' }}>
      {members.slice(0,4).map((m,i) => (
        <div key={m.id} className="av" style={{
          background: ACCENT_BY_COLOR[m.avatarColor]||'#7c5cfc',
          color:'#08090f', fontWeight:700, fontSize:'.65rem',
          width:30, height:30, borderRadius:'50%',
          border:'2px solid var(--bg-2)',
          marginLeft: i===0?0:-8,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:'.62rem',
        }}>{initials(m.name)}</div>
      ))}
      {members.length > 4 && (
        <div style={{ width:30, height:30, borderRadius:'50%', background:'var(--surface-2)', border:'2px solid var(--bg-2)', marginLeft:-8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.62rem', color:'var(--text-2)' }}>
          +{members.length-4}
        </div>
      )}
    </div>
  );
}

export default function GroupsPage() {
  const router = useRouter();
  const toast = useToast();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [matches, setMatches] = useState([]);
  const [form, setForm] = useState({ name:'', course:'', color:'violet', memberIds:[] });

  const load = useCallback(async () => {
    try {
      const [gr, ma] = await Promise.all([api.get('/api/groups'), api.get('/api/matches')]);
      setGroups(gr.groups);
      setMatches(ma.matches);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createGroup() {
    if (!form.name.trim() || !form.course) return;
    setCreating(true);
    try {
      await api.post('/api/groups', form);
      toast(`"${form.name}" created!`, 'var(--cyan)');
      setShowCreate(false);
      setForm({ name:'', course:'', color:'violet', memberIds:[] });
      load();
    } catch (err) {
      toast(err.message, 'var(--pink)');
    } finally {
      setCreating(false);
    }
  }

  function toggleMember(id) {
    setForm(f => ({
      ...f,
      memberIds: f.memberIds.includes(id) ? f.memberIds.filter(x=>x!==id) : [...f.memberIds, id],
    }));
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Study Groups</h1><p>Your active groups and upcoming meetings.</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Group</button>
      </div>

      {loading ? (
        <p style={{ color:'var(--text-2)' }}>Loading groups…</p>
      ) : groups.length === 0 ? (
        <div style={{ textAlign:'center', padding:'4rem 0', color:'var(--text-2)' }}>
          <p style={{ marginBottom:'1rem' }}>You&apos;re not in any groups yet.</p>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create your first group</button>
        </div>
      ) : (
        <div className="full-grid">
          {groups.map(g => {
            const accentColor = ACCENT_BY_COLOR[g.color] || '#7c5cfc';
            return (
              <div key={g.id} className="group-card" onClick={() => router.push(`/groups/${g.id}`)}>
                <div className="group-card-top" style={{ borderBottom:`2px solid ${accentColor}22` }}>
                  <div>
                    <div style={{ fontWeight:700, fontSize:'1rem', marginBottom:'.2rem' }}>{g.name}</div>
                    <span className="tag" style={{ borderColor:`${accentColor}55`, color:accentColor }}>{g.course}</span>
                  </div>
                  <div className="group-accent-dot" style={{ background:accentColor }} />
                </div>
                <MemberStack members={g.members} />
                <div style={{ fontSize:'.78rem', color:'var(--text-2)', marginTop:'.6rem' }}>
                  {g.memberCount} member{g.memberCount!==1?'s':''}{g.nextSession ? ` · Next: ${new Date(g.nextSession.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}` : ''}
                </div>
                <button className="btn btn-ghost btn-sm" style={{ marginTop:'.9rem', width:'100%' }}
                  onClick={e => { e.stopPropagation(); router.push(`/groups/${g.id}`); }}>
                  Open Group →
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Create Group Modal ── */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create a Study Group"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createGroup} disabled={creating || !form.name.trim() || !form.course}>
              {creating ? 'Creating…' : 'Create Group'}
            </button>
          </>
        }
      >
        <div className="field"><label>Group name</label>
          <input type="text" placeholder="e.g. Algo Study Crew" value={form.name}
            onChange={e => setForm(f=>({...f, name:e.target.value}))} />
        </div>
        <div className="field"><label>Course</label>
          <select value={form.course} onChange={e => setForm(f=>({...f, course:e.target.value}))}>
            <option value="">Select a course…</option>
            {COURSES.map(c => <option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
          </select>
        </div>
        <div className="field"><label>Accent colour</label>
          <div style={{ display:'flex', gap:'.6rem', marginTop:'.4rem' }}>
            {GROUP_COLORS.map(col => (
              <button key={col} type="button" onClick={() => setForm(f=>({...f, color:col}))}
                style={{ width:28, height:28, borderRadius:'50%', background:ACCENT_BY_COLOR[col], border: form.color===col?'2px solid white':'2px solid transparent', cursor:'pointer' }} />
            ))}
          </div>
        </div>
        {matches.length > 0 && (
          <div className="field">
            <label>Invite matches (optional)</label>
            <div style={{ maxHeight:180, overflowY:'auto', display:'flex', flexDirection:'column', gap:'.4rem', marginTop:'.5rem' }}>
              {matches.slice(0,10).map(m => (
                <label key={m.userId} style={{ display:'flex', alignItems:'center', gap:'.6rem', cursor:'pointer', padding:'.4rem', borderRadius:8, background: form.memberIds.includes(m.userId)?'rgba(var(--accent-rgb),.1)':'transparent' }}>
                  <input type="checkbox" checked={form.memberIds.includes(m.userId)} onChange={() => toggleMember(m.userId)} style={{ accentColor:'var(--accent)' }} />
                  <span style={{ fontSize:'.85rem' }}>{m.user.name}</span>
                  <span style={{ fontSize:'.75rem', color:'var(--text-2)', marginLeft:'auto' }}>{m.score}% match</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
