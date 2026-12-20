import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useProgress } from "@react-three/drei";
import { Wordmark } from "@/components/brand/Wordmark";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface PreloaderProps {
  onComplete: () => void;
}

const SESSION_KEY = "spotdeal_intro_seen";
const TOTAL_BLOCKS = 12;

function shouldForceReplay(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("intro") === "1";
  } catch {
    return false;
  }
}

export function Preloader({ onComplete }: PreloaderProps) {
  const reduced = usePrefersReducedMotion();
  const { progress: dreiProgress, active } = useProgress();

  const [displayProgress, setDisplayProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "opening" | "done">(() => {
    if (reduced) return "done";
    if (shouldForceReplay()) return "loading";
    try {
      return window.sessionStorage.getItem(SESSION_KEY) ? "done" : "loading";
    } catch {
      return "loading";
    }
  });

  const finish = useCallback(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore storage errors
    }
    setPhase("done");
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (phase === "done") onComplete();
  }, [phase, onComplete]);

  useEffect(() => {
    if (phase !== "loading") return;
    const start = performance.now();
    const minDuration = 950;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const synthetic = Math.min(elapsed / minDuration, 1) * 100;
      const target = active ? Math.max(dreiProgress, 12) : Math.max(dreiProgress, synthetic);
      setDisplayProgress((prev) => Math.max(prev, Math.min(100, target)));

      if (target >= 100 && !active && elapsed >= minDuration) {
        setPhase("opening");
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, dreiProgress, active]);

  useEffect(() => {
    if (phase !== "opening") return;
    const t = window.setTimeout(finish, 1100);
    return () => window.clearTimeout(t);
  }, [phase, finish]);

  useEffect(() => {
    if (phase === "done") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, finish]);

  const pct = Math.round(displayProgress);
  const filledBlocks = Math.round((displayProgress / 100) * TOTAL_BLOCKS);
  const statusLine =
    phase === "opening"
      ? "Opening the golden chest..."
      : pct < 45
      ? "Lighting the campfire..."
      : pct < 85
      ? "Warming up campus..."
      : "Stacking the last blocks...";

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="golden-preloader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={finish}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none"
          style={{
            background:
              "radial-gradient(ellipse 75% 60% at 50% 82%, rgba(236,72,153,0.34), transparent 65%), radial-gradient(ellipse 65% 55% at 50% 62%, rgba(251,146,60,0.32), transparent 65%), linear-gradient(180deg, #071521 0%, #151c2c 52%, #2b1826 100%)",
          }}
          role="dialog"
          aria-live="polite"
          aria-label="Loading SpotDeal golden-hour campfire"
        >
          {/* Warm flare wash when chest pops open */}
          <motion.div
            aria-hidden="true"
            animate={
              phase === "opening"
                ? { scale: 2.6, opacity: 0.72 }
                : { scale: 1, opacity: 0.25 }
            }
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute h-64 w-64 rounded-full bg-[#ff9f43] blur-[100px]"
          />

          <div className="relative z-10 flex flex-col items-center gap-6 px-4">
            {/* Pixel-art Campfire + Golden Chest motif */}
            <div className="relative h-20 w-24 flex items-end justify-center">
              <motion.div
                animate={
                  phase === "opening"
                    ? { y: -26, rotate: -12, opacity: 0.9 }
                    : { y: 0, rotate: 0, opacity: 1 }
                }
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-2 top-0 h-7 rounded-sm border-2 border-[#fde68a] bg-gradient-to-b from-[#d97706] to-[#92400e] shadow-[0_0_24px_rgba(255,159,67,0.55)]"
              />
              {/* Flame glow grows brighter with real loading progress */}
              <div
                aria-hidden="true"
                className="absolute top-6 h-5 w-8 rounded-sm bg-[#ff9f43] blur-[4px] transition-opacity duration-200"
                style={{ opacity: 0.25 + (pct / 100) * 0.75 }}
              />
              <div className="absolute inset-x-2 bottom-0 h-12 rounded-sm border-2 border-[#fbbf24]/80 bg-[#2a160c] flex items-start justify-center pt-1.5 shadow-[inset_0_2px_0_rgba(253,230,138,0.2)]">
                <span className="h-3 w-3 rounded-[2px] bg-[#fde047]" />
              </div>
            </div>

            <Wordmark size="lg" />

            {/* Segmented Orange-to-Pink Pixel Progress Bar */}
            <div className="flex flex-col items-center gap-2.5 w-64">
              <div
                className="flex w-full items-center gap-1"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                {Array.from({ length: TOTAL_BLOCKS }).map((_, i) => {
                  const filled = i < filledBlocks;
                  return (
                    <span
                      key={i}
                      className="h-3 flex-1 rounded-[2px] transition-opacity duration-150"
                      style={{
                        background:
                          "linear-gradient(90deg, #ff7a18 0%, #ec4899 100%)",
                        opacity: filled ? 1 : 0.2,
                      }}
                    />
                  );
                })}
              </div>
              <p className="font-pixel text-[11px] tracking-wide text-[#fde68a]">
                {statusLine} {pct}%
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                finish();
              }}
              className="rounded-full border border-white/20 bg-[#16181d]/80 px-4 py-1 text-xs font-medium text-[#e2e8f0] backdrop-blur-md transition-colors hover:border-[#ff9f43]/60 hover:text-white"
            >
              Skip
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
