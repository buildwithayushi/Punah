import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface VoxelPanelProps {
  children: ReactNode;
  cornerSlot?: ReactNode;
  className?: string;
}

/**
 * Warm charcoal viewport frame panel with a wood-amber bevel border
 * and slim top-left Pixelify Sans header slot.
 */
export function VoxelPanel({ children, cornerSlot, className }: VoxelPanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border-2 border-[#5b4630] bg-[#17141d]/94 p-4 sm:p-5 shadow-[inset_0_2px_0_rgba(255,224,182,0.14),inset_0_-3px_0_rgba(11,10,18,0.72),0_26px_70px_-22px_rgba(0,0,0,0.88)]",
        className
      )}
    >
      {cornerSlot && (
        <div className="mb-3 flex items-center justify-between border-b border-[#5b4630]/55 pb-2">
          <div className="inline-flex items-center gap-2 font-pixel text-xs font-semibold uppercase tracking-[0.06em] text-[#f4efe6]">
            {cornerSlot}
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#ffd23f]/80" />
            <span className="h-2.5 w-2.5 rounded-sm bg-[#ff8a2b]/80" />
            <span className="h-2.5 w-2.5 rounded-sm bg-[#2ecc5f]/80" />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
