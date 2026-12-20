import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04070f] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#f0f7ff] text-[#04070f] hover:bg-white shadow-sm active:scale-[0.98]",
        gradient:
          "bg-brand-gradient text-[#04070f] font-bold shadow-[0_8px_32px_-8px_rgba(56,189,248,0.65)] hover:shadow-[0_12px_40px_-6px_rgba(56,189,248,0.85)] hover:brightness-110 active:scale-[0.98]",
        ghost:
          "border border-[#bae6fd]/20 bg-[#0c162a]/55 text-[#f0f7ff] backdrop-blur-xl hover:border-[#38bdf8]/45 hover:bg-[#0c162a]/80 shadow-[inset_0_1px_0_rgba(224,242,254,0.12)] active:scale-[0.98]",
        outline:
          "border border-[#bae6fd]/20 bg-transparent text-[#f0f7ff] hover:bg-[#38bdf8]/10 hover:border-[#38bdf8]/45",
        subtle:
          "bg-[#0b1326] text-[#f0f7ff] border border-[#bae6fd]/12 hover:border-[#38bdf8]/35",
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
