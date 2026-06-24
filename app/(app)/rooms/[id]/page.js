'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

const ACCENT_BY_COLOR = {violet:'#7c5cfc',pink:'#ff4fd8',cyan:'#3ee6c4',amber:'#ffb648'};
function initials(n){return(n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();}

function FocusTimer(){
  const [running,setRunning]=useState(false);
  const [seconds,setSeconds]=useState(25*60);
  const [mode,setMode]=useState('focus'); // focus | break
  const ivRef=useRef(null);

  function toggle(){
    if(running){clearInterval(ivRef.current);setRunning(false);}
    else{
      setRunning(true);
      ivRef.current=setInterval(()=>{
        setSeconds(s=>{
          if(s<=1){
            clearInterval(ivRef.current);
            setRunning(false);
            setMode(m=>m==='focus'?'break':'focus');
            return m==='focus'?5*60:25*60;
          }
          return s-1;
        });
      },1000);
    }
  }
  function reset(){clearInterval(ivRef.current);setRunning(false);setSeconds(mode==='focus'?25*60:5*60);}
  useEffect(()=>()=>clearInterval(ivRef.current),[]);

  const m=Math.floor(seconds/60);
  const s=seconds%60;
  const pct=(mode==='focus'?(1-(seconds/(25*60))):(1-(seconds/(5*60))))*100;

  return(
    <div className="focus-timer">
      <div className="timer-label">{mode==='focus'?'🎯 Focus':'☕ Break'}</div>
      <div style={{position:'relative',width:96,height:96,margin:'.7rem auto'}}>
        <svg width="96" height="96" style={{transform:'rotate(-90deg)'}}>
          <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="5"/>
          <circle cx="48" cy="48" r="40" fill="none"
            stroke="url(#timerGrad)" strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={2*Math.PI*40}
            strokeDashoffset={2*Math.PI*40*(1-pct/100)}
            style={{transition:'stroke-dashoffset .9s linear'}}/>
          <defs>
            <linearGradient id="timerGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--accent)"/>
              <stop offset="100%" stopColor="var(--accent-2)"/>
            </linearGradient>
          </defs>
        </svg>
        <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center'}}>
          <span className="timer-display" style={{fontSize:'1.35rem'}}>{String(m).padStart(2,'0')}:{String(s).padStart(2,'0')}</span>
        </div>
      </div>
      <div style={{display:'flex',gap:'.5rem',justifyContent:'center'}}>
        <button className="btn btn-sm btn-primary" onClick={toggle} style={{flex:1}}>{running?'Pause':'Start'}</button>
        <button className="btn btn-sm btn-ghost" onClick={reset}>Reset</button>
      </div>
      <div style={{fontSize:'.72rem',color:'var(--text-2)',marginTop:'.6rem'}}>
        Pomodoro — {mode==='focus'?'25 min focus':'5 min break'}
      </div>
    </div>
  );
}

export default function RoomDetailPage(){
  const router = useRouter();
  const {id} = useParams();
  const toast = useToast();
  const [room,setRoom]=useState(null);
  const [me,setMe]=useState(null);
  const [loading,setLoading]=useState(true);
  const [leaving,setLeaving]=useState(false);
  // in-room chat (reuses group messages concept via a simple local state with polling sim)
  const [chatMessages,setChatMessages]=useState([]);
  const [chatInput,setChatInput]=useState('');
  const chatBottomRef=useRef(null);

  const loadRoom=useCallback(async()=>{
    try{
      const [{room},{user}]=await Promise.all([api.get(`/api/rooms/${id}`),api.get('/api/auth/me')]);
      if(!room||!room.isLive){toast('This room has ended.','var(--pink)');router.push('/rooms');return;}
      setRoom(room);setMe(user);
    }catch{router.push('/rooms');}
    finally{setLoading(false);}
  },[id,router,toast]);

  useEffect(()=>{
    loadRoom();
    const iv=setInterval(loadRoom,6000);
    return()=>clearInterval(iv);
  },[loadRoom]);

  useEffect(()=>{chatBottomRef.current?.scrollIntoView({behavior:'smooth'});},[chatMessages]);

  function sendChat(){
    const text=chatInput.trim();
    if(!text)return;
    setChatInput('');
    setChatMessages(prev=>[...prev,{id:Date.now(),text,self:true,author:me?.name,time:new Date()}]);
  }

  async function leaveRoom(){
    setLeaving(true);
    await api.post(`/api/rooms/${id}/leave`).catch(()=>{});
    router.push('/rooms');
  }

  async function closeRoom(){
    await api.delete(`/api/rooms/${id}`).catch(()=>{});
    toast('Room closed.','var(--cyan)');
    router.push('/rooms');
  }

  if(loading) return <div style={{padding:'3rem',color:'var(--text-2)'}}>Connecting to room…</div>;
  if(!room)   return null;

  const isHost=room.host?.id===me?.id;

  return(
    <>
      <div className="page-head">
        <div style={{display:'flex',alignItems:'center',gap:'.8rem',flexWrap:'wrap'}}>
          <button className="btn btn-ghost btn-sm" onClick={leaveRoom} disabled={leaving}>← Leave</button>
          <div>
            <div style={{display:'flex',alignItems:'center',gap:'.6rem'}}>
              <h1 style={{marginBottom:0}}>{room.name}</h1>
              <div className="live-badge"><div className="live-dot"/><span>LIVE</span></div>
              {room.isPremium&&<span style={{fontSize:'.7rem',background:'linear-gradient(135deg,rgba(255,182,72,.2),rgba(255,79,216,.15))',color:'var(--amber)',border:'1px solid rgba(255,182,72,.3)',padding:'.2rem .55rem',borderRadius:99,fontWeight:700}}>PRO</span>}
            </div>
            <p style={{marginTop:'.25rem'}}>{room.course}{room.topic&&` · ${room.topic}`}</p>
          </div>
        </div>
        {isHost&&(
          <button className="btn btn-danger btn-sm" onClick={closeRoom}>End Room</button>
        )}
      </div>

      <div className="room-detail-layout">
        {/* ── Stage ── */}
        <div className="room-stage">
          {room.description&&(
            <div style={{background:'rgba(var(--accent-rgb),.07)',border:'1px solid rgba(var(--accent-rgb),.18)',borderRadius:12,padding:'.75rem 1rem',marginBottom:'1.2rem',fontSize:'.85rem',color:'var(--text-1)'}}>
              📌 {room.description}
            </div>
          )}
          <div className="participant-grid">
            {room.participants.map(p=>{
              const color=ACCENT_BY_COLOR[p.avatarColor]||'#7c5cfc';
              return(
                <div key={p.id} className={`participant-tile${p.isHost?' is-host':''}`}>
                  <div className="av" style={{background:color,color:'#08090f',fontWeight:700,fontSize:'.85rem',width:52,height:52,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center'}}>
                    {initials(p.name)}
                  </div>
                  <div className="ptile-name">{p.name.split(' ')[0]}</div>
                  {p.isHost&&<div className="host-tag">Host</div>}
                </div>
              );
            })}
          </div>
          <div style={{marginTop:'auto',paddingTop:'1.2rem',borderTop:'1px solid var(--line)'}}>
            <div style={{fontSize:'.75rem',color:'var(--text-2)',marginBottom:'.7rem'}}>Room chat</div>
            <div style={{height:160,overflowY:'auto',display:'flex',flexDirection:'column',gap:'.5rem',marginBottom:'.7rem'}}>
              {chatMessages.length===0&&(
                <p style={{fontSize:'.8rem',color:'var(--text-2)',textAlign:'center',paddingTop:'1rem'}}>Say hi to the room 👋</p>
              )}
              {chatMessages.map(m=>(
                <div key={m.id} className={`chat-bubble-wrap${m.self?' self':''}`}>
                  <div>
                    {!m.self&&<div className="chat-author">{m.author}</div>}
                    <div className={`chat-bubble${m.self?' self':''}`}>{m.text}</div>
                  </div>
                </div>
              ))}
              <div ref={chatBottomRef}/>
            </div>
            <div className="chat-input-row">
              <input placeholder="Message the room…" value={chatInput}
                onChange={e=>setChatInput(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&sendChat()}/>
              <button className="btn btn-primary btn-sm" onClick={sendChat} disabled={!chatInput.trim()}>Send</button>
            </div>
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="room-sidebar">
          <div className="room-info-card">
            <div style={{fontSize:'.72rem',color:'var(--text-2)',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:'.8rem'}}>Participants</div>
            <div style={{display:'flex',flexDirection:'column',gap:'.6rem'}}>
              {room.participants.map(p=>{
                const color=ACCENT_BY_COLOR[p.avatarColor]||'#7c5cfc';
                return(
                  <div key={p.id} style={{display:'flex',alignItems:'center',gap:'.6rem'}}>
                    <div style={{width:28,height:28,borderRadius:'50%',background:color,color:'#08090f',fontWeight:700,fontSize:'.62rem',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                      {initials(p.name)}
                    </div>
                    <span style={{fontSize:'.82rem',flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.name}</span>
                    {p.isHost&&<span style={{fontSize:'.65rem',color:'var(--accent)',flexShrink:0}}>Host</span>}
                  </div>
                );
              })}
            </div>
            <div style={{marginTop:'.9rem',paddingTop:'.8rem',borderTop:'1px solid var(--line)',fontSize:'.72rem',color:'var(--text-2)'}}>
              {room.participantCount}/{room.maxCapacity} spots filled
            </div>
          </div>

          <FocusTimer/>

          <div className="room-actions">
            <button className="btn btn-ghost btn-sm" onClick={leaveRoom} disabled={leaving}>
              {leaving?'Leaving…':'Leave Room'}
            </button>
            {isHost&&(
              <button className="btn btn-danger btn-sm" onClick={closeRoom}>End & Close Room</button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
