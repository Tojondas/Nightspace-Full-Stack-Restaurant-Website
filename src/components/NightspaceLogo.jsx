import React from 'react';

export default function NightspaceLogo({ compact = false, light = false, className = '' }) {
  return (
    <div
      className={`inline-flex items-center select-none transition-transform duration-300 group-hover:scale-[1.02] ${
        light ? 'bg-[#172B25] px-3.5 py-1.5 rounded-xl border border-[#285B3D]/25' : ''
      } ${className}`}
    >
      <img
        src={compact ? '/favicon.png' : '/images/nightspace-logo.png'}
        alt="NIGHTSPACE Bar & Lounge"
        decoding="async"
        className={
          compact
            ? 'h-9 w-9 object-contain shrink-0'
            : 'h-9 sm:h-11 w-auto max-w-[165px] sm:max-w-[200px] object-contain shrink-0'
        }
      />
    </div>
  );
}
