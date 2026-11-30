import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, Sparkles } from 'lucide-react';

export default function MenuSection({ categories, items, onSelectMenuItem }) {
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredItems = useMemo(() => {
    if (activeCategory === 'all') return items;
    return items.filter((item) => item.category_slug === activeCategory);
  }, [items, activeCategory]);

  return (
    <section id="drinks" className="relative py-24 sm:py-32 px-4 sm:px-6 bg-[#040605]">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10">
          <span className="text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54]">
            Curated Menu
          </span>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-[#F6F3EB]">
            SIGNATURE DRINKS &amp; <span className="text-[#D8AA54]">BAR PLATES</span>
          </h2>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2.5 mb-12">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-colors ${
              activeCategory === 'all'
                ? 'bg-[#D8AA54] text-[#040605]'
                : 'bg-[#0D241C]/80 text-[#F6F3EB]/80 hover:text-[#F6F3EB] border border-[#F6F3EB]/14'
            }`}
          >
            All Selections
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-[#D8AA54] text-[#040605]'
                  : 'bg-[#0D241C]/80 text-[#F6F3EB]/80 hover:text-[#F6F3EB] border border-[#F6F3EB]/14'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredItems.map((item, idx) => (
            <motion.article
              key={item.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25) }}
              whileHover={{ y: -5 }}
              className="group rounded-2xl overflow-hidden bg-[#060908] border border-[#F6F3EB]/12 hover:border-[#D8AA54]/60 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="relative h-60 overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060908] via-transparent to-[#040605]/20" />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#040605]/85 border border-[#F6F3EB]/15 text-[10px] font-bold uppercase tracking-[0.2em] text-[#F6F3EB]">
                    {item.category_name}
                  </span>
                  {item.badge && (
                    <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#0D241C] border border-[#D8AA54]/40 text-[10px] font-bold uppercase tracking-widest text-[#D8AA54] inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> {item.badge}
                    </span>
                  )}
                </div>

                <div className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-xl font-bold text-[#F6F3EB] group-hover:text-[#D8AA54] transition-colors">
                      {item.name}
                    </h3>
                    <span className="font-editorial italic text-2xl font-bold text-[#D8AA54] shrink-0">
                      ${Number(item.price).toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm text-[#B8C2BC] line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-2">
                <button
                  type="button"
                  onClick={() => onSelectMenuItem(item)}
                  className="w-full py-3 rounded-full border border-[#D8AA54]/45 bg-[#0D241C]/65 hover:bg-[#D8AA54] hover:text-[#040605] text-xs font-bold uppercase tracking-widest text-[#F6F3EB] transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" /> View Details
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
