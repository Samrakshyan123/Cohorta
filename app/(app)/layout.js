'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import ParticleBackground from '@/components/ParticleBackground';
import { api } from '@/lib/api';

const NAV = [
  {
    href: '/dashboard', label: 'Dashboard',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>,
  },
  {
    href: '/matches', label: 'Matches',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>,
  },
  {
    href: '/requests', label: 'Requests',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/><path d="M19 8v6M22 11h-6"/></svg>,
  },
  {
    href: '/groups', label: 'Groups',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="3"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><circle cx="17" cy="8" r="2.6"/><path d="M16 13.2c2.6.5 4.6 2.4 5 5.8"/></svg>,
  },
  {
    href: '/schedule', label: 'Schedule',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
  },
  {
    href: '/settings', label: 'Settings',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.9 2.9l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.6V21a2 2 0 11-4 0v-.2a1.7 1.7 0 00-1-1.6 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.9-2.9l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.6-1H3a2 2 0 110-4h.2a1.7 1.7 0 001.6-1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.9-2.9l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.6V3a2 2 0 114 0v.2a1.7 1.7 0 001 1.6 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.9 2.9l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.6 1h.2a2 2 0 110 4h-.2a1.7 1.7 0 00-1.6 1z"/></svg>,
  },
];

function initials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

const ACCENT_VARS = {
  violet: { accent: '#7c5cfc', accent2: '#ff4fd8', rgb: '124,92,252', rgb2: '255,79,216' },
  pink:   { accent: '#ff4fd8', accent2: '#7c5cfc', rgb: '255,79,216',  rgb2: '124,92,252' },
  cyan:   { accent: '#3ee6c4', accent2: '#7c5cfc', rgb: '62,230,196',  rgb2: '124,92,252' },
  amber:  { accent: '#ffb648', accent2: '#ff4fd8', rgb: '255,182,72',  rgb2: '255,79,216' },
};

export default function AppLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);
  const [pillTop, setPillTop] = useState(0);
  const navRef = useRef(null);

  /* ── auth guard ── */
  useEffect(() => {
    api.get('/api/auth/me').then(({ user }) => {
      if (!user) { router.replace('/auth?tab=login'); return; }
      if (!user.onboarded) { router.replace('/onboarding'); return; }
      setUser(user);
      applyAccent(user.avatarColor);
    });
  }, [router]);

  /* ── notifications polling ── */
  const fetchNotifs = useCallback(async () => {
    try {
      const { notifications } = await api.get('/api/notifications');
      setNotifications(notifications);
    } catch {}
  }, []);

  useEffect(() => {
    fetchNotifs();
    const id = setInterval(fetchNotifs, 12000);
    return () => clearInterval(id);
  }, [fetchNotifs]);

  /* ── accent theme ── */
  function applyAccent(color) {
    const theme = ACCENT_VARS[color] || ACCENT_VARS.violet;
    const root = document.documentElement;
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-2', theme.accent2);
    root.style.setProperty('--accent-rgb', theme.rgb);
    root.style.setProperty('--accent-2-rgb', theme.rgb2);
  }

  /* ── sidebar pill position ── */
  useEffect(() => {
    if (!navRef.current) return;
    const idx = NAV.findIndex(n => pathname.startsWith(n.href));
    if (idx < 0) return;
    const links = navRef.current.querySelectorAll('.side-link');
    const link = links[idx];
    if (link) setPillTop(link.offsetTop);
  }, [pathname]);

  /* ── close bell on outside click ── */
  useEffect(() => {
    function handler(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  async function markAllRead() {
    await api.patch('/api/notifications');
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }

  async function logout() {
    await api.post('/api/auth/logout');
    router.push('/');
    router.refresh();
  }

  const unreadCount = notifications.filter(n => !n.read).length;
  const av = user ? ACCENT_VARS[user.avatarColor] || ACCENT_VARS.violet : ACCENT_VARS.violet;

  return (
    <div className="app-shell">
      <ParticleBackground opacity={0.25} />

      <aside className="sidebar">
        <div className="logo">
          <svg className="logo-mark" viewBox="0 0 40 40" fill="none">
            <circle cx="14" cy="20" r="9" fill="var(--accent)" />
            <circle cx="26" cy="20" r="9" fill="var(--accent-2)" opacity=".85" />
          </svg>
          Cohorta
        </div>

        <nav className="side-nav" ref={navRef}>
          <div className="side-pill" style={{ transform: `translateY(${pillTop}px)` }} />
          {NAV.map(n => (
            <Link
              key={n.href}
              href={n.href}
              className={`side-link${pathname.startsWith(n.href) ? ' active' : ''}`}
            >
              {n.icon}
              {n.label}
              {n.href === '/requests' && unreadCount > 0 && (
                <span className="badge-dot">{unreadCount}</span>
              )}
            </Link>
          ))}
        </nav>

        <div className="side-bottom">
          {user && (
            <Link href="/settings" className="profile-card">
              <div className="av" style={{ background: av.accent, color: '#08090f', fontWeight: 700, fontSize: '.78rem' }}>
                {initials(user.name)}
              </div>
              <div>
                <div className="pc-name">{user.name}</div>
                <div className="pc-sub">{user.major || 'Add a major in settings'}</div>
              </div>
            </Link>
          )}
          <button className="logout-link" onClick={logout}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <path d="M16 17l5-5-5-5M21 12H9"/>
            </svg>
            Log out
          </button>
        </div>
      </aside>

      <main className="main-area">
        {/* ── topbar ── */}
        <div className="topbar">
          <div className="search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>
            </svg>
            <input type="text" placeholder="Search courses, people, groups…" />
          </div>

          <div className="topbar-right">
            <div className="bell-wrap" ref={bellRef}>
              <button className="btn-icon" onClick={() => { setBellOpen(o => !o); if (!bellOpen) markAllRead(); }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
                  <path d="M13.7 21a2 2 0 01-3.4 0"/>
                </svg>
                {unreadCount > 0 && <span className="bell-badge" />}
              </button>

              {bellOpen && (
                <div className="notif-panel show">
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'1rem 1.2rem .6rem' }}>
                    <h4 style={{ margin:0 }}>Notifications</h4>
                    <button style={{ fontSize:'.75rem', color:'var(--accent)' }} onClick={markAllRead}>Mark all read</button>
                  </div>
                  {notifications.length === 0 ? (
                    <p style={{ padding:'1.2rem', color:'var(--text-2)', fontSize:'.85rem', textAlign:'center' }}>All caught up 🎉</p>
                  ) : (
                    notifications.slice(0, 8).map(n => (
                      <div key={n.id} className={`notif-item${n.read ? '' : ' unread'}`}
                        onClick={() => { setBellOpen(false); if (n.link) router.push(n.link); }}>
                        <span className="notif-dot" />
                        <div>
                          <p>{n.text}</p>
                          <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── page content ── */}
        <div className="page active">
          {children}
        </div>
      </main>
    </div>
  );
}
