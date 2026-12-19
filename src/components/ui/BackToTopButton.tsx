import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface BackToTopButtonProps {
  onScrollTop: () => void;
}

const RADIUS = 21;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function BackToTopButton({ onScrollTop }: BackToTopButtonProps) {
  const reduced = usePrefersReducedMotion();
  const gradId = useId();

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const y = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const nextProgress = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;

      // Show after scrolling past roughly the hero (100vh)
      setVisible(y > window.innerHeight * 0.92);
      setProgress(nextProgress);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="back-to-top"
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.9 }}
          transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-5 right-4 sm:bottom-8 sm:right-8 z-[65] flex items-center gap-2.5"
        >
          {/* Hover Tooltip */}
          <AnimatePresence>
            {hovered && (
              <motion.span
                initial={reduced ? { opacity: 1 } : { opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 4 }}
                transition={{ duration: reduced ? 0 : 0.16 }}
                className="hidden sm:inline-block rounded-lg border border-white/12 bg-[#12121a]/92 px-2.5 py-1 text-xs font-medium text-[#f5f5f7] shadow-lg backdrop-blur-md pointer-events-none"
              >
                Back to top
              </motion.span>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={onScrollTop}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
            aria-label="Back to top"
            className="group relative flex h-12 w-12 items-center justify-center rounded-full bg-[#12121a]/82 text-[#f5f5f7] backdrop-blur-xl shadow-[0_12px_36px_-8px_rgba(0,0,0,0.75)] transition-shadow duration-200 hover:shadow-[0_0_26px_-2px_rgba(124,58,237,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7a18] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0f]"
          >
            {/* Circular SVG Scroll Progress Ring */}
            <svg
              className="pointer-events-none absolute inset-0 -rotate-90 h-full w-full"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#ff7a18" />
                </linearGradient>
              </defs>
              {/* Faint track */}
              <circle
                cx="24"
                cy="24"
                r={RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="2.2"
              />
              {/* Active gradient progress stroke */}
              <circle
                cx="24"
                cy="24"
                r={RADIUS}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={reduced ? 0 : strokeDashoffset}
                style={{
                  transition: reduced
                    ? "none"
                    : "stroke-dashoffset 80ms linear",
                }}
              />
            </svg>

            <ArrowUp
              className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
