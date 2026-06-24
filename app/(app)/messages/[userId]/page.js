'use client';

import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

const ACCENT_BY_COLOR = {violet:'#7c5cfc',pink:'#ff4fd8',cyan:'#3ee6c4',amber:'#ffb648'};
function initials(n){return(n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();}
function fmtTime(d){return new Date(d).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});}
function fmtDate(d){
  const now=new Date(),dt=new Date(d);
  if(dt.toDateString()===now.toDateString())return'Today';
  const y=new Date(now);y.setDate(y.getDate()-1);
  if(dt.toDateString()===y.toDateString())return'Yesterday';
  return dt.toLocaleDateString('en-US',{month:'short',day:'numeric'});
}

export default function DMThreadPage(){
  const {userId}=useParams();
  const router=useRouter();
  const toast=useToast();
  const [messages,setMessages]=useState([]);
  const [other,setOther]=useState(null);
  const [input,setInput]=useState('');
  const [sending,setSending]=useState(false);
  const bottomRef=useRef(null);
  const lastTime=useRef(null);

  const fetchMessages=useCallback(async()=>{
    const after=lastTime.current?`?after=${encodeURIComponent(lastTime.current)}`:'';
    try{
      const{messages:newMsgs,other:u}=await api.get(`/api/messages/${userId}${after}`);
      setOther(u);
      if(!newMsgs?.length)return;
      setMessages(prev=>{
        const all=lastTime.current?[...prev,...newMsgs]:newMsgs;
        if(all.length)lastTime.current=all[all.length-1].createdAt;
        return all;
      });
    }catch{}
  },[userId]);

  useEffect(()=>{fetchMessages();const iv=setInterval(fetchMessages,4000);return()=>clearInterval(iv);},[fetchMessages]);
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:'smooth'});},[messages]);

  async function send(){
    const text=input.trim();
    if(!text||sending)return;
    setSending(true);setInput('');
    try{
      const{message}=await api.post(`/api/messages/${userId}`,{text});
      setMessages(prev=>{lastTime.current=message.createdAt;return[...prev,message];});
    }catch(err){toast(err.message,'var(--pink)');setInput(text);}
    finally{setSending(false);}
  }

  const avColor=ACCENT_BY_COLOR[other?.avatarColor]||'#7c5cfc';
  const grouped=[];
  let lastDate='';
  for(const m of messages){
    const d=fmtDate(m.createdAt);
    if(d!==lastDate){grouped.push({type:'date',label:d});lastDate=d;}
    grouped.push({type:'msg',...m});
  }

  return(
    <>
      <div className="page-head" style={{marginBottom:'1rem'}}>
        <div style={{display:'flex',alignItems:'center',gap:'.8rem'}}>
          <button className="btn btn-ghost btn-sm" onClick={()=>router.push('/messages')}>← Back</button>
          <div style={{width:36,height:36,borderRadius:'50%',background:avColor,color:'#08090f',fontWeight:700,fontSize:'.75rem',display:'flex',alignItems:'center',justifyContent:'center'}}>
            {initials(other?.name)}
          </div>
          <div>
            <h1 style={{fontSize:'1.1rem',marginBottom:0}}>{other?.name||'…'}</h1>
            <p style={{fontSize:'.75rem'}}>{other?.major} · {other?.year}</p>
          </div>
        </div>
      </div>

      <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 220px)',background:'var(--surface)',border:'1px solid var(--line)',borderRadius:20,overflow:'hidden'}}>
        <div style={{flex:1,overflowY:'auto',padding:'1rem 1.2rem',display:'flex',flexDirection:'column',gap:'.55rem'}}>
          {grouped.length===0&&(
            <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',color:'var(--text-2)',gap:'.7rem',paddingTop:'3rem'}}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{opacity:.3}}>
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
              </svg>
              <span style={{fontSize:'.85rem'}}>Say hello to {other?.name?.split(' ')[0]||'them'}!</span>
            </div>
          )}
          {grouped.map((item,i)=>item.type==='date'?(
            <div key={i} className="dm-date-divider">{item.label}</div>
          ):(
            <div key={item.id} className={`chat-bubble-wrap${item.self?' self':''}`}>
              <div>
                <div className={`chat-bubble${item.self?' self':''}`}>{item.text}</div>
                <div className="chat-time">{fmtTime(item.createdAt)}</div>
              </div>
            </div>
          ))}
          <div ref={bottomRef}/>
        </div>
        <div className="dm-input-row">
          <input placeholder={`Message ${other?.name?.split(' ')[0]||'them'}…`}
            value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&send()}/>
          <button className="btn btn-primary btn-sm" onClick={send} disabled={sending||!input.trim()}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 2L11 13M22 2L15 22 11 13 2 9l20-7z"/>
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
