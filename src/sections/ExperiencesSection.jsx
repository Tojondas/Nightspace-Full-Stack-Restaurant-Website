import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { EXPERIENCES } from '../data/fallbackData';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';

export default function ExperiencesSection({ onNavigateSection }) {
  const [selectedId, setSelectedId] = useState(EXPERIENCES[0].id);

  return (
    <section id="experiences" className="relative py-24 sm:py-32 px-4 sm:px-6 bg-[#040605]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54]">
              Curated Nightlife Worlds
            </span>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-[#F6F3EB]">
              SIX WAYS TO OWN THE <span className="text-[#D8AA54]">NIGHT</span>
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#B8C2BC] max-w-md">
            Select any experience card to inspect bespoke room highlights, table rituals, and sound programming.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {EXPERIENCES.map((exp, idx) => {
            const isSelected = selectedId === exp.id;
            return (
              <motion.article
                key={exp.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.05 }}
                whileHover={{ y: -6 }}
                onClick={() => setSelectedId(exp.id)}
                data-cursor="interactive"
                className={`group relative rounded-2xl overflow-hidden cursor-pointer border transition-all duration-300 bg-[#0D241C]/55 ${
                  isSelected
                    ? 'border-[#D8AA54]'
                    : 'border-[#F6F3EB]/12 hover:border-[#D8AA54]/55'
                }`}
              >
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={exp.image}
                    alt={exp.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#040605] via-[#040605]/35 to-transparent" />
                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#040605]/85 border border-[#D8AA54]/35 text-[10px] font-bold uppercase tracking-[0.22em] text-[#D8AA54]">
                    {exp.subtitle}
                  </div>
                  <div className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#060908]/85 border border-[#F6F3EB]/15 flex items-center justify-center text-[#F6F3EB] group-hover:bg-[#D8AA54] group-hover:text-[#040605] transition-colors">
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="font-display text-xl font-bold text-[#F6F3EB] group-hover:text-[#D8AA54] transition-colors">
                    {exp.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#B8C2BC] leading-relaxed">{exp.description}</p>

                  <div className="mt-4 pt-4 border-t border-[#F6F3EB]/12 space-y-1.5">
                    {exp.highlights.map((hl) => (
                      <div key={hl} className="flex items-center gap-2 text-xs text-[#F6F3EB]/85">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#D8AA54] shrink-0" />
                        <span>{hl}</span>
                      </div>
                    ))}
                  </div>

                  {isSelected && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateSection('#reserve');
                      }}
                      className="mt-5 w-full py-2.5 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] text-[11px] font-bold uppercase tracking-widest text-[#040605] transition-colors"
                    >
                      Enquire for {exp.title}
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
