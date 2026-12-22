import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface VoxelPanelProps {
  children: ReactNode;
  cornerSlot?: ReactNode;
  className?: string;
}

/**
 * Sleek dark-slate glassmorphic viewport panel (#0D1526) with subtle
 * backdrop blur, border-white/10, and minimal header metadata slot.
 */
export function VoxelPanel({ children, cornerSlot, className }: VoxelPanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-white/10 bg-[#0D1526]/82 backdrop-blur-xl p-4 sm:p-5 shadow-[inset_0_1px_0_rgba(226,232,240,0.06),0_28px_72px_-26px_rgba(0,0,0,0.85)]",
        className
      )}
    >
      {cornerSlot && (
        <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
          <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#A7B6CB]">
            {cornerSlot}
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[#375B87]/80" />
            <span className="h-2 w-2 rounded-full bg-[#24395B]/90" />
            <span className="h-2 w-2 rounded-full bg-[#A7B6CB]/50" />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
