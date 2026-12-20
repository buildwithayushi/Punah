import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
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
          className="relative overflow-hidden rounded-3xl border-2 border-white/15 bg-[#16181d] px-6 py-16 sm:px-14 sm:py-24 text-center shadow-[inset_0_2px_0_rgba(255,255,255,0.1),inset_0_-3px_0_rgba(0,0,0,0.55),0_28px_72px_-20px_rgba(0,0,0,0.85)]"
        >
          {/* Animated CSS golden-hour gradient orbs */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-28 left-[18%] h-72 w-72 rounded-full bg-[#ff9f43]/35 blur-[110px] ${
              reduced ? "" : "animate-float-slow"
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-24 right-[16%] h-72 w-72 rounded-full bg-[#ec4899]/30 blur-[110px] ${
              reduced ? "" : "animate-pulse-slow"
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-48 w-96 rounded-full bg-gradient-to-r from-[#ff7a18]/20 to-[#ec4899]/20 blur-[90px]"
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
                <Link to="/browse" className="block w-full">
                  <Button
                    variant="gradient"
                    size="lg"
                    className="w-full sm:w-auto rounded-full px-8 shadow-[0_0_28px_-4px_rgba(255,122,24,0.55)] hover:shadow-[0_0_40px_-2px_rgba(124,58,237,0.8)] transition-shadow"
                  >
                    Browse items
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </MagneticButton>

              <MagneticButton className="w-full sm:w-auto">
                <Link to="/requests" className="block w-full">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto rounded-full px-8 border-white/20 bg-white/[0.04] backdrop-blur-md hover:border-white/40 hover:bg-white/[0.09]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Post a request
                  </Button>
                </Link>
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
