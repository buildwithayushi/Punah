import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TiltCard } from "@/components/motion/TiltCard";
import { useInView } from "@/hooks/useSectionHooks";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { AvailabilityDemoCard } from "./AvailabilityDemoCard";
import { RequestMatchDemoCard } from "./RequestMatchDemoCard";

gsap.registerPlugin(ScrollTrigger);

const HEADING_WORDS = ["Know", "what's", "available.", "Instantly."];

export function LiveAvailabilitySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { threshold: 0.15 });
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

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
      className="relative overflow-hidden bg-[#0a0a0f] pt-16 sm:pt-20 pb-20 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      {/* Soft drifting violet & orange background glow blobs (HTML/CSS only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className={`absolute -top-24 left-[12%] h-[380px] w-[380px] rounded-full bg-[#7c3aed]/20 blur-[120px] ${
            reduced ? "" : "animate-float-slow"
          }`}
        />
        <div
          className={`absolute bottom-0 right-[10%] h-[340px] w-[340px] rounded-full bg-[#ff7a18]/16 blur-[120px] ${
            reduced ? "" : "animate-pulse-slow"
          }`}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Heading + subtitle (visible by default, revealed cleanly via GSAP) */}
        <div ref={headingRef} className="mx-auto max-w-3xl text-center">
          <h2
            className="la-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f5f7] pb-2"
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

          <p className="la-reveal mt-3 text-base sm:text-lg text-[#a1a1aa]">
            Every listing has a live status. Every request finds its match.
          </p>
        </div>

        {/* Two Side-by-Side Glass Cards (stacked on mobile) */}
        <div className="mt-14 grid gap-6 lg:grid-cols-2 lg:gap-8">
          <div className="gradient-border p-[1px] rounded-2xl">
            <TiltCard
              maxTilt={disableTilt ? 0 : 4}
              glowColor="rgba(34, 197, 94, 0.16)"
              className="h-full border-0 bg-[#12121a]/85"
            >
              <AvailabilityDemoCard isInView={isInView} reduced={reduced} />
            </TiltCard>
          </div>

          <div className="gradient-border p-[1px] rounded-2xl">
            <TiltCard
              maxTilt={disableTilt ? 0 : 4}
              glowColor="rgba(124, 58, 237, 0.2)"
              className="h-full border-0 bg-[#12121a]/85"
            >
              <RequestMatchDemoCard reduced={reduced} />
            </TiltCard>
          </div>
        </div>
      </div>
    </section>
  );
}
