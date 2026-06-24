'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { COURSES } from '@/lib/catalog';

const ACCENT_BY_COLOR = {violet:'#7c5cfc',pink:'#ff4fd8',cyan:'#3ee6c4',amber:'#ffb648'};
function initials(n){return(n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();}

function ParticipantAvatars({participants,max=4}){
  return(
    <div className="participant-row">
      {participants.slice(0,max).map((p,i)=>(
        <div key={p.id} className="participant-av"
          style={{background:ACCENT_BY_COLOR[p.avatarColor]||'#7c5cfc',color:'#08090f',fontWeight:700}}>
          {initials(p.name)}
        </div>
      ))}
      {participants.length>max&&(
        <div className="participant-av" style={{background:'var(--surface-2)',color:'var(--text-2)',border:'1px solid var(--line)'}}>
          +{participants.length-max}
        </div>
      )}
    </div>
  );
}

export default function RoomsPage(){
  const router = useRouter();
  const toast = useToast();
  const [rooms, setRooms] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [filterCourse, setFilterCourse] = useState('');
  const [form, setForm] = useState({name:'',course:'',description:'',topic:'',maxCapacity:10,isPremium:false,durationMinutes:90});

  const load = useCallback(async()=>{
    try{
      const [r,m]=await Promise.all([
        api.get('/api/rooms'+(filterCourse?`?course=${filterCourse}`:'')),
        api.get('/api/auth/me'),
      ]);
      setRooms(r.rooms);
      setUser(m.user);
    }finally{setLoading(false);}
  },[filterCourse]);

  useEffect(()=>{load();const iv=setInterval(load,8000);return()=>clearInterval(iv);},[load]);

  async function joinRoom(room){
    if(room.isPremium&&!user?.isPremium){
      toast('This room requires Cohorta Pro 🔒','var(--amber)');
      router.push('/premium');
      return;
    }
    if(room.isFull){toast('Room is full — try another!','var(--pink)');return;}
    try{
      await api.post(`/api/rooms/${room.id}/join`);
      router.push(`/rooms/${room.id}`);
    }catch(err){toast(err.message,'var(--pink)');}
  }

  async function createRoom(){
    if(!form.name.trim()||!form.course)return;
    setCreating(true);
    try{
      const {room}=await api.post('/api/rooms',form);
      toast(`Room "${room.name}" is live!`,'var(--cyan)');
      setShowCreate(false);
      setForm({name:'',course:'',description:'',topic:'',maxCapacity:10,isPremium:false,durationMinutes:90});
      router.push(`/rooms/${room.id}`);
    }catch(err){
      if(err.data?.premiumRequired){toast('Create premium rooms with Cohorta Pro','var(--amber)');router.push('/premium');}
      else toast(err.message,'var(--pink)');
    }finally{setCreating(false);}
  }

  const courseOptions=[...new Set(rooms.map(r=>r.course))];

  return(
    <>
      <div className="page-head">
        <div>
          <h1>Live Study Rooms</h1>
          <p>Jump into a live session — or start your own.</p>
        </div>
        <button className="btn btn-primary" onClick={()=>setShowCreate(true)}>+ Start Room</button>
      </div>

      {/* Filter bar */}
      <div className="filter-row" style={{marginBottom:'1.5rem'}}>
        <div style={{display:'flex',alignItems:'center',gap:.4,background:'var(--surface)',border:'1px solid var(--line)',borderRadius:10,padding:'.35rem .8rem'}}>
          <div style={{width:8,height:8,borderRadius:'50%',background:'#ff6060',animation:'pulse 1.5s ease-in-out infinite',marginRight:'.5rem'}}/>
          <span style={{fontSize:'.78rem',color:'var(--text-1)',fontWeight:600}}>{rooms.length} rooms live</span>
        </div>
        <select className="filter-search" value={filterCourse} onChange={e=>setFilterCourse(e.target.value)} style={{maxWidth:200}}>
          <option value="">All courses</option>
          {courseOptions.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {loading?(
        <p style={{color:'var(--text-2)'}}>Finding live rooms…</p>
      ):rooms.length===0?(
        <div style={{textAlign:'center',padding:'4rem 0',color:'var(--text-2)'}}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{opacity:.3,margin:'0 auto 1rem'}}>
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
          </svg>
          <p style={{marginBottom:'1rem'}}>No live rooms right now.</p>
          <button className="btn btn-primary" onClick={()=>setShowCreate(true)}>Start the first one</button>
        </div>
      ):(
        <div className="rooms-grid">
          {rooms.map(room=>{
            const timeLeft=room.endsAt?Math.max(0,Math.round((new Date(room.endsAt)-new Date())/60000)):null;
            return(
              <div key={room.id} className={`room-card${room.isPremium?' premium-room':''}`}>
                {room.isPremium&&(
                  <div className="premium-lock">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4"/></svg>
                    Pro
                  </div>
                )}
                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:'.5rem'}}>
                  <div className="live-badge">
                    <div className="live-dot"/><span>LIVE</span>
                  </div>
                  {timeLeft!==null&&<span style={{fontSize:'.7rem',color:'var(--text-2)'}}>~{timeLeft}m left</span>}
                </div>

                <div>
                  <div style={{display:'flex',alignItems:'flex-start',gap:'.5rem'}}>
                    <div>
                      <h3>{room.name}</h3>
                      <span className="tag" style={{marginTop:'.35rem'}}>{room.course}</span>
                    </div>
                  </div>
                  {room.description&&<p className="room-desc" style={{marginTop:'.5rem'}}>{room.description}</p>}
                  {room.topic&&<div className="room-topic" style={{marginTop:'.5rem'}}>📌 {room.topic}</div>}
                </div>

                <div className="room-footer">
                  <div style={{display:'flex',alignItems:'center',gap:'.7rem'}}>
                    <ParticipantAvatars participants={room.participants}/>
                    <span className="capacity-text">{room.participantCount}/{room.maxCapacity}</span>
                  </div>
                  {room.isFull?(
                    <span className="full-badge">Full</span>
                  ):(
                    <button className={`btn btn-sm ${room.isJoined?'btn-ghost':'btn-primary'}`}
                      onClick={()=>joinRoom(room)}>
                      {room.isJoined?'Rejoin':'Join'}
                    </button>
                  )}
                </div>

                <div style={{fontSize:'.72rem',color:'var(--text-2)'}}>
                  Hosted by {room.host?.name}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Room Modal */}
      <Modal open={showCreate} onClose={()=>setShowCreate(false)} title="Start a Live Room"
        footer={
          <>
            <button className="btn btn-ghost" onClick={()=>setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createRoom} disabled={creating||!form.name.trim()||!form.course}>
              {creating?'Starting…':'Go Live'}
            </button>
          </>
        }>
        <div className="field"><label>Room name</label>
          <input type="text" placeholder="e.g. CS 2110 Live Study" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/>
        </div>
        <div className="field"><label>Course</label>
          <select value={form.course} onChange={e=>setForm(f=>({...f,course:e.target.value}))}>
            <option value="">Select a course…</option>
            {COURSES.map(c=><option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}
            <option value="General">General / No specific course</option>
          </select>
        </div>
        <div className="field"><label>Topic (optional)</label>
          <input type="text" placeholder="e.g. Heap Sort & Priority Queues" value={form.topic} onChange={e=>setForm(f=>({...f,topic:e.target.value}))}/>
        </div>
        <div className="field"><label>Description (optional)</label>
          <textarea rows={2} placeholder="What will you be working on?" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}
            style={{width:'100%',background:'var(--surface)',border:'1px solid var(--line)',borderRadius:10,padding:'.7rem 1rem',color:'var(--text-0)',resize:'vertical',outline:'none',fontFamily:'inherit',fontSize:'.88rem'}}/>
        </div>
        <div className="field-row">
          <div className="field"><label>Max participants</label>
            <input type="number" min="2" max={user?.isPremium?50:10} value={form.maxCapacity}
              onChange={e=>setForm(f=>({...f,maxCapacity:Number(e.target.value)}))}/>
            {!user?.isPremium&&<span className="hint" style={{marginTop:'.3rem',display:'block'}}>Free: max 10. <Link href="/premium" style={{color:'var(--amber)'}}>Pro</Link> unlocks 50.</span>}
          </div>
          <div className="field"><label>Duration</label>
            <select value={form.durationMinutes} onChange={e=>setForm(f=>({...f,durationMinutes:Number(e.target.value)}))}>
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
              <option value={90}>90 minutes</option>
              <option value={120}>2 hours</option>
            </select>
          </div>
        </div>
        {user?.isPremium&&(
          <label style={{display:'flex',alignItems:'center',gap:'.6rem',cursor:'pointer',fontSize:'.85rem'}}>
            <input type="checkbox" checked={form.isPremium} onChange={e=>setForm(f=>({...f,isPremium:e.target.checked}))} style={{accentColor:'var(--accent)'}}/>
            <span>Premium-only room <span style={{color:'var(--text-2)',fontSize:'.78rem'}}>(Pro members only)</span></span>
          </label>
        )}
      </Modal>
    </>
  );
}
