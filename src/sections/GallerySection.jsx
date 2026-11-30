import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Maximize2 } from 'lucide-react';
import LightboxModal from '../components/LightboxModal';

export default function GallerySection({ gallery }) {
  const [filter, setFilter] = useState('All');
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(gallery.map((g) => g.category)));
    return ['All', ...uniq];
  }, [gallery]);

  const visibleItems = useMemo(() => {
    if (filter === 'All') return gallery;
    return gallery.filter((g) => g.category === filter);
  }, [gallery, filter]);

  return (
    <section id="gallery" className="relative py-24 sm:py-32 px-4 sm:px-6 bg-[#060908]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54]">
              Visual Immersion
            </span>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-[#F6F3EB]">
              INSIDE THE <span className="text-[#D8AA54]">SANCTUARY</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-widest transition-colors ${
                  filter === cat
                    ? 'bg-[#D8AA54] text-[#040605]'
                    : 'bg-[#0D241C] text-[#F6F3EB]/80 hover:text-[#F6F3EB] border border-[#F6F3EB]/14'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Masonry Layout */}
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
          {visibleItems.map((item, idx) => (
            <motion.figure
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.2) }}
              onClick={() => setLightboxIdx(idx)}
              data-cursor="interactive"
              className="break-inside-avoid group relative rounded-2xl overflow-hidden border border-[#F6F3EB]/14 hover:border-[#D8AA54]/65 cursor-pointer bg-[#040605]"
            >
              <img
                src={item.image_url}
                alt={item.title}
                loading="lazy"
                className={`w-full object-cover group-hover:scale-105 transition-transform duration-700 ${
                  item.aspect_ratio === 'tall'
                    ? 'h-[390px]'
                    : item.aspect_ratio === 'wide'
                    ? 'h-[240px]'
                    : 'h-[300px]'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#040605]/90 via-[#040605]/15 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
              <div className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#060908]/85 border border-[#F6F3EB]/20 flex items-center justify-center text-[#D8AA54] opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-4 h-4" />
              </div>
              <figcaption className="absolute bottom-4 left-4 right-4">
                <span className="text-[10px] uppercase tracking-[0.24em] text-[#D8AA54]">{item.category}</span>
                <h3 className="font-display text-lg font-bold text-[#F6F3EB] mt-0.5">{item.title}</h3>
                {item.caption && <p className="text-xs text-[#B8C2BC] mt-1 line-clamp-2">{item.caption}</p>}
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>

      <LightboxModal
        items={visibleItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </section>
  );
}
