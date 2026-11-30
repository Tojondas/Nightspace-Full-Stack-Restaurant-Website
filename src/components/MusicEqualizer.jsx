import React from 'react';

export default function MusicEqualizer({ bars = 24, active = true, height = 56 }) {
  return (
    <div className="flex items-end gap-1.5" style={{ height }} aria-hidden="true">
      {Array.from({ length: bars }).map((_, idx) => {
        const duration = 0.6 + ((idx * 17) % 10) * 0.08;
        const delay = ((idx * 13) % 7) * 0.1;
        const bgClass =
          idx % 3 === 0
            ? 'bg-[#D8AA54]'
            : idx % 3 === 1
            ? 'bg-[#F6F3EB]/80'
            : 'bg-[#6F8F7D]';
        return (
          <span
            key={idx}
            className={`w-1.5 sm:w-2 rounded-full ${bgClass} origin-bottom`}
            style={{
              height: '100%',
              animation: active ? `eqBar ${duration}s ease-in-out ${delay}s infinite` : 'none',
              transform: active ? undefined : 'scaleY(0.25)',
            }}
          />
        );
      })}
    </div>
  );
}
