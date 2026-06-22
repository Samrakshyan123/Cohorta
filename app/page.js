'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ParticleBackground from '@/components/ParticleBackground';
import MagneticButton from '@/components/MagneticButton';

const ICONS = {
  brain: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3" />
      <path d="M15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3" />
      <path d="M9 4v16M15 4v16" />
    </svg>
  ),
  cal: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  ),
  group: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="9" cy="8" r="3" />
      <path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" />
      <circle cx="17" cy="8" r="2.6" />
      <path d="M16 13.2c2.6.5 4.6 2.4 5 5.8" />
    </svg>
  ),
  chart: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18M7 17V10M12 17V5M17 17v-7" />
    </svg>
  ),
};

const FEATURES = [
  { icon: ICONS.brain, title: 'AI Matching', desc: "A six-signal weighted engine scores every classmate on courses, schedule, goals, learning style, intensity, and year — not just who happened to message you first." },
  { icon: ICONS.cal, title: 'Smart Scheduling', desc: 'Cohorta finds the overlapping free hours across a whole group automatically, so picking a meeting time stops being its own group project.' },
  { icon: ICONS.group, title: 'Study Groups', desc: 'Each group gets its own space for chat, shared notes, and a running record of who showed up and when.' },
  { icon: ICONS.chart, title: 'Progress Tracking', desc: "See attendance, session history, and how each group is trending — so a group that isn't working gets caught early." },
];

const HOW = [
  { n: '01', t: 'Create your profile', d: 'Major, year, and the way you actually like to study.' },
  { n: '02', t: 'Add your classes', d: 'Search and add every course you want a partner for.' },
  { n: '03', t: 'Find study partners', d: 'Get ranked matches based on real compatibility, not luck.' },
  { n: '04', t: 'Start learning', d: 'Join a group chat, share notes, and lock in a meeting time.' },
];

const ORBIT_DEMO = [
  { label: 'MC', color: 'var(--violet)' },
  { label: 'JP', color: 'var(--cyan)' },
  { label: 'SR', color: 'var(--pink)' },
  { label: 'PN', color: 'var(--amber)' },
  { label: 'DA', color: 'var(--violet)' },
  { label: 'OK', color: 'var(--cyan)' },
];

function useCountUp(target, active) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t0 = performance.now();
    const dur = 900;
    let raf;
    function frame(t) {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(eased * target));
      if (p < 1) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);
  return value;
}

export default function LandingPage() {
  const [statsActive, setStatsActive] = useState(false);
  const statsRef = useRef(null);

  useEffect(() => {
    const node = statsRef.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setStatsActive(true);
      },
      { threshold: 0.4 }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const students = useCountUp(12400, statsActive);
  const groups = useCountUp(3100, statsActive);
  const compat = useCountUp(94, statsActive);

  function onFeatureMove(e) {
    const card = e.currentTarget;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }

  return (
    <>
      <ParticleBackground opacity={1} />
      <div className="blob blob1" />
      <div className="blob blob2" />

      <nav className="landing-nav">
        <div className="logo">
          <svg className="logo-mark" viewBox="0 0 40 40" fill="none">
            <circle cx="14" cy="20" r="9" fill="var(--accent)" />
            <circle cx="26" cy="20" r="9" fill="var(--accent-2)" opacity=".85" />
          </svg>
          Cohorta
        </div>
        <div className="nav-links">
          <a href="#features-sec">Features</a>
          <a href="#how-sec">How it works</a>
        </div>
        <div className="nav-cta">
          <Link href="/auth?tab=login" className="link-btn">Log in</Link>
          <MagneticButton as={Link} href="/auth?tab=signup" className="btn btn-primary btn-sm">Sign up</MagneticButton>
        </div>
      </nav>

      <header className="hero">
        <div className="hero-copy">
          <span className="eyebrow">AI-Powered Matching</span>
          <h1>Find the right people<br />to <span className="grad-text">study with.</span></h1>
          <p className="lead">
            Cohorta matches you with classmates who share your courses, your schedule, and your goals — so you spend
            less time searching for a study group and more time actually learning.
          </p>
          <div className="hero-actions">
            <MagneticButton as={Link} href="/auth?tab=signup" className="btn btn-primary">Get Started</MagneticButton>
            <MagneticButton as="a" href="#how-sec" className="btn btn-ghost">See how it works</MagneticButton>
          </div>
          <div className="hero-stats" ref={statsRef}>
            <div><b>{students.toLocaleString()}+</b><span>Students Matched</span></div>
            <div><b>{groups.toLocaleString()}+</b><span>Active Groups</span></div>
            <div><b>{compat}%</b><span>Avg. Compatibility</span></div>
          </div>
        </div>
        <div className="hero-art">
          <div className="orbit-ring r1" />
          <div className="orbit-ring r2" />
          <div className="orbit-ring r3" />
          <div className="center-card"><b>92%</b><span>Match</span></div>
          {ORBIT_DEMO.map((s, i) => {
            const angle = (i / ORBIT_DEMO.length) * Math.PI * 2;
            const radius = i % 2 === 0 ? 165 : 100;
            const x = 50 + (Math.cos(angle) * radius) / 4.6;
            const y = 50 + (Math.sin(angle) * radius) / 4.6;
            return (
              <div key={s.label} className="orbit-node" style={{ background: s.color, left: `${x}%`, top: `${y}%` }}>
                {s.label}
              </div>
            );
          })}
        </div>
      </header>

      <section className="section-pad" id="features-sec">
        <div className="section-head">
          <span className="eyebrow">Why Cohorta</span>
          <h2>Everything a study group needs, minus the group chat chaos.</h2>
          <p>Six matching signals work together so a compatible group forms in minutes, not weeks of asking around.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title} onMouseMove={onFeatureMove}>
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section-pad" id="how-sec">
        <div className="section-head">
          <span className="eyebrow">The Process</span>
          <h2>From profile to first session in four steps.</h2>
        </div>
        <div className="how-grid">
          {HOW.map((h) => (
            <div className="how-card" key={h.n}>
              <span className="how-num">{h.n}</span>
              <h3>{h.t}</h3>
              <p>{h.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <div className="logo" style={{ fontSize: '1rem' }}>
          <svg className="logo-mark" style={{ width: 24, height: 24 }} viewBox="0 0 40 40" fill="none">
            <circle cx="14" cy="20" r="9" fill="var(--accent)" />
            <circle cx="26" cy="20" r="9" fill="var(--accent-2)" opacity=".85" />
          </svg>
          Cohorta
        </div>
        <span>© 2026 Cohorta. Built for students who&apos;d rather study smart.</span>
        <div className="footer-links">
          <a href="#">About</a><a href="#">Contact</a><a href="#">Privacy</a><a href="#">Terms</a>
        </div>
      </footer>
    </>
  );
}
