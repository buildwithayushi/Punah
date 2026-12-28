import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface RoundArrowButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  direction: "left" | "right";
}

export function RoundArrowButton({
  direction,
  className,
  ...props
}: RoundArrowButtonProps) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={direction === "left" ? "Previous" : "Next"}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/15 bg-[#16181d]/90 text-[#f0f7ff] shadow-[inset_0_-2px_0_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-150 hover:border-[#ff9f43]/60 hover:text-white active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80] disabled:opacity-40 disabled:pointer-events-none",
        className
      )}
      {...props}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
