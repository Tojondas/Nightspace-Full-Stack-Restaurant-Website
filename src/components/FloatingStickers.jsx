import React from 'react';
import { motion } from 'framer-motion';
import { Disc3, Flame, Martini, Music2, Sparkles, Wine } from 'lucide-react';

const STICKERS = [
  { icon: Martini, label: 'Botanical Sips' },
  { icon: Disc3, label: '126 BPM Live' },
  { icon: Sparkles, label: 'Aromatic Mist' },
  { icon: Music2, label: 'Spatial Sound' },
  { icon: Wine, label: 'Rare Reserves' },
  { icon: Flame, label: 'Smoked Craft' },
];

export default function FloatingStickers() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
      {STICKERS.map((st, idx) => {
        const Icon = st.icon;
        return (
          <motion.div
            key={st.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: idx * 0.05 }}
            whileHover={{ y: -3 }}
            className="px-4 py-2.5 rounded-full border border-[#F6F3EB]/14 bg-[#0D241C]/75 text-[#F6F3EB] inline-flex items-center gap-2.5 hover:border-[#D8AA54]/60 transition-colors"
          >
            <Icon className="w-4 h-4 text-[#D8AA54]" />
            <span className="text-xs font-medium uppercase tracking-widest">{st.label}</span>
          </motion.div>
        );
      })}
    </div>
  );
}
