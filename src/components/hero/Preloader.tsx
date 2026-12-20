import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useProgress } from "@react-three/drei";
import { Wordmark } from "@/components/brand/Wordmark";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface PreloaderProps {
  onComplete: () => void;
}

const SESSION_KEY = "spotdeal_intro_seen";
const TOTAL_BLOCKS = 10;

function shouldForceReplay(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("intro") === "1";
  } catch {
    return false;
  }
}

/**
 * Pixel-style voxel block loader synchronized with drei's `useProgress`
 * and a brief post-load hold so WebGL shaders finish compiling with no black flash.
 * Supports: Skip button, click/keypress skip, once-per-session, and `?intro=1` replay.
 */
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

  // If skipped due to reduced-motion or returning session, notify immediately
  useEffect(() => {
    if (phase === "done") {
      onComplete();
    }
  }, [phase, onComplete]);

  // Smoothly advance pixel bar using real drei progress (with graceful fallback when no external textures load)
  useEffect(() => {
    if (phase !== "loading") return;

    const start = performance.now();
    const minDuration = 850;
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

  // Beat timings: lid opens with glow -> fade smoothly into live hero
  useEffect(() => {
    if (phase !== "opening") return;
    const t = window.setTimeout(finish, 1150);
    return () => window.clearTimeout(t);
  }, [phase, finish]);

  // Allow skipping via any key press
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

  const filledBlocks = Math.round((displayProgress / 100) * TOTAL_BLOCKS);

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="voxel-preloader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={finish}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#04070f] cursor-pointer select-none"
          role="dialog"
          aria-live="polite"
          aria-label="Loading SpotDeal voxel world"
        >
          {/* Ambient cool-blue glow expanding when chest opens */}
          <motion.div
            aria-hidden="true"
            animate={
              phase === "opening"
                ? { scale: 2.1, opacity: 0.8 }
                : { scale: 1, opacity: 0.3 }
            }
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute h-64 w-64 rounded-full bg-[#38bdf8]/40 blur-[100px]"
          />

          <div className="relative z-10 flex flex-col items-center gap-6 px-4">
            {/* Pixel-style Voxel Chest Icon */}
            <div className="relative h-20 w-24">
              <motion.div
                animate={
                  phase === "opening"
                    ? { y: -22, rotate: -10, opacity: 0.9 }
                    : { y: 0, rotate: 0, opacity: 1 }
                }
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-0 top-1 h-7 rounded-sm border-2 border-[#7dd3fc] bg-[#1e3a8a] shadow-[0_0_20px_rgba(56,189,248,0.45)]"
              />
              <motion.div
                animate={
                  phase === "opening"
                    ? { scale: 1.4, opacity: 1 }
                    : { scale: 0.8, opacity: 0.45 }
                }
                transition={{ duration: 0.45 }}
                className="absolute inset-x-3 top-7 h-2.5 rounded-sm bg-[#ff9f43] blur-[2px]"
              />
              <div className="absolute inset-x-0 bottom-0 h-12 rounded-sm border-2 border-[#38bdf8]/70 bg-[#0b1936] flex items-start justify-center pt-1">
                <span className="h-3 w-3 rounded-[2px] bg-[#ff9f43]" />
              </div>
            </div>

            <Wordmark size="lg" />

            {/* Voxel Block Progress Bar */}
            <div className="flex flex-col items-center gap-2.5">
              <div
                className="flex items-center gap-1.5"
                role="progressbar"
                aria-valuenow={Math.round(displayProgress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                {Array.from({ length: TOTAL_BLOCKS }).map((_, i) => {
                  const filled = i < filledBlocks;
                  return (
                    <span
                      key={i}
                      className={`h-3.5 w-3.5 rounded-[2px] border transition-colors duration-150 ${
                        filled
                          ? "border-[#e0f2fe] bg-[#38bdf8] shadow-[0_0_8px_rgba(56,189,248,0.75)]"
                          : "border-[#38bdf8]/25 bg-[#0b1326]"
                      }`}
                    />
                  );
                })}
              </div>
              <p className="text-xs font-medium tracking-wide text-[#94a3b8]">
                {phase === "opening"
                  ? "Opening campus chest..."
                  : `Stacking blocks... ${Math.round(displayProgress)}%`}
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                finish();
              }}
              className="rounded-md border border-[#bae6fd]/20 bg-[#0c162a]/70 px-3.5 py-1 text-[11px] font-medium text-[#bae6fd] backdrop-blur-md transition-colors hover:border-[#38bdf8]/60 hover:text-white"
            >
              Skip
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
