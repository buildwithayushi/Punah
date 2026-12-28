import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Clock, MapPin } from "lucide-react";
import { FEATURED_DEMO_PRODUCT, type LiveStatus } from "@/data/liveAvailabilityData";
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

const HERITAGE_STATUS: Record<LiveStatus, string> = {
  available: "#466B68",
  reserved: "#B28A4A",
  sold: "#551B2B",
};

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
  const [status, setStatus] = useState<LiveStatus>(FEATURED_DEMO_PRODUCT.initialStatus);
  const [pulseKey, setPulseKey] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(23 * 3600 + 59 * 60);

  useEffect(() => {
    if (status === "reserved") setSecondsLeft(23 * 3600 + 59 * 60);
  }, [status]);

  useInterval(
    () => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)),
    status === "reserved" && isInView ? 1000 : null
  );

  const handleSelect = (next: LiveStatus) => {
    setStatus(next);
    setPulseKey((k) => k + 1);
    onStatusChange?.(next);
  };

  const isSold = status === "sold";
  const accentColor = HERITAGE_STATUS[status];

  return (
    <div className="flex h-full flex-col justify-between p-6 sm:p-7">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-brass-dark">
            Interactive preview · 01
          </p>
          <span className="rounded-full border border-sandstone-light bg-ivory-warm px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-charcoal-muted">
            Local demo only
          </span>
        </div>
        <h3 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-maroon-deep">
          Live Availability
        </h3>

        <div className="relative mt-5">
          <motion.div
            key={`card-${pulseKey}`}
            animate={reduced ? undefined : { scale: [0.99, 1.01, 1] }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`relative overflow-hidden rounded-2xl border bg-ivory p-5 transition-all duration-300 ${
              isSold ? "opacity-70 border-charcoal/25" : status === "reserved" ? "border-brass/70" : "border-river/45"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sandstone-light bg-ivory-pure"
                  style={{ color: accentColor }}
                >
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4
                    className={`truncate font-editorial text-lg sm:text-xl font-semibold text-charcoal ${
                      isSold ? "line-through text-charcoal-muted" : ""
                    }`}
                  >
                    {FEATURED_DEMO_PRODUCT.title}
                  </h4>
                  <p className="font-mono text-xs text-charcoal-muted">
                    ₹{FEATURED_DEMO_PRODUCT.price} · {FEATURED_DEMO_PRODUCT.condition} · Sample
                  </p>
                </div>
              </div>

              <StatusBadge status={status} size="lg" />
            </div>

            <div className="mt-3.5 flex items-center gap-1.5 text-xs text-charcoal-soft">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brass-dark" />
              <span>
                Pickup: {FEATURED_DEMO_PRODUCT.hostelName} ({FEATURED_DEMO_PRODUCT.seller})
              </span>
            </div>

            <div aria-live="polite" className="mt-3 min-h-[24px]">
              <AnimatePresence mode="wait">
                {status === "reserved" && (
                  <motion.div
                    key="reserved-note"
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="flex flex-wrap items-center gap-2 text-xs text-maroon"
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0 text-brass-dark" />
                    <span className="font-mono font-semibold tabular-nums">
                      Pending hold: {formatHMS(secondsLeft)}
                    </span>
                    <span className="text-charcoal-muted">· 48h once seller accepts</span>
                  </motion.div>
                )}

                {status === "sold" && (
                  <motion.p
                    key="sold-note"
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="text-xs font-medium text-maroon"
                  >
                    Removed from the live feed automatically
                  </motion.p>
                )}

                {status === "available" && (
                  <motion.p
                    key="avail-note"
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="text-xs font-medium text-river"
                  >
                    Visible in campus search &amp; keyword request alerts
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence>
              {isSold && (
                <motion.div
                  key="sold-stamp"
                  aria-hidden="true"
                  initial={reduced ? { opacity: 1, scale: 1, rotate: -10 } : { opacity: 0, scale: 1.8, rotate: -20 }}
                  animate={{ opacity: 1, scale: 1, rotate: -10 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: reduced ? "tween" : "spring", stiffness: 320, damping: 22 }}
                  className="pointer-events-none absolute right-4 bottom-4 rounded border-2 border-maroon bg-ivory-pure/95 px-3 py-0.5 font-mono text-xs font-bold tracking-[0.2em] text-maroon"
                >
                  SOLD
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Toggle product availability status">
          {OPTIONS.map((opt) => {
            const active = status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelect(opt.value)}
                aria-pressed={active}
                aria-label={`Set status to ${opt.label}`}
                className={`min-h-[42px] rounded-full border px-2 py-2 text-xs sm:text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass ${
                  active
                    ? opt.value === "available"
                      ? "border-river bg-river text-ivory"
                      : opt.value === "reserved"
                      ? "border-maroon-deep bg-maroon-deep text-brass-pale"
                      : "border-charcoal bg-charcoal text-ivory"
                    : "border-sandstone-light bg-ivory-warm/70 text-charcoal-soft hover:border-brass"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <LiveFeedList isActive={isInView && !reduced} />
    </div>
  );
}
