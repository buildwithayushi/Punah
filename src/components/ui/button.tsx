import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#FAFAFA] text-[#09090B] border border-[#FAFAFA] hover:bg-white hover:shadow-[0_0_24px_-6px_rgba(255,255,255,0.35)] active:scale-[0.98]",
        gradient:
          "bg-[#FAFAFA] text-[#09090B] border border-[#FAFAFA] hover:bg-[#E4E4E7] hover:shadow-[0_8px_28px_-10px_rgba(255,255,255,0.28)] active:scale-[0.98]",
        emerald:
          "bg-[#10B981] text-[#09090B] border border-[#10B981] hover:bg-[#34D399] active:scale-[0.98]",
        ghost:
          "border border-white/[0.08] bg-[#121215] text-[#FAFAFA] hover:border-white/20 hover:bg-[#18181B] active:scale-[0.98]",
        outline:
          "border border-white/[0.14] bg-transparent text-[#FAFAFA] hover:bg-white/[0.05] hover:border-white/30 active:scale-[0.98]",
        subtle:
          "border border-white/[0.08] bg-[#121215] text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-white/20 active:scale-[0.98]",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        default: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-sm sm:text-base",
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
