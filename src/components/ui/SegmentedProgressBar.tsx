import { cn } from "@/lib/utils";

interface SegmentedProgressBarProps {
  /** Progress between 0 and 1 */
  progress: number;
  segments?: number;
  className?: string;
}

/** Thin segmented orange-to-pink progress bar. */
export function SegmentedProgressBar({
  progress,
  segments = 10,
  className,
}: SegmentedProgressBarProps) {
  const clamped = Math.min(Math.max(progress, 0), 1);
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("flex w-full gap-1", className)}
    >
      {Array.from({ length: segments }).map((_, i) => {
        const active = clamped >= (i + 1) / segments;
        return (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-opacity duration-200"
            style={{
              background: "linear-gradient(90deg, #10B981 0%, #ec4899 100%)",
              opacity: active ? 0.95 : 0.2,
            }}
          />
        );
      })}
    </div>
  );
}
