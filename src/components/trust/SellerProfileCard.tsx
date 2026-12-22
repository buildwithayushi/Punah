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

/**
 * Pixel ID card hanging from a wooden board by two iron chains.
 * Swings gently on idle and tilts slightly toward the cursor.
 */
export function SellerProfileCard({
  disableTilt,
  reduced,
}: SellerProfileCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { threshold: 0.25 });

  return (
    <div ref={cardRef} className="relative pt-7">
      {/* Overhead wooden beam & two iron voxel chains */}
      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto max-w-[82%] flex flex-col items-center"
      >
        <div className="h-3.5 w-full rounded-sm border-2 border-[#5b4630] bg-gradient-to-b from-[#9b6a3a] to-[#5a3720] shadow-[0_6px_16px_rgba(0,0,0,0.65)]" />
        <div className="flex w-3/4 justify-between -mt-0.5">
          {[0, 1].map((c) => (
            <div key={c} className="flex flex-col items-center gap-[2px]">
              <span className="h-2.5 w-2 rounded-[2px] border border-[#b9ad9f]/60 bg-[#3a3642]" />
              <span className="h-2.5 w-2 rounded-[2px] border border-[#b9ad9f]/60 bg-[#25222c]" />
              <span className="h-2.5 w-2 rounded-[2px] border border-[#b9ad9f]/60 bg-[#3a3642]" />
            </div>
          ))}
        </div>
      </div>

      {/* Gently swinging hanging ID card */}
      <div className={reduced ? "" : "animate-card-swing -mt-1"}>
        <div className="relative">
          {/* Pop-in voxel shield block on top-right corner */}
          <motion.div
            initial={reduced ? false : { scale: 0, rotate: -18 }}
            animate={
              inView || reduced
                ? { scale: 1, rotate: 0 }
                : { scale: 0, rotate: -18 }
            }
            transition={{
              type: "spring",
              stiffness: 340,
              damping: 18,
              delay: reduced ? 0 : 0.2,
            }}
            aria-hidden="true"
            className="absolute -top-3 -right-2 z-20 flex h-10 w-10 items-center justify-center rounded-md border-2 border-[#eef4f8]/60 bg-[#2ecc5f] text-[#0b0a12] shadow-[0_0_20px_rgba(46,204,95,0.55)]"
          >
            <ShieldCheck className="h-5 w-5" />
          </motion.div>

          <TiltCard
            maxTilt={disableTilt ? 0 : 4}
            glowColor="rgba(255, 158, 79, 0.22)"
            className="inventory-slot rounded-xl p-5 sm:p-6"
          >
            {/* Top Row: Pixel Avatar Frame + Name + Verified Badge */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative shrink-0 rounded-md border-2 border-[#9b6a3a] bg-[#0b0a12] p-1 shadow-[inset_0_2px_0_rgba(255,224,182,0.2)]">
                  <div className="flex h-14 w-14 items-center justify-center rounded-sm bg-gradient-to-br from-[#ff9e4f] to-[#ff7aa2] font-display text-lg font-bold text-[#0b0a12]">
                    {SELLER_PROFILE.initials}
                  </div>
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-display text-xl sm:text-2xl font-bold text-[#f4efe6]">
                    {SELLER_PROFILE.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#b9ad9f]">
                    {SELLER_PROFILE.department}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#ffd23f]/45 bg-[#ffd23f]/15 px-2 py-0.5 font-pixel text-xs font-semibold text-[#ffd23f]">
                      Sample profile
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#2ecc5f]/45 bg-[#2ecc5f]/15 px-2 py-0.5 font-pixel text-xs font-semibold text-[#2ecc5f]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified student
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#5b4630] bg-[#0b0a12]/80 px-2 py-0.5 text-xs font-medium text-[#f4efe6]">
                      <MapPin className="h-3 w-3 text-[#ff8a2b]" />
                      {SELLER_PROFILE.hostelName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Animated Star Rating */}
              <div
                className="shrink-0 rounded-lg border-2 border-[#5b4630] bg-[#0b0a12]/85 px-3.5 py-2 text-left sm:text-right"
                aria-label={`Rated ${SELLER_PROFILE.rating} out of 5`}
              >
                <div className="flex items-center sm:justify-end gap-1.5">
                  <span className="font-pixel text-2xl font-bold text-[#f4efe6]">
                    {SELLER_PROFILE.rating.toFixed(1)}
                  </span>
                  <Star
                    className="h-5 w-5 fill-[#ffd23f] text-[#ffd23f]"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-[11px] text-[#b9ad9f]">
                  {SELLER_PROFILE.totalReviews} verified reviews
                </p>
              </div>
            </div>

            {/* Stats Row — wraps cleanly, zero ellipsis */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="flex items-center gap-2 rounded-lg border border-[#5b4630]/80 bg-[#0b0a12]/70 px-3 py-2 text-xs leading-snug text-[#f4efe6]">
                <PackageCheck className="h-4 w-4 shrink-0 text-[#2ecc5f]" />
                <span>{SELLER_PROFILE.itemsSold} items sold</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[#5b4630]/80 bg-[#0b0a12]/70 px-3 py-2 text-xs leading-snug text-[#f4efe6]">
                <Clock className="h-4 w-4 shrink-0 text-[#ff8a2b]" />
                <span>{SELLER_PROFILE.responseTime}</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[#5b4630]/80 bg-[#0b0a12]/70 px-3 py-2 text-xs leading-snug text-[#f4efe6]">
                <Calendar className="h-4 w-4 shrink-0 text-[#ffd23f]" />
                <span>Since {SELLER_PROFILE.memberSince}</span>
              </div>
            </div>

            {/* Rating Breakdown XP Bars */}
            <div className="mt-5 border-t border-[#5b4630]/55 pt-4">
              <p className="mb-3 font-pixel text-xs font-semibold uppercase tracking-[0.06em] text-[#b9ad9f]">
                Rating Breakdown
              </p>
              <RatingBars
                breakdown={SELLER_PROFILE.breakdown}
                inView={inView}
                reduced={reduced}
              />
            </div>

            {/* Achievement Medal Badges */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#5b4630]/55 pt-4">
              {SELLER_PROFILE.badges.map((badge, idx) => {
                const Icon = BADGE_ICONS[idx] ?? ShieldCheck;
                return (
                  <motion.span
                    key={badge}
                    initial={reduced ? false : { opacity: 0, scale: 0.78, y: -10 }}
                    animate={
                      inView || reduced
                        ? { opacity: 1, scale: 1, y: 0 }
                        : { opacity: 0, scale: 0.78, y: -10 }
                    }
                    transition={{
                      type: reduced ? "tween" : "spring",
                      stiffness: 320,
                      damping: 18,
                      delay: reduced ? 0 : 0.25 + idx * 0.12,
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#ffd23f]/45 bg-[#2a1d14] px-3 py-1 font-pixel text-xs font-medium text-[#ffd23f]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#ff8a2b]" aria-hidden="true" />
                    {badge}
                  </motion.span>
                );
              })}
            </div>
          </TiltCard>
        </div>
      </div>
    </div>
  );
}
