import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../animations/scrollChoreography';

const ScrollScene3D = lazy(() => import('../three/ScrollScene3D'));

const CHAPTERS = [
  {
    tag: '01 · THE SPIRIT AWAKENS',
    title: '360° Reserve Rotation',
    copy: 'As evening settles, rare botanical spirits rotate into alignment—releasing warm citrus oils and aromatic vapor.',
  },
  {
    tag: '02 · LIQUID CHOREOGRAPHY',
    title: 'Glass Glides & Infuses',
    copy: 'Hand-blown crystal glides across the dark timber bar as amber nectar cascades and fills to the antique gold rim.',
  },
  {
    tag: '03 · CRYSTAL EQUILIBRIUM',
    title: 'Elements Separate in Orbit',
    copy: 'Hand-carved ice cubes, dehydrated citrus wheels, and gold accents suspend gently in refined nocturnal balance.',
  },
];

export default function ScrollStorySection({ reducedMotion }) {
  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: '+=240%',
        pin: true,
        scrub: 0.75,
        onUpdate: (self) => {
          const p = self.progress;
          scrollProgressRef.current = p;

          const idx = p < 0.33 ? 0 : p < 0.68 ? 1 : 2;
          setActiveStep((prev) => (prev !== idx ? idx : prev));

          if (bgRef.current) {
            if (p < 0.33) {
              bgRef.current.style.backgroundColor = '#171A18';
            } else if (p < 0.68) {
              bgRef.current.style.backgroundColor = '#172B25';
            } else {
              bgRef.current.style.backgroundColor = '#263C32';
            }
          }
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="scroll-story"
      ref={sectionRef}
      className="relative min-h-screen w-full overflow-hidden flex items-center border-y border-[#F2EDE3]/10"
    >
      <div
        ref={bgRef}
        className="absolute inset-0 transition-colors duration-700"
        style={{ backgroundColor: '#171A18' }}
      />

      {/* Subtle Atmospheric Plaster & Walnut Texture */}
      <img
        src="/images/bg-lounge-texture.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-lighten pointer-events-none select-none z-[1]"
      />

      {/* Synchronized 3D Scroll Canvas */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <Suspense fallback={null}>
          <ScrollScene3D scrollProgressRef={scrollProgressRef} />
        </Suspense>
      </div>

      {/* Synchronized Editorial Card */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 w-full h-full flex items-end md:items-center py-10 md:py-16">
        <div className="max-w-lg w-full rounded-2xl p-6 sm:p-8 bg-[#172B25]/88 backdrop-blur-md border border-[#F2EDE3]/14">
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-[#C49A63] mb-4">
            Interactive Scroll Craft
          </p>
          <div className="space-y-6">
            {CHAPTERS.map((ch, idx) => {
              const active = idx === activeStep;
              return (
                <div
                  key={ch.tag}
                  className={`transition-all duration-500 border-l-2 pl-4 ${
                    active ? 'border-[#C49A63] opacity-100 translate-x-1' : 'border-[#F2EDE3]/18 opacity-45'
                  }`}
                >
                  <div className="text-[11px] uppercase tracking-[0.26em] text-[#C49A63]">{ch.tag}</div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F2EDE3] mt-1">{ch.title}</h3>
                  {active && (
                    <p className="mt-2 text-sm text-[#C9C3B8] leading-relaxed">{ch.copy}</p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-6 pt-4 border-t border-[#F2EDE3]/12 flex items-center justify-between text-xs text-[#C9C3B8]">
            <span>Scroll-Synced 3D Pour</span>
            <span className="text-[#C49A63] font-semibold">Stage {activeStep + 1} / 3</span>
          </div>
        </div>
      </div>
    </section>
  );
}
