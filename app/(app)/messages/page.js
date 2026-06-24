'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

const ACCENT_BY_COLOR = {violet:'#7c5cfc',pink:'#ff4fd8',cyan:'#3ee6c4',amber:'#ffb648'};
function initials(n){return(n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();}
function formatTime(d){return new Date(d).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});}
function formatDate(d){
  const now=new Date();const dt=new Date(d);
  if(dt.toDateString()===now.toDateString())return'Today';
  const y=new Date(now);y.setDate(y.getDate()-1);
  if(dt.toDateString()===y.toDateString())return'Yesterday';
  return dt.toLocaleDateString('en-US',{month:'short',day:'numeric'});
}

function DMThread({otherId,onBack}){
  const toast=useToast();
  const [messages,setMessages]=useState([]);
  const [other,setOther]=useState(null);
  const [input,setInput]=useState('');
  const [sending,setSending]=useState(false);
  const bottomRef=useRef(null);
  const lastTime=useRef(null);

  const fetchMessages=useCallback(async()=>{
    const after=lastTime.current?`?after=${encodeURIComponent(lastTime.current)}`:'';
    const {messages:newMsgs,other:otherUser}=await api.get(`/api/messages/${otherId}${after}`);
    setOther(otherUser);
    if(!newMsgs?.length)return;
    setMessages(prev=>{
      const all=lastTime.current?[...prev,...newMsgs]:newMsgs;
      if(all.length)lastTime.current=all[all.length-1].createdAt;
      return all;
    });
  },[otherId]);

  useEffect(()=>{fetchMessages();const iv=setInterval(fetchMessages,4000);return()=>clearInterval(iv);},[fetchMessages]);
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:'smooth'});},[messages]);

  async function send(){
    const text=input.trim();
    if(!text||sending)return;
    setSending(true);setInput('');
    try{
      const {message}=await api.post(`/api/messages/${otherId}`,{text});
      setMessages(prev=>{lastTime.current=message.createdAt;return[...prev,message];});
    }catch(err){toast(err.message,'var(--pink)');setInput(text);}
    finally{setSending(false);}
  }

  const avColor=ACCENT_BY_COLOR[other?.avatarColor]||'#7c5cfc';

  // Group messages by date
  const grouped=[];
  let lastDate='';
  for(const m of messages){
    const d=formatDate(m.createdAt);
    if(d!==lastDate){grouped.push({type:'date',label:d});lastDate=d;}
    grouped.push({type:'msg',...m});
  }

  return(
    <div className="dm-thread">
      <div className="dm-thread-head">
        {onBack&&(
          <button className="btn btn-ghost btn-xs" onClick={onBack} style={{marginRight:'.3rem'}}>←</button>
        )}
        <div style={{width:32,height:32,borderRadius:'50%',background:avColor,color:'#08090f',fontWeight:700,fontSize:'.7rem',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          {initials(other?.name)}
        </div>
        <div>
          <div>{other?.name||'…'}</div>
          <div style={{fontSize:'.72rem',color:'var(--text-2)',fontWeight:400}}>{other?.major} · {other?.year}</div>
        </div>
      </div>

      <div className="dm-messages">
        {grouped.length===0&&(
          <div className="dm-empty">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{opacity:.3}}>
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <p style={{fontSize:'.85rem'}}>Start the conversation!</p>
          </div>
        )}
        {grouped.map((item,i)=>item.type==='date'?(
          <div key={i} className="dm-date-divider">{item.label}</div>
        ):(
          <div key={item.id} className={`chat-bubble-wrap${item.self?' self':''}`}>
            <div>
              <div className={`chat-bubble${item.self?' self':''}`}>{item.text}</div>
              <div className="chat-time">{formatTime(item.createdAt)}</div>
            </div>
          </div>
        ))}
        <div ref={bottomRef}/>
      </div>

      <div className="dm-input-row">
        <input placeholder={`Message ${other?.name?.split(' ')[0]||'…'}…`}
          value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&send()}/>
        <button className="btn btn-primary btn-sm" onClick={send} disabled={sending||!input.trim()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 2L11 13M22 2L15 22 11 13 2 9l20-7z"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function MessagesPage(){
  const router=useRouter();
  const params=useParams();
  const [conversations,setConversations]=useState([]);
  const [loading,setLoading]=useState(true);
  const [showList,setShowList]=useState(true);

  // Active thread = from URL /messages/[userId] OR selected in list
  const activeId=params?.userId||null;

  const loadConvs=useCallback(async()=>{
    try{const{conversations}=await api.get('/api/messages');setConversations(conversations);}
    finally{setLoading(false);}
  },[]);

  useEffect(()=>{loadConvs();const iv=setInterval(loadConvs,8000);return()=>clearInterval(iv);},[loadConvs]);

  function selectConv(userId){
    router.push(`/messages/${userId}`,{scroll:false});
    setShowList(false);
  }

  return(
    <>
      <div className="page-head" style={{marginBottom:'1rem'}}>
        <div><h1>Direct Messages</h1><p>Private chats with your connections.</p></div>
      </div>

      <div className="dm-layout">
        {/* ── Conversation list ── */}
        <div className={`dm-sidebar${showList?'':''}`} style={{display:activeId&&window.innerWidth<768&&!showList?'none':'flex',flexDirection:'column'}}>
          <div className="dm-sidebar-head">Messages</div>
          <div className="dm-conv-list">
            {loading&&<p style={{padding:'1rem',fontSize:'.83rem',color:'var(--text-2)'}}>Loading…</p>}
            {!loading&&conversations.length===0&&(
              <div style={{padding:'2rem 1rem',textAlign:'center',color:'var(--text-2)',fontSize:'.83rem'}}>
                No messages yet. Connect with someone to start chatting.
              </div>
            )}
            {conversations.map(conv=>{
              const avColor=ACCENT_BY_COLOR[conv.user.avatarColor]||'#7c5cfc';
              const isActive=activeId===conv.user.id;
              return(
                <div key={conv.user.id} className={`dm-conv-item${isActive?' active':''}`}
                  onClick={()=>selectConv(conv.user.id)}>
                  <div style={{width:36,height:36,borderRadius:'50%',background:avColor,color:'#08090f',fontWeight:700,fontSize:'.7rem',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                    {initials(conv.user.name)}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div className="dm-conv-name">{conv.user.name}</div>
                    <div className="dm-conv-last">{conv.lastMessage?.text||''}</div>
                  </div>
                  {conv.unreadCount>0&&<div className="dm-unread">{conv.unreadCount}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Thread ── */}
        {activeId?(
          <DMThread otherId={activeId} onBack={()=>{setShowList(true);router.push('/messages');}}/>
        ):(
          <div className="dm-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{opacity:.3}}>
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <p style={{fontSize:'.9rem',fontWeight:600}}>Select a conversation</p>
            <p style={{fontSize:'.82rem',maxWidth:240}}>Choose someone on the left, or go to Matches to connect with new people.</p>
          </div>
        )}
      </div>
    </>
  );
}
