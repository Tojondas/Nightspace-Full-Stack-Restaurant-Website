import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function LightboxModal({ items, activeIndex, onClose, onChangeIndex }) {
  const item = activeIndex !== null ? items[activeIndex] : null;

  useEffect(() => {
    if (!item) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && items.length > 1) onChangeIndex((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft' && items.length > 1) onChangeIndex((activeIndex - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, activeIndex, items.length, onClose, onChangeIndex]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[110] bg-[#040605]/94 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-6 right-6 p-3 rounded-full bg-[#0D241C] hover:bg-[#D8AA54] text-[#F6F3EB] hover:text-[#040605] transition-colors z-20"
            aria-label="Close lightbox"
          >
            <X className="w-5 h-5" />
          </button>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex - 1 + items.length) % items.length);
                }}
                className="absolute left-4 sm:left-8 p-3 rounded-full bg-[#0D241C] hover:bg-[#D8AA54] text-[#F6F3EB] hover:text-[#040605] transition-colors z-20"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex + 1) % items.length);
                }}
                className="absolute right-4 sm:right-8 p-3 rounded-full bg-[#0D241C] hover:bg-[#D8AA54] text-[#F6F3EB] hover:text-[#040605] transition-colors z-20"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <motion.div
            key={item.id}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full flex flex-col items-center"
          >
            <img
              src={item.image_url}
              alt={item.title}
              className="max-h-[75vh] w-auto rounded-2xl border border-[#D8AA54]/35 shadow-2xl object-contain"
            />
            <div className="mt-5 text-center">
              <span className="text-xs uppercase tracking-[0.26em] text-[#D8AA54]">{item.category}</span>
              <h4 className="font-display text-xl font-bold text-[#F6F3EB] mt-1">{item.title}</h4>
              {item.caption && <p className="text-sm text-[#B8C2BC] mt-1">{item.caption}</p>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
