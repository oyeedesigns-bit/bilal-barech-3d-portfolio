import { AnimatePresence, motion } from 'motion/react';
import { useSpatialWorld } from '../context/SpatialWorldContext';

export default function SpatialTransitionOverlay() {
  const { transitionState, prefersReducedMotion } = useSpatialWorld();

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {transitionState?.active && (
        <motion.div
          key={`${transitionState.from}-${transitionState.to}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4"
        >
          <motion.div
            initial={{
              opacity: 0,
              y: transitionState.direction * 12,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: transitionState.direction * -10,
            }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-3 rounded-lg border border-[#8EB8CC]/55 bg-[#101923]/95 px-4 py-2 shadow-xl"
          >
            <span className="font-mono text-[11px] font-medium text-[#8EB8CC] tabular-nums">
              {transitionState.number}
            </span>
            <span className="h-3 w-px bg-[#A8C2D1]/40" />
            <span className="font-display text-xs font-bold tracking-[0.14em] text-[#F3F9FF] uppercase">
              {transitionState.label}
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
