import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Disc3, Radio, Volume2, VolumeX } from 'lucide-react';
import { DJ_PROFILES } from '../data/fallbackData';
import MusicEqualizer from '../components/MusicEqualizer';

export default function MusicDJSection() {
  const [playingDeck, setPlayingDeck] = useState(true);

  return (
    <section id="music" className="relative py-24 sm:py-32 px-4 sm:px-6 overflow-hidden bg-[#060908]">
      {/* Subtle Atmospheric Wall Texture */}
      <img
        src="/images/bg-lounge-texture.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none select-none"
      />

      {/* Subtle Soundwave Line */}
      <div className="absolute inset-0 opacity-15 pointer-events-none flex items-center">
        <svg viewBox="0 0 1440 320" className="w-full" fill="none">
          <path
            d="M0,160 C180,40 320,280 520,160 C720,40 900,280 1120,140 C1280,50 1380,180 1440,160"
            stroke="#D8AA54"
            strokeWidth="2"
          />
          <path
            d="M0,190 C220,290 420,60 660,190 C900,310 1120,80 1440,190"
            stroke="#F6F3EB"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54] inline-flex items-center gap-2">
              <Radio className="w-4 h-4" />
              Resident Sound Architects
            </span>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#F6F3EB]">
              FEEL THE NIGHT. <span className="text-[#D8AA54]">LIVE THE MUSIC.</span>
            </h2>
          </div>

          <div className="rounded-2xl p-4 bg-[#0D241C] border border-[#F6F3EB]/14 flex items-center gap-5 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setPlayingDeck((v) => !v)}
              className="w-11 h-11 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] flex items-center justify-center text-[#040605] transition-colors"
              aria-label="Toggle live visualizer"
            >
              {playingDeck ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
            <div>
              <div className="text-[10px] uppercase tracking-[0.28em] text-[#D8AA54]">Live Booth Pulse</div>
              <div className="text-sm font-semibold text-[#F6F3EB]">Spatial Dome · 126 BPM</div>
            </div>
            <MusicEqualizer bars={14} active={playingDeck} height={38} />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-7">
          {DJ_PROFILES.map((dj, idx) => (
            <motion.article
              key={dj.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
              className="group rounded-2xl overflow-hidden bg-[#040605] border border-[#F6F3EB]/12 hover:border-[#D8AA54]/55 transition-colors"
            >
              <div className="relative h-80 overflow-hidden">
                <img
                  src={dj.image}
                  alt={dj.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#040605] via-[#040605]/25 to-transparent" />
                <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#060908]/90 border border-[#D8AA54]/40 text-xs font-semibold text-[#D8AA54] inline-flex items-center gap-1.5">
                  <Disc3 className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '5s' }} />
                  {dj.bpm}
                </div>
                <div className="absolute bottom-4 left-5 right-5">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-[#D8AA54]">{dj.schedule}</p>
                  <h3 className="font-display text-2xl font-bold text-[#F6F3EB] mt-0.5">{dj.name}</h3>
                </div>
              </div>

              <div className="p-6">
                <div className="text-xs font-semibold uppercase tracking-widest text-[#D8AA54] mb-2">
                  {dj.genre}
                </div>
                <p className="text-sm text-[#B8C2BC] leading-relaxed mb-5">{dj.bio}</p>
                <div className="pt-4 border-t border-[#F6F3EB]/12 flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-widest text-[#B8C2BC]/70">Frequency</span>
                  <MusicEqualizer bars={10} active={playingDeck} height={20} />
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
