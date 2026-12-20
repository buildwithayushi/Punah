import { lazy, Suspense, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, CheckCircle2, ChevronDown, Pause, Play, Plus, Radio, MessageSquareOff } from "lucide-react";
import campusRefImg from "@/assets/campus-ref.jpg";
import { BRAND } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

const HeroScene3D = lazy(() => import("@/components/hero/HeroScene3D"));

interface CinematicHeroProps {
  ready: boolean;
}

const HEADLINE_WORDS = ["Stop", "scrolling.", "Start", "finding."];

const BADGES = [
  { label: "Verified students only", icon: CheckCircle2, color: "#b6ff3b" },
  { label: "Live availability", icon: Radio, color: "#ff7a18" },
  {
    label: "No more buried WhatsApp messages",
    icon: MessageSquareOff,
    color: "#a78bfa",
  },
];

export function CinematicHero({ ready }: CinematicHeroProps) {
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const [heroActive, setHeroActive] = useState(true);
  const [scrollPct, setScrollPct] = useState(0);
  const [paused, setPaused] = useState(() => {
    try {
      return window.sessionStorage.getItem("spotdeal_hero_paused") === "1";
    } catch {
      return false;
    }
  });

  const togglePause = () => {
    setPaused((prev) => {
      const next = !prev;
      try {
        window.sessionStorage.setItem("spotdeal_hero_paused", next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const heroSectionRef = useRef<HTMLElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const canvasLayerRef = useRef<HTMLDivElement>(null);
  const scrollIndicatorRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);

  // Split-text entrance animation once preloader finishes
  useEffect(() => {
    if (!ready || reduced) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(
        ".hero-word",
        { yPercent: 115, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.085,
        }
      )
        .fromTo(
          ".hero-subtitle",
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55 },
          "-=0.4"
        )
        .fromTo(
          ".hero-cta-group",
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.52 },
          "-=0.35"
        )
        .fromTo(
          ".hero-badge",
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, stagger: 0.07 },
          "-=0.32"
        )
        .fromTo(
          scrollIndicatorRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.45 },
          "-=0.2"
        );
    }, heroSectionRef);

    return () => ctx.revert();
  }, [ready, reduced]);

  // GSAP ScrollTrigger scrub: pin hero, fade out both text & 3D canvas completely before Problem enters
  useEffect(() => {
    if (reduced || !heroSectionRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: heroSectionRef.current,
        start: "top top",
        end: "+=105%",
        pin: true,
        scrub: 0.9,
        anticipatePin: 1,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          setScrollPct(self.progress);
        },
        onLeave: () => setHeroActive(false),
        onEnterBack: () => setHeroActive(true),
      });

      if (textLayerRef.current) {
        gsap.to(textLayerRef.current, {
          y: -80,
          autoAlpha: 0,
          ease: "power1.in",
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: "top top",
            end: "+=62%",
            scrub: 0.8,
          },
        });
      }

      if (canvasLayerRef.current) {
        gsap.to(canvasLayerRef.current, {
          autoAlpha: 0,
          ease: "power2.in",
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: "top top",
            end: "+=88%",
            scrub: 0.8,
          },
        });
      }

      if (scrollIndicatorRef.current) {
        gsap.to(scrollIndicatorRef.current, {
          autoAlpha: 0,
          y: 16,
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: "top top",
            end: "+=22%",
            scrub: true,
          },
        });
      }
    }, heroSectionRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="hero"
      ref={heroSectionRef}
      style={{ isolation: "isolate", transform: "translateZ(0)" }}
      className="relative flex h-[100svh] w-full items-center overflow-hidden bg-[#04070f]"
    >
      {/* Golden-hour campfire sky gradient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#071521]"
      >
        <img
          src={campusRefImg}
          alt=""
          className="h-full w-full object-cover object-right opacity-[0.07] scale-105"
          style={{ filter: "blur(4px) sepia(0.35) contrast(1.1)" }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 62% at 78% 58%, rgba(251, 146, 60, 0.3), transparent 64%), radial-gradient(ellipse 52% 48% at 62% 76%, rgba(236, 72, 153, 0.22), transparent 64%), radial-gradient(ellipse 55% 55% at 15% 25%, rgba(14, 116, 144, 0.22), transparent 70%)",
          }}
        />
        {/* Deep fade behind center-left copy for razor-sharp readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#04070f]/95 via-[#071521]/62 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#04070f] via-transparent to-[#04070f]/55" />
      </div>

      {/* Interactive 3D Scene (fades out & unmounts when off-screen) */}
      <div
        ref={canvasLayerRef}
        className="absolute inset-0 z-[2] pointer-events-auto will-change-transform"
      >
        {heroActive && (
          <Suspense fallback={null}>
            <HeroScene3D
              scrollProgressRef={scrollProgressRef}
              isMobile={isMobile}
              enableBloom={!isMobile && !reduced}
              paused={paused || reduced}
            />
          </Suspense>
        )}
      </div>

      {/* Foreground Center-Left Hero Content */}
      <div
        ref={textLayerRef}
        className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 pt-16 pointer-events-none"
      >
        <div className="max-w-2xl">
          {/* Headline with split-text word reveal from mask */}
          <h1
            className="font-display font-bold leading-[1.15] tracking-tight text-[#f5f5f7]"
            style={{ fontSize: "clamp(2.6rem, 6.2vw, 5.2rem)" }}
          >
            {HEADLINE_WORDS.map((word, idx) => (
              <span
                key={word}
                className="inline-block overflow-hidden align-bottom mr-[0.24em] pb-2"
              >
                <span
                  className={`hero-word inline-block will-change-transform ${
                    idx >= 2 ? "text-gradient" : ""
                  }`}
                  style={reduced ? undefined : { opacity: 0 }}
                >
                  {word}
                </span>
              </span>
            ))}
          </h1>

          {/* One-line subtitle */}
          <p
            className="hero-subtitle mt-5 max-w-xl text-base sm:text-lg md:text-xl leading-relaxed text-[#c4c4cc]"
            style={reduced ? undefined : { opacity: 0 }}
          >
            {BRAND.heroSubtext}
          </p>

          {/* Magnetic Buttons */}
          <div
            className="hero-cta-group mt-8 flex flex-wrap items-center gap-4 pointer-events-auto"
            style={reduced ? undefined : { opacity: 0 }}
          >
            <MagneticButton>
              <a href="#browse">
                <Button
                  size="lg"
                  className="px-7 rounded-full border-2 border-[#86efac] bg-gradient-to-r from-[#4ade80] to-[#22c55e] text-[#052e16] font-bold shadow-[inset_0_-3px_0_rgba(20,83,45,0.35),0_0_28px_-4px_rgba(74,222,128,0.65)] hover:shadow-[0_0_40px_-2px_rgba(74,222,128,0.85)] hover:brightness-105 active:translate-y-[2px] transition-all"
                >
                  Browse items
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </a>
            </MagneticButton>

            <MagneticButton>
              <a href="#requests">
                <Button
                  variant="outline"
                  size="lg"
                  className="px-7 rounded-full border-white/20 bg-white/[0.03] backdrop-blur-md hover:border-white/40 hover:bg-white/[0.08]"
                >
                  <Plus className="h-4 w-4" />
                  Post a request
                </Button>
              </a>
            </MagneticButton>
          </div>

          {/* Floating Status Badges */}
          <div className="mt-8 flex flex-wrap items-center gap-2.5 pointer-events-auto">
            {BADGES.map((badge, idx) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.label}
                  className={`hero-badge inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#12121a]/75 px-3.5 py-1.5 text-xs font-medium text-[#e4e4e7] backdrop-blur-md ${
                    reduced ? "" : "animate-float-slow"
                  }`}
                  style={{
                    animationDelay: `${idx * 0.6}s`,
                    opacity: reduced ? 1 : 0,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" style={{ color: badge.color }} />
                  {badge.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Animated Scroll Indicator */}
      <div
        ref={scrollIndicatorRef}
        style={reduced ? undefined : { opacity: 0 }}
        className="pointer-events-none absolute bottom-9 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center gap-1.5 text-[#a1a1aa]"
      >
        <span className="text-[10px] font-semibold uppercase tracking-[0.35em]">
          Scroll
        </span>
        <div className="h-7 w-px bg-gradient-to-b from-white/55 to-transparent" />
        <ChevronDown className="h-3.5 w-3.5 -mt-1.5 text-[#ff9f43] animate-bounce" />
      </div>

      {/* Round Pause / Play Button (session-persisted) */}
      <button
        type="button"
        onClick={togglePause}
        aria-label={paused ? "Play hero animation" : "Pause hero animation"}
        title={paused ? "Play animation" : "Pause animation"}
        className="absolute bottom-6 left-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#0a0a0f]/75 text-[#e2e8f0] backdrop-blur-md transition-colors hover:border-[#ff9f43]/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9f43]"
      >
        {paused ? (
          <Play className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
        ) : (
          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {/* Thin Segmented Scroll Progress Bar (orange to pink) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex gap-1 px-4 pb-1.5"
      >
        {Array.from({ length: 12 }).map((_, i) => {
          const filled = scrollPct >= (i + 1) / 12;
          return (
            <div
              key={i}
              className="h-1 flex-1 rounded-full transition-opacity duration-200"
              style={{
                background:
                  "linear-gradient(90deg, #ff7a18 0%, #ec4899 100%)",
                opacity: filled ? 0.92 : 0.18,
              }}
            />
          );
        })}
      </div>
    </section>
  );
}
