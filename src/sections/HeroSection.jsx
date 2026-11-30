import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, CalendarCheck, ChevronDown } from 'lucide-react';

export default function HeroSection({ onNavigateSection, reducedMotion }) {
  const heroRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], reducedMotion ? ['0%', '0%'] : ['0%', '10%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], reducedMotion ? [1.0, 1.0] : [1.0, 1.09]);

  return (
    <section
      ref={heroRef}
      id="home"
      className="relative min-h-screen w-full overflow-hidden flex items-center bg-[#060908] pt-24 pb-20"
    >
      {/* Reference Cinema Bar & Golden Splash Martini Background with Subtle Scroll Motion */}
      <motion.div
        style={{ y: bgY, scale: bgScale }}
        className="absolute -inset-y-4 inset-x-0 z-0 pointer-events-none will-change-transform"
      >
        <img
          src="/images/hero-showcase.jpg"
          alt="NIGHTSPACE Emerald Lounge & Golden Martini Cocktail Showcase"
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-[72%_center] lg:object-center"
        />
      </motion.div>

      {/* Balanced Contrast Overlays (Darkens slightly on mobile so text always pops) */}
      <div className="absolute inset-0 bg-[#060908]/35 lg:bg-transparent pointer-events-none z-[1]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#060908]/88 via-[#060908]/38 to-transparent pointer-events-none z-[2] lg:w-[58%]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#060908] via-transparent to-[#060908]/55 pointer-events-none z-[2]" />

      {/* Hero Editorial Content */}
      <div className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 w-full">
        <div className="max-w-xl">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.38em] text-[#D8AA54] mb-4"
          >
            Cocktails &bull; Lounge &bull; Sound
          </motion.p>

          {/* Reference Heading + Sweeping Golden Orbit Arc */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative inline-block"
          >
            <svg
              viewBox="0 0 260 64"
              className="hidden sm:block absolute -top-7 right-[-18px] w-48 md:w-56 pointer-events-none opacity-95"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="nsArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(216,170,84,0)" />
                  <stop offset="55%" stopColor="#F4DF9B" />
                  <stop offset="100%" stopColor="rgba(216,170,84,0.1)" />
                </linearGradient>
              </defs>
              <path
                d="M12 52 C 74 4, 178 4, 244 48"
                stroke="url(#nsArcGrad)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="195" cy="18" r="2.5" fill="#F4DF9B" />
            </svg>

            <h1 className="font-display text-5xl sm:text-7xl lg:text-[5.25rem] font-semibold tracking-[0.04em] leading-none">
              <span className="text-[#FFFFFF]">NIGHT</span>
              <span className="text-metallic-gold">SPACE</span>
            </h1>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.34 }}
            className="mt-4 font-editorial italic text-2xl sm:text-3xl lg:text-[2.15rem] text-[#F6F3EB]/95 tracking-wide"
          >
            Where Every Night Becomes an Experience.
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.44 }}
            className="mt-4 text-sm sm:text-base text-[#B8C2BC] max-w-md leading-relaxed"
          >
            Sip, Socialize, and Unwind in our premium lounge where the night never ends.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.54 }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <button
              type="button"
              onClick={() => onNavigateSection('#about')}
              className="btn-gold-metallic px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center gap-2.5"
            >
              Explore Lounge
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateSection('#reserve')}
              className="px-7 py-3.5 rounded-full border border-[#D8AA54]/55 bg-[#0D241C]/65 backdrop-blur-md hover:border-[#F4DF9B] hover:bg-[#123127]/85 hover:-translate-y-0.5 text-xs font-bold uppercase tracking-[0.16em] text-[#F6F3EB] hover:text-[#F4DF9B] transition-all inline-flex items-center gap-2.5"
            >
              Reserve Your Table
              <CalendarCheck className="w-4 h-4 text-[#D8AA54]" />
            </button>
          </motion.div>
        </div>
      </div>

      {/* Centered Bottom SCROLL Indicator */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-none">
        <div className="w-6 h-10 rounded-full border border-[#D8AA54]/55 bg-[#060908]/55 backdrop-blur-sm flex justify-center pt-2">
          <motion.span
            animate={reducedMotion ? undefined : { y: [0, 12, 0] }}
            transition={{ repeat: Infinity, duration: 1.7, ease: 'easeInOut' }}
            className="w-1.5 h-1.5 rounded-full bg-[#F4DF9B] shadow-[0_0_8px_#F4DF9B]"
          />
        </div>
        <span className="text-[10px] tracking-[0.34em] uppercase text-[#B8C2BC]">Scroll</span>
        <ChevronDown className="w-3.5 h-3.5 text-[#D8AA54] -mt-1" />
      </div>
    </section>
  );
}
