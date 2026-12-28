import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Brief SVG-draw preloader curtain ported from punah-reference.
 * Runs once per browser session (or click anywhere to skip instantly).
 * Never delays data loading or blocks reduced-motion users.
 */
export function PreloaderCurtain() {
  const [visible, setVisible] = useState(() => {
    try {
      return !sessionStorage.getItem("punah_preloader_seen");
    } catch {
      return false;
    }
  });
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (!visible) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVisible(false);
      return;
    }

    const start = performance.now();
    const duration = 1150;
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setPct(Math.round(eased * 100));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          setVisible(false);
          try {
            sessionStorage.setItem("punah_preloader_seen", "1");
          } catch {
            // ignore
          }
        }, 160);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible]);

  const skip = () => {
    setVisible(false);
    try {
      sessionStorage.setItem("punah_preloader_seen", "1");
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          onClick={skip}
          initial={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-maroon-darker text-ivory"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(rgba(207, 168, 105, 0.55) 1px, transparent 1px)",
              backgroundSize: "26px 26px",
            }}
          />

          <div className="relative flex flex-col items-center">
            <svg viewBox="0 0 120 120" className="h-24 w-24" fill="none">
              <motion.rect
                x="10"
                y="10"
                width="100"
                height="100"
                rx="18"
                stroke="#CFA869"
                strokeOpacity="0.4"
                strokeWidth="1.2"
                pathLength="1"
                strokeDasharray="1"
                initial={{ strokeDashoffset: 1 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.85, ease: "easeInOut" }}
              />
              <motion.path
                d="M32 94 V58 C32 40 46 28 60 22 C74 28 88 40 88 58 V94"
                stroke="#E4CD9E"
                strokeWidth="2.4"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                initial={{ strokeDashoffset: 1 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M46 94 V63 C46 52 52 45 60 40 C68 45 74 52 74 63 V76"
                stroke="#CFA869"
                strokeWidth="1.8"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                initial={{ strokeDashoffset: 1 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.75, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.circle
                cx="74"
                cy="87"
                r="4.5"
                fill="#E4CD9E"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6, duration: 0.28 }}
              />
            </svg>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="font-editorial text-4xl sm:text-5xl font-semibold tracking-[0.14em] text-ivory">
                PUNAH
              </span>
              <span className="font-devanagari text-xl text-brass-pale">पुनः</span>
            </div>

            <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.26em] text-ivory/55">
              IIT (BHU) Varanasi • Est. 1919 Heritage
            </div>

            <div className="mt-8 w-56">
              <div className="h-[1.5px] w-full overflow-hidden rounded-full bg-ivory/15">
                <div
                  className="h-full bg-gradient-to-r from-brass-dark via-brass-light to-brass-pale transition-[width] duration-75"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-brass-pale/80 tabular-nums">
                <span>LOADING CAMPUS</span>
                <span>{String(pct).padStart(3, "0")}%</span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-6 font-mono text-[9.5px] uppercase tracking-[0.2em] text-ivory/35">
            Click anywhere to skip
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
