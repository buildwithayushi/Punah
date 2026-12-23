import { useRef } from "react";
import { motion } from "framer-motion";
import {
  Award,
  BadgeCheck,
  Calendar,
  Clock,
  MailCheck,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Star,
  Zap,
} from "lucide-react";
import { SELLER_PROFILE } from "@/data/trustData";
import { TiltCard } from "@/components/motion/TiltCard";
import { useInView } from "@/hooks/useSectionHooks";
import { RatingBars } from "./RatingBars";

interface SellerProfileCardProps {
  disableTilt: boolean;
  reduced: boolean;
}

const BADGE_ICONS = [MailCheck, Zap, Award];

/**
 * Ultra-clean high-contrast seller profile card (#121215 / #09090B + #10B981).
 */
export function SellerProfileCard({
  disableTilt,
  reduced,
}: SellerProfileCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { threshold: 0.2 });

  return (
    <div ref={cardRef} className="relative">
      <TiltCard
        maxTilt={disableTilt ? 0 : 3}
        glowColor="rgba(16, 185, 129, 0.12)"
        className="rounded-2xl border border-white/[0.08] bg-[#0F0F12] p-5 sm:p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]"
      >
        {/* Top Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0">
              <div className="flex h-13 w-13 h-12 w-12 items-center justify-center rounded-full border border-white/[0.14] bg-[#18181B] font-display text-base font-bold text-[#FAFAFA]">
                {SELLER_PROFILE.initials}
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#10B981] text-[#09090B] ring-2 ring-[#0F0F12]"
              >
                <BadgeCheck className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="min-w-0">
              <h3 className="truncate font-display text-lg sm:text-xl font-bold text-[#FAFAFA]">
                {SELLER_PROFILE.name}
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                {SELLER_PROFILE.department}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                  <ShieldCheck className="h-3 w-3" />
                  @itbhu verified
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#18181B] px-2 py-0.5 text-[10px] text-[#A1A1AA]">
                  <MapPin className="h-2.5 w-2.5" />
                  {SELLER_PROFILE.hostelName}
                </span>
              </div>
            </div>
          </div>

          {/* Rating Pill */}
          <div
            className="shrink-0 rounded-xl border border-white/[0.08] bg-[#18181B]/70 px-3 py-2 text-left sm:text-right"
            aria-label={`Rated ${SELLER_PROFILE.rating} out of 5`}
          >
            <div className="flex items-center sm:justify-end gap-1">
              <span className="font-display text-xl font-bold text-[#FAFAFA]">
                {SELLER_PROFILE.rating.toFixed(1)}
              </span>
              <Star className="h-4 w-4 fill-[#FAFAFA] text-[#FAFAFA]" aria-hidden="true" />
            </div>
            <p className="text-[10px] text-[#71717A]">
              {SELLER_PROFILE.totalReviews} reviews
            </p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#121215] px-3 py-2 text-xs text-[#E4E4E7]">
            <PackageCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
            <span>{SELLER_PROFILE.itemsSold} sold</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#121215] px-3 py-2 text-xs text-[#E4E4E7]">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" />
            <span>{SELLER_PROFILE.responseTime}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#121215] px-3 py-2 text-xs text-[#E4E4E7]">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" />
            <span>Since {SELLER_PROFILE.memberSince}</span>
          </div>
        </div>

        {/* Rating Breakdown */}
        <div className="mt-5 border-t border-white/[0.06] pt-4">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[#71717A]">
            Rating Breakdown
          </p>
          <RatingBars
            breakdown={SELLER_PROFILE.breakdown}
            inView={inView}
            reduced={reduced}
          />
        </div>

        {/* Badges */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
          {SELLER_PROFILE.badges.map((badge, idx) => {
            const Icon = BADGE_ICONS[idx] ?? ShieldCheck;
            return (
              <motion.span
                key={badge}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={inView || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                transition={{
                  duration: 0.3,
                  delay: reduced ? 0 : 0.15 + idx * 0.06,
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#18181B] px-3 py-1 text-[11px] font-medium text-[#E4E4E7]"
              >
                <Icon className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                {badge}
              </motion.span>
            );
          })}
        </div>

        <p className="mt-3 text-[10px] text-[#71717A]">
          Sample verified student profile
        </p>
      </TiltCard>
    </div>
  );
}
