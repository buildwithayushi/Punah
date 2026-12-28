import { useRef } from "react";
import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { SellerProfileCard } from "./SellerProfileCard";
import { TrustSteps } from "./TrustSteps";
import { ReviewMarquee } from "./ReviewMarquee";
import { ReportPopover } from "./ReportPopover";

export function TrustSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const disableTilt = isMobile || reduced;

  return (
    <section
      ref={sectionRef}
      id="trust-reputation"
      className="bg-ivory-pure relative overflow-hidden border-b border-sandstone-light py-20 sm:py-28 px-4 sm:px-6 lg:px-8"
    >
      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-river/30 bg-ivory px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-river">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            05 / Trust &amp; Safety
          </div>

          <h2 className="font-editorial text-5xl sm:text-6xl font-medium leading-[1.06] tracking-[-0.02em] text-maroon-deep">
            Trade with people you can{" "}
            <span className="italic text-maroon-soft">trust.</span>
          </h2>

          <p className="mt-4 text-base sm:text-[17px] text-charcoal-soft">
            Verified @itbhu.ac.in students. Reviews unlock after completed deals. No-show reports reviewed by admins.
          </p>
        </div>

        <div className="mt-12">
          <VoxelPanel
            cornerSlot="Verified Campus Identity · Sample Profile"
            className="p-5 sm:p-8 bg-ivory"
          >
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-6 items-center">
              <div className="lg:col-span-5">
                <SellerProfileCard disableTilt={disableTilt} reduced={reduced} />
              </div>

              <div aria-hidden="true" className="hidden lg:flex lg:col-span-1 flex-col items-center justify-center h-full py-6">
                <div className="relative flex flex-col items-center h-[320px] justify-between">
                  <div className="absolute inset-y-2 w-px bg-sandstone" />
                  {!reduced && (
                    <motion.div
                      animate={{ y: [0, 290, 0] }}
                      transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute top-2 h-8 w-[2px] rounded-full bg-gradient-to-b from-transparent via-maroon to-transparent"
                    />
                  )}
                  {[0, 1, 2, 3].map((dot) => (
                    <span key={dot} className="relative z-10 flex h-3 w-3 items-center justify-center rounded-full border border-brass bg-ivory-pure">
                      <span className="h-1.5 w-1.5 rounded-full bg-river" />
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

      <div className="relative z-10 mt-20">
        <ReviewMarquee isMobile={isMobile} reduced={reduced} />
      </div>

      <div className="relative z-10 mx-auto mt-14 max-w-6xl">
        <ReportPopover reduced={reduced} />
        <p className="mt-10 text-center text-xs sm:text-[13px] text-charcoal-muted max-w-2xl mx-auto leading-relaxed">
          Punah connects students and does not guarantee product quality or transaction safety; meet in public campus spots.
        </p>
      </div>
    </section>
  );
}
