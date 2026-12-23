import { motion } from "framer-motion";
import { Star } from "lucide-react";
import type { RatingBreakdownRow } from "@/data/trustData";

interface RatingBarsProps {
  breakdown: RatingBreakdownRow[];
  inView: boolean;
  reduced: boolean;
}

/**
 * XP-style pixel rating breakdown bars using the golden-hour palette
 * (#ffbf3f -> #10B981 -> #ff7aa2) with GPU-only scaleX fill animation.
 */
export function RatingBars({ breakdown, inView, reduced }: RatingBarsProps) {
  return (
    <div className="space-y-2.5" aria-label="Rating breakdown from 5 stars to 1 star">
      {breakdown.map((row, idx) => (
        <div key={row.stars} className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex w-9 shrink-0 items-center gap-1 font-pixel text-xs text-[#FAFAFA]">
            {row.stars}
            <Star className="h-3 w-3 fill-[#10B981] text-[#10B981]" aria-hidden="true" />
          </span>

          {/* Pixel-bordered XP track */}
          <div className="h-3 flex-1 overflow-hidden rounded-[3px] border border-[rgba(255,255,255,0.08)] bg-[#09090B]/90 p-[1px]">
            <motion.div
              initial={false}
              animate={{ scaleX: inView || reduced ? row.percent / 100 : 0 }}
              transition={{
                duration: reduced ? 0 : 0.65,
                delay: reduced ? 0 : idx * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                transformOrigin: "left center",
                background:
                  "linear-gradient(90deg, #10B981 0%, #10B981 55%, #ff6f91 100%)",
              }}
              className="h-full w-full rounded-[2px] will-change-transform"
            />
          </div>

          <span className="w-10 shrink-0 text-right font-pixel text-xs tabular-nums text-[#A1A1AA]">
            {row.percent}%
          </span>
        </div>
      ))}
    </div>
  );
}
