import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0F] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#F5F5F7] text-[#0A0A0F] hover:bg-white shadow-sm active:scale-[0.98]",
        gradient:
          "bg-brand-gradient text-white shadow-[0_8px_32px_-8px_rgba(124,58,237,0.65)] hover:shadow-[0_12px_40px_-6px_rgba(255,107,53,0.55)] hover:brightness-110 active:scale-[0.98]",
        ghost:
          "border border-white/15 bg-white/[0.04] text-[#F5F5F7] backdrop-blur-md hover:border-white/30 hover:bg-white/[0.09] active:scale-[0.98]",
        outline:
          "border border-white/12 bg-transparent text-[#F5F5F7] hover:bg-white/[0.06] hover:border-white/25",
        subtle:
          "bg-[#12121A] text-[#F5F5F7] border border-white/8 hover:border-white/20",
      },
      size: {
        sm: "h-9 px-3.5 text-xs rounded-lg",
        default: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-base rounded-xl",
        icon: "h-10 w-10 rounded-xl",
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
