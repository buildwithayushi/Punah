import { forwardRef } from "react";
import { Users, Wifi } from "lucide-react";
import { CHAOTIC_CHAT_MESSAGES } from "@/data/problemSolutionData";
import { ChatMessage } from "./ChatMessage";

interface WhatsAppMockProps {
  /** Ref passed to the inner scrolling list so GSAP moves it with transform: translateY */
  listRef?: React.RefObject<HTMLDivElement>;
  className?: string;
}

export const WhatsAppMock = forwardRef<HTMLDivElement, WhatsAppMockProps>(
  function WhatsAppMock({ listRef, className }, ref) {
    return (
      <div
        ref={ref}
        className={`relative mx-auto w-full max-w-[330px] rounded-[2.2rem] border-[3px] border-white/15 bg-[#0C0C12] p-2.5 shadow-[0_32px_90px_-24px_rgba(255,77,77,0.28)] will-change-transform ${
          className ?? ""
        }`}
      >
        {/* Phone speaker notch */}
        <div className="mx-auto mb-2 h-4 w-24 rounded-full bg-black/90 border border-white/10" />

        {/* Screen viewport */}
        <div className="relative overflow-hidden rounded-[1.6rem] border border-white/[0.08] bg-[#0F1016]">
          {/* Chat header */}
          <div className="relative z-10 flex items-center justify-between border-b border-white/[0.08] bg-[#161822] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#25D366]/80 to-[#0F766E] text-white">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                  Campus Buy/Sell Group
                </p>
                <p className="text-[10px] text-[#FF6B6B] font-medium">
                  312 unread messages
                </p>
              </div>
            </div>
            <Wifi className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />
          </div>

          {/* Clipped scrolling message window */}
          <div className="relative h-[360px] sm:h-[400px] overflow-hidden px-2.5 py-2.5">
            {/* Soft top & bottom fade masks so buried messages disappear smoothly */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-12 bg-gradient-to-b from-[#0F1016] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-10 bg-gradient-to-t from-[#0F1016] to-transparent"
            />

            {/* Inner list translated upward by GSAP ScrollTrigger */}
            <div
              ref={listRef}
              className="flex flex-col gap-2.5 will-change-transform"
            >
              {CHAOTIC_CHAT_MESSAGES.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
            </div>
          </div>

          {/* Fake bottom input bar */}
          <div className="flex items-center gap-2 border-t border-white/[0.06] bg-[#14151E] px-3 py-2">
            <div className="h-7 flex-1 rounded-full bg-white/[0.05] px-3 flex items-center text-[11px] text-[#71717A]">
              Type a message...
            </div>
            <div className="h-7 w-7 rounded-full bg-[#25D366]/80" />
          </div>
        </div>
      </div>
    );
  }
);
