import { useRef } from "react";
import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { SellerProfileCard } from "./SellerProfileCard";
import { TrustSteps } from "./TrustSteps";
import { ReviewMarquee } from "./ReviewMarquee";
import { ReportPopover } from "./ReportPopover";

const HEADING_WORDS = ["Trade", "with", "people", "you", "can", "trust."];

export function TrustSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const disableTilt = isMobile || reduced;

  return (
    <section
      ref={sectionRef}
      id="trust-reputation"
      className="relative overflow-hidden border-t border-white/[0.06] bg-[#09090B] pt-20 sm:pt-28 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Heading */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1 text-xs font-medium text-[#10B981]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Trust &amp; Reputation
          </div>

          <h2
            className="font-display font-bold leading-[1.12] tracking-[-0.03em] text-[#FAFAFA]"
            style={{ fontSize: "clamp(2rem, 4.2vw, 3.4rem)" }}
          >
            {HEADING_WORDS.map((word, idx) => (
              <span
                key={word}
                className={`inline-block mr-[0.2em] ${
                  idx === 5 ? "text-[#10B981]" : ""
                }`}
              >
                {word}
              </span>
            ))}
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[#A1A1AA]">
            Verified students. Real ratings. Reviews only after real deals.
          </p>
        </motion.div>

        {/* Clean Matte Panel: Seller Card + Minimal Animated Verification Rail + Steps */}
        <div className="mt-12">
          <VoxelPanel
            cornerSlot="Verified Campus Identity"
            className="p-5 sm:p-8"
          >
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-6 items-center">
              <div className="lg:col-span-5">
                <SellerProfileCard disableTilt={disableTilt} reduced={reduced} />
              </div>

              {/* Clean, minimal animated visual in the middle (no boxy clutter) */}
              <div
                aria-hidden="true"
                className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center h-full py-6"
              >
                <div className="relative flex flex-col items-center h-[320px] justify-between">
                  {/* Subtle vertical hairline track */}
                  <div className="absolute inset-y-2 w-px bg-white/[0.08]" />

                  {/* Animated traveling emerald pulse */}
                  {!reduced && (
                    <motion.div
                      animate={{ y: [0, 290, 0] }}
                      transition={{
                        duration: 4.6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="absolute top-2 h-8 w-[2px] rounded-full bg-gradient-to-b from-transparent via-[#10B981] to-transparent shadow-[0_0_14px_#10B981]"
                    />
                  )}

                  {/* 4 minimalist verification dots */}
                  {[0, 1, 2, 3].map((dot) => (
                    <span
                      key={dot}
                      className="relative z-10 flex h-3 w-3 items-center justify-center rounded-full border border-[#10B981]/50 bg-[#09090B]"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full bg-[#10B981] ${
                          reduced ? "" : "animate-pulse-ring"
                        }`}
                        style={{ animationDelay: `${dot * 0.45}s` }}
                      />
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <TrustSteps reduced={reduced} />
              </div>
            </div>
          </VoxelPanel>
        </div>
      </div>

      {/* Reviews Marquee */}
      <div className="relative z-10 mt-20">
        <ReviewMarquee isMobile={isMobile} reduced={reduced} />
      </div>

      {/* Report Safety Demo & Disclaimer */}
      <div className="relative z-10 mx-auto mt-14 max-w-6xl">
        <ReportPopover reduced={reduced} />

        <p className="mt-10 text-center text-xs sm:text-[13px] text-[#71717A] max-w-2xl mx-auto leading-relaxed">
          SpotDeal connects students. It does not guarantee product quality or
          transaction safety. Always meet in public campus spots.
        </p>
      </div>
    </section>
  );
}
