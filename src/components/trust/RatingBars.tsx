import { motion } from "framer-motion";
import { Star } from "lucide-react";
import type { RatingBreakdownRow } from "@/data/trustData";

interface RatingBarsProps {
  breakdown: RatingBreakdownRow[];
  inView: boolean;
  reduced: boolean;
}

export function RatingBars({ breakdown, inView: _inView, reduced }: RatingBarsProps) {
  return (
    <div className="space-y-2.5" aria-label="Rating breakdown from 5 stars to 1 star">
      {breakdown.map((row, idx) => (
        <div key={row.stars} className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex w-9 shrink-0 items-center gap-1 font-mono text-xs text-charcoal">
            {row.stars}
            <Star className="h-3 w-3 fill-brass text-brass" aria-hidden="true" />
          </span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-sandstone-light bg-ivory-warm p-[1px]">
            <motion.div
              initial={false}
              animate={{ scaleX: row.percent / 100 }}
              transition={{ duration: reduced ? 0 : 0.65, delay: reduced ? 0 : idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "left center", background: "linear-gradient(90deg, #551B2B 0%, #B28A4A 100%)" }}
              className="h-full w-full rounded-full will-change-transform"
            />
          </div>
          <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums text-charcoal-muted">
            {row.percent}%
          </span>
        </div>
      ))}
    </div>
  );
}
