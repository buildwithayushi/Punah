import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface VoxelPanelProps {
  children: ReactNode;
  cornerSlot?: ReactNode;
  className?: string;
}

export function VoxelPanel({ children, cornerSlot, className }: VoxelPanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-sandstone/85 bg-ivory-pure p-5 sm:p-6 shadow-heritage",
        className
      )}
    >
      {cornerSlot && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-sandstone-light pb-3">
          <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-brass-dark">
            <span className="h-1.5 w-1.5 rounded-full bg-river" />
            {cornerSlot}
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal-muted">
            IIT (BHU)
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
