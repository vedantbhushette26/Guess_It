import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export function AnimatedPoints({ balance }: { balance: number }) {
  const prevRef = useRef(balance);
  const [delta, setDelta] = useState<number | null>(null);

  useEffect(() => {
    const diff = balance - prevRef.current;
    if (diff !== 0) {
      setDelta(diff);
      prevRef.current = balance;
      const timer = setTimeout(() => setDelta(null), 2400);
      return () => clearTimeout(timer);
    }
  }, [balance]);

  return (
    <div className="relative inline-flex items-center gap-2">
      <motion.span
        key={balance}
        initial={{ scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.25 }}
        className="font-mono-num text-base sm:text-lg font-bold text-[#F8F3EA]"
      >
        {balance.toLocaleString()} pts
      </motion.span>

      <AnimatePresence>
        {delta !== null && (
          <motion.span
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`rounded-xs px-2 py-0.5 font-mono-num text-xs font-bold border ${
              delta > 0
                ? 'bg-[#3D6B4F] text-[#F8F3EA] border-[#2C523B]'
                : 'bg-[#9E3328] text-[#F8F3EA] border-[#7A231B]'
            }`}
          >
            {delta > 0 ? `+${delta}` : delta}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
