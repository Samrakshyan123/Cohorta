'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';

const ACCENT_BY_COLOR = { violet:'#7c5cfc', pink:'#ff4fd8', cyan:'#3ee6c4', amber:'#ffb648' };
function initials(n) { return (n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }

const TABS = ['Chat','Notes','Members'];

export default function GroupDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const toast = useToast();
  const [group, setGroup] = useState(null);
  const [tab, setTab] = useState('Chat');
  const [tabIndex, setTabIndex] = useState(0);
  const tabRefs = useRef([]);

  // Chat
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const lastMsgTime = useRef(null);

  // Notes
  const [notes, setNotes] = useState('');
  const [notesDirty, setNotesDirty] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const notesRef = useRef(null);

  // Load group metadata
  useEffect(() => {
    api.get(`/api/groups/${id}`).then(({ group }) => {
      setGroup(group);
      setNotes(group.notes || '');
    }).catch(() => router.replace('/groups'));
  }, [id, router]);

  // Load messages + poll
  const fetchMessages = useCallback(async () => {
    const afterParam = lastMsgTime.current ? `?after=${encodeURIComponent(lastMsgTime.current)}` : '';
    const { messages: newMsgs } = await api.get(`/api/groups/${id}/messages${afterParam}`);
    if (!newMsgs?.length) return;
    setMessages(prev => {
      const all = lastMsgTime.current ? [...prev, ...newMsgs] : newMsgs;
      if (all.length) lastMsgTime.current = all[all.length - 1].createdAt;
      return all;
    });
  }, [id]);

  useEffect(() => {
    fetchMessages();
    const iv = setInterval(fetchMessages, 4000);
    return () => clearInterval(iv);
  }, [fetchMessages]);

  useEffect(() => {
    if (tab === 'Chat') bottomRef.current?.scrollIntoView({ behavior:'smooth' });
  }, [messages, tab]);

  // Pill position for tab indicator
  const [pillStyle, setPillStyle] = useState({ left:0, width:0 });
  useEffect(() => {
    const idx = TABS.indexOf(tab);
    const el = tabRefs.current[idx];
    if (el) setPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
  }, [tab]);

  async function sendMessage() {
    const text = msgText.trim();
    if (!text || sending) return;
    setSending(true);
    setMsgText('');
    try {
      const { message } = await api.post(`/api/groups/${id}/messages`, { text });
      setMessages(prev => {
        lastMsgTime.current = message.createdAt;
        return [...prev, message];
      });
    } catch(err) {
      toast(err.message, 'var(--pink)');
      setMsgText(text);
    } finally {
      setSending(false);
    }
  }

  async function saveNotes() {
    setSavingNotes(true);
    try {
      await api.put(`/api/groups/${id}/notes`, { notes });
      setNotesDirty(false);
      toast('Notes saved!', 'var(--cyan)');
    } catch(err) {
      toast(err.message, 'var(--pink)');
    } finally {
      setSavingNotes(false);
    }
  }

  function execFormat(cmd) {
    if (notesRef.current) {
      notesRef.current.focus();
      document.execCommand(cmd);
    }
  }

  if (!group) return <p style={{ color:'var(--text-2)', padding:'2rem' }}>Loading group…</p>;

  const accentColor = ACCENT_BY_COLOR[group.color] || '#7c5cfc';

  return (
    <>
      <div className="page-head">
        <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => router.push('/groups')}>← Back</button>
          <div>
            <h1 style={{ marginBottom:'.1rem' }}>{group.name}</h1>
            <span className="tag" style={{ borderColor:`${accentColor}55`, color:accentColor }}>{group.course}</span>
          </div>
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="group-tabs" style={{ position:'relative', marginBottom:'1.6rem' }}>
        <div className="group-tab-pill" style={{ left:pillStyle.left, width:pillStyle.width }} />
        {TABS.map((t, i) => (
          <button key={t} ref={el => tabRefs.current[i] = el}
            className={`group-tab-btn${tab===t?' active':''}`}
            onClick={() => { setTab(t); setTabIndex(i); }}>
            {t}
          </button>
        ))}
      </div>

      {/* ── CHAT ── */}
      {tab === 'Chat' && (
        <div className="chat-wrap">
          <div className="chat-messages">
            {messages.map(m => (
              <div key={m.id} className={`chat-bubble-wrap${m.self?' self':''}`}>
                {!m.self && (
                  <div className="av chat-av" style={{ background:accentColor, color:'#08090f', fontWeight:700, fontSize:'.6rem', width:28, height:28, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    {initials(m.authorName)}
                  </div>
                )}
                <div>
                  {!m.self && <div className="chat-author">{m.authorName}</div>}
                  <div className={`chat-bubble${m.self?' self':''}`}>{m.text}</div>
                  <div className="chat-time">{new Date(m.createdAt).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="chat-input-row">
            <input type="text" placeholder="Type a message…" value={msgText}
              onChange={e => setMsgText(e.target.value)}
              onKeyDown={e => e.key==='Enter' && !e.shiftKey && sendMessage()} />
            <button className="btn btn-primary btn-sm" onClick={sendMessage} disabled={sending || !msgText.trim()}>Send</button>
          </div>
        </div>
      )}

      {/* ── NOTES ── */}
      {tab === 'Notes' && (
        <div className="notes-wrap">
          <div className="notes-toolbar">
            <button type="button" onClick={() => execFormat('bold')}><b>B</b></button>
            <button type="button" onClick={() => execFormat('italic')}><i>I</i></button>
            <button type="button" onClick={() => execFormat('insertUnorderedList')}>• List</button>
            <div style={{ flex:1 }} />
            {notesDirty && (
              <button className="btn btn-primary btn-sm" onClick={saveNotes} disabled={savingNotes}>
                {savingNotes ? 'Saving…' : 'Save'}
              </button>
            )}
          </div>
          <div
            ref={notesRef}
            className="notes-area"
            contentEditable
            suppressContentEditableWarning
            dangerouslySetInnerHTML={{ __html: notes }}
            onInput={e => { setNotes(e.currentTarget.innerHTML); setNotesDirty(true); }}
          />
        </div>
      )}

      {/* ── MEMBERS ── */}
      {tab === 'Members' && (
        <div style={{ display:'flex', flexDirection:'column', gap:'.8rem' }}>
          {group.members.map(m => {
            const mColor = ACCENT_BY_COLOR[m.avatarColor] || '#7c5cfc';
            const courses = (() => { try { return JSON.parse(m.courses||'[]'); } catch { return []; } })();
            return (
              <div key={m.id} className="member-row">
                <div className="av" style={{ background:mColor, color:'#08090f', fontWeight:700, fontSize:'.72rem', width:40, height:40, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  {initials(m.name)}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:600, display:'flex', alignItems:'center', gap:'.5rem' }}>
                    {m.name}
                    {m.role==='owner' && <span style={{ fontSize:'.68rem', background:`${mColor}22`, color:mColor, padding:'.15rem .45rem', borderRadius:99, border:`1px solid ${mColor}44` }}>Owner</span>}
                  </div>
                  <div style={{ fontSize:'.78rem', color:'var(--text-2)', marginBottom:'.4rem' }}>{m.major} · {m.year}</div>
                  <div className="match-courses">
                    {courses.slice(0,3).map(c=><span key={c} className="tag">{c}</span>)}
                  </div>
                </div>
                <div style={{ textAlign:'right', flexShrink:0 }}>
                  <div style={{ fontSize:'.75rem', color:'var(--text-2)', marginBottom:'.35rem' }}>Attendance</div>
                  <div style={{ width:80, height:6, borderRadius:99, background:'var(--surface-2)', overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${m.attendance}%`, borderRadius:99, background:`linear-gradient(90deg,${mColor},var(--accent-2))`, transition:'width 1s cubic-bezier(.16,1,.3,1)' }} />
                  </div>
                  <div style={{ fontSize:'.72rem', color:'var(--text-2)', marginTop:'.2rem' }}>{m.attendance}%</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
