import type { ListingStatus } from "@/data/problemSolutionData";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: ListingStatus;
  className?: string;
}

const STATUS_META: Record<
  ListingStatus,
  { label: string; dot: string; classes: string }
> = {
  available: {
    label: "Available",
    dot: "bg-[#B6FF3B] shadow-[0_0_8px_#B6FF3B]",
    classes: "border-[#B6FF3B]/35 bg-[#B6FF3B]/10 text-[#B6FF3B]",
  },
  reserved: {
    label: "Reserved",
    dot: "bg-[#FFB020] shadow-[0_0_8px_#FFB020]",
    classes: "border-[#FFB020]/35 bg-[#FFB020]/10 text-[#FFB020]",
  },
  sold: {
    label: "Sold",
    dot: "bg-[#FF4D4D]",
    classes: "border-[#FF4D4D]/40 bg-[#FF4D4D]/12 text-[#FF6B6B]",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-300",
        meta.classes,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}
