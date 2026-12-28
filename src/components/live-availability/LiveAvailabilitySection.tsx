import { useCallback, useRef } from "react";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { useInView } from "@/hooks/useSectionHooks";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { AvailabilityDemoCard } from "./AvailabilityDemoCard";
import { RequestMatchDemoCard } from "./RequestMatchDemoCard";

export function LiveAvailabilitySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { threshold: 0.1 });
  const reduced = usePrefersReducedMotion();

  const handleStatusChange = useCallback(() => {}, []);
  const handleStageChange = useCallback(() => {}, []);

  return (
    <section
      id="live-availability"
      ref={sectionRef}
      className="sandstone-surface relative overflow-hidden border-b border-sandstone py-20 sm:py-28 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-brass-dark">
            04 / How It Works · Interactive Preview
          </div>
          <h2 className="mt-3 font-editorial text-5xl sm:text-6xl font-medium leading-[1.06] tracking-[-0.02em] text-maroon-deep">
            Know what&apos;s available.{" "}
            <span className="italic text-maroon-soft">Instantly.</span>
          </h2>
          <p className="mt-4 text-base sm:text-[17px] text-charcoal-soft max-w-2xl mx-auto">
            Pending holds expire in 24h (accepted holds stay 48h). Up to 3 active reservations per buyer, 3 per item, 3 per seller, and 3 per day (IST).
          </p>
        </div>

        <div className="mt-12">
          <VoxelPanel
            cornerSlot="Interactive Preview · Local Browser Demo Only"
            className="p-4 sm:p-6 bg-ivory"
          >
            <div className="grid gap-6 lg:grid-cols-2 min-w-0">
              <div className="h-full min-w-0 overflow-hidden rounded-xl border border-sandstone-light bg-ivory-pure shadow-card">
                <AvailabilityDemoCard isInView={isInView} reduced={reduced} onStatusChange={handleStatusChange} />
              </div>

              <div className="h-full min-w-0 overflow-hidden rounded-xl border border-sandstone-light bg-ivory-pure shadow-card">
                <RequestMatchDemoCard reduced={reduced} onStageChange={handleStageChange} />
              </div>
            </div>
          </VoxelPanel>
        </div>
      </div>
    </section>
  );
}
