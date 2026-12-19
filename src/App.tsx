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
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [ready, setReady] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);
  const reduced = usePrefersReducedMotion();

  const handlePreloaderComplete = useCallback(() => {
    setReady(true);
  }, []);

  /**
   * Shared fast scroll-to-top handler used by the Back-to-Top button,
   * Navbar logo, Navbar Login link, and the Home keyboard key.
   * Normal slow scrolling still plays every scrubbed animation in reverse.
   */
  const scrollToTopFast = useCallback(() => {
    const lenis = lenisRef.current;

    // Clear any leftover section hash (e.g., #how-it-works) cleanly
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
      easing: (t) => 1 - Math.pow(1 - t, 3), // smooth ease-out
      onComplete: () => {
        ScrollTrigger.refresh();
      },
    });
  }, [reduced]);

  useEffect(() => {
    document.title = `${BRAND.name} — Campus Marketplace`;
  }, []);

  // Wire Lenis smooth scrolling cleanly with GSAP ScrollTrigger
  useEffect(() => {
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // Refresh ScrollTrigger measurements after webfonts, images, and pinned sections settle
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

  // Keep the Home key consistent with our smooth scroll-to-top logic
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
    <div className="relative min-h-screen bg-[#0a0a0f] text-[#f5f5f7] overflow-x-clip">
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
      <BackToTopButton onScrollTop={scrollToTopFast} />
    </div>
  );
}
