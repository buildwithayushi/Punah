import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

interface GoldenEmbersProps {
  count?: number;
}

/**
 * Lightweight GPU-accelerated golden-hour Banaras light motes rising gently
 * over heritage sandstone photography.
 */
export const GoldenEmbers: React.FC<GoldenEmbersProps> = ({ count = 20 }) => {
  const effectiveCount =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ? 0
      : typeof window !== "undefined" && window.innerWidth < 768
      ? Math.min(count, 6)
      : count;

  const particles = useMemo(
    () =>
      Array.from({ length: effectiveCount }, (_, i) => {
        const seed = (i + 1) * 7919;
        return {
          id: i,
          left: (seed * 13) % 100,
          size: 2 + (i % 4),
          duration: 8 + (i % 7) * 1.4,
          delay: (i % 6) * 0.9,
          drift: ((i % 2 === 0 ? 1 : -1) * (12 + (i % 5) * 6)),
        };
      }),
    [effectiveCount]
  );

  if (effectiveCount === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: '108%', x: 0, opacity: 0 }}
          animate={{
            y: '-12%',
            x: [0, p.drift, -p.drift * 0.6, 0],
            opacity: [0, 0.75, 0.55, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
          }}
          className="absolute bottom-0 rounded-full bg-brass-pale shadow-[0_0_10px_rgba(228,205,158,0.85)]"
        />
      ))}
    </div>
  );
};
