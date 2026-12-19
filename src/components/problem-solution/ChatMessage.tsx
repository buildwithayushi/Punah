import { CheckCheck } from "lucide-react";
import type { MockChatMessage } from "@/data/problemSolutionData";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: MockChatMessage;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isListing = message.variant === "listing";
  const isSold = message.variant === "sold-reply";
  const isSpam = message.variant === "spam-alert";

  return (
    <div
      className={cn(
        "chat-item rounded-xl border px-3 py-2 text-left transition-colors will-change-transform",
        isListing &&
          "border-[#B6FF3B]/30 bg-[#1B2218]/90 shadow-[0_0_20px_-8px_rgba(182,255,59,0.28)]",
        isSpam &&
          "border-[#FF4D4D]/45 bg-[#2A1316]/90 shadow-[0_0_18px_-6px_rgba(255,77,77,0.35)]",
        isSold && "border-white/15 bg-[#1F1F29]/95",
        (!message.variant || message.variant === "normal") &&
          "border-white/[0.06] bg-[#161620]/85"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-semibold truncate"
          style={{ color: isSpam ? "#FF7B7B" : message.senderColor }}
        >
          {message.sender}
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-[#71717A]">
          {message.time}
          <CheckCheck className="h-2.5 w-2.5 text-[#38BDF8]" />
        </span>
      </div>

      <p
        className={cn(
          "mt-0.5 text-[13px] leading-snug",
          isSpam ? "font-semibold text-[#FFC2C2]" : "text-[#E4E4E7]"
        )}
      >
        {message.text}
      </p>

      {isListing && message.priceTag && (
        <div className="mt-1.5 flex items-center justify-between">
          <span className="rounded bg-[#B6FF3B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#B6FF3B]">
            Listing · {message.priceTag}
          </span>
          <span className="text-[10px] text-[#A1A1AA]">No status button</span>
        </div>
      )}
    </div>
  );
}
