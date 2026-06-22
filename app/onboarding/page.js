'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import MagneticButton from '@/components/MagneticButton';
import AvailabilityGrid from '@/components/AvailabilityGrid';
import { api } from '@/lib/api';
import { burstConfetti } from '@/lib/confetti';
import { COURSES, LEARNING_STYLES, INTENSITIES, GOALS, YEARS } from '@/lib/catalog';

const STEP_TITLES = ['Tell us about you', 'Add your courses', 'Set your availability', 'Study preferences'];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [major, setMajor] = useState('');
  const [year, setYear] = useState('');
  const [courses, setCourses] = useState([]);
  const [courseQuery, setCourseQuery] = useState('');
  const [availability, setAvailability] = useState({});
  const [learningStyle, setLearningStyle] = useState('');
  const [intensity, setIntensity] = useState('');
  const [goal, setGoal] = useState('');

  useEffect(() => {
    api.get('/api/auth/me').then(({ user }) => {
      if (!user) router.replace('/auth?tab=login');
      else if (user.onboarded) router.replace('/dashboard');
    });
  }, [router]);

  const suggestions = courseQuery
    ? COURSES.filter(
        (c) =>
          !courses.includes(c.code) &&
          (c.code.toLowerCase().includes(courseQuery.toLowerCase()) || c.name.toLowerCase().includes(courseQuery.toLowerCase()))
      ).slice(0, 6)
    : [];

  function addCourse(code) {
    setCourses((prev) => [...prev, code]);
    setCourseQuery('');
  }
  function removeCourse(code) {
    setCourses((prev) => prev.filter((c) => c !== code));
  }

  function canContinue() {
    if (step === 1) return major.trim().length > 0 && year;
    if (step === 2) return courses.length > 0;
    if (step === 3) return Object.values(availability).some((blocks) => blocks.length > 0);
    if (step === 4) return learningStyle && intensity && goal;
    return true;
  }

  async function handleNext() {
    if (step < 4) {
      setStep(step + 1);
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.patch('/api/users', {
        major,
        year,
        courses,
        availability,
        learningStyle,
        intensity,
        goal,
        onboarded: true,
      });
      burstConfetti();
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 500);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  function handleBack() {
    if (step > 1) setStep(step - 1);
  }

  return (
    <div className="onboard-wrap">
      <div className="onboard-top">
        <div className="logo" style={{ fontSize: '1.05rem' }}>
          <svg className="logo-mark" style={{ width: 26, height: 26 }} viewBox="0 0 40 40" fill="none">
            <circle cx="14" cy="20" r="9" fill="var(--accent)" />
            <circle cx="26" cy="20" r="9" fill="var(--accent-2)" opacity=".85" />
          </svg>
          Cohorta
        </div>
        <span className="step-label">STEP {step} / 4</span>
      </div>
      <div className="onboard-progress-track">
        <div className="onboard-progress-bar" style={{ width: `${(step / 4) * 100}%` }} />
      </div>

      {error && <div className="auth-error">{error}</div>}

      {step === 1 && (
        <div className="onboard-step active">
          <h2>{STEP_TITLES[0]}</h2>
          <p>This helps your matches know who they&apos;re studying with.</p>
          <div className="field">
            <label>Major</label>
            <input type="text" placeholder="e.g. Computer Science" value={major} onChange={(e) => setMajor(e.target.value)} />
          </div>
          <label className="grid-label">Year</label>
          <div className="year-grid">
            {YEARS.map((y) => (
              <button type="button" key={y} className={`choice-card${year === y ? ' selected' : ''}`} onClick={() => setYear(y)}>
                {y}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="onboard-step active">
          <h2>{STEP_TITLES[1]}</h2>
          <p>Course overlap is the single biggest factor in your match score.</p>
          <div className="course-search">
            <input
              type="text"
              placeholder="Search course... e.g. CS 2110"
              autoComplete="off"
              value={courseQuery}
              onChange={(e) => setCourseQuery(e.target.value)}
            />
            {suggestions.length > 0 && (
              <div className="course-suggest show">
                {suggestions.map((c) => (
                  <button type="button" key={c.code} onClick={() => addCourse(c.code)}>
                    <b>{c.code}</b> <span>{c.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="chip-row">
            {courses.map((code) => (
              <span className="chip" key={code}>
                {code}
                <button type="button" onClick={() => removeCourse(code)} aria-label={`Remove ${code}`}>×</button>
              </span>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="onboard-step active">
          <h2>{STEP_TITLES[2]}</h2>
          <p>Tap the blocks when you&apos;re usually free to study.</p>
          <AvailabilityGrid value={availability} onChange={setAvailability} />
        </div>
      )}

      {step === 4 && (
        <div className="onboard-step active">
          <h2>{STEP_TITLES[3]}</h2>
          <p>One last thing — this fine-tunes your matches.</p>

          <label className="grid-label">Learning style</label>
          <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(2,1fr)', marginBottom: '1.6rem' }}>
            {LEARNING_STYLES.map((s) => (
              <button type="button" key={s.key} className={`choice-card${learningStyle === s.key ? ' selected' : ''}`} onClick={() => setLearningStyle(s.key)}>
                <b>{s.label}</b>
                <span>{s.desc}</span>
              </button>
            ))}
          </div>

          <label className="grid-label">Study intensity</label>
          <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: '1.6rem' }}>
            {INTENSITIES.map((s) => (
              <button type="button" key={s.key} className={`choice-card${intensity === s.key ? ' selected' : ''}`} onClick={() => setIntensity(s.key)}>
                <b>{s.label}</b>
                <span>{s.desc}</span>
              </button>
            ))}
          </div>

          <label className="grid-label">Study goal</label>
          <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
            {GOALS.map((g) => (
              <button type="button" key={g.key} className={`choice-card${goal === g.key ? ' selected' : ''}`} onClick={() => setGoal(g.key)}>
                <b>{g.label}</b>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="onboard-nav">
        <MagneticButton as="button" type="button" className="btn btn-ghost" onClick={handleBack} disabled={step === 1}>
          Back
        </MagneticButton>
        <MagneticButton as="button" type="button" className="btn btn-primary" onClick={handleNext} disabled={!canContinue() || saving}>
          {saving ? 'Saving…' : step === 4 ? 'Finish' : 'Continue'}
        </MagneticButton>
      </div>
    </div>
  );
}
