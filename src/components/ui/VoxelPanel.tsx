import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface VoxelPanelProps {
  children: ReactNode;
  cornerSlot?: ReactNode;
  className?: string;
}

/**
 * Crisp matte obsidian surface panel (#121215) with 1px hairline border.
 */
export function VoxelPanel({ children, cornerSlot, className }: VoxelPanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-white/[0.08] bg-[#121215] p-5 sm:p-6 shadow-[0_28px_68px_-28px_rgba(0,0,0,0.9)]",
        className
      )}
    >
      {cornerSlot && (
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#A1A1AA]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            {cornerSlot}
          </div>
          <span className="text-[11px] font-medium text-[#71717A]">IIT (BHU)</span>
        </div>
      )}
      {children}
    </div>
  );
}
