import { useId } from "react";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

interface WordmarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Wordmark({ className, size = "md" }: WordmarkProps) {
  const gradId = useId();

  const textSize = {
    sm: "text-lg",
    md: "text-xl sm:text-2xl",
    lg: "text-3xl sm:text-4xl",
  }[size];

  const iconSize = {
    sm: "h-6 w-6",
    md: "h-7 w-7 sm:h-8 sm:w-8",
    lg: "h-10 w-10 sm:h-11 sm:w-11",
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
      {/* Minimal rounded-square icon with crisp location-pin mark */}
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("shrink-0", iconSize)}
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="0"
            y1="0"
            x2="32"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#FF7A18" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill={`url(#${gradId})`} />
        <path
          d="M16 7.5C12.41 7.5 9.5 10.41 9.5 14C9.5 18.88 16 24.5 16 24.5C16 24.5 22.5 18.88 22.5 14C22.5 10.41 19.59 7.5 16 7.5Z"
          fill="#0A0A0F"
        />
        <circle cx="16" cy="13.8" r="2.6" fill="#F5F5F7" />
      </svg>

      {/* Clean tight wordmark */}
      <span className="inline-flex items-baseline">
        <span className="text-gradient">{BRAND.prefix}</span>
        <span className="text-[#F5F5F7]">{BRAND.suffix}</span>
      </span>
    </span>
  );
}
