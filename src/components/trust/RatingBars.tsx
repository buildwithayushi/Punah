import { motion } from "framer-motion";
import { Star } from "lucide-react";
import type { RatingBreakdownRow } from "@/data/trustData";

interface RatingBarsProps {
  breakdown: RatingBreakdownRow[];
  inView: boolean;
  reduced: boolean;
}

export function RatingBars({ breakdown, inView, reduced }: RatingBarsProps) {
  return (
    <div className="space-y-2" aria-label="Rating breakdown from 5 stars to 1 star">
      {breakdown.map((row, idx) => (
        <div key={row.stars} className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex w-8 shrink-0 items-center gap-1 font-medium text-[#d4d4d8]">
            {row.stars}
            <Star className="h-3 w-3 fill-[#ffb020] text-[#ffb020]" aria-hidden="true" />
          </span>

          {/* Track bar using GPU-only scaleX transform for smooth fill animation */}
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
            <motion.div
              initial={false}
              animate={{ scaleX: inView || reduced ? row.percent / 100 : 0 }}
              transition={{
                duration: reduced ? 0 : 0.65,
                delay: reduced ? 0 : idx * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ transformOrigin: "left center" }}
              className="h-full w-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#ff7a18] will-change-transform"
            />
          </div>

          <span className="w-8 shrink-0 text-right tabular-nums text-[#a1a1aa]">
            {row.percent}%
          </span>
        </div>
      ))}
    </div>
  );
}
