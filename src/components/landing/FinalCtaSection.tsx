import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { SnowParticles } from "@/components/ui/SnowParticles";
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
      className="relative overflow-hidden bg-[#0b1b2e] pt-12 pb-20 sm:pt-16 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-5xl" ref={containerRef}>
        <VoxelPanel
          cornerSlot="SpotDeal · The Portal"
          className="relative overflow-hidden px-6 py-16 sm:px-14 sm:py-20 text-center"
        >
          <SnowParticles className="opacity-35" />

          {/* Glowing Voxel Stone Gate Arch SVG behind headline & CTA */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-50"
          >
            <svg viewBox="0 0 360 280" className="h-full max-h-[340px] w-auto">
              <defs>
                <radialGradient id="portalVortex" cx="50%" cy="55%" r="48%">
                  <stop offset="0%" stopColor="#ff9e4f" stopOpacity="0.65" />
                  <stop offset="55%" stopColor="#ff7aa2" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#4caf2a" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Swirling portal glow core */}
              <ellipse cx="180" cy="155" rx="92" ry="98" fill="url(#portalVortex)" />
              {/* Original Voxel Stone Arch Blocks */}
              <g fill="#262c38" stroke="#3c4657" strokeWidth="2">
                {/* Left pillar */}
                <rect x="64" y="64" width="28" height="36" />
                <rect x="64" y="102" width="28" height="36" />
                <rect x="64" y="140" width="28" height="36" />
                <rect x="64" y="178" width="28" height="36" />
                <rect x="64" y="216" width="28" height="36" />
                {/* Right pillar */}
                <rect x="268" y="64" width="28" height="36" />
                <rect x="268" y="102" width="28" height="36" />
                <rect x="268" y="140" width="28" height="36" />
                <rect x="268" y="178" width="28" height="36" />
                <rect x="268" y="216" width="28" height="36" />
                {/* Arch top lintel */}
                <rect x="94" y="34" width="36" height="28" />
                <rect x="132" y="26" width="36" height="28" />
                <rect x="192" y="26" width="36" height="28" />
                <rect x="230" y="34" width="36" height="28" />
              </g>
              {/* Keystone ember gem */}
              <rect x="166" y="20" width="28" height="28" fill="#ff9e4f" stroke="#fde68a" strokeWidth="2" />
            </svg>
          </div>

          <div className="relative z-10 mx-auto max-w-3xl">
            <h2
              className="cta-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f7fa] pb-2"
              style={{ fontSize: "clamp(2rem, 5vw, 3.85rem)" }}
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
                    className="w-full sm:w-auto px-8"
                  >
                    Browse items
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </MagneticButton>

              <MagneticButton className="w-full sm:w-auto">
                <Link to="/requests" className="block w-full">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="w-full sm:w-auto px-8"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Post a request
                  </Button>
                </Link>
              </MagneticButton>
            </div>
          </div>
        </VoxelPanel>
      </div>
    </section>
  );
}
