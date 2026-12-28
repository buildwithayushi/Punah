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

  const header = (
    <div className="mx-auto mb-5 max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
      <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-charcoal-muted">
        What students could say
      </p>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-brass/60 bg-ivory px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brass-dark">
        Sample feedback
      </span>
    </div>
  );

  if (reduced) {
    return (
      <div ref={wrapperRef}>
        {header}
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory px-4 sm:px-6" aria-label="Sample student feedback">
          {[...REVIEWS_ROW_1, ...REVIEWS_ROW_2].map((review) => (
            <div key={review.id} className="snap-start">
              <ReviewCard review={review} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const pauseClass = inView ? "" : "marquee-paused";

  return (
    <div ref={wrapperRef}>
      {header}
      <div
        className="relative space-y-4 overflow-hidden"
        style={{
          maskImage: "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
        }}
        aria-label="Sample student feedback"
      >
        <div className="marquee-row overflow-hidden">
          <div className={`flex w-max gap-4 animate-marquee-left will-change-transform ${pauseClass}`}>
            {[...REVIEWS_ROW_1, ...REVIEWS_ROW_1].map((review, idx) => (
              <ReviewCard key={`r1-${idx}-${review.id}`} review={review} />
            ))}
          </div>
        </div>
        {!isMobile && (
          <div className="marquee-row overflow-hidden">
            <div className={`flex w-max gap-4 animate-marquee-right will-change-transform ${pauseClass}`}>
              {[...REVIEWS_ROW_2, ...REVIEWS_ROW_2].map((review, idx) => (
                <ReviewCard key={`r2-${idx}-${review.id}`} review={review} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
