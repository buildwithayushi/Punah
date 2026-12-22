import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BRAND } from "@/config/brand";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface PreloaderProps {
  onComplete: () => void;
}

const SESSION_KEY = "spotdeal_intro_seen";

function shouldForceReplay(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("intro") === "1";
  } catch {
    return false;
  }
}

/**
 * Mintt-inspired minimal elastic 2D geometric intro (<1.2s total).
 * A glowing slate-blue pin bounces in with spring physics, expands into a
 * sleek hairline badge revealing the SpotDeal wordmark, and cross-fades out.
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (reduced) return false;
    if (shouldForceReplay()) return true;
    try {
      return !window.sessionStorage.getItem(SESSION_KEY);
    } catch {
      return true;
    }
  });

  const finish = useCallback(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore storage errors
    }
    setVisible(false);
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }
    const timer = window.setTimeout(finish, 1120);
    return () => window.clearTimeout(timer);
  }, [visible, finish, onComplete]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, finish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="mintt-preloader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={finish}
          role="dialog"
          aria-live="polite"
          aria-label="SpotDeal brand intro"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#040915] cursor-pointer select-none overflow-hidden"
        >
          {/* Ambient studio glow */}
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1.15, opacity: 0.45 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#375B87] blur-[110px]"
          />

          <div className="relative z-10 flex items-center gap-3.5">
            {/* Elastic bouncing slate-blue pin dot */}
            <motion.svg
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              initial={{ scale: 0, y: -28, rotate: -14 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 18,
                mass: 0.8,
              }}
              className="h-11 w-11 shrink-0 drop-shadow-[0_0_22px_rgba(55,91,135,0.85)]"
            >
              <rect
                width="36"
                height="36"
                rx="11"
                fill="url(#minttPinGrad)"
                stroke="rgba(226,232,240,0.28)"
                strokeWidth="1"
              />
              <path
                d="M18 8.5C14.13 8.5 11 11.63 11 15.5C11 20.75 18 27 18 27C18 27 25 20.75 25 15.5C25 11.63 21.87 8.5 18 8.5Z"
                fill="#040915"
              />
              <circle cx="18" cy="15.2" r="2.8" fill="#E2E8F0" />
              <defs>
                <linearGradient id="minttPinGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#375B87" />
                  <stop offset="1" stopColor="#24395B" />
                </linearGradient>
              </defs>
            </motion.svg>

            {/* Wordmark mask reveal */}
            <div className="overflow-hidden">
              <motion.span
                initial={{ x: -24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{
                  delay: 0.24,
                  duration: 0.48,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="inline-flex items-baseline font-display text-3xl sm:text-4xl font-bold tracking-[-0.04em]"
              >
                <span className="text-[#A7B6CB]">{BRAND.prefix}</span>
                <span className="text-[#E2E8F0]">{BRAND.suffix}</span>
              </motion.span>
            </div>
          </div>

          {/* Subtle Skip button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finish();
            }}
            className="absolute bottom-8 rounded-full border border-white/15 bg-[#0D1526]/75 px-4 py-1.5 text-xs font-medium text-[#A7B6CB] backdrop-blur-md transition-colors hover:border-[#375B87] hover:text-[#E2E8F0]"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
