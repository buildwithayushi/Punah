import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface VoxelPanelProps {
  children: ReactNode;
  cornerSlot?: ReactNode;
  className?: string;
}

/**
 * Dark warm-charcoal rounded "viewport frame" panel with a thick bezel,
 * subtle inner bevel, and an optional small logo/label slot in the top-left corner.
 */
export function VoxelPanel({ children, cornerSlot, className }: VoxelPanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-3xl border-2 border-white/15 bg-[#16181d]/92 p-5 sm:p-7 shadow-[inset_0_2px_0_rgba(255,255,255,0.1),inset_0_-3px_0_rgba(0,0,0,0.55),0_28px_72px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl",
        className
      )}
    >
      {cornerSlot && (
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="inline-flex items-center gap-2 font-pixel text-[11px] uppercase tracking-wider text-[#cbd5e1]">
            {cornerSlot}
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff9f43]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#ec4899]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#4ade80]/70" />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
