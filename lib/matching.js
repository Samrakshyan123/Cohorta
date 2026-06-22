// Cohorta matching engine.
//
// Extends the original 4-signal model (course / availability / goal / style)
// with two more signals (study intensity fit, year proximity) and returns a
// full per-signal breakdown so the UI can explain *why* two students matched
// instead of just showing a single opaque percentage.

export const MATCH_WEIGHTS = {
  course: 0.42,
  availability: 0.23,
  goal: 0.13,
  learningStyle: 0.09,
  intensity: 0.08,
  year: 0.05,
};

const SIGNAL_LABELS = {
  course: 'Shared courses',
  availability: 'Overlapping availability',
  goal: 'Study goal match',
  learningStyle: 'Learning style match',
  intensity: 'Study intensity fit',
  year: 'Year proximity',
};

function safeParse(json, fallback) {
  try {
    const parsed = JSON.parse(json);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function jaccard(a, b) {
  if (!a.length && !b.length) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  const intersection = [...setA].filter((x) => setB.has(x)).length;
  const union = new Set([...setA, ...setB]).size;
  return union ? intersection / union : 0;
}

function availabilityOverlap(availA, availB) {
  const days = new Set([...Object.keys(availA || {}), ...Object.keys(availB || {})]);
  let shared = 0;
  let total = 0;
  for (const day of days) {
    const blocksA = new Set(availA?.[day] || []);
    const blocksB = new Set(availB?.[day] || []);
    const union = new Set([...blocksA, ...blocksB]);
    const intersection = [...blocksA].filter((b) => blocksB.has(b)).length;
    total += union.size;
    shared += intersection;
  }
  return total ? shared / total : 0;
}

function categoricalScore(a, b) {
  if (!a || !b) return 0.5; // unknown -> neutral, neither rewarded nor punished
  return a === b ? 1 : 0.3;
}

function intensityScore(a, b) {
  const scale = { light: 1, balanced: 2, intense: 3 };
  if (!a || !b) return 0.5;
  const diff = Math.abs((scale[a] ?? 2) - (scale[b] ?? 2));
  return Math.max(0, 1 - diff / 2);
}

function yearScore(a, b) {
  const order = ['Freshman', 'Sophomore', 'Junior', 'Senior', 'Grad'];
  if (!a || !b) return 0.5;
  const ia = order.indexOf(a);
  const ib = order.indexOf(b);
  if (ia < 0 || ib < 0) return 0.5;
  return Math.max(0, 1 - Math.abs(ia - ib) / 3);
}

// Computes a single directional match: how well `other` matches `me`.
export function computeMatch(me, other) {
  const myCourses = safeParse(me.courses, []);
  const otherCourses = safeParse(other.courses, []);
  const myAvail = safeParse(me.availability, {});
  const otherAvail = safeParse(other.availability, {});

  const rawScores = {
    course: jaccard(myCourses, otherCourses),
    availability: availabilityOverlap(myAvail, otherAvail),
    goal: categoricalScore(me.goal, other.goal),
    learningStyle: categoricalScore(me.learningStyle, other.learningStyle),
    intensity: intensityScore(me.intensity, other.intensity),
    year: yearScore(me.year, other.year),
  };

  const breakdown = Object.entries(MATCH_WEIGHTS).map(([key, weight]) => {
    const score = rawScores[key];
    return {
      key,
      label: SIGNAL_LABELS[key],
      weight,
      score,
      percent: Math.round(score * 100),
      contribution: Math.round(score * weight * 100),
    };
  });

  const total = breakdown.reduce((sum, b) => sum + b.score * b.weight, 0);
  const sharedCourses = myCourses.filter((c) => otherCourses.includes(c));

  return {
    userId: other.id,
    score: Math.round(total * 100),
    breakdown,
    sharedCourses,
  };
}

export function rankMatches(me, candidates) {
  return candidates.map((c) => computeMatch(me, c)).sort((a, b) => b.score - a.score);
}
