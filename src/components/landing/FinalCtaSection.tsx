import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { View } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { SnowParticles } from "@/components/ui/SnowParticles";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { PortalSceneContent } from "./PortalDiorama";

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
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const boostRef = useRef(false);
  const launchingRef = useRef(false);

  const navigate = useNavigate();
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

  const [nearViewport, setNearViewport] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [flashing, setFlashing] = useState(false);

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

  const handlePortalClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Allow modified clicks (new tab / middle-click) to use the normal Link fallback
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || reduced) {
      return;
    }
    e.preventDefault();
    if (launchingRef.current) return;
    launchingRef.current = true;
    boostRef.current = true;
    setFlashing(true);

    window.setTimeout(() => {
      navigate("/browse");
      launchingRef.current = false;
      setFlashing(false);
    }, 450);
  };

  return (
    <section
      id="final-cta"
      ref={sectionRef}
      style={{ isolation: "isolate" }}
      className="relative overflow-hidden bg-[#0b0a12] pt-12 pb-20 sm:pt-16 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      {/* Warm white flash overlay on portal push-through click */}
      {flashing && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[70] pointer-events-none bg-gradient-to-b from-[#fff5dc] via-[#ffc58a] to-[#ff9e4f] opacity-95 transition-opacity duration-300"
        />
      )}

      <div className="mx-auto max-w-5xl" ref={containerRef}>
        <VoxelPanel
          cornerSlot="SpotDeal · The Portal"
          className="relative overflow-hidden px-5 py-10 sm:px-10 sm:py-12 text-center"
        >
          <SnowParticles className="opacity-30" />

          {/* Headline sits cleanly ABOVE the portal arch (zero overlap) */}
          <div className="relative z-10 mx-auto max-w-3xl mb-6">
            <h2
              className="cta-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f4efe6] pb-1"
              style={{ fontSize: "clamp(1.9rem, 4.4vw, 3.35rem)" }}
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
          </div>

          {/* Dedicated Portal Viewport: Desktop 3D <View> or Mobile 2.5D CSS Conic-Gradient Vortex */}
          <div className="poster-golden relative mx-auto aspect-[16/9] min-h-[260px] max-h-[390px] w-full max-w-3xl overflow-hidden rounded-xl border border-[#5b4630]">
            {!isMobile && !reduced && nearViewport && (
              <View className="absolute inset-0 h-full w-full">
                <PortalSceneContent
                  boostRef={boostRef}
                  launchingRef={launchingRef}
                />
              </View>
            )}

            {(isMobile || reduced) && (
              <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
                {/* Palette-limited soft radial glow vortex (no rainbow color wheel) */}
                <div
                  aria-hidden="true"
                  className={`h-[210px] w-[170px] rounded-[46%] opacity-90 blur-[10px] ${
                    reduced ? "" : hovered ? "animate-pulse" : "animate-pulse-slow"
                  }`}
                  style={{
                    background:
                      "radial-gradient(ellipse at 50% 48%, rgba(255,210,63,0.95) 0%, rgba(255,138,43,0.75) 32%, rgba(255,111,145,0.48) 60%, rgba(46,204,95,0.22) 82%, transparent 100%)",
                  }}
                />
                {/* Swirling CSS sparkle dots */}
                {!reduced && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute h-[190px] w-[160px] ${
                      hovered ? "animate-portal-spin-fast" : "animate-portal-spin"
                    }`}
                  >
                    <span className="absolute top-3 left-1/2 h-2 w-2 rounded-sm bg-[#ffd23f]" />
                    <span className="absolute bottom-5 left-1/2 h-2 w-2 rounded-sm bg-[#ff6f91]" />
                    <span className="absolute top-1/2 left-3 h-2 w-2 rounded-sm bg-[#2ecc5f]" />
                    <span className="absolute top-1/2 right-3 h-2 w-2 rounded-sm bg-[#ff8a2b]" />
                  </div>
                )}
                {/* Voxel Stone Gate Arch SVG Frame */}
                <svg
                  viewBox="0 0 360 260"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  preserveAspectRatio="xMidYMid meet"
                >
                  <g fill="#5c626d" stroke="#2c3038" strokeWidth="3">
                    {/* Left pillar */}
                    <rect x="78" y="48" width="28" height="34" />
                    <rect x="78" y="84" width="28" height="34" />
                    <rect x="78" y="120" width="28" height="34" />
                    <rect x="78" y="156" width="28" height="34" />
                    <rect x="78" y="192" width="28" height="34" />
                    {/* Right pillar */}
                    <rect x="254" y="48" width="28" height="34" />
                    <rect x="254" y="84" width="28" height="34" />
                    <rect x="254" y="120" width="28" height="34" />
                    <rect x="254" y="156" width="28" height="34" />
                    <rect x="254" y="192" width="28" height="34" />
                    {/* Arch lintel */}
                    <rect x="108" y="24" width="34" height="26" />
                    <rect x="144" y="18" width="24" height="26" />
                    <rect x="192" y="18" width="24" height="26" />
                    <rect x="218" y="24" width="34" height="26" />
                  </g>
                  {/* Keystone SpotDeal pin */}
                  <rect x="166" y="12" width="28" height="28" fill="#ff8a2b" stroke="#ffd23f" strokeWidth="2" />
                  <rect x="174" y="18" width="12" height="12" fill="#ffd23f" />
                </svg>
              </div>
            )}
          </div>

          {/* CTAs sit cleanly BELOW the portal arch (zero overlap) */}
          <div className="cta-reveal relative z-10 mt-7 flex flex-col sm:flex-row items-center justify-center gap-4">
            <MagneticButton className="w-full sm:w-auto">
              <Link
                to="/browse"
                onClick={handlePortalClick}
                onMouseEnter={() => {
                  boostRef.current = true;
                  setHovered(true);
                }}
                onMouseLeave={() => {
                  boostRef.current = false;
                  setHovered(false);
                }}
                onFocus={() => {
                  boostRef.current = true;
                  setHovered(true);
                }}
                onBlur={() => {
                  boostRef.current = false;
                  setHovered(false);
                }}
                className="block w-full"
              >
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
        </VoxelPanel>
      </div>
    </section>
  );
}
