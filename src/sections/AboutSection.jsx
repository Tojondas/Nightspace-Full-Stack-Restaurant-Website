import React from 'react';
import { motion } from 'framer-motion';
import { fadeUpVariant } from '../animations/motionVariants';
import { Sparkles, Music4, GlassWater, Crown } from 'lucide-react';

const PILLARS = [
  {
    icon: Sparkles,
    title: 'Our Story',
    text: 'Inspired by classic nocturnal listening bars and botanical salons, NIGHTSPACE pairs quiet sophistication with kinetic craft.',
  },
  {
    icon: GlassWater,
    title: 'Signature Experience',
    text: 'Every pour is staged with aromatic smoke, hand-carved crystal prism ice, and rare botanical distillates.',
  },
  {
    icon: Music4,
    title: 'Music & Culture',
    text: 'Resident DJs and live instrumentalists shape an evolving soundscape from twilight lounge grooves to midnight warmth.',
  },
  {
    icon: Crown,
    title: 'Premium Atmosphere',
    text: 'Deep forest interiors, burnished brass details, and intimate booth seating crafted for unhurried conversation.',
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="relative py-24 sm:py-32 px-4 sm:px-6 bg-[#060908]">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <motion.span
              variants={fadeUpVariant}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="inline-block text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54] mb-3"
            >
              About NIGHTSPACE
            </motion.span>

            <motion.h2
              variants={fadeUpVariant}
              custom={0.1}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06] text-[#F6F3EB]"
            >
              MORE THAN JUST A <span className="text-[#D8AA54]">NIGHT OUT.</span>
            </motion.h2>

            <motion.p
              variants={fadeUpVariant}
              custom={0.2}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-6 text-base sm:text-lg text-[#B8C2BC] leading-relaxed"
            >
              Step inside an intimate sanctuary where deep forest tones meet warm brass light. NIGHTSPACE is crafted
              for unhurried conversation, haute mixology, and thoughtfully curated nocturnal sound.
            </motion.p>

            <div className="mt-10 grid sm:grid-cols-2 gap-5">
              {PILLARS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    variants={fadeUpVariant}
                    custom={0.15 + idx * 0.08}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    className="p-5 rounded-2xl bg-[#0D241C]/75 border border-[#F6F3EB]/12 hover:border-[#D8AA54]/45 transition-colors"
                  >
                    <Icon className="w-5 h-5 text-[#D8AA54] mb-3" />
                    <h3 className="font-display text-base font-bold text-[#F6F3EB] mb-1.5">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#B8C2BC] leading-relaxed">{item.text}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-center">
            <div className="col-span-7 space-y-4">
              <div className="gsap-reveal-img rounded-2xl overflow-hidden border border-[#F6F3EB]/15">
                <img
                  src="/images/about-bar-interior.jpg"
                  alt="NIGHTSPACE luxury bar interior"
                  loading="lazy"
                  className="w-full h-[360px] sm:h-[420px] object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>
              <div className="p-4 rounded-2xl bg-[#0D241C] border border-[#D8AA54]/25 flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-[#D8AA54]">Architectural Bar</div>
                  <div className="text-sm font-semibold text-[#F6F3EB]">Warm Brass &amp; Timber Lounge</div>
                </div>
                <span className="font-editorial italic text-2xl text-[#D8AA54]">01</span>
              </div>
            </div>

            <div className="col-span-5 space-y-4 pt-12">
              <div className="gsap-parallax-card gsap-reveal-img rounded-2xl overflow-hidden border border-[#F6F3EB]/15">
                <img
                  src="/images/about-mixology.jpg"
                  alt="Master mixologist crafting signature cocktails"
                  loading="lazy"
                  className="w-full h-[300px] sm:h-[340px] object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>
              <div className="p-4 rounded-2xl bg-[#0D241C] border border-[#F6F3EB]/12">
                <div className="text-[11px] uppercase tracking-widest text-[#D8AA54]">Craft Rituals</div>
                <div className="text-xs text-[#B8C2BC] mt-1">Small-batch infusions, aromatic mist &amp; hand-cut crystal ice.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
