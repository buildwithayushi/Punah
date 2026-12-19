import { useRef } from "react";
import { REVIEWS_ROW_1, REVIEWS_ROW_2 } from "@/data/trustData";
import { useInView } from "@/hooks/useSectionHooks";
import { ReviewCard } from "./ReviewCard";

interface ReviewMarqueeProps {
  isMobile: boolean;
  reduced: boolean;
}

export function ReviewMarquee({ isMobile, reduced }: ReviewMarqueeProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapperRef, { threshold: 0.1 });

  // Reduced motion fallback: clean horizontal scrollable static list
  if (reduced) {
    return (
      <div
        ref={wrapperRef}
        className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory"
        aria-label="Verified student reviews"
      >
        {[...REVIEWS_ROW_1, ...REVIEWS_ROW_2].map((review) => (
          <div key={review.id} className="snap-start">
            <ReviewCard review={review} />
          </div>
        ))}
      </div>
    );
  }

  const pauseClass = inView ? "" : "marquee-paused";

  return (
    <div
      ref={wrapperRef}
      className="relative space-y-4 overflow-hidden"
      aria-label="Verified student reviews"
    >
      {/* Left & Right edge gradient fades */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-24 bg-gradient-to-r from-[#0a0a0f] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-24 bg-gradient-to-l from-[#0a0a0f] to-transparent"
      />

      {/* Row 1 (moves left) */}
      <div className="marquee-row overflow-hidden">
        <div
          className={`flex w-max gap-4 animate-marquee-left will-change-transform ${pauseClass}`}
        >
          {[...REVIEWS_ROW_1, ...REVIEWS_ROW_1].map((review, idx) => (
            <ReviewCard key={`r1-${idx}-${review.id}`} review={review} />
          ))}
        </div>
      </div>

      {/* Row 2 (moves right — desktop/tablet only for cleaner mobile layout) */}
      {!isMobile && (
        <div className="marquee-row overflow-hidden">
          <div
            className={`flex w-max gap-4 animate-marquee-right will-change-transform ${pauseClass}`}
          >
            {[...REVIEWS_ROW_2, ...REVIEWS_ROW_2].map((review, idx) => (
              <ReviewCard key={`r2-${idx}-${review.id}`} review={review} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
