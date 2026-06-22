'use client';

import { useEffect, useRef } from 'react';

export default function CompatRing({ score, size = 48 }) {
  const circleRef = useRef(null);
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;

  useEffect(() => {
    if (!circleRef.current) return;
    // Briefly reset to full (collapsed) then animate to final
    circleRef.current.style.strokeDashoffset = String(c);
    const raf = requestAnimationFrame(() => {
      circleRef.current.style.transition = 'stroke-dashoffset 1s cubic-bezier(.16,1,.3,1)';
      circleRef.current.style.strokeDashoffset = String(offset);
    });
    return () => cancelAnimationFrame(raf);
  }, [score, c, offset]);

  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-2)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.08)" strokeWidth="4" fill="none" />
        <circle
          ref={circleRef}
          cx={size / 2} cy={size / 2} r={r}
          stroke="url(#ringGrad)"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c}
        />
      </svg>
      <div className="ring-pct">{score}%</div>
    </div>
  );
}
