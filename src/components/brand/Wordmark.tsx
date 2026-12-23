import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

interface WordmarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Wordmark({ className, size = "md" }: WordmarkProps) {
  const textSize = {
    sm: "text-lg",
    md: "text-xl sm:text-2xl",
    lg: "text-3xl sm:text-4xl",
  }[size];

  const iconSize = {
    sm: "h-6 w-6",
    md: "h-7 w-7 sm:h-8 sm:w-8",
    lg: "h-9 w-9 sm:h-10 sm:w-10",
  }[size];

  const gapClass = {
    sm: "gap-2",
    md: "gap-2.5",
    lg: "gap-3",
  }[size];

  return (
    <span
      className={cn(
        "inline-flex items-center font-display font-bold tracking-[-0.04em] select-none leading-none",
        gapClass,
        textSize,
        className
      )}
      aria-label={BRAND.name}
    >
      {/* Crisp geometric shopping-bag mark */}
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#121215]",
          iconSize
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-[68%] w-[68%]"
        >
          <path
            d="M6.5 8.5H17.5L19 19.5C19.1 20.3 18.5 21 17.7 21H6.3C5.5 21 4.9 20.3 5 19.5L6.5 8.5Z"
            stroke="#FAFAFA"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M9 8.5V6.7C9 5.21 10.34 4 12 4C13.66 4 15 5.21 15 6.7V8.5"
            stroke="#FAFAFA"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx="12" cy="14.5" r="2.2" fill="#10B981" />
        </svg>
      </span>

      <span className="inline-flex items-baseline">
        <span className="text-[#FAFAFA]">{BRAND.prefix}</span>
        <span className="text-[#10B981]">{BRAND.suffix}</span>
      </span>
    </span>
  );
}
