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
import { RatingBars } from "./RatingBars";

interface SellerProfileCardProps {
  disableTilt: boolean;
  reduced: boolean;
}

const BADGE_ICONS = [MailCheck, Zap, Award];

export function SellerProfileCard({ reduced }: SellerProfileCardProps) {
  return (
    <div className="rounded-2xl border border-sandstone bg-ivory-pure p-5 sm:p-6 shadow-card">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brass/60 bg-brass/15 px-2.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-brass-dark">
          Sample verified student profile
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-maroon font-editorial text-lg font-bold text-brass-pale">
              {SELLER_PROFILE.initials}
            </div>
            <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-river text-ivory ring-2 ring-ivory-pure">
              <BadgeCheck className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-editorial text-2xl font-semibold text-maroon-deep">
              {SELLER_PROFILE.name}
            </h3>
            <p className="text-xs text-charcoal-muted">{SELLER_PROFILE.department}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-river px-2 py-0.5 text-[10px] font-semibold text-ivory">
                <ShieldCheck className="h-3 w-3" />
                @itbhu verified
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sandstone-light bg-ivory-warm px-2 py-0.5 text-[10px] text-charcoal-soft">
                <MapPin className="h-2.5 w-2.5 text-brass-dark" />
                {SELLER_PROFILE.hostelName}
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0 rounded-xl border border-sandstone-light bg-ivory px-3 py-2 text-left sm:text-right" aria-label={`Rated ${SELLER_PROFILE.rating} out of 5`}>
          <div className="flex items-center sm:justify-end gap-1">
            <span className="font-editorial text-2xl font-semibold text-maroon-deep">
              {SELLER_PROFILE.rating.toFixed(1)}
            </span>
            <Star className="h-4 w-4 fill-brass text-brass" aria-hidden="true" />
          </div>
          <p className="font-mono text-[10px] text-charcoal-muted">{SELLER_PROFILE.totalReviews} reviews</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-sandstone-light bg-ivory px-3 py-2 text-xs text-charcoal-soft">
          <PackageCheck className="h-3.5 w-3.5 shrink-0 text-river" />
          <span>{SELLER_PROFILE.itemsSold} sold</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-sandstone-light bg-ivory px-3 py-2 text-xs text-charcoal-soft">
          <Clock className="h-3.5 w-3.5 shrink-0 text-brass-dark" />
          <span>{SELLER_PROFILE.responseTime}</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-sandstone-light bg-ivory px-3 py-2 text-xs text-charcoal-soft">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-brass-dark" />
          <span>Since {SELLER_PROFILE.memberSince}</span>
        </div>
      </div>

      <div className="mt-5 border-t border-sandstone-light pt-4">
        <p className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-charcoal-muted">
          Rating Breakdown
        </p>
        <RatingBars breakdown={SELLER_PROFILE.breakdown} inView reduced={reduced} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-sandstone-light pt-4">
        {SELLER_PROFILE.badges.map((badge, idx) => {
          const Icon = BADGE_ICONS[idx] ?? ShieldCheck;
          return (
            <span key={badge} className="inline-flex items-center gap-1.5 rounded-full border border-sandstone-light bg-ivory-warm px-3 py-1 text-[11px] font-medium text-charcoal-soft">
              <Icon className="h-3 w-3 text-river" aria-hidden="true" />
              {badge}
            </span>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-charcoal-muted">
        Sample verified student profile (pre-launch placeholder data)
      </p>
    </div>
  );
}
