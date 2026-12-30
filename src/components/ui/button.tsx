import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-maroon text-ivory border border-maroon hover:bg-maroon-deep shadow-card active:scale-[0.98]",
        gradient: "bg-maroon text-ivory border border-maroon hover:bg-maroon-deep shadow-card active:scale-[0.98]",
        brass: "bg-brass text-maroon-deep border border-brass hover:bg-brass-light shadow-brass active:scale-[0.98]",
        emerald: "bg-river text-ivory border border-river hover:bg-river-deep active:scale-[0.98]",
        ghost: "border border-sandstone bg-ivory-pure text-charcoal hover:border-maroon/45 hover:bg-ivory-warm active:scale-[0.98]",
        outline: "border border-maroon/45 bg-transparent text-maroon hover:bg-maroon hover:text-ivory active:scale-[0.98]",
        subtle: "border border-sandstone-light bg-ivory-warm text-charcoal-soft hover:text-maroon hover:border-brass/60 active:scale-[0.98]",
      },
      size: {
        sm: "min-h-[44px] sm:min-h-0 h-9 px-4 text-xs",
        default: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-sm sm:text-base",
        icon: "h-11 w-11 sm:h-10 sm:w-10",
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
  ({ className, variant, size, ...props }, ref) => (
    <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  )
);
Button.displayName = "Button";

export { Button, buttonVariants };
