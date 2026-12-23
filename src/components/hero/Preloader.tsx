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
 * Mintt + Marketplace Lottie style 2D geometric SVG preloader (<1.1s total).
 * A minimal shopping-bag/price-tag outline draws in cleanly with elastic
 * spring physics, snaps into the SpotDeal wordmark, and smoothly fades out.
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
    const timer = window.setTimeout(finish, 1020);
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
          key="spotdeal-preloader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={finish}
          role="dialog"
          aria-live="polite"
          aria-label="SpotDeal brand intro"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#09090B] cursor-pointer select-none overflow-hidden"
        >
          {/* Subtle emerald ambient glow behind mark */}
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1.1, opacity: 0.22 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute h-56 w-56 rounded-full bg-[#10B981] blur-[100px]"
          />

          <motion.div
            layout
            className="relative z-10 flex items-center gap-3.5"
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
          >
            {/* Minimal geometric shopping-bag + price-tag SVG draw-in */}
            <motion.svg
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              initial={{ scale: 0.72, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 20,
                mass: 0.7,
              }}
              className="h-12 w-12 shrink-0"
            >
              {/* Bag / tag body outline draws in */}
              <motion.path
                d="M11 13.5H29L31.5 32.5C31.7 33.9 30.6 35 29.2 35H10.8C9.4 35 8.3 33.9 8.5 32.5L11 13.5Z"
                stroke="#FAFAFA"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="100"
                initial={{ strokeDashoffset: 100 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* Bag handle */}
              <motion.path
                d="M15.5 13.5V10.5C15.5 8.01 17.51 6 20 6C22.49 6 24.5 8.01 24.5 10.5V13.5"
                stroke="#FAFAFA"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray="40"
                initial={{ strokeDashoffset: 40 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.36, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* Price-tag mint dot snaps in */}
              <motion.circle
                cx="20"
                cy="24.5"
                r="3.2"
                fill="#10B981"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 520,
                  damping: 16,
                  delay: 0.32,
                }}
              />
            </motion.svg>

            {/* Wordmark snaps in from mask */}
            <div className="overflow-hidden">
              <motion.span
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 380,
                  damping: 26,
                  delay: 0.28,
                }}
                className="inline-flex items-baseline font-display text-3xl sm:text-4xl font-bold tracking-[-0.04em]"
              >
                <span className="text-[#FAFAFA]">{BRAND.prefix}</span>
                <span className="text-[#10B981]">{BRAND.suffix}</span>
              </motion.span>
            </div>
          </motion.div>

          {/* Subtle Skip button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finish();
            }}
            className="absolute bottom-8 rounded-full border border-white/[0.1] bg-[#121215] px-4 py-1.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/25 hover:text-[#FAFAFA]"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
