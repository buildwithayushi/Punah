import { cn } from "@/lib/utils";
import { PunahMark } from "./PunahMark";

interface WordmarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  tone?: "light" | "dark";
  showSubtitle?: boolean;
}

export function Wordmark({
  className,
  size = "md",
  tone = "dark",
  showSubtitle = false,
}: WordmarkProps) {
  const iconSize = { sm: "h-7 w-7", md: "h-8 w-8", lg: "h-10 w-10" }[size];
  const textSize = { sm: "text-lg min-[360px]:text-xl", md: "text-2xl", lg: "text-3xl" }[size];

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 min-[360px]:gap-2.5 text-left select-none leading-none", className)}
      aria-label="Punah"
    >
      <PunahMark className={cn(iconSize, "shrink-0")} variant={tone === "light" ? "brass" : "dark"} />
      <span className="leading-none">
        <span className="flex items-baseline gap-1.5">
          <span
            className={cn(
              "font-editorial font-semibold tracking-[0.06em]",
              tone === "light" ? "text-ivory" : "text-maroon-deep",
              textSize
            )}
          >
            PUNAH
          </span>
          <span
            className={cn(
              "font-devanagari text-xs sm:text-sm",
              size === "sm" && "hidden sm:inline",
              tone === "light" ? "text-brass-pale" : "text-brass-dark"
            )}
          >
            पुनः
          </span>
        </span>
        {showSubtitle && (
          <span
            className={cn(
              "hidden sm:block mt-0.5 text-[9px] font-mono uppercase tracking-[0.22em]",
              tone === "light" ? "text-ivory/60" : "text-charcoal-muted"
            )}
          >
            IIT (BHU) Community
          </span>
        )}
      </span>
    </span>
  );
}
