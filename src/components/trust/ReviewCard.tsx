import { MapPin, Star } from "lucide-react";
import type { ReviewItem } from "@/data/trustData";

interface ReviewCardProps {
  review: ReviewItem;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <article className="relative w-[290px] sm:w-[340px] shrink-0 rounded-2xl border border-sandstone-light bg-ivory p-4 sm:p-5 shadow-card transition-colors hover:border-brass/70">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate font-editorial text-lg font-semibold text-maroon-deep">
            {review.reviewer}
          </h4>
          <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-charcoal-muted">
            <MapPin className="h-3 w-3 text-brass-dark" aria-hidden="true" />
            {review.hostelName}
          </span>
        </div>

        <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-brass/40 bg-brass/10 px-2 py-0.5" aria-label={`Rated ${review.rating} out of 5`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} aria-hidden="true" className={`h-2.5 w-2.5 ${i < review.rating ? "fill-brass text-brass" : "text-sandstone-light"}`} />
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-charcoal-soft">
        &ldquo;{review.text}&rdquo;
      </p>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-sandstone-light pt-2.5 text-[11px]">
        <span className="truncate font-medium text-maroon">{review.item}</span>
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-charcoal-muted">Sample</span>
      </div>
    </article>
  );
}
