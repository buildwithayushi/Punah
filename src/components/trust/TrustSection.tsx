import { useEffect, useRef, useState } from "react";
import { View } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ShieldCheck } from "lucide-react";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { SnowParticles } from "@/components/ui/SnowParticles";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { SellerProfileCard } from "./SellerProfileCard";
import { TrustSteps } from "./TrustSteps";
import {
  MobileTrustTowerFallback,
  TrustPathSceneContent,
} from "./TrustPathDiorama";
import { ReviewMarquee } from "./ReviewMarquee";
import { ReportPopover } from "./ReportPopover";

gsap.registerPlugin(ScrollTrigger);

const HEADING_WORDS = ["Trade", "with", "people", "you", "can", "trust."];

export function TrustSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const stepsWrapRef = useRef<HTMLDivElement>(null);
  const pathProgressRef = useRef(0);
  const [activeFloor, setActiveFloor] = useState(0);
  const [inView, setInView] = useState(false);

  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const disableTilt = isMobile || reduced;

  // Mount the shared <View> torch path only near viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "240px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reveal badge -> headline -> subtitle in order, visible by default in CSS
  useEffect(() => {
    if (reduced || !headingRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".trust-reveal",
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.1,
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

  // Scrub the vertical voxel stone path as the user scrolls past the 4 steps
  useEffect(() => {
    if (reduced) {
      pathProgressRef.current = 1;
      return;
    }
    if (!stepsWrapRef.current) return;

    const st = ScrollTrigger.create({
      trigger: stepsWrapRef.current,
      start: "top 80%",
      end: "bottom 55%",
      scrub: 0.6,
      onUpdate: (self) => {
        pathProgressRef.current = self.progress;
        const step = self.progress >= 0.8 ? 3 : self.progress >= 0.56 ? 2 : self.progress >= 0.28 ? 1 : 0;
        setActiveFloor((prev) => (prev === step ? prev : step));
      },
    });

    return () => st.kill();
  }, [reduced]);

  return (
    <section
      ref={sectionRef}
      id="trust-reputation"
      className="relative overflow-hidden bg-[#0b0a12] pt-20 sm:pt-24 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8"
    >
      {/* Subtle drifting golden-hour background glow blobs (HTML/CSS only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden pixel-block-bg"
      >
        <div
          className={`absolute top-12 right-[10%] h-[360px] w-[360px] rounded-full bg-[#ff9f43]/15 blur-[120px] ${
            reduced ? "" : "animate-float-slow"
          }`}
        />
        <div
          className={`absolute bottom-16 left-[8%] h-[320px] w-[320px] rounded-full bg-[#ec4899]/13 blur-[120px] ${
            reduced ? "" : "animate-pulse-slow"
          }`}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        <SnowParticles className="opacity-30" />

        {/* Badge -> Heading -> Subtitle */}
        <div ref={headingRef} className="mx-auto max-w-3xl text-center">
          <div className="trust-reveal mb-4 inline-flex items-center gap-2 rounded-full border border-[#2ecc5f]/40 bg-[#2ecc5f]/12 px-3.5 py-1 font-pixel text-xs font-semibold uppercase tracking-[0.06em] text-[#2ecc5f]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Trust &amp; Reputation
          </div>

          <h2
            className="trust-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f7fa] pb-2"
            style={{ fontSize: "clamp(2rem, 4.5vw, 3.65rem)" }}
          >
            {HEADING_WORDS.map((word, idx) => (
              <span
                key={word}
                className={`inline-block mr-[0.22em] ${
                  idx === 5 ? "text-gradient" : ""
                }`}
              >
                {word}
              </span>
            ))}
          </h2>

          <p className="trust-reveal mt-3 text-base sm:text-lg text-[#a3b1c2]">
            Verified students. Real ratings. Reviews only after real deals.
          </p>
        </div>

        {/* Guild Hall Framed VoxelPanel: Seller ID Card + Torch Path Steps */}
        <div className="mt-12">
          <VoxelPanel
            cornerSlot="SpotDeal · Guild Hall"
            className="p-5 sm:p-8"
          >
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-10 items-start">
              <div className="lg:col-span-5">
                <SellerProfileCard disableTilt={disableTilt} reduced={reduced} />
              </div>

              <div ref={stepsWrapRef} className="lg:col-span-7 flex flex-col lg:flex-row items-stretch gap-4">
                {!isMobile && (
                  <div
                    aria-hidden="true"
                    className="hidden lg:block relative w-[156px] shrink-0 overflow-hidden rounded-xl border border-[#5b4630]/80 bg-[#0b0a12]"
                  >
                    {inView && !reduced && (
                      <View className="absolute inset-0 h-full w-full pointer-events-none">
                        <TrustPathSceneContent progressRef={pathProgressRef} />
                      </View>
                    )}
                    {reduced && <MobileTrustTowerFallback activeStep={3} />}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0a12]/20 via-transparent to-[#0b0a12]/35" />
                  </div>
                )}
                {isMobile && <MobileTrustTowerFallback activeStep={activeFloor} />}
                <div className="min-w-0 flex-1">
                  <TrustSteps reduced={reduced} />
                </div>
              </div>
            </div>
          </VoxelPanel>
        </div>
      </div>

      {/* Part 3: Full-bleed Reviews Marquee */}
      <div className="relative z-10 mt-20">
        <ReviewMarquee isMobile={isMobile} reduced={reduced} />
      </div>

      {/* Part 4: Report Safety Demo & Disclaimer */}
      <div className="relative z-10 mx-auto mt-14 max-w-6xl">
        <ReportPopover reduced={reduced} />

        <p className="mt-11 text-center text-xs sm:text-[13px] text-[#a1a1aa] max-w-2xl mx-auto leading-relaxed">
          SpotDeal connects students. It does not guarantee product quality or
          transaction safety. Always meet in public campus spots.
        </p>
      </div>
    </section>
  );
}
