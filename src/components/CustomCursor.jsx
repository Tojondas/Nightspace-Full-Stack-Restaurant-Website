import React, { useEffect, useRef, useState } from 'react';
import { isAdminRoute as checkAdminRoute } from '../config/appMode';

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [hovering, setHovering] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [adminView, setAdminView] = useState(() => checkAdminRoute());

  useEffect(() => {
    const sync = () => setAdminView(checkAdminRoute());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reduced || adminView) {
      setEnabled(false);
      return;
    }
    setEnabled(true);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let rafId;

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
      const target = e.target.closest('a, button, input, select, textarea, [data-cursor="interactive"]');
      setHovering(Boolean(target));
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(rafId);
    };
  }, [adminView]);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={dotRef}
        className="fixed top-0 left-0 z-[9999] pointer-events-none -ml-1 -mt-1 w-2 h-2 rounded-full bg-[#D8AA54]"
      />
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 z-[9998] pointer-events-none rounded-full border transition-[width,height,margin,border-color,background-color] duration-200 ${
          hovering
            ? '-ml-6 -mt-6 w-12 h-12 border-[#D8AA54] bg-[#D8AA54]/12'
            : '-ml-4 -mt-4 w-8 h-8 border-[#F6F3EB]/45 bg-transparent'
        }`}
      />
    </>
  );
}
