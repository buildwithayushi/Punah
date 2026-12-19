import type { ListingStatus, MockProduct } from "@/data/problemSolutionData";
import { StatusBadge } from "./StatusBadge";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductCardMiniProps {
  product: MockProduct;
  status?: ListingStatus;
  className?: string;
}

export function ProductCardMini({
  product,
  status,
  className,
}: ProductCardMiniProps) {
  const effectiveStatus = status ?? product.initialStatus;
  const isSold = effectiveStatus === "sold";

  return (
    <div
      className={cn(
        "relative rounded-2xl border bg-[#12121A]/85 p-4 backdrop-blur-xl transition-colors duration-300 will-change-transform",
        isSold
          ? "border-[#FF4D4D]/25 bg-[#12121A]/55"
          : effectiveStatus === "reserved"
          ? "border-[#FFB020]/30 shadow-[0_12px_40px_-18px_rgba(255,176,32,0.3)]"
          : "border-white/10 hover:border-white/20 shadow-[0_16px_44px_-22px_rgba(124,58,237,0.32)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#A1A1AA]">
          {product.category}
        </span>
        <StatusBadge status={effectiveStatus} />
      </div>

      <h3
        className={cn(
          "mt-3 font-display text-base sm:text-lg font-bold leading-snug text-[#F5F5F7] truncate",
          isSold && "line-through text-[#9CA3AF]"
        )}
      >
        {product.title}
      </h3>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span
          className={cn(
            "font-display text-xl font-bold",
            isSold ? "text-[#71717A]" : "text-[#F5F5F7]"
          )}
        >
          {product.price}
        </span>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-[#D4D4D8]">
          {product.condition}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#A1A1AA] border-t border-white/[0.06] pt-2.5 min-w-0">
        <MapPin className="h-3 w-3 shrink-0 text-[#FF7A18]" />
        <span className="truncate">
          {product.sellerName} · {product.hostel}
        </span>
      </div>
    </div>
  );
}
