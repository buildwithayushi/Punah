import { MapPin, Star } from "lucide-react";
import type { ReviewItem } from "@/data/trustData";

interface ReviewCardProps {
  review: ReviewItem;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <article className="w-[290px] sm:w-[340px] shrink-0 rounded-2xl border border-white/[0.09] bg-[#12121a]/82 p-4 sm:p-5 backdrop-blur-md transition-colors hover:border-white/20">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate font-display text-sm font-bold text-[#f5f5f7]">
            {review.reviewer}
          </h4>
          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#a1a1aa]">
            <MapPin className="h-3 w-3 text-[#ff7a18]" aria-hidden="true" />
            {review.hostelName}
          </span>
        </div>

        <div
          className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[#ffb020]/30 bg-[#ffb020]/10 px-2 py-0.5"
          aria-label={`Rated ${review.rating} out of 5`}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              aria-hidden="true"
              className={`h-2.5 w-2.5 ${
                i < review.rating
                  ? "fill-[#ffb020] text-[#ffb020]"
                  : "text-white/20"
              }`}
            />
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs sm:text-[13px] leading-relaxed text-[#e4e4e7]">
        &ldquo;{review.text}&rdquo;
      </p>

      <p className="mt-3 border-t border-white/[0.06] pt-2.5 text-[11px] font-medium text-[#c4b5fd]">
        Item: {review.item}
      </p>
    </article>
  );
}
