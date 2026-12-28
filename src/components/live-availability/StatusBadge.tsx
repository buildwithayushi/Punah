import { motion } from "framer-motion";
import type { LiveStatus } from "@/data/liveAvailabilityData";
import { cn } from "@/lib/utils";

export type BadgeStatus = LiveStatus | "paused";

interface StatusBadgeProps {
  status: BadgeStatus;
  size?: "sm" | "lg";
  className?: string;
}

const META: Record<BadgeStatus, { label: string; dot: string; style: string }> = {
  available: { label: "Available", dot: "bg-emerald-200", style: "border-river bg-river text-ivory" },
  reserved: { label: "Reserved", dot: "bg-brass-pale", style: "border-maroon-deep bg-maroon-deep text-brass-pale" },
  sold: { label: "Sold", dot: "bg-ivory/60", style: "border-charcoal bg-charcoal text-ivory/90" },
  paused: { label: "Paused", dot: "bg-sandstone-deep", style: "border-sandstone bg-ivory-warm text-charcoal-soft" },
};

export function StatusBadge({ status, size = "sm", className }: StatusBadgeProps) {
  const m = META[status];
  return (
    <motion.span
      layout={false}
      key={status}
      initial={{ opacity: 0.8, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition-colors duration-200",
        size === "lg" ? "px-3.5 py-1.5 text-xs sm:text-sm" : "px-2.5 py-0.5 text-[10.5px]",
        m.style,
        className
      )}
    >
      <span className={cn("rounded-full", size === "lg" ? "h-2 w-2" : "h-1.5 w-1.5", m.dot)} />
      {m.label}
    </motion.span>
  );
}
