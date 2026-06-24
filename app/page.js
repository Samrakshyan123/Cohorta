'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ParticleBackground from '@/components/ParticleBackground';

const FEATURES = [
  {
    title: 'AI Matching',
    desc: 'Six-signal engine scores every classmate on courses, schedule, goals, style, intensity, and year proximity.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
      </svg>
    ),
  },
  {
    title: 'Live Study Rooms',
    desc: 'Jump into live sessions with classmates in the same course. Start your own in one tap.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
      </svg>
    ),
  },
  {
    title: 'Smart Scheduling',
    desc: 'Availability overlap is computed automatically across your group — no more "when is everyone free?" threads.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>
      </svg>
    ),
  },
  {
    title: 'Group Workspaces',
    desc: 'Every group gets chat, shared rich-text notes, member attendance tracking, and a session calendar.',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
      </svg>
    ),
  },
];

const HOW = [
  { n: '01', title: 'Create your profile',  desc: 'Major, year, and how you like to study.' },
  { n: '02', title: 'Add your courses',     desc: 'Search and pin every class you want a partner for.' },
  { n: '03', title: 'Get ranked matches',   desc: 'Six signals surface the right people, not just nearby ones.' },
  { n: '04', title: 'Start a session',      desc: 'Join a live room or schedule a group study session instantly.' },
];

const STATS = [
  { value: '12,400+', label: 'Students matched' },
  { value: '3,100+',  label: 'Active groups' },
  { value: '94%',     label: 'Avg. compatibility' },
  { value: '4.8★',   label: 'App rating' },
];

const ORBIT_NODES = [
  { label: 'MC', color: '#7c5cfc', angle: 0 },
  { label: 'JP', color: '#3ee6c4', angle: 60 },
  { label: 'SR', color: '#ff4fd8', angle: 120 },
  { label: 'PN', color: '#ffb648', angle: 180 },
  { label: 'DA', color: '#7c5cfc', angle: 240 },
  { label: 'OK', color: '#3ee6c4', angle: 300 },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function onFeatureMove(e) {
    const card = e.currentTarget;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }

  return (
    <div className="lp-root">
      <ParticleBackground opacity={0.9} />

      {/* blobs */}
      <div className="blob blob1" />
      <div className="blob blob2" />

      {/* ── NAV ── */}
      <nav className={`lp-nav${scrolled ? ' scrolled' : ''}`}>
        <div className="lp-nav-inner">
          <div className="logo">
            <svg className="logo-mark" viewBox="0 0 40 40" fill="none">
              <circle cx="14" cy="20" r="9" fill="var(--accent)" />
              <circle cx="26" cy="20" r="9" fill="var(--accent-2)" opacity=".85" />
            </svg>
            Cohorta
          </div>
          <div className="lp-nav-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#pricing">Pricing</a>
          </div>
          <div className="lp-nav-cta">
            <Link href="/auth?tab=login" className="lp-link-btn">Log in</Link>
            <Link href="/auth?tab=signup" className="btn btn-primary btn-sm">Get started</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="lp-hero" ref={heroRef}>
        <div className="lp-hero-inner">
          <div className="lp-hero-copy">
            <span className="lp-eyebrow">AI-Powered Study Matching</span>
            <h1 className="lp-h1">
              Find the right<br />
              people to <span className="grad-text">study with.</span>
            </h1>
            <p className="lp-lead">
              Cohorta matches you with classmates who share your courses, your schedule,
              and your goals — so you spend less time searching and more time actually learning.
            </p>
            <div className="lp-hero-btns">
              <Link href="/auth?tab=signup" className="btn btn-primary lp-btn-lg">
                Start for free
              </Link>
              <a href="#how" className="btn btn-ghost lp-btn-lg">
                See how it works
              </a>
            </div>
            <div className="lp-stats-row">
              {STATS.map(s => (
                <div key={s.label} className="lp-stat">
                  <b>{s.value}</b>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lp-hero-art">
            <div className="lp-orbit-wrap">
              {/* Orbit rings */}
              <div className="lp-ring lp-ring-1" />
              <div className="lp-ring lp-ring-2" />
              <div className="lp-ring lp-ring-3" />
              {/* Center card */}
              <div className="lp-center-card">
                <span className="lp-match-pct">92%</span>
                <span className="lp-match-label">Match</span>
              </div>
              {/* Avatar nodes */}
              {ORBIT_NODES.map((node) => {
                const rad = (node.angle * Math.PI) / 180;
                const r = node.angle % 120 === 0 ? 42 : 30;
                const x = 50 + Math.cos(rad) * r;
                const y = 50 + Math.sin(rad) * r;
                return (
                  <div
                    key={node.label}
                    className="lp-orbit-node"
                    style={{
                      background: node.color,
                      left: `${x}%`,
                      top: `${y}%`,
                    }}
                  >
                    {node.label}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="lp-section" id="features">
        <div className="lp-section-inner">
          <div className="lp-section-head">
            <span className="lp-eyebrow">Why Cohorta</span>
            <h2 className="lp-h2">Everything a study group needs.</h2>
            <p className="lp-section-sub">
              Built around the way students actually study — not just another group chat tool.
            </p>
          </div>
          <div className="lp-features-grid">
            {FEATURES.map(f => (
              <div key={f.title} className="lp-feature-card" onMouseMove={onFeatureMove}>
                <div className="lp-feature-icon">{f.icon}</div>
                <h3 className="lp-feature-title">{f.title}</h3>
                <p className="lp-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="lp-section lp-section-alt" id="how">
        <div className="lp-section-inner">
          <div className="lp-section-head">
            <span className="lp-eyebrow">The Process</span>
            <h2 className="lp-h2">From profile to first session in four steps.</h2>
          </div>
          <div className="lp-how-grid">
            {HOW.map((h, i) => (
              <div key={h.n} className="lp-how-card">
                <div className="lp-how-num">{h.n}</div>
                <h3 className="lp-how-title">{h.title}</h3>
                <p className="lp-how-desc">{h.desc}</p>
                {i < HOW.length - 1 && <div className="lp-how-arrow">→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section className="lp-section" id="pricing">
        <div className="lp-section-inner">
          <div className="lp-section-head">
            <span className="lp-eyebrow">Simple Pricing</span>
            <h2 className="lp-h2">Free to start, Pro when you&apos;re ready.</h2>
          </div>
          <div className="lp-pricing-row">
            {[
              {
                name: 'Free', price: '$0', sub: 'forever',
                feats: ['AI match recommendations', '3 study groups', 'Live rooms (10 people max)', 'Direct messaging', 'Group chat & notes'],
                cta: 'Get started', href: '/auth?tab=signup', featured: false,
              },
              {
                name: 'Pro', price: '$7', sub: '/month',
                feats: ['Everything in Free', 'Full 6-signal match breakdown', 'Unlimited groups', 'Premium rooms (50 people)', 'Streak & session analytics', 'PDF note export', 'Priority support'],
                cta: 'Start Pro', href: '/auth?tab=signup', featured: true,
              },
              {
                name: 'Team', price: '$29', sub: '/mo per group',
                feats: ['Everything in Pro', 'Up to 50 members', 'Admin dashboard', 'Attendance reports', 'LMS integration (soon)', 'Dedicated success manager'],
                cta: 'Contact us', href: 'mailto:hello@cohorta.dev', featured: false,
              },
            ].map(plan => (
              <div key={plan.name} className={`lp-price-card${plan.featured ? ' lp-price-featured' : ''}`}>
                {plan.featured && <div className="lp-price-popular">Most Popular</div>}
                <div className="lp-price-name">{plan.name}</div>
                <div className="lp-price-amount">
                  {plan.price}<span className="lp-price-sub">{plan.sub}</span>
                </div>
                <ul className="lp-price-feats">
                  {plan.feats.map(f => (
                    <li key={f}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2.5">
                        <path d="M20 6L9 17l-5-5"/>
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.href} className={`btn btn-block${plan.featured ? ' btn-primary' : ' btn-ghost'}`}>
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="lp-cta-banner">
        <div className="lp-section-inner" style={{ textAlign: 'center' }}>
          <h2 className="lp-h2" style={{ marginBottom: '.7rem' }}>Ready to study smarter?</h2>
          <p className="lp-section-sub" style={{ marginBottom: '1.8rem' }}>
            Join 12,400+ students already using Cohorta. Free forever, no credit card needed.
          </p>
          <Link href="/auth?tab=signup" className="btn btn-primary lp-btn-lg">
            Create free account →
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="logo" style={{ fontSize: '1rem' }}>
            <svg className="logo-mark" style={{ width: 24, height: 24 }} viewBox="0 0 40 40" fill="none">
              <circle cx="14" cy="20" r="9" fill="var(--accent)" />
              <circle cx="26" cy="20" r="9" fill="var(--accent-2)" opacity=".85" />
            </svg>
            Cohorta
          </div>
          <p className="lp-footer-copy">© 2026 Cohorta. Built for students who&apos;d rather study smart.</p>
          <div className="lp-footer-links">
            <a href="#">About</a>
            <a href="#">Blog</a>
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
