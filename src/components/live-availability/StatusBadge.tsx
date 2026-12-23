import { motion } from "framer-motion";
import type { LiveStatus } from "@/data/liveAvailabilityData";
import { cn } from "@/lib/utils";

/** The buyer-facing statuses plus the seller-only "paused" state. */
export type BadgeStatus = LiveStatus | "paused";

interface StatusBadgeProps {
  status: BadgeStatus;
  size?: "sm" | "lg";
  className?: string;
}

const META: Record<
  BadgeStatus,
  { label: string; dot: string; style: string }
> = {
  available: {
    label: "Available",
    dot: "bg-[#10B981]",
    style: "border-[#10B981]/30 bg-[#10B981]/12 text-[#34D399]",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-[#F59E0B]",
    style: "border-[#F59E0B]/30 bg-[#F59E0B]/12 text-[#FBBF24]",
  },
  sold: {
    label: "Sold",
    dot: "bg-[#EF4444]",
    style: "border-[#EF4444]/30 bg-[#EF4444]/12 text-[#F87171]",
  },
  paused: {
    label: "Paused",
    dot: "bg-[#A1A1AA]",
    style: "border-white/[0.14] bg-white/[0.05] text-[#D4D4D8]",
  },
};

export function StatusBadge({
  status,
  size = "sm",
  className,
}: StatusBadgeProps) {
  const m = META[status];
  return (
    <motion.span
      layout={false}
      key={status}
      initial={{ opacity: 0.7, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors duration-200",
        size === "lg" ? "px-3.5 py-1.5 text-xs sm:text-sm" : "px-2.5 py-0.5 text-[11px]",
        m.style,
        className
      )}
    >
      <span
        className={cn(
          "rounded-full",
          size === "lg" ? "h-2 w-2" : "h-1.5 w-1.5",
          m.dot
        )}
      />
      {m.label}
    </motion.span>
  );
}
