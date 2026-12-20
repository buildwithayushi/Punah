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
    dot: "bg-[#22c55e] shadow-[0_0_8px_#22c55e]",
    style: "border-[#22c55e]/40 bg-[#22c55e]/15 text-[#4ade80]",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-[#f59e0b] shadow-[0_0_8px_#f59e0b]",
    style: "border-[#f59e0b]/40 bg-[#f59e0b]/15 text-[#fbbf24]",
  },
  sold: {
    label: "Sold",
    dot: "bg-[#ef4444]",
    style: "border-[#ef4444]/40 bg-[#ef4444]/15 text-[#f87171]",
  },
  paused: {
    label: "Paused",
    dot: "bg-[#a1a1aa]",
    style: "border-white/20 bg-white/[0.06] text-[#d4d4d8]",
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
      initial={{ opacity: 0.7, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors duration-300",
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
