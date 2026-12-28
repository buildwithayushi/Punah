import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";

/**
 * Slim left & right edge pills matching the muse.ai Punah preview (Imgs 1–7).
 * - Left: campus coordinates & locality
 * - Right: live scroll percentage + brass tick track
 */
export function CampusTelemetry() {
  const { scrollYProgress } = useScroll();
  const [pct, setPct] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setPct(Math.round(v * 100));
  });

  return (
    <>
      {/* Left vertical coordinates pill */}
      <aside
        aria-label="Campus coordinates"
        className="pointer-events-none fixed left-3 top-1/2 z-30 hidden xl:flex -translate-y-1/2 flex-col items-center gap-3 rounded-full border border-brass/35 bg-[#360C19]/85 px-2.5 py-5 text-ivory/80 backdrop-blur-md shadow-heritage"
      >
        <span
          className="font-mono text-[9px] uppercase tracking-[0.2em] text-ivory/80"
          style={{ writingMode: "vertical-rl" }}
        >
          25.27° N — 82.99° E · Lanka block
        </span>
      </aside>

      {/* Right vertical scroll progress pill */}
      <aside
        aria-label="Scroll progress"
        className="pointer-events-none fixed right-3 top-1/2 z-30 hidden xl:flex -translate-y-1/2 flex-col items-center gap-3 rounded-full border border-brass/35 bg-[#360C19]/85 px-2 py-5 text-ivory/85 backdrop-blur-md shadow-heritage"
      >
        <div className="relative h-14 w-[2px] overflow-hidden rounded-full bg-ivory/20">
          <motion.div
            style={{ scaleY: scrollYProgress, transformOrigin: "50% 0%" }}
            className="h-full w-full bg-brass-light"
          />
        </div>
        <span
          className="font-mono text-[9px] uppercase tracking-[0.22em] text-brass-pale tabular-nums"
          style={{ writingMode: "vertical-rl" }}
        >
          SCROLL {pct}%
        </span>
      </aside>
    </>
  );
}

/**
 * Live Varanasi (IST) status clock badge.
 */
export function VaranasiLiveClock({ variant = "dark" }: { variant?: "dark" | "light" }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const istHour = Number(
    now.toLocaleString("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    })
  );

  const isPickupWindow = istHour >= 7 && istHour < 21;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.12em] ${
        variant === "dark"
          ? "border-brass/35 bg-maroon-darker/65 text-ivory/85"
          : "border-sandstone bg-ivory-pure text-charcoal-soft"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isPickupWindow ? "bg-emerald-400 animate-pulse" : "bg-amber-300"
        }`}
      />
      <span className="uppercase">Varanasi {timeStr}</span>
      <span className="opacity-40">•</span>
      <span className={variant === "dark" ? "text-brass-pale" : "text-maroon"}>
        {isPickupWindow ? "Daylight Handoffs" : "24h Reserve Mode"}
      </span>
    </div>
  );
}
