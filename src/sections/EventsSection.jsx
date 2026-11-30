import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Sparkles, Send } from 'lucide-react';

export default function EventsSection({ events, onEnquireEvent }) {
  return (
    <section id="events" className="relative py-24 sm:py-32 px-4 sm:px-6 bg-[#040605]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54]">
              Nocturnal Calendar
            </span>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-[#F6F3EB]">
              UPCOMING <span className="text-[#D8AA54]">EVENTS</span>
            </h2>
          </div>
          <p className="text-sm text-[#B8C2BC] max-w-md">
            Weekend DJ nights, live jazz &amp; synth sets, and private evening takeovers.
          </p>
        </div>

        <div className="space-y-6">
          {events.map((ev, idx) => (
            <motion.article
              key={ev.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: idx * 0.05 }}
              className="group rounded-2xl overflow-hidden bg-[#060908] border border-[#F6F3EB]/12 hover:border-[#D8AA54]/55 transition-colors grid md:grid-cols-12"
            >
              <div className="md:col-span-4 relative h-56 md:h-auto overflow-hidden">
                <img
                  src={ev.image_url}
                  alt={ev.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#060908]/80 hidden md:block" />
                {ev.status === 'featured' && (
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#040605]/88 border border-[#D8AA54]/45 text-[10px] font-bold uppercase tracking-widest text-[#D8AA54] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Featured Night
                  </span>
                )}
              </div>

              <div className="md:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs mb-2">
                    <span className="px-3 py-1 rounded-full bg-[#0D241C] border border-[#F6F3EB]/15 text-[#F6F3EB] font-semibold uppercase tracking-widest">
                      {ev.category}
                    </span>
                    {ev.dj_or_act && (
                      <span className="text-[#D8AA54] font-semibold tracking-wider uppercase">{ev.dj_or_act}</span>
                    )}
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F3EB] group-hover:text-[#D8AA54] transition-colors">
                    {ev.title}
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#B8C2BC] leading-relaxed max-w-2xl">
                    {ev.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F6F3EB]/12 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm text-[#F6F3EB]/85">
                    <span className="inline-flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#D8AA54]" /> {ev.event_date}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#D8AA54]" /> {ev.event_time}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnquireEvent(ev)}
                    className="px-6 py-3 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] text-xs font-bold uppercase tracking-widest text-[#040605] inline-flex items-center gap-2 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" /> Event Enquiry
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
