import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Droplets, Info } from 'lucide-react';

export default function MenuModal({ item, onClose, onReserve }) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-[#040605]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="max-w-2xl w-full rounded-2xl overflow-hidden bg-[#060908] border border-[#D8AA54]/35 shadow-2xl grid md:grid-cols-2"
          >
            <div className="relative h-64 md:h-auto">
              <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060908]/80 via-transparent to-transparent" />
              {item.badge && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-widest bg-[#040605]/85 text-[#D8AA54] border border-[#D8AA54]/35">
                  {item.badge}
                </span>
              )}
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between relative bg-[#060908]">
              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-[#0D241C] hover:bg-[#D8AA54] text-[#F6F3EB] hover:text-[#040605] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <p className="text-xs uppercase tracking-[0.26em] text-[#D8AA54] mb-2">{item.category_name}</p>
                <h3 className="font-display text-2xl font-bold text-[#F6F3EB] mb-2">{item.name}</h3>
                <p className="text-2xl font-editorial italic text-[#D8AA54] mb-4">${Number(item.price).toFixed(2)}</p>
                <p className="text-sm text-[#B8C2BC] leading-relaxed mb-5">{item.description}</p>

                {item.ingredients && (
                  <div className="mb-4 p-3.5 rounded-xl bg-[#0D241C]/75 border border-[#F6F3EB]/10">
                    <div className="text-[11px] uppercase tracking-widest text-[#D8AA54] flex items-center gap-1.5 mb-1">
                      <Droplets className="w-3.5 h-3.5" /> Tasting Notes &amp; Elements
                    </div>
                    <p className="text-xs text-[#F6F3EB]/90">{item.ingredients}</p>
                  </div>
                )}

                {item.taste_profile && (
                  <div className="inline-flex items-center gap-2 text-xs text-[#F6F3EB]/85 mb-5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D8AA54]" />
                    <span>{item.taste_profile}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#F6F3EB]/12 space-y-3">
                <p className="text-[11px] text-[#B8C2BC] flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0 text-[#D8AA54]" />
                  Digital showcase only — no online alcohol sales or delivery.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReserve();
                  }}
                  className="w-full py-3 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] text-xs font-bold uppercase tracking-widest text-[#040605] transition-colors"
                >
                  Reserve a Table to Experience
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
