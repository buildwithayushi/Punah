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

/**
 * Scripted match timeline stages:
 *   0 = idle (form ready)
 *   1 = request card appears
 *   2 = glowing beam travels outward
 *   3 = matching listing slides in from right + connects with pulse
 *   4 = toast notification pops up
 */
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a1a1aa]">
              Interactive Demo 02
            </p>
            <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#FAFAFA]">
              Buyer Request Matching
            </h3>
          </div>

          {stage === 4 && (
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay matching demo"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#e4e4e7] transition-colors hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
          )}
        </div>

        {/* Form-like UI */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 grid gap-2.5 sm:grid-cols-[1fr_110px_auto] items-end"
        >
          <div>
            <label
              htmlFor="req-item"
              className="mb-1 block text-[11px] font-medium text-[#a1a1aa]"
            >
              I need
            </label>
            <input
              id="req-item"
              type="text"
              value={itemQuery}
              onChange={(e) => setItemQuery(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/12 bg-[#09090B]/90 px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717a] focus:border-[#10B981] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="req-budget"
              className="mb-1 block text-[11px] font-medium text-[#a1a1aa]"
            >
              Budget (₹)
            </label>
            <input
              id="req-budget"
              type="number"
              min={50}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/12 bg-[#09090B]/90 px-3 text-sm text-[#FAFAFA] focus:border-[#10B981] focus:outline-none"
            />
          </div>

          <Button
            type="submit"
            variant="gradient"
            size="sm"
            className="h-10 px-4 rounded-xl"
            aria-label="Post buyer request"
          >
            <Send className="h-3.5 w-3.5" />
            Post request
          </Button>
        </form>

        {/* Animated Request -> Beam -> Match Stage */}
        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#09090B]/65 p-4 min-h-[168px]">
          {/* Request Card */}
          <motion.div
            initial={false}
            animate={
              isRunning
                ? { opacity: 1, x: 0, scale: 1 }
                : { opacity: 0.45, x: 0, scale: 0.98 }
            }
            transition={{ duration: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`flex-1 rounded-xl border p-3.5 transition-colors duration-300 ${
              stage >= 1
                ? "border-[#10B981]/50 bg-[#171229]/90 shadow-[0_0_24px_-10px_rgba(16,185,129,0.6)]"
                : "border-dashed border-white/12 bg-[#121215]/60"
            }`}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Your Request
            </p>
            <p className="mt-1 font-display text-sm font-bold text-[#FAFAFA] truncate">
              {itemQuery || "Scientific calculator"}
            </p>
            <p className="mt-1 text-xs text-[#a1a1aa]">
              Budget: ₹{budget || "700"}
            </p>
            <span className="mt-2.5 inline-block rounded-full bg-[#10B981]/20 px-2 py-0.5 text-[10px] font-medium text-[#ddd6fe]">
              {stage >= 3 ? "Matched!" : stage >= 1 ? "Scanning..." : "Ready"}
            </span>
          </motion.div>

          {/* Connecting Glowing Beam */}
          <MatchBeam
            active={stage >= 2}
            connected={stage >= 3}
            reduced={reduced}
          />

          {/* Matched New Listing Card */}
          <motion.div
            initial={false}
            animate={
              stage >= 3
                ? { opacity: 1, x: 0, scale: 1 }
                : { opacity: 0.2, x: reduced ? 0 : 18, scale: 0.96 }
            }
            transition={{ duration: reduced ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`flex-1 rounded-xl border p-3.5 transition-colors duration-300 will-change-transform ${
              stage >= 3
                ? "border-[#22c55e]/45 bg-[#0f1f16]/90 shadow-[0_0_26px_-10px_rgba(34,197,94,0.5)]"
                : "border-dashed border-white/10 bg-[#121215]/40"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#4ade80]">
                <Calculator className="h-3 w-3" />
                New listing
              </span>
              {stage >= 3 && <StatusBadge status="available" />}
            </div>
            <p className="mt-1 font-display text-sm font-bold text-[#FAFAFA] truncate">
              {MATCH_DEMO_LISTING.title}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#FAFAFA]">
              ₹{MATCH_DEMO_LISTING.price}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-[#a1a1aa] truncate">
              <MapPin className="h-3 w-3 shrink-0 text-[#10B981]" />
              {MATCH_DEMO_LISTING.hostelName} ({MATCH_DEMO_LISTING.seller})
            </p>
          </motion.div>
        </div>

        {/* Toast Notification */}
        <ToastNotification
          visible={stage >= 4}
          reduced={reduced}
          message={`Match found! ${MATCH_DEMO_LISTING.hostelName} just listed a calculator within your budget.`}
        />
      </div>

      <p className="mt-4 border-t border-white/[0.06] pt-3.5 text-xs text-[#a1a1aa]">
        Keyword matching today, AI semantic matching coming later.
      </p>
    </div>
  );
}
