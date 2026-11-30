import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import NightspaceLogo from './NightspaceLogo';

export default function Preloader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[9990] bg-[#060908] flex flex-col items-center justify-center gap-6 px-4"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45 }}
          >
            <NightspaceLogo />
          </motion.div>
          <div className="w-44 h-[2px] rounded-full bg-[#F6F3EB]/15 overflow-hidden">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              className="h-full w-full bg-[#D8AA54]"
            />
          </div>
          <p className="text-[11px] tracking-[0.34em] uppercase text-[#B8C2BC]">
            Preparing the Lounge
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
