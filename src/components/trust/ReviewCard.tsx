import { MapPin, Star } from "lucide-react";
import type { ReviewItem } from "@/data/trustData";

interface ReviewCardProps {
  review: ReviewItem;
}

/**
 * Wooden fence sign review card with subtle peg accents and gentle phase-staggered sway.
 */
export function ReviewCard({ review }: ReviewCardProps) {
  const isEven = Number(review.id.replace(/\D/g, "")) % 2 === 0;
  return (
    <article
      className={`relative w-[290px] sm:w-[340px] shrink-0 rounded-lg border-2 border-[#7c5e3f] bg-gradient-to-b from-[#2b1f1a] to-[#1a1418] p-4 sm:p-5 shadow-[inset_0_2px_0_rgba(255,224,182,0.16),0_10px_24px_rgba(0,0,0,0.45)] transition-colors hover:border-[#ffd23f]/65 ${
        isEven ? "animate-sign-sway-a" : "animate-sign-sway-b"
      }`}
    >
      {/* Two wooden sign peg holes at top */}
      <span
        aria-hidden="true"
        className="absolute top-2 left-4 h-2 w-2 rounded-sm bg-[#0b0a12] border border-[#9b6a3a]/60"
      />
      <span
        aria-hidden="true"
        className="absolute top-2 right-4 h-2 w-2 rounded-sm bg-[#0b0a12] border border-[#9b6a3a]/60"
      />

      <div className="mt-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate font-display text-sm font-bold text-[#f4efe6]">
            {review.reviewer}
          </h4>
          <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#b9ad9f]">
            <MapPin className="h-3 w-3 text-[#ff8a2b]" aria-hidden="true" />
            {review.hostelName}
          </span>
        </div>

        <div
          className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[#ffd23f]/40 bg-[#ffd23f]/12 px-2 py-0.5"
          aria-label={`Rated ${review.rating} out of 5`}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              aria-hidden="true"
              className={`h-2.5 w-2.5 ${
                i < review.rating
                  ? "fill-[#ffd23f] text-[#ffd23f]"
                  : "text-white/20"
              }`}
            />
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-[#f4efe6]">
        &ldquo;{review.text}&rdquo;
      </p>

      <p className="mt-3 border-t border-[#5b4630]/55 pt-2.5 font-pixel text-xs text-[#ffd23f]">
        Item: {review.item}
      </p>
    </article>
  );
}
