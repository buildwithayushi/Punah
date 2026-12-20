import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ShieldCheck } from "lucide-react";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { SellerProfileCard } from "./SellerProfileCard";
import { TrustSteps } from "./TrustSteps";
import { ReviewMarquee } from "./ReviewMarquee";
import { ReportPopover } from "./ReportPopover";

gsap.registerPlugin(ScrollTrigger);

const HEADING_WORDS = ["Trade", "with", "people", "you", "can", "trust."];

export function TrustSection() {
  const headingRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const disableTilt = isMobile || reduced;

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

  return (
    <section
      id="trust-reputation"
      className="relative overflow-hidden bg-[#0a0a0f] pt-20 sm:pt-24 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8"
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
        {/* Badge -> Heading -> Subtitle */}
        <div ref={headingRef} className="mx-auto max-w-3xl text-center">
          <div className="trust-reveal mb-4 inline-flex items-center gap-2 rounded-full border border-[#22c55e]/35 bg-[#22c55e]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#4ade80]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Trust &amp; Reputation
          </div>

          <h2
            className="trust-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f5f7] pb-2"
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

          <p className="trust-reveal mt-3 text-base sm:text-lg text-[#a1a1aa]">
            Verified students. Real ratings. Reviews only after real deals.
          </p>
        </div>

        {/* Part 1 (Seller Profile Card) + Part 2 (How Trust Works) */}
        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-12 items-start">
          <div className="lg:col-span-6">
            <SellerProfileCard disableTilt={disableTilt} reduced={reduced} />
          </div>

          <div className="lg:col-span-6">
            <TrustSteps reduced={reduced} />
          </div>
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
