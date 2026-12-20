import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Wordmark } from "@/components/brand/Wordmark";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface PreloaderProps {
  onComplete: () => void;
}

const SESSION_KEY = "spotdeal_intro_seen";

/**
 * Short (< 2.2s), skippable, once-per-session loot-box opening intro.
 * Uses a clean crystalline lid-lift animation to reveal the hero.
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<"closed" | "opening" | "done">(() => {
    if (reduced) return "done";
    try {
      return window.sessionStorage.getItem(SESSION_KEY) ? "done" : "closed";
    } catch {
      return "closed";
    }
  });

  const finish = () => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore storage errors
    }
    setPhase("done");
    onComplete();
  };

  useEffect(() => {
    if (phase === "done") {
      onComplete();
      return;
    }

    const t1 = window.setTimeout(() => setPhase("opening"), 650);
    const t2 = window.setTimeout(() => finish(), 1850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="cryo-intro"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#04070f]"
          aria-live="polite"
          aria-label="Opening SpotDeal"
        >
          {/* Ambient ice burst glow */}
          <motion.div
            aria-hidden="true"
            animate={
              phase === "opening"
                ? { scale: 1.9, opacity: 0.85 }
                : { scale: 1, opacity: 0.35 }
            }
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute h-64 w-64 rounded-full bg-[#38bdf8]/40 blur-[100px]"
          />

          {/* Minimal CSS Loot-Box Opening Motif */}
          <div className="relative z-10 flex flex-col items-center gap-7">
            <div className="relative h-24 w-24">
              {/* Lid lifts open */}
              <motion.div
                animate={
                  phase === "opening"
                    ? { y: -26, rotateX: 55, opacity: 0.85 }
                    : { y: 0, rotateX: 0, opacity: 1 }
                }
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-0 top-1 h-7 rounded-t-xl border border-[#7dd3fc]/60 bg-gradient-to-b from-[#1e3a8a] to-[#0c1e3e] shadow-[0_0_24px_rgba(56,189,248,0.45)]"
              />
              {/* Glowing core seam */}
              <motion.div
                animate={
                  phase === "opening"
                    ? { scale: 1.25, opacity: 1 }
                    : { scale: 0.9, opacity: 0.65 }
                }
                transition={{ duration: 0.55 }}
                className="absolute inset-x-2 top-7 h-3 rounded-full bg-[#e0f2fe] blur-[3px]"
              />
              {/* Base box */}
              <div className="absolute inset-x-0 bottom-0 h-16 rounded-b-xl border border-[#38bdf8]/45 bg-gradient-to-b from-[#0b1936] to-[#060d1f] shadow-[inset_0_1px_0_rgba(224,242,254,0.2)]" />
            </div>

            <Wordmark size="lg" />

            <button
              type="button"
              onClick={finish}
              className="rounded-full border border-[#bae6fd]/20 bg-[#0c162a]/70 px-4 py-1.5 text-xs font-medium text-[#bae6fd] backdrop-blur-md transition-colors hover:border-[#38bdf8]/50 hover:text-white"
            >
              Skip intro
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
