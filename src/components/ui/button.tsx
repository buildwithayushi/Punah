import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04070f] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "border-2 border-[#e0f2fe] bg-[#e6f2ff] text-[#04070f] shadow-[inset_0_-3px_0_rgba(14,116,144,0.35),0_3px_0_#0f172a] hover:bg-white active:translate-y-[2px] active:shadow-none",
        gradient:
          "border-2 border-[#7dd3fc] bg-brand-gradient text-[#04070f] font-bold shadow-[inset_0_-3px_0_rgba(12,74,110,0.45),0_0_24px_-6px_rgba(56,189,248,0.65)] hover:brightness-110 active:translate-y-[2px] active:shadow-[inset_0_-1px_0_rgba(12,74,110,0.45)]",
        ghost:
          "border-2 border-[#bae6fd]/25 bg-[#0c162a]/70 text-[#f0f7ff] backdrop-blur-xl shadow-[inset_0_-3px_0_rgba(4,7,15,0.6),inset_0_1px_0_rgba(224,242,254,0.12)] hover:border-[#38bdf8]/60 hover:bg-[#0c162a]/90 active:translate-y-[2px] active:shadow-none",
        outline:
          "border-2 border-[#bae6fd]/25 bg-transparent text-[#f0f7ff] hover:bg-[#38bdf8]/12 hover:border-[#38bdf8]/60 active:translate-y-[2px]",
        subtle:
          "border-2 border-[#bae6fd]/15 bg-[#0b1326] text-[#f0f7ff] hover:border-[#38bdf8]/45 active:translate-y-[2px]",
      },
      size: {
        sm: "h-9 px-3.5 text-xs rounded-md",
        default: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
