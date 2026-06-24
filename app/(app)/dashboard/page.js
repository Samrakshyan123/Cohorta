'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CompatRing from '@/components/CompatRing';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

const ACCENT_BY_COLOR={violet:'#7c5cfc',pink:'#ff4fd8',cyan:'#3ee6c4',amber:'#ffb648'};
function initials(n){return(n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();}

function useCountUp(target,active){
  const[v,setV]=useState(0);
  useEffect(()=>{
    if(!active||target===0){setV(target);return;}
    const t0=performance.now(),dur=800;
    let raf;
    function frame(t){const p=Math.min(1,(t-t0)/dur);setV(Math.round((1-Math.pow(1-p,3))*target));if(p<1)raf=requestAnimationFrame(frame);}
    raf=requestAnimationFrame(frame);
    return()=>cancelAnimationFrame(raf);
  },[target,active]);
  return v;
}

function StatCard({icon,value,label,active,color}){
  const d=useCountUp(value,active);
  return(
    <div className="stat-card">
      <div className="si" style={color?{background:`rgba(${color},.18)`}:{}}>{icon}</div>
      <b>{d}</b><span>{label}</span>
    </div>
  );
}

function greeting(name){const h=new Date().getHours();const p=h<12?'morning':h<18?'afternoon':'evening';return`Good ${p}, ${name?.split(' ')[0]||'there'} 👋`;}

// ── Compact Match Card for dashboard ──
function DashMatchCard({match,onConnect,onMessage}){
  const{user,score,sharedCourses,connectionStatus,connectionDirection}=match;
  const av=ACCENT_BY_COLOR[user?.avatarColor]||'#7c5cfc';
  let connectLabel='Connect',connectDisabled=false;
  if(connectionStatus==='pending'){connectLabel=connectionDirection==='outgoing'?'Requested':'Respond';connectDisabled=connectionDirection==='outgoing';}
  else if(connectionStatus==='accepted'){connectLabel='Connected ✓';connectDisabled=true;}

  return(
    <div className="match-card">
      <div className="match-top">
        <div className="av" style={{background:av,color:'#08090f',fontWeight:700,fontSize:'.72rem',width:38,height:38,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          {initials(user?.name)}
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontWeight:600,fontSize:'.9rem',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{user?.name}</div>
          <div className="match-meta">{user?.major} · {user?.year}</div>
        </div>
        <CompatRing score={score} size={44}/>
      </div>
      {sharedCourses?.length>0&&(
        <div className="match-courses">
          {sharedCourses.slice(0,2).map(c=><span className="tag" key={c}>{c}</span>)}
        </div>
      )}
      <div className="match-actions">
        {connectionStatus==='accepted'?(
          <button className="btn btn-primary btn-sm" style={{flex:1}} onClick={()=>onMessage(user)}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
            Message
          </button>
        ):(
          <button className={`btn btn-sm${connectionStatus?'':' btn-primary'} `} style={{flex:1}} disabled={connectDisabled} onClick={()=>onConnect(match)}>
            {connectLabel}
          </button>
        )}
      </div>
    </div>
  );
}

// ── AI Assistant ──
const SUGGESTIONS=['Top matches for me','Next session?','Pending requests?','Who is in CS 2110?'];

function AIAssistant(){
  const router=useRouter();
  const[open,setOpen]=useState(false);
  const[messages,setMessages]=useState([{role:'bot',text:"Hey! I'm your Cohorta assistant. Ask me about matches, sessions, rooms, or who's in a course."}]);
  const[input,setInput]=useState('');
  const[loading,setLoading]=useState(false);
  const bottomRef=useRef(null);
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:'smooth'});},[messages]);

  async function send(text){
    const t=(text||input).trim();
    if(!t||loading)return;
    setMessages(p=>[...p,{role:'user',text:t}]);
    setInput('');setLoading(true);
    try{
      const res=await api.post('/api/assistant',{message:t});
      setMessages(p=>[...p,{role:'bot',text:res.reply}]);
      if(res.action?.type==='navigate'&&res.action.href){
        setTimeout(()=>router.push(res.action.href),1200);
      }
    }catch{setMessages(p=>[...p,{role:'bot',text:"Sorry, couldn't reach the server."}]);}
    finally{setLoading(false);}
  }

  return(
    <div className="ai-panel">
      {open&&(
        <div className="ai-window">
          <div className="ai-window-head">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l2 2"/></svg>
            <span>Cohorta AI</span>
            <span className="ai-badge">BETA</span>
            <button onClick={()=>setOpen(false)} style={{color:'var(--text-2)',marginLeft:'auto'}}>×</button>
          </div>
          <div className="ai-messages">
            {messages.map((m,i)=><div key={i} className={`ai-msg ${m.role}`}>{m.text}</div>)}
            {loading&&<div className="ai-msg bot" style={{color:'var(--text-2)'}}>Thinking…</div>}
            <div ref={bottomRef}/>
          </div>
          {messages.length<=2&&(
            <div className="ai-suggestions">
              {SUGGESTIONS.map(s=><button key={s} className="ai-suggestion" onClick={()=>send(s)}>{s}</button>)}
            </div>
          )}
          <div className="ai-input-row">
            <input placeholder="Ask anything…" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()}/>
            <button onClick={()=>send()} aria-label="Send">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M22 2L11 13M22 2L15 22 11 13 2 9l20-7z"/></svg>
            </button>
          </div>
        </div>
      )}
      <button className="ai-fab" onClick={()=>setOpen(o=>!o)} aria-label="Open AI assistant">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
        </svg>
      </button>
    </div>
  );
}

const SI={
  brain:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3"/><path d="M15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3"/><path d="M9 4v16M15 4v16"/></svg>,
  group:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="3"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><circle cx="17" cy="8" r="2.6"/><path d="M16 13.2c2.6.5 4.6 2.4 5 5.8"/></svg>,
  cal:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
  flame:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2c0 0-4 4-4 9a4 4 0 008 0c0-2-1-4-2-5 0 2-1 3-2 3s-1-1-1-3c0-2 1-4 1-4z"/></svg>,
};

export default function DashboardPage(){
  const router=useRouter();
  const toast=useToast();
  const[user,setUser]=useState(null);
  const[matches,setMatches]=useState([]);
  const[sessions,setSessions]=useState([]);
  const[groups,setGroups]=useState([]);
  const[rooms,setRooms]=useState([]);
  const[statsActive,setStatsActive]=useState(false);
  const statsRef=useRef(null);

  const load=useCallback(async()=>{
    const[me,ma,se,gr,ro]=await Promise.all([
      api.get('/api/auth/me'),api.get('/api/matches'),
      api.get('/api/sessions'),api.get('/api/groups'),
      api.get('/api/rooms'),
    ]);
    setUser(me.user);setMatches(ma.matches);setSessions(se.sessions);setGroups(gr.groups);setRooms(ro.rooms);
  },[]);

  useEffect(()=>{load();},[load]);
  useEffect(()=>{
    const node=statsRef.current;if(!node)return;
    const obs=new IntersectionObserver(([e])=>{if(e.isIntersecting)setStatsActive(true);},{threshold:.4});
    obs.observe(node);return()=>obs.disconnect();
  },[]);

  async function handleConnect(match){
    try{await api.post('/api/connections',{recipientId:match.userId});toast(`Request sent to ${match.user.name}!`,'var(--cyan)');load();}
    catch(err){toast(err.message,'var(--pink)');}
  }

  function handleMessage(user){router.push(`/messages/${user.id}`);}

  const upcoming=sessions.filter(s=>new Date(s.date)>=new Date()).slice(0,4);
  const liveRooms=rooms.slice(0,3);

  return(
    <>
      <div className="page-head">
        <div>
          <h1>{user?greeting(user.name):'Loading…'}</h1>
          <p>Your study circle at a glance.</p>
        </div>
        {user?.isPremium&&<span style={{background:'linear-gradient(135deg,rgba(255,182,72,.2),rgba(255,79,216,.15))',color:'var(--amber)',border:'1px solid rgba(255,182,72,.3)',borderRadius:99,padding:'.3rem .8rem',fontSize:'.75rem',fontWeight:700,flexShrink:0}}>✦ {user.premiumPlan==='team'?'Team':'Pro'} Member</span>}
      </div>

      {/* Stats */}
      <div className="stat-row" ref={statsRef}>
        <StatCard icon={SI.brain} value={matches.filter(m=>m.score>=55).length} label="Study matches" active={statsActive}/>
        <StatCard icon={SI.group} value={groups.length} label="Active groups" active={statsActive}/>
        <StatCard icon={SI.cal}   value={upcoming.length} label="Sessions ahead" active={statsActive}/>
        {user?.streak>0&&<StatCard icon={SI.flame} value={user.streak} label="Day streak 🔥" active={statsActive}/>}
      </div>

      {/* Live Rooms */}
      {liveRooms.length>0&&(
        <>
          <div className="section-title">
            <h2>🔴 Live right now</h2>
            <Link href="/rooms" style={{fontSize:'.82rem',color:'var(--accent)'}}>See all →</Link>
          </div>
          <div className="hscroll" style={{marginBottom:'1.8rem'}}>
            {liveRooms.map(room=>(
              <div key={room.id} style={{background:'var(--surface)',border:'1px solid var(--line)',borderRadius:16,padding:'1rem 1.1rem',minWidth:220,flexShrink:0,cursor:'pointer',transition:'all .3s'}}
                onClick={()=>router.push(`/rooms/${room.id}`)}>
                <div style={{display:'flex',alignItems:'center',gap:'.5rem',marginBottom:'.5rem'}}>
                  <div className="live-badge"><div className="live-dot"/><span>LIVE</span></div>
                  <span style={{fontSize:'.72rem',color:'var(--text-2)'}}>{room.participantCount}/{room.maxCapacity}</span>
                </div>
                <div style={{fontWeight:600,fontSize:'.88rem',marginBottom:'.2rem'}}>{room.name}</div>
                <div style={{fontSize:'.75rem',color:'var(--text-2)'}}>{room.course}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Top Matches */}
      <div className="section-title">
        <h2>Recommended matches</h2>
        <Link href="/matches" style={{fontSize:'.82rem',color:'var(--accent)'}}>See all →</Link>
      </div>
      <div className="hscroll" style={{marginBottom:'1.8rem'}}>
        {matches.slice(0,6).map(m=>(
          <DashMatchCard key={m.userId} match={m} onConnect={handleConnect} onMessage={handleMessage}/>
        ))}
      </div>

      {/* Upcoming Sessions */}
      <div className="section-title">
        <h2>Upcoming sessions</h2>
        <Link href="/schedule" style={{fontSize:'.82rem',color:'var(--accent)'}}>Full schedule →</Link>
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:'.65rem'}}>
        {upcoming.length===0?(
          <p style={{color:'var(--text-2)',fontSize:'.85rem'}}>No upcoming sessions yet — <Link href="/schedule" style={{color:'var(--accent)'}}>schedule one</Link>.</p>
        ):upcoming.map(s=>{
          const d=new Date(s.date);
          return(
            <div key={s.id} className="session-card">
              <div className="session-date">
                <b>{d.getDate()}</b>
                <span>{d.toLocaleString('en-US',{month:'short'}).toUpperCase()}</span>
              </div>
              <div className="session-info">
                <b>{s.title}</b>
                <span>{s.groupName} · {d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}{s.location?` · ${s.location}`:''}</span>
              </div>
              {s.link&&<a href={s.link} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">Join</a>}
            </div>
          );
        })}
      </div>

      <AIAssistant/>
    </>
  );
}
