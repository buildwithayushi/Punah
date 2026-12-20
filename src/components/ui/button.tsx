import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071521] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "border-2 border-[#e0f2fe] bg-[#e6f2ff] text-[#071521] shadow-[inset_0_-3px_0_rgba(14,116,144,0.35)] hover:bg-white active:translate-y-[2px]",
        gradient:
          "border-2 border-[#86efac] bg-gradient-to-r from-[#4ade80] to-[#22c55e] text-[#052e16] font-bold shadow-[inset_0_-3px_0_rgba(20,83,45,0.35),0_0_24px_-6px_rgba(74,222,128,0.65)] hover:brightness-105 hover:shadow-[0_0_32px_-4px_rgba(74,222,128,0.8)] active:translate-y-[2px] active:shadow-[inset_0_-1px_0_rgba(20,83,45,0.35)]",
        ghost:
          "border-2 border-white/15 bg-[#16181d]/75 text-[#f0f7ff] backdrop-blur-xl shadow-[inset_0_-3px_0_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.1)] hover:border-[#ff9f43]/55 hover:bg-[#16181d]/95 active:translate-y-[2px]",
        outline:
          "border-2 border-white/18 bg-transparent text-[#f0f7ff] hover:bg-white/[0.06] hover:border-white/35 active:translate-y-[2px]",
        subtle:
          "border-2 border-white/10 bg-[#16181d] text-[#f0f7ff] hover:border-[#ff9f43]/40 active:translate-y-[2px]",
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
