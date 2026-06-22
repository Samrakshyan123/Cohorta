'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ParticleBackground from '@/components/ParticleBackground';
import MagneticButton from '@/components/MagneticButton';
import { api } from '@/lib/api';

const MINI_AVATARS = [
  { label: 'MC', color: 'var(--violet)' },
  { label: 'JP', color: 'var(--cyan)' },
  { label: 'SR', color: 'var(--pink)' },
  { label: 'PN', color: 'var(--amber)' },
  { label: 'DA', color: 'var(--violet)' },
];

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'signup' ? 'signup' : 'login';
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({ firstName: '', lastName: '', email: '', password: '' });

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user } = await api.post('/api/auth/login', loginForm);
      router.push(user.onboarded ? '/dashboard' : '/onboarding');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const name = `${signupForm.firstName} ${signupForm.lastName}`.trim();
      await api.post('/api/auth/signup', { name, email: signupForm.email, password: signupForm.password });
      router.push('/onboarding');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <ParticleBackground opacity={0.5} />
      <div className="auth-wrap">
        <div className="auth-art">
          <div className="blob blob1" />
          <div className="blob blob2" />
          <div className="auth-art-content">
            <span className="eyebrow">Join the cohort</span>
            <h2>Your next study group is already on Cohorta.</h2>
            <p>Match on courses, availability and goals — then jump straight into a group built for the way you actually learn.</p>
            <div className="mini-avatars">
              {MINI_AVATARS.map((a, i) => (
                <div key={i} className="av" style={{ background: a.color }}>{a.label}</div>
              ))}
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-box">
            <div className="logo">
              <svg className="logo-mark" viewBox="0 0 40 40" fill="none">
                <circle cx="14" cy="20" r="9" fill="var(--accent)" />
                <circle cx="26" cy="20" r="9" fill="var(--accent-2)" opacity=".85" />
              </svg>
              Cohorta
            </div>

            <div className="auth-tabs">
              <div className="auth-tab-pill" style={{ transform: tab === 'signup' ? 'translateX(100%)' : 'translateX(0)' }} />
              <button type="button" className={tab === 'login' ? 'active' : ''} onClick={() => { setTab('login'); setError(''); }}>Log in</button>
              <button type="button" className={tab === 'signup' ? 'active' : ''} onClick={() => { setTab('signup'); setError(''); }}>Sign up</button>
            </div>

            {error && <div className="auth-error">{error}</div>}

            {tab === 'login' ? (
              <form onSubmit={handleLogin}>
                <div className="field">
                  <label>Email</label>
                  <input type="email" required placeholder="maya@cohorta.dev" value={loginForm.email}
                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />
                </div>
                <div className="field">
                  <label>Password</label>
                  <input type="password" required placeholder="cohorta123" value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
                </div>
                <MagneticButton as="button" type="submit" className="btn btn-primary btn-block" disabled={loading}>
                  {loading ? 'Logging in…' : 'Log in'}
                </MagneticButton>
                <div className="auth-foot-row">
                  <span className="hint">Try maya@cohorta.dev / cohorta123</span>
                  <button type="button" onClick={() => setTab('signup')}>Create account</button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignup}>
                <div className="field-row">
                  <div className="field">
                    <label>First name</label>
                    <input type="text" required placeholder="Sam" value={signupForm.firstName}
                      onChange={(e) => setSignupForm({ ...signupForm, firstName: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Last name</label>
                    <input type="text" required placeholder="Rivera" value={signupForm.lastName}
                      onChange={(e) => setSignupForm({ ...signupForm, lastName: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>Email</label>
                  <input type="email" required placeholder="sam@university.edu" value={signupForm.email}
                    onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })} />
                </div>
                <div className="field">
                  <label>Password</label>
                  <input type="password" required minLength={6} placeholder="At least 6 characters" value={signupForm.password}
                    onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })} />
                </div>
                <MagneticButton as="button" type="submit" className="btn btn-primary btn-block" disabled={loading}>
                  {loading ? 'Creating account…' : 'Create account'}
                </MagneticButton>
                <div className="auth-foot" style={{ marginTop: '1rem' }}>
                  Already have an account? <button type="button" onClick={() => setTab('login')}>Log in</button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
