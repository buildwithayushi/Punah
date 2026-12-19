import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

const HEADLINE_WORDS = [
  "Your",
  "campus",
  "has",
  "what",
  "you",
  "need.",
  "Find",
  "it.",
];

export function FinalCtaSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  // Visible by default in CSS; JS applies the start state right before animating once
  useEffect(() => {
    if (reduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".cta-reveal",
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.62,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="final-cta"
      className="relative overflow-hidden bg-[#0a0a0f] pt-14 pb-20 sm:pt-20 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-5xl">
        <div
          ref={containerRef}
          className="relative overflow-hidden rounded-[2rem] border border-white/12 bg-[#12121a] px-6 py-16 sm:px-14 sm:py-24 text-center"
        >
          {/* Animated CSS gradient orbs & soft floating shapes */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-28 left-[18%] h-72 w-72 rounded-full bg-[#7c3aed]/40 blur-[110px] ${
              reduced ? "" : "animate-float-slow"
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-24 right-[16%] h-72 w-72 rounded-full bg-[#ff7a18]/35 blur-[110px] ${
              reduced ? "" : "animate-pulse-slow"
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-10 right-12 h-16 w-16 rounded-2xl border border-white/10 bg-white/[0.03] rotate-12 ${
              reduced ? "" : "animate-float-slow"
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-10 left-12 h-12 w-12 rounded-full border border-[#ff7a18]/25 bg-[#ff7a18]/[0.06] ${
              reduced ? "" : "animate-pulse-slow"
            }`}
          />

          <div className="relative z-10 mx-auto max-w-3xl">
            <h2
              className="cta-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f5f7] pb-2"
              style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
            >
              {HEADLINE_WORDS.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className={`inline-block mr-[0.22em] ${
                    idx >= 6 ? "text-gradient" : ""
                  }`}
                >
                  {word}
                </span>
              ))}
            </h2>

            <div className="cta-reveal mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <MagneticButton className="w-full sm:w-auto">
                <a href="/browse" className="block w-full">
                  <Button
                    variant="gradient"
                    size="lg"
                    className="w-full sm:w-auto rounded-full px-8 shadow-[0_0_28px_-4px_rgba(255,122,24,0.55)] hover:shadow-[0_0_40px_-2px_rgba(124,58,237,0.8)] transition-shadow"
                  >
                    Browse items
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </a>
              </MagneticButton>

              <MagneticButton className="w-full sm:w-auto">
                <a href="/requests" className="block w-full">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto rounded-full px-8 border-white/20 bg-white/[0.04] backdrop-blur-md hover:border-white/40 hover:bg-white/[0.09]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Post a request
                  </Button>
                </a>
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
