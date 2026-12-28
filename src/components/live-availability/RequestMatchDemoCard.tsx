import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Calculator, MapPin, RotateCcw, Send } from "lucide-react";
import { MATCH_DEMO_LISTING } from "@/data/liveAvailabilityData";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./StatusBadge";
import { MatchBeam } from "./MatchBeam";
import { ToastNotification } from "./ToastNotification";

interface RequestMatchDemoCardProps {
  reduced: boolean;
  onStageChange?: (stage: 0 | 1 | 2 | 3 | 4) => void;
}

type DemoStage = 0 | 1 | 2 | 3 | 4;

export function RequestMatchDemoCard({
  reduced,
  onStageChange,
}: RequestMatchDemoCardProps) {
  const [itemQuery, setItemQuery] = useState("Scientific calculator");
  const [budget, setBudget] = useState("700");
  const [stage, setStage] = useState<DemoStage>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    onStageChange?.(stage);
  }, [stage, onStageChange]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const runDemo = () => {
    clearTimers();
    if (reduced) {
      setStage(4);
      return;
    }
    setStage(1);
    timersRef.current.push(
      window.setTimeout(() => setStage(2), 380),
      window.setTimeout(() => setStage(3), 900),
      window.setTimeout(() => setStage(4), 1400)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runDemo();
  };

  const handleReplay = () => {
    clearTimers();
    setStage(0);
    window.setTimeout(runDemo, 140);
  };

  const isRunning = stage > 0;

  return (
    <div className="flex h-full flex-col justify-between p-6 sm:p-7">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-brass-dark">
                Interactive preview · 02
              </p>
              <span className="rounded-full border border-sandstone-light bg-ivory-warm px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-charcoal-muted">
                Local demo only
              </span>
            </div>
            <h3 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-semibold text-maroon-deep">
              Buyer Request Matching
            </h3>
          </div>

          {stage === 4 && (
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay matching demo"
              className="inline-flex items-center gap-1.5 rounded-full border border-sandstone bg-ivory-warm px-3 py-1.5 text-xs font-medium text-charcoal hover:border-maroon"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-2.5 sm:grid-cols-[1fr_110px_auto] items-end">
          <div>
            <label htmlFor="req-item" className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-charcoal-muted">
              I need
            </label>
            <input
              id="req-item"
              type="text"
              value={itemQuery}
              onChange={(e) => setItemQuery(e.target.value)}
              className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-3 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="req-budget" className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-charcoal-muted">
              Budget (₹)
            </label>
            <input
              id="req-budget"
              type="number"
              min={50}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="h-10 w-full rounded-xl border border-sandstone bg-ivory px-3 text-sm text-charcoal focus:border-maroon focus:outline-none"
            />
          </div>

          <Button type="submit" variant="default" size="sm" className="h-10 px-4 rounded-full" aria-label="Preview request match">
            <Send className="h-3.5 w-3.5" />
            Preview match
          </Button>
        </form>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 rounded-2xl border border-sandstone-light bg-ivory p-4 min-h-[168px]">
          <motion.div
            initial={false}
            animate={isRunning ? { opacity: 1, scale: 1 } : { opacity: 0.72, scale: 0.99 }}
            transition={{ duration: reduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`flex-1 rounded-xl border p-3.5 transition-colors duration-300 ${
              stage >= 1 ? "border-brass bg-ivory-pure shadow-card" : "border-dashed border-sandstone bg-ivory-warm/50"
            }`}
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brass-dark">
              Your Request (Demo)
            </p>
            <p className="mt-1 font-editorial text-lg font-semibold text-maroon-deep truncate">
              {itemQuery || "Scientific calculator"}
            </p>
            <p className="mt-1 font-mono text-xs text-charcoal-muted">Budget: ₹{budget || "700"}</p>
            <span className="mt-2.5 inline-block rounded-full bg-maroon-deep px-2.5 py-0.5 text-[10px] font-medium text-brass-pale">
              {stage >= 3 ? "Preview match" : stage >= 1 ? "Checking keywords..." : "Ready"}
            </span>
          </motion.div>

          <MatchBeam active={stage >= 2} connected={stage >= 3} reduced={reduced} />

          <motion.div
            initial={false}
            animate={stage >= 3 ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0.5, x: reduced ? 0 : 10, scale: 0.98 }}
            transition={{ duration: reduced ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={`flex-1 rounded-xl border p-3.5 transition-colors duration-300 will-change-transform ${
              stage >= 3 ? "border-river bg-ivory-pure shadow-card" : "border-dashed border-sandstone bg-ivory-warm/40"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-river">
                <Calculator className="h-3 w-3" />
                Sample listing
              </span>
              {stage >= 3 && <StatusBadge status="available" />}
            </div>
            <p className="mt-1 font-editorial text-lg font-semibold text-charcoal truncate">
              {MATCH_DEMO_LISTING.title}
            </p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-maroon-deep">
              ₹{MATCH_DEMO_LISTING.price}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-charcoal-muted truncate">
              <MapPin className="h-3 w-3 shrink-0 text-brass-dark" />
              {MATCH_DEMO_LISTING.hostelName} ({MATCH_DEMO_LISTING.seller})
            </p>
          </motion.div>
        </div>

        <ToastNotification
          visible={stage >= 4}
          reduced={reduced}
          message={`Demo preview only — keyword match shown locally. Real requests are posted on /requests.`}
        />
      </div>

      <p className="mt-4 border-t border-sandstone-light pt-3.5 text-xs text-charcoal-muted">
        Matching is keyword-based. This preview runs locally and does not post a request.
      </p>
    </div>
  );
}
