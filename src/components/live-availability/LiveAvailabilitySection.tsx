import { useEffect, useRef, useState } from "react";
import { View } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TiltCard } from "@/components/motion/TiltCard";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { RoundArrowButton } from "@/components/ui/RoundArrowButton";
import { SegmentedProgressBar } from "@/components/ui/SegmentedProgressBar";
import { useInView } from "@/hooks/useSectionHooks";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { AvailabilityDemoCard } from "./AvailabilityDemoCard";
import { RequestMatchDemoCard } from "./RequestMatchDemoCard";
import { LiveAvailabilitySceneContent } from "./LiveAvailabilityDiorama";

gsap.registerPlugin(ScrollTrigger);

const HEADING_WORDS = ["Know", "what's", "available.", "Instantly."];

export function LiveAvailabilitySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { threshold: 0.15 });
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

  const [mobileSlide, setMobileSlide] = useState<0 | 1>(0);
  const disableTilt = isMobile || reduced;

  // Headings stay visible by default in CSS; JS applies the start state right before animating
  useEffect(() => {
    if (reduced || !headingRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".la-reveal",
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: headingRef.current,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, headingRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="live-availability"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#0b0a12] pt-16 sm:pt-20 pb-20 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      {/* Soft warm plum-amber glow backdrop (no cold blue grid) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden pixel-block-bg"
      >
        <div
          className={`absolute -top-24 left-[12%] h-[380px] w-[380px] rounded-full bg-[#ff9e4f]/16 blur-[120px] ${
            reduced ? "" : "animate-float-slow"
          }`}
        />
        <div
          className={`absolute bottom-0 right-[10%] h-[340px] w-[340px] rounded-full bg-[#ff7aa2]/14 blur-[120px] ${
            reduced ? "" : "animate-pulse-slow"
          }`}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Heading + subtitle (visible by default, revealed cleanly via GSAP) */}
        <div ref={headingRef} className="mx-auto max-w-3xl text-center">
          <h2
            className="la-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f7fa] pb-2"
            style={{ fontSize: "clamp(2rem, 4.5vw, 3.65rem)" }}
          >
            {HEADING_WORDS.map((word, idx) => (
              <span
                key={word}
                className={`inline-block mr-[0.22em] ${
                  idx === 3 ? "text-gradient" : ""
                }`}
              >
                {word}
              </span>
            ))}
          </h2>

          <p className="la-reveal mt-3 text-base sm:text-lg text-[#a3b1c2]">
            Every listing has a live status. Every request finds its match.
          </p>
        </div>

        {/* Framed Game-Menu Voxel Panel holding single R3F Diorama + Interactive Controls */}
        <div className="mt-12">
          <VoxelPanel
            cornerSlot="SpotDeal · The Shelf & Quest Board"
            className="p-4 sm:p-6"
          >
            {/* Single shared-canvas WebGL View with instant golden poster behind */}
            {!isMobile && !reduced && isInView && (
              <div className="poster-golden relative mb-5 aspect-[21/6] min-h-[220px] w-full overflow-hidden rounded-xl border border-[#5b4630]">
                <View className="absolute inset-0 h-full w-full">
                  <LiveAvailabilitySceneContent />
                </View>
              </div>
            )}

            {/* Desktop: Two side-by-side interactive cards */}
            <div className="hidden lg:grid gap-6 lg:grid-cols-2">
              <TiltCard
                maxTilt={disableTilt ? 0 : 4}
                glowColor="rgba(34, 197, 94, 0.16)"
                className="inventory-slot h-full rounded-xl"
              >
                <AvailabilityDemoCard isInView={isInView} reduced={reduced} />
              </TiltCard>

              <TiltCard
                maxTilt={disableTilt ? 0 : 4}
                glowColor="rgba(255, 158, 79, 0.2)"
                className="inventory-slot h-full rounded-xl"
              >
                <RequestMatchDemoCard reduced={reduced} />
              </TiltCard>
            </div>

            {/* Mobile: Carousel with RoundArrowButtons & SegmentedProgressBar */}
            <div className="lg:hidden space-y-4">
              <div className="inventory-slot rounded-xl">
                {mobileSlide === 0 ? (
                  <AvailabilityDemoCard isInView={isInView} reduced={reduced} />
                ) : (
                  <RequestMatchDemoCard reduced={reduced} />
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <RoundArrowButton
                  direction="left"
                  disabled={mobileSlide === 0}
                  onClick={() => setMobileSlide(0)}
                />
                <div className="flex-1 max-w-[160px]">
                  <SegmentedProgressBar
                    progress={mobileSlide === 0 ? 0.5 : 1}
                    segments={2}
                  />
                </div>
                <RoundArrowButton
                  direction="right"
                  disabled={mobileSlide === 1}
                  onClick={() => setMobileSlide(1)}
                />
              </div>
            </div>
          </VoxelPanel>
        </div>
      </div>
    </section>
  );
}
