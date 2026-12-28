import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";

const CAMPUS_STOPS = [
  { at: 0, code: "HG", label: "Hyderabad Gate", dist: "0.00 km" },
  { at: 0.25, code: "LC", label: "Limbdi Corner", dist: "0.42 km" },
  { at: 0.5, code: "LTC", label: "ABLT & LTC", dist: "0.86 km" },
  { at: 0.75, code: "VT", label: "VT Lawns", dist: "1.18 km" },
  { at: 1, code: "GSMC", label: "Girls Zone", dist: "1.45 km" },
];

/**
 * Exact punah-ref right-edge vertical telemetry rail.
 * Tracks user scroll position as a poetic walk through IIT (BHU).
 */
export function CampusTelemetry() {
  const { scrollYProgress } = useScroll();
  const [pct, setPct] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setPct(v);
  });

  const activeStop =
    CAMPUS_STOPS.reduce((best, stop) =>
      Math.abs(stop.at - pct) < Math.abs(best.at - pct) ? stop : best
    ) || CAMPUS_STOPS[0];

  const meters = Math.round(pct * 1450);

  return (
    <aside
      aria-label="Campus scroll progress"
      className="pointer-events-none fixed right-3 top-1/2 z-30 hidden xl:flex -translate-y-1/2 flex-col items-center gap-2 rounded-full border border-brass/30 bg-maroon-darker/65 px-2 py-3.5 text-brass-pale backdrop-blur-md shadow-heritage"
    >
      <span className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-ivory/65 tabular-nums">
        {String(meters).padStart(4, "0")}m
      </span>

      {/* Track */}
      <div className="relative h-28 w-[2px] overflow-hidden rounded-full bg-ivory/20">
        <motion.div
          style={{ scaleY: scrollYProgress, transformOrigin: "50% 0%" }}
          className="h-full w-full bg-gradient-to-b from-brass-pale via-brass to-river-light"
        />
      </div>

      {/* Waypoint Dots */}
      <div className="flex flex-col items-center gap-1.5 pt-0.5">
        {CAMPUS_STOPS.map((stop) => {
          const active = stop.code === activeStop.code;
          return (
            <span
              key={stop.code}
              className={`font-mono text-[8px] tracking-wider transition-all ${
                active ? "text-brass-pale font-bold scale-110" : "text-ivory/35"
              }`}
            >
              {stop.code}
            </span>
          );
        })}
      </div>
    </aside>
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
