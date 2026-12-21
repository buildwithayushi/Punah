import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Clock, MapPin } from "lucide-react";
import {
  FEATURED_DEMO_PRODUCT,
  STATUS_COLORS,
  type LiveStatus,
} from "@/data/liveAvailabilityData";
import { useInterval } from "@/hooks/useSectionHooks";
import { StatusBadge } from "./StatusBadge";
import { LiveFeedList } from "./LiveFeedList";

interface AvailabilityDemoCardProps {
  isInView: boolean;
  reduced: boolean;
  onStatusChange?: (status: LiveStatus) => void;
}

const OPTIONS: { value: LiveStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
];

function formatHMS(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function AvailabilityDemoCard({
  isInView,
  reduced,
  onStatusChange,
}: AvailabilityDemoCardProps) {
  const [status, setStatus] = useState<LiveStatus>(
    FEATURED_DEMO_PRODUCT.initialStatus
  );
  // Incremented on each click to replay the pulse ring & spring bounce
  const [pulseKey, setPulseKey] = useState(0);
  // 23:59:00 countdown when Reserved is selected
  const [secondsLeft, setSecondsLeft] = useState(23 * 3600 + 59 * 60);

  // Reset timer whenever the user switches to Reserved
  useEffect(() => {
    if (status === "reserved") {
      setSecondsLeft(23 * 3600 + 59 * 60);
    }
  }, [status]);

  // Tick every second only when Reserved AND section is visible
  useInterval(
    () => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    },
    status === "reserved" && isInView ? 1000 : null
  );

  const handleSelect = (next: LiveStatus) => {
    setStatus(next);
    setPulseKey((k) => k + 1);
    onStatusChange?.(next);
  };

  const isSold = status === "sold";
  const accentColor = STATUS_COLORS[status];

  return (
    <div className="flex h-full flex-col justify-between p-6 sm:p-7">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a1a1aa]">
          Interactive Demo 01
        </p>
        <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#f5f5f7]">
          Live Availability
        </h3>

        {/* Mini Product Card with pulse ring & spring bounce */}
        <div className="relative mt-5">
          {/* Expanding pulse ring triggered on each status change */}
          {!reduced && pulseKey > 0 && (
            <motion.div
              key={pulseKey}
              aria-hidden="true"
              initial={{ opacity: 0.75, scale: 0.96 }}
              animate={{ opacity: 0, scale: 1.07 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              style={{ borderColor: accentColor }}
              className="pointer-events-none absolute inset-0 rounded-2xl border-2"
            />
          )}

          <motion.div
            key={`card-${pulseKey}`}
            animate={
              reduced
                ? undefined
                : { scale: [0.985, 1.015, 1] }
            }
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`relative overflow-hidden rounded-2xl border bg-[#0e0e16]/90 p-5 transition-all duration-300 ${
              isSold
                ? "opacity-60 border-[#ef4444]/35"
                : status === "reserved"
                ? "border-[#f59e0b]/40"
                : "border-[#22c55e]/35"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10"
                  style={{
                    backgroundColor: `${accentColor}1c`,
                    color: accentColor,
                  }}
                >
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4
                    className={`truncate font-display text-base sm:text-lg font-bold text-[#f5f5f7] ${
                      isSold ? "line-through text-[#9ca3af]" : ""
                    }`}
                  >
                    {FEATURED_DEMO_PRODUCT.title}
                  </h4>
                  <p className="text-xs text-[#a1a1aa]">
                    ₹{FEATURED_DEMO_PRODUCT.price} ·{" "}
                    {FEATURED_DEMO_PRODUCT.condition}
                  </p>
                </div>
              </div>

              <StatusBadge status={status} size="lg" />
            </div>

            <div className="mt-3.5 flex items-center gap-1.5 text-xs text-[#d4d4d8]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#ff7a18]" />
              <span>
                Pickup: {FEATURED_DEMO_PRODUCT.hostelName} (
                {FEATURED_DEMO_PRODUCT.seller})
              </span>
            </div>

            {/* Dynamic status feedback line */}
            <div aria-live="polite" className="mt-3 min-h-[24px]">
              <AnimatePresence mode="wait">
                {status === "reserved" && (
                  <motion.div
                    key="reserved-note"
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-wrap items-center gap-2 text-xs text-[#fbbf24]"
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono font-semibold tabular-nums">
                      Reserved for {formatHMS(secondsLeft)}
                    </span>
                    <span className="text-[#a1a1aa]">
                      · Auto-releases if not confirmed
                    </span>
                  </motion.div>
                )}

                {status === "sold" && (
                  <motion.p
                    key="sold-note"
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="text-xs font-medium text-[#f87171]"
                  >
                    Removed from the feed automatically
                  </motion.p>
                )}

                {status === "available" && (
                  <motion.p
                    key="avail-note"
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="text-xs text-[#4ade80]"
                  >
                    Visible in campus search &amp; wanted-board alerts
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Animated SOLD Stamp Overlay */}
            <AnimatePresence>
              {isSold && (
                <motion.div
                  key="sold-stamp"
                  aria-hidden="true"
                  initial={
                    reduced
                      ? { opacity: 1, scale: 1, rotate: -10 }
                      : { opacity: 0, scale: 2.1, rotate: -22 }
                  }
                  animate={{ opacity: 1, scale: 1, rotate: -10 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{
                    type: reduced ? "tween" : "spring",
                    stiffness: 340,
                    damping: 20,
                    duration: reduced ? 0 : undefined,
                  }}
                  className="pointer-events-none absolute right-5 bottom-4 rounded-md border-2 border-[#ef4444] bg-[#0a0a0f]/85 px-3 py-1 font-display text-sm font-bold tracking-[0.2em] text-[#ef4444] shadow-[0_0_24px_rgba(239,68,68,0.4)]"
                >
                  SOLD
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Toggle Buttons */}
        <div
          className="mt-4 grid grid-cols-3 gap-2"
          role="group"
          aria-label="Toggle product availability status"
        >
          {OPTIONS.map((opt) => {
            const active = status === opt.value;
            const c = STATUS_COLORS[opt.value];
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelect(opt.value)}
                aria-pressed={active}
                aria-label={`Set status to ${opt.label}`}
                style={{
                  borderColor: active ? c : "rgba(255,255,255,0.1)",
                  backgroundColor: active ? `${c}22` : "rgba(255,255,255,0.03)",
                  color: active ? "#f5f5f7" : "#a1a1aa",
                }}
                className="min-h-[44px] rounded-xl border px-2 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tiny Real-Time Feed List */}
      <LiveFeedList isActive={isInView && !reduced} />
    </div>
  );
}
