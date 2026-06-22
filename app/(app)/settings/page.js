'use client';

import { useCallback, useEffect, useState } from 'react';
import AvailabilityGrid from '@/components/AvailabilityGrid';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { COURSES, LEARNING_STYLES, INTENSITIES, GOALS, YEARS } from '@/lib/catalog';

const ACCENT_VARS = {
  violet: { accent:'#7c5cfc', accent2:'#ff4fd8', rgb:'124,92,252', rgb2:'255,79,216' },
  pink:   { accent:'#ff4fd8', accent2:'#7c5cfc', rgb:'255,79,216',  rgb2:'124,92,252' },
  cyan:   { accent:'#3ee6c4', accent2:'#7c5cfc', rgb:'62,230,196',  rgb2:'124,92,252' },
  amber:  { accent:'#ffb648', accent2:'#ff4fd8', rgb:'255,182,72',  rgb2:'255,79,216' },
};
const COLOR_NAMES = Object.keys(ACCENT_VARS);

const TABS = ['Profile','Courses','Availability','Preferences','Password','Theme'];

export default function SettingsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('Profile');
  const [user, setUser] = useState(null);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [name, setName] = useState('');
  const [major, setMajor] = useState('');
  const [year, setYear] = useState('');
  const [bio, setBio] = useState('');

  // Courses
  const [courses, setCourses] = useState([]);
  const [courseQuery, setCourseQuery] = useState('');

  // Availability
  const [availability, setAvailability] = useState({});

  // Preferences
  const [learningStyle, setLearningStyle] = useState('');
  const [intensity, setIntensity] = useState('');
  const [goal, setGoal] = useState('');

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(async () => {
    const { user } = await api.get('/api/auth/me');
    setUser(user);
    setName(user.name || '');
    setMajor(user.major || '');
    setYear(user.year || '');
    setBio(user.bio || '');
    try { setCourses(JSON.parse(user.courses || '[]')); } catch { setCourses([]); }
    try { setAvailability(JSON.parse(user.availability || '{}')); } catch { setAvailability({}); }
    setLearningStyle(user.learningStyle || '');
    setIntensity(user.intensity || '');
    setGoal(user.goal || '');
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save(payload) {
    setSaving(true);
    try {
      await api.patch('/api/users', payload);
      toast('Saved!', 'var(--cyan)');
      load();
    } catch(err) {
      toast(err.message, 'var(--pink)');
    } finally {
      setSaving(false);
    }
  }

  function applyAccent(color) {
    const theme = ACCENT_VARS[color];
    if (!theme) return;
    const root = document.documentElement;
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-2', theme.accent2);
    root.style.setProperty('--accent-rgb', theme.rgb);
    root.style.setProperty('--accent-2-rgb', theme.rgb2);
  }

  const suggestions = courseQuery
    ? COURSES.filter(c => !courses.includes(c.code) &&
        (c.code.toLowerCase().includes(courseQuery.toLowerCase()) || c.name.toLowerCase().includes(courseQuery.toLowerCase())))
        .slice(0,6)
    : [];

  function addCourse(code) { setCourses(p=>[...p,code]); setCourseQuery(''); }
  function removeCourse(code) { setCourses(p=>p.filter(c=>c!==code)); }

  if (!user) return <p style={{ color:'var(--text-2)' }}>Loading…</p>;

  return (
    <>
      <div className="page-head"><div><h1>Settings</h1><p>Manage your profile and preferences.</p></div></div>

      <div className="settings-layout">
        <nav className="settings-nav">
          {TABS.map(t => (
            <button key={t} type="button"
              className={`settings-nav-item${activeTab===t?' active':''}`}
              onClick={() => setActiveTab(t)}>
              {t}
            </button>
          ))}
        </nav>

        <div className="settings-panel">
          {/* ── PROFILE ── */}
          {activeTab==='Profile' && (
            <>
              <h2>Profile</h2>
              <div className="field"><label>Name</label><input type="text" value={name} onChange={e=>setName(e.target.value)} /></div>
              <div className="field"><label>Major</label><input type="text" value={major} onChange={e=>setMajor(e.target.value)} /></div>
              <div className="field"><label>Year</label>
                <div className="year-grid">
                  {YEARS.map(y=>(
                    <button key={y} type="button" className={`choice-card${year===y?' selected':''}`} onClick={()=>setYear(y)}>
                      <b>{y}</b>
                    </button>
                  ))}
                </div>
              </div>
              <div className="field"><label>Bio</label>
                <textarea value={bio} onChange={e=>setBio(e.target.value)} rows={3}
                  style={{ width:'100%', background:'var(--surface)', border:'1px solid var(--line)', borderRadius:12, padding:'.7rem 1rem', color:'var(--text-0)', resize:'vertical', outline:'none', fontFamily:'var(--font-body)', fontSize:'.9rem' }}
                  placeholder="Tell potential study partners about yourself…" />
              </div>
              <button className="btn btn-primary" onClick={() => save({ name, major, year, bio })} disabled={saving}>
                {saving?'Saving…':'Save Profile'}
              </button>
            </>
          )}

          {/* ── COURSES ── */}
          {activeTab==='Courses' && (
            <>
              <h2>Courses</h2>
              <p style={{ color:'var(--text-2)', fontSize:'.85rem', marginBottom:'1.2rem' }}>Courses with shared classmates raise your match score by up to 42%.</p>
              <div className="course-search">
                <input type="text" placeholder="Search course…" value={courseQuery} onChange={e=>setCourseQuery(e.target.value)} />
                {suggestions.length>0 && (
                  <div className="course-suggest show">
                    {suggestions.map(c=>(
                      <button type="button" key={c.code} onClick={()=>addCourse(c.code)}>
                        <b>{c.code}</b><span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="chip-row" style={{ marginBottom:'1.4rem' }}>
                {courses.map(c=>(
                  <span className="chip" key={c}>{c}<button type="button" onClick={()=>removeCourse(c)}>×</button></span>
                ))}
              </div>
              <button className="btn btn-primary" onClick={()=>save({ courses })} disabled={saving}>
                {saving?'Saving…':'Save Courses'}
              </button>
            </>
          )}

          {/* ── AVAILABILITY ── */}
          {activeTab==='Availability' && (
            <>
              <h2>Availability</h2>
              <p style={{ color:'var(--text-2)', fontSize:'.85rem', marginBottom:'1.2rem' }}>Toggle your usual free blocks. Affects 23% of your match score.</p>
              <AvailabilityGrid value={availability} onChange={setAvailability} />
              <button className="btn btn-primary" style={{ marginTop:'1.4rem' }} onClick={()=>save({ availability })} disabled={saving}>
                {saving?'Saving…':'Save Availability'}
              </button>
            </>
          )}

          {/* ── PREFERENCES ── */}
          {activeTab==='Preferences' && (
            <>
              <h2>Study Preferences</h2>
              <label className="grid-label">Learning style</label>
              <div className="choice-grid" style={{ gridTemplateColumns:'repeat(2,1fr)', marginBottom:'1.4rem' }}>
                {LEARNING_STYLES.map(s=>(
                  <button key={s.key} type="button" className={`choice-card${learningStyle===s.key?' selected':''}`} onClick={()=>setLearningStyle(s.key)}>
                    <b>{s.label}</b><span>{s.desc}</span>
                  </button>
                ))}
              </div>
              <label className="grid-label">Study intensity</label>
              <div className="choice-grid" style={{ gridTemplateColumns:'repeat(3,1fr)', marginBottom:'1.4rem' }}>
                {INTENSITIES.map(s=>(
                  <button key={s.key} type="button" className={`choice-card${intensity===s.key?' selected':''}`} onClick={()=>setIntensity(s.key)}>
                    <b>{s.label}</b><span>{s.desc}</span>
                  </button>
                ))}
              </div>
              <label className="grid-label">Study goal</label>
              <div className="choice-grid" style={{ gridTemplateColumns:'repeat(2,1fr)', marginBottom:'1.4rem' }}>
                {GOALS.map(g=>(
                  <button key={g.key} type="button" className={`choice-card${goal===g.key?' selected':''}`} onClick={()=>setGoal(g.key)}>
                    <b>{g.label}</b>
                  </button>
                ))}
              </div>
              <button className="btn btn-primary" onClick={()=>save({ learningStyle, intensity, goal })} disabled={saving}>
                {saving?'Saving…':'Save Preferences'}
              </button>
            </>
          )}

          {/* ── PASSWORD ── */}
          {activeTab==='Password' && (
            <>
              <h2>Change Password</h2>
              <div className="field"><label>Current password</label>
                <input type="password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} />
              </div>
              <div className="field"><label>New password</label>
                <input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={6} />
              </div>
              <button className="btn btn-primary" onClick={()=>save({ currentPassword, newPassword })} disabled={saving||!currentPassword||!newPassword}>
                {saving?'Saving…':'Update Password'}
              </button>
            </>
          )}

          {/* ── THEME ── */}
          {activeTab==='Theme' && (
            <>
              <h2>Accent Theme</h2>
              <p style={{ color:'var(--text-2)', fontSize:'.85rem', marginBottom:'1.4rem' }}>Pick a colour accent for the entire app.</p>
              <div style={{ display:'flex', gap:'1rem', marginBottom:'1.6rem' }}>
                {COLOR_NAMES.map(col=>(
                  <button key={col} type="button"
                    className={`accent-swatch${(user.avatarColor||'violet')===col?' active':''}`}
                    style={{ background:ACCENT_VARS[col].accent }}
                    onClick={()=>{ applyAccent(col); save({ avatarColor:col }); }}
                    title={col.charAt(0).toUpperCase()+col.slice(1)}
                  />
                ))}
              </div>
              <p style={{ fontSize:'.8rem', color:'var(--text-2)' }}>Changes apply instantly and save to your profile.</p>
            </>
          )}
        </div>
      </div>
    </>
  );
}
