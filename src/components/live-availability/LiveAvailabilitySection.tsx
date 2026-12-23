import { useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { TiltCard } from "@/components/motion/TiltCard";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { useInView } from "@/hooks/useSectionHooks";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { AvailabilityDemoCard } from "./AvailabilityDemoCard";
import { RequestMatchDemoCard } from "./RequestMatchDemoCard";

const HEADING_WORDS = ["Know", "what's", "available.", "Instantly."];

export function LiveAvailabilitySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { threshold: 0.1 });
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const disableTilt = isMobile || reduced;

  const handleStatusChange = useCallback(() => {}, []);
  const handleStageChange = useCallback(() => {}, []);

  return (
    <section
      id="live-availability"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-28 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <h2
            className="font-display font-bold leading-[1.12] tracking-[-0.03em] text-[#FAFAFA]"
            style={{ fontSize: "clamp(2rem, 4.2vw, 3.4rem)" }}
          >
            {HEADING_WORDS.map((word, idx) => (
              <span
                key={word}
                className={`inline-block mr-[0.2em] ${
                  idx === 3 ? "text-[#10B981]" : ""
                }`}
              >
                {word}
              </span>
            ))}
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[#A1A1AA]">
            Every listing has a live status. Every request finds its match.
          </p>
        </motion.div>

        <div className="mt-12">
          <VoxelPanel
            cornerSlot="Interactive Preview · Live Status & Matching"
            className="p-4 sm:p-6"
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <TiltCard
                maxTilt={disableTilt ? 0 : 3}
                glowColor="rgba(16, 185, 129, 0.12)"
                className="h-full rounded-xl border border-white/[0.08] bg-[#0F0F12]"
              >
                <AvailabilityDemoCard
                  isInView={isInView}
                  reduced={reduced}
                  onStatusChange={handleStatusChange}
                />
              </TiltCard>

              <TiltCard
                maxTilt={disableTilt ? 0 : 3}
                glowColor="rgba(250, 250, 250, 0.08)"
                className="h-full rounded-xl border border-white/[0.08] bg-[#0F0F12]"
              >
                <RequestMatchDemoCard
                  reduced={reduced}
                  onStageChange={handleStageChange}
                />
              </TiltCard>
            </div>
          </VoxelPanel>
        </div>
      </div>
    </section>
  );
}
