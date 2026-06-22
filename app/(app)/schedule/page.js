'use client';

import { useCallback, useEffect, useState } from 'react';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

const DAYS_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const COLOR_MAP = { violet:'#7c5cfc', pink:'#ff4fd8', cyan:'#3ee6c4', amber:'#ffb648' };

function buildCalendar(year, month) {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month+1, 0).getDate();
  const cells = [];
  for (let i=0;i<first;i++) cells.push(null);
  for (let d=1;d<=days;d++) cells.push(d);
  return cells;
}

export default function SchedulePage() {
  const toast = useToast();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(now.getDate());
  const [sessions, setSessions] = useState([]);
  const [groups, setGroups] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ groupId:'', title:'', date:'', time:'', location:'', link:'' });

  const load = useCallback(async () => {
    const [s, g] = await Promise.all([api.get('/api/sessions'), api.get('/api/groups')]);
    setSessions(s.sessions);
    setGroups(g.groups);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Days in current month that have sessions
  const sessionDays = new Set(
    sessions
      .filter(s => { const d=new Date(s.date); return d.getFullYear()===year && d.getMonth()===month; })
      .map(s => new Date(s.date).getDate())
  );

  const daysSessions = sessions.filter(s => {
    const d = new Date(s.date);
    return d.getFullYear()===year && d.getMonth()===month && d.getDate()===selected;
  }).sort((a,b) => new Date(a.date)-new Date(b.date));

  const cells = buildCalendar(year, month);

  function prevMonth() { if (month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1); }
  function nextMonth() { if (month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1); }

  async function createSession() {
    if (!form.groupId || !form.title || !form.date || !form.time) return;
    setCreating(true);
    try {
      const dt = new Date(`${form.date}T${form.time}`);
      await api.post('/api/sessions', { groupId:form.groupId, title:form.title, date:dt.toISOString(), location:form.location||null, link:form.link||null });
      toast('Session scheduled!', 'var(--cyan)');
      setShowCreate(false);
      setForm({ groupId:'', title:'', date:'', time:'', location:'', link:'' });
      load();
    } catch(err) {
      toast(err.message, 'var(--pink)');
    } finally {
      setCreating(false);
    }
  }

  const upcoming = sessions.filter(s => new Date(s.date) >= new Date()).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,6);

  return (
    <>
      <div className="page-head">
        <div><h1>Schedule</h1><p>Your upcoming study sessions at a glance.</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Session</button>
      </div>

      <div className="sched-layout">
        {/* ── Calendar ── */}
        <div className="cal-card">
          <div className="cal-header">
            <button className="btn-icon" style={{width:32,height:32}} onClick={prevMonth}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <b>{MONTHS[month]} {year}</b>
            <button className="btn-icon" style={{width:32,height:32}} onClick={nextMonth}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
            </button>
          </div>
          <div className="cal-grid">
            {DAYS_SHORT.map(d=><div key={d} className="cal-day-head">{d}</div>)}
            {cells.map((d,i) => (
              <button key={i} type="button"
                className={`cal-day${d===null?' empty':''}${d===selected&&d!==null?' sel':''}${d===now.getDate()&&month===now.getMonth()&&year===now.getFullYear()&&d!==selected?' today':''}`}
                onClick={() => d && setSelected(d)}
                disabled={!d}
              >
                {d}
                {d && sessionDays.has(d) && <div className="cal-dot" />}
              </button>
            ))}
          </div>
          {/* selected day sessions */}
          <div className="cal-day-sessions">
            <div style={{ fontSize:'.78rem', color:'var(--text-2)', marginBottom:'.5rem', textTransform:'uppercase', letterSpacing:'.05em' }}>
              {MONTHS[month]} {selected}
            </div>
            {daysSessions.length === 0
              ? <p style={{ fontSize:'.82rem', color:'var(--text-2)' }}>No sessions this day.</p>
              : daysSessions.map(s => (
                <div key={s.id} className="cal-session-item">
                  <div className="cal-session-dot" style={{ background:COLOR_MAP[s.groupColor]||'var(--accent)' }} />
                  <div>
                    <div style={{ fontSize:'.85rem', fontWeight:600 }}>{s.title}</div>
                    <div style={{ fontSize:'.75rem', color:'var(--text-2)' }}>
                      {new Date(s.date).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}
                      {s.location ? ` · ${s.location}` : ''}
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        </div>

        {/* ── Upcoming list ── */}
        <div>
          <h2 style={{ fontSize:'1.05rem', marginBottom:'1.1rem' }}>Upcoming sessions</h2>
          {upcoming.length===0
            ? <p style={{ color:'var(--text-2)', fontSize:'.85rem' }}>No upcoming sessions. Schedule one!</p>
            : upcoming.map(s => {
              const d = new Date(s.date);
              return (
                <div key={s.id} className="session-card" style={{ marginBottom:'.7rem' }}>
                  <div className="session-date">
                    <b>{d.getDate()}</b>
                    <span>{d.toLocaleString('en-US',{month:'short'}).toUpperCase()}</span>
                  </div>
                  <div className="session-info">
                    <b>{s.title}</b>
                    <span>{s.groupName} · {d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}{s.location?` · ${s.location}`:''}</span>
                  </div>
                  {s.link && <a href={s.link} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">Join</a>}
                </div>
              );
            })
          }
        </div>
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Schedule a Session"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createSession} disabled={creating || !form.groupId || !form.title || !form.date || !form.time}>
              {creating ? 'Scheduling…' : 'Schedule'}
            </button>
          </>
        }
      >
        <div className="field"><label>Group</label>
          <select value={form.groupId} onChange={e=>setForm(f=>({...f,groupId:e.target.value}))}>
            <option value="">Select a group…</option>
            {groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div className="field"><label>Session title</label>
          <input type="text" placeholder="e.g. Midterm review sprint" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} />
        </div>
        <div className="field-row">
          <div className="field"><label>Date</label><input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} /></div>
          <div className="field"><label>Time</label><input type="time" value={form.time} onChange={e=>setForm(f=>({...f,time:e.target.value}))} /></div>
        </div>
        <div className="field"><label>Location (optional)</label>
          <input type="text" placeholder="e.g. Library Rm 204" value={form.location} onChange={e=>setForm(f=>({...f,location:e.target.value}))} />
        </div>
        <div className="field"><label>Meeting link (optional)</label>
          <input type="url" placeholder="https://meet.google.com/…" value={form.link} onChange={e=>setForm(f=>({...f,link:e.target.value}))} />
        </div>
      </Modal>
    </>
  );
}
