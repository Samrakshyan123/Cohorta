'use client';

import { DAYS, BLOCKS } from '@/lib/catalog';

// value shape: { Mon: ['morning','evening'], Tue: [...], ... }
export default function AvailabilityGrid({ value, onChange }) {
  function toggle(day, blockKey) {
    const current = new Set(value[day] || []);
    if (current.has(blockKey)) current.delete(blockKey);
    else current.add(blockKey);
    onChange({ ...value, [day]: Array.from(current) });
  }

  return (
    <div className="avail-grid">
      <div className="corner" />
      {DAYS.map((d) => (
        <div className="day-head" key={d}>{d}</div>
      ))}
      {BLOCKS.map((block) => (
        <RowFragment key={block.key} block={block} value={value} toggle={toggle} />
      ))}
    </div>
  );
}

function RowFragment({ block, value, toggle }) {
  return (
    <>
      <div className="row-label">{block.label}</div>
      {DAYS.map((day) => {
        const on = (value[day] || []).includes(block.key);
        return (
          <div
            key={`${day}-${block.key}`}
            className={`avail-cell${on ? ' on' : ''}`}
            onClick={() => toggle(day, block.key)}
            role="button"
            tabIndex={0}
            aria-label={`${day} ${block.label}`}
          />
        );
      })}
    </>
  );
}
