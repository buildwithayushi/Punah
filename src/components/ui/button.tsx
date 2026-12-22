import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#375B87] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040915] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "border border-white/15 bg-[#E2E8F0] text-[#040915] hover:bg-white active:scale-[0.98]",
        gradient:
          "border border-[#A7B6CB]/30 bg-gradient-to-r from-[#375B87] to-[#24395B] text-[#E2E8F0] shadow-[0_8px_28px_-10px_rgba(55,91,135,0.75)] hover:brightness-110 hover:border-[#A7B6CB]/55 hover:shadow-[0_12px_32px_-8px_rgba(55,91,135,0.9)] active:scale-[0.98]",
        ghost:
          "border border-white/10 bg-[#0D1526]/75 text-[#E2E8F0] backdrop-blur-xl hover:border-[#375B87]/70 hover:bg-[#0D1526] active:scale-[0.98]",
        outline:
          "border border-white/15 bg-transparent text-[#E2E8F0] hover:bg-white/[0.06] hover:border-[#A7B6CB]/45 active:scale-[0.98]",
        subtle:
          "border border-white/10 bg-[#0D1526] text-[#A7B6CB] hover:text-[#E2E8F0] hover:border-[#375B87]/60 active:scale-[0.98]",
      },
      size: {
        sm: "h-9 px-4 text-xs",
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
