import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND } from "@/config/brand";
import { Preloader } from "@/components/hero/Preloader";
import { CustomCursor } from "@/components/hero/CustomCursor";
import { HeroNavbar } from "@/components/sections/HeroNavbar";
import { CinematicHero } from "@/components/sections/CinematicHero";
import { ProblemSolutionSection } from "@/components/problem-solution/ProblemSolutionSection";
import { LiveAvailabilitySection } from "@/components/live-availability/LiveAvailabilitySection";
import { TrustSection } from "@/components/trust/TrustSection";
import { StatsSection } from "@/components/landing/StatsSection";
import { FinalCtaSection } from "@/components/landing/FinalCtaSection";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { BackToTopButton } from "@/components/ui/BackToTopButton";
import { VoxelMiniMap } from "@/components/world/VoxelMiniMap";
import { SharedWorldCanvas } from "@/world/SharedWorldCanvas";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

export function LandingPage() {
  const [ready, setReady] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

  const handlePreloaderComplete = useCallback(() => {
    setReady(true);
    window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);
  }, []);

  const scrollToTopFast = useCallback(() => {
    const lenis = lenisRef.current;

    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }

    if (reduced || !lenis) {
      window.scrollTo({ top: 0, behavior: "auto" });
      ScrollTrigger.refresh();
      return;
    }

    lenis.scrollTo(0, {
      duration: 1.1,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      onComplete: () => {
        ScrollTrigger.refresh();
      },
    });
  }, [reduced]);

  useEffect(() => {
    document.title = `${BRAND.name} — Campus Marketplace`;
  }, []);

  useEffect(() => {
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    const lateRefresh = window.setTimeout(refresh, 350);
    if ("fonts" in document) {
      document.fonts.ready.then(refresh).catch(() => {});
    }

    return () => {
      window.removeEventListener("load", refresh);
      window.clearTimeout(lateRefresh);
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (e.key === "Home" && !isInput) {
        e.preventDefault();
        scrollToTopFast();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scrollToTopFast]);

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen bg-[#0b0a12] text-[#f4efe6] overflow-x-clip"
    >
      <div className="film-grain" aria-hidden="true" />
      <CustomCursor />
      <Preloader onComplete={handlePreloaderComplete} />
      <HeroNavbar onScrollTop={scrollToTopFast} />
      <main>
        <CinematicHero ready={ready} />
        <ProblemSolutionSection />
        <LiveAvailabilitySection />
        <TrustSection />
        <StatsSection />
        <FinalCtaSection />
      </main>
      <SiteFooter />
      <VoxelMiniMap />
      <BackToTopButton onScrollTop={scrollToTopFast} />

      {/* ONE shared R3F Canvas for all below-hero Views (desktop only, prewarms after hero intro) */}
      {ready && !isMobile && !reduced && (
        <SharedWorldCanvas eventSource={pageRef} />
      )}
    </div>
  );
}
