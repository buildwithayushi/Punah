import { useRef } from "react";
import { motion } from "framer-motion";
import {
  Award,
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

export function SellerProfileCard({
  disableTilt,
  reduced,
}: SellerProfileCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { threshold: 0.25 });

  return (
    <div ref={cardRef} className="gradient-border p-[1px] rounded-2xl">
      <TiltCard
        maxTilt={disableTilt ? 0 : 4}
        glowColor="rgba(124, 58, 237, 0.24)"
        className="border-0 bg-[#12121a]/88 p-6 sm:p-7"
      >
        {/* Top Row: Avatar + Name + Verified Shield Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0 rounded-full bg-gradient-to-br from-[#7c3aed] to-[#ff7a18] p-[2px]">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0a0a0f] font-display text-lg font-bold text-[#f5f5f7]">
                {SELLER_PROFILE.initials}
              </div>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#22c55e] text-[#0a0a0f] ring-2 ring-[#12121a]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="min-w-0">
              <h3 className="truncate font-display text-xl sm:text-2xl font-bold text-[#f5f5f7]">
                {SELLER_PROFILE.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#a1a1aa]">
                {SELLER_PROFILE.department}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#22c55e]/35 bg-[#22c55e]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#4ade80]">
                  <ShieldCheck className="h-3 w-3" />
                  Verified student
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#d4d4d8]">
                  <MapPin className="h-3 w-3 text-[#ff7a18]" />
                  {SELLER_PROFILE.hostelName}
                </span>
              </div>
            </div>
          </div>

          {/* Animated Star Rating */}
          <div
            className="shrink-0 rounded-xl border border-white/10 bg-[#0a0a0f]/80 px-3.5 py-2 text-left sm:text-right"
            aria-label={`Rated ${SELLER_PROFILE.rating} out of 5`}
          >
            <div className="flex items-center sm:justify-end gap-1.5">
              <span className="font-display text-2xl font-bold text-[#f5f5f7]">
                {SELLER_PROFILE.rating.toFixed(1)}
              </span>
              <Star
                className="h-5 w-5 fill-[#ffb020] text-[#ffb020]"
                aria-hidden="true"
              />
            </div>
            <p className="text-[11px] text-[#a1a1aa]">
              {SELLER_PROFILE.totalReviews} verified reviews
            </p>
          </div>
        </div>

        {/* Stats Row — wraps cleanly so no text is ever truncated */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0a0a0f]/65 px-3 py-2.5 text-xs leading-snug text-[#e4e4e7]">
            <PackageCheck className="h-4 w-4 shrink-0 text-[#b6ff3b]" />
            <span>{SELLER_PROFILE.itemsSold} items sold</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0a0a0f]/65 px-3 py-2.5 text-xs leading-snug text-[#e4e4e7]">
            <Clock className="h-4 w-4 shrink-0 text-[#ff7a18]" />
            <span>{SELLER_PROFILE.responseTime}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0a0a0f]/65 px-3 py-2.5 text-xs leading-snug text-[#e4e4e7]">
            <Calendar className="h-4 w-4 shrink-0 text-[#a78bfa]" />
            <span>Since {SELLER_PROFILE.memberSince}</span>
          </div>
        </div>

        {/* Rating Breakdown Bars */}
        <div className="mt-6 border-t border-white/[0.07] pt-5">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a1a1aa]">
            Rating Breakdown
          </p>
          <RatingBars
            breakdown={SELLER_PROFILE.breakdown}
            inView={inView}
            reduced={reduced}
          />
        </div>

        {/* Staggered Trust Badges */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.07] pt-4">
          {SELLER_PROFILE.badges.map((badge, idx) => {
            const Icon = BADGE_ICONS[idx] ?? ShieldCheck;
            return (
              <motion.span
                key={badge}
                initial={reduced ? false : { opacity: 0, scale: 0.85, y: 8 }}
                animate={
                  inView || reduced
                    ? { opacity: 1, scale: 1, y: 0 }
                    : { opacity: 0, scale: 0.85, y: 8 }
                }
                transition={{
                  duration: reduced ? 0 : 0.35,
                  delay: reduced ? 0 : 0.25 + idx * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#7c3aed]/35 bg-[#7c3aed]/12 px-3 py-1 text-[11px] font-medium text-[#ddd6fe]"
              >
                <Icon className="h-3.5 w-3.5 text-[#ff7a18]" aria-hidden="true" />
                {badge}
              </motion.span>
            );
          })}
        </div>
      </TiltCard>
    </div>
  );
}
