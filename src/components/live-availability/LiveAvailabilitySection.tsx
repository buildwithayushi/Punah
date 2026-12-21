import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TiltCard } from "@/components/motion/TiltCard";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { RoundArrowButton } from "@/components/ui/RoundArrowButton";
import { SegmentedProgressBar } from "@/components/ui/SegmentedProgressBar";
import { useInView } from "@/hooks/useSectionHooks";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import {
  FEATURED_DEMO_PRODUCT,
  type LiveStatus,
} from "@/data/liveAvailabilityData";
import { AvailabilityDemoCard } from "./AvailabilityDemoCard";
import { RequestMatchDemoCard } from "./RequestMatchDemoCard";
import { LiveAvailabilitySceneContent } from "./LiveAvailabilityDiorama";
import {
  MobileQuestBoardScene,
  MobileShelfScene,
} from "./MobileDioramaScenes";

gsap.registerPlugin(ScrollTrigger);

const HEADING_WORDS = ["Know", "what's", "available.", "Instantly."];

export function LiveAvailabilitySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const isInView = useInView(sectionRef, { threshold: 0.1 });
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

  const [nearViewport, setNearViewport] = useState(false);
  const [mobileSlide, setMobileSlide] = useState<0 | 1>(0);
  const [demoStatus, setDemoStatus] = useState<LiveStatus>(
    FEATURED_DEMO_PRODUCT.initialStatus
  );
  const [matchStage, setMatchStage] = useState<0 | 1 | 2 | 3 | 4>(0);

  // Refs shared directly into the 3D View useFrame loop (zero React re-renders per frame)
  const statusRef = useRef<LiveStatus>(FEATURED_DEMO_PRODUCT.initialStatus);
  const pulseTimeRef = useRef<number>(0);
  const matchStageRef = useRef<0 | 1 | 2 | 3 | 4>(0);

  const disableTilt = isMobile || reduced;

  const handleStatusChange = useCallback((next: LiveStatus) => {
    setDemoStatus(next);
    statusRef.current = next;
    pulseTimeRef.current = performance.now();
  }, []);

  const handleStageChange = useCallback((next: 0 | 1 | 2 | 3 | 4) => {
    setMatchStage(next);
    matchStageRef.current = next;
  }, []);

  // Pre-mount the shared <View> before the section enters the viewport (no blank delay)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setNearViewport(entry.isIntersecting),
      { rootMargin: "320px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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

  const scrollMobileCarousel = (index: 0 | 1) => {
    setMobileSlide(index);
    const el = carouselRef.current;
    if (!el) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const next: 0 | 1 = el.scrollLeft >= el.clientWidth * 0.45 ? 1 : 0;
    if (next !== mobileSlide) setMobileSlide(next);
  };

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
            className="la-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f4efe6] pb-2"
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

          <p className="la-reveal mt-3 text-base sm:text-lg text-[#b9ad9f]">
            Every listing has a live status. Every request finds its match.
          </p>
        </div>

        {/* Framed Game-Menu Voxel Panel holding single R3F Diorama + Interactive Controls */}
        <div className="mt-12">
          <VoxelPanel
            cornerSlot="SpotDeal · The Shelf & Quest Board"
            className="p-4 sm:p-6"
          >
            {/* Desktop: Dual-scene label bar + generous ~16:7 shared-canvas WebGL View */}
            {!isMobile && (
              <div className="mb-5 hidden lg:block">
                <div className="mb-2 grid grid-cols-2 px-1 text-[11px] font-pixel uppercase tracking-[0.06em] text-[#b9ad9f]">
                  <span>01 · The Shelf (Live Availability)</span>
                  <span className="text-right">02 · Quest Board (Request Match)</span>
                </div>
                <div className="poster-golden relative aspect-[16/7] min-h-[340px] max-h-[460px] w-full overflow-hidden rounded-xl border border-[#5b4630]">
                  {nearViewport && !reduced && (
                    <View className="absolute inset-0 h-full w-full">
                      <LiveAvailabilitySceneContent
                        statusRef={statusRef}
                        pulseTimeRef={pulseTimeRef}
                        matchStageRef={matchStageRef}
                      />
                    </View>
                  )}
                  {reduced && (
                    <div className="grid h-full w-full grid-cols-2 gap-3 p-3">
                      <MobileShelfScene status={demoStatus} />
                      <MobileQuestBoardScene stage={matchStage} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Desktop: Two side-by-side interactive cards */}
            <div className="hidden lg:grid gap-6 lg:grid-cols-2">
              <TiltCard
                maxTilt={disableTilt ? 0 : 4}
                glowColor="rgba(46, 204, 95, 0.16)"
                className="inventory-slot h-full rounded-xl"
              >
                <AvailabilityDemoCard
                  isInView={isInView}
                  reduced={reduced}
                  onStatusChange={handleStatusChange}
                />
              </TiltCard>

              <TiltCard
                maxTilt={disableTilt ? 0 : 4}
                glowColor="rgba(255, 158, 79, 0.2)"
                className="inventory-slot h-full rounded-xl"
              >
                <RequestMatchDemoCard
                  reduced={reduced}
                  onStageChange={handleStageChange}
                />
              </TiltCard>
            </div>

            {/* Mobile: Swipeable scroll-snap carousel with real 2.5D SVG scenes */}
            <div className="lg:hidden space-y-4">
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                aria-label="Live availability and request matching demos"
              >
                <div className="w-full shrink-0 snap-center space-y-3">
                  <MobileShelfScene status={demoStatus} />
                  <div className="inventory-slot rounded-xl">
                    <AvailabilityDemoCard
                      isInView={isInView}
                      reduced={reduced}
                      onStatusChange={handleStatusChange}
                    />
                  </div>
                </div>

                <div className="w-full shrink-0 snap-center space-y-3">
                  <MobileQuestBoardScene stage={matchStage} />
                  <div className="inventory-slot rounded-xl">
                    <RequestMatchDemoCard
                      reduced={reduced}
                      onStageChange={handleStageChange}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <RoundArrowButton
                  direction="left"
                  disabled={mobileSlide === 0}
                  onClick={() => scrollMobileCarousel(0)}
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
                  onClick={() => scrollMobileCarousel(1)}
                />
              </div>
            </div>
          </VoxelPanel>
        </div>
      </div>
    </section>
  );
}
