import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND } from "@/config/brand";
import { HeroNavbar } from "@/components/sections/HeroNavbar";
import { CinematicHero } from "@/components/sections/CinematicHero";
import { KineticMarquee } from "@/components/landing/KineticMarquee";
import { HorizontalGalleryRail } from "@/components/landing/HorizontalGalleryRail";
import { HalftoneBand } from "@/components/landing/HalftoneBand";
import { ArchitecturalPulseStrip } from "@/components/landing/ArchitecturalPulseStrip";
import { CategoriesShelf } from "@/components/landing/CategoriesShelf";
import { ManifestoSection } from "@/components/landing/ManifestoSection";
import { ScrollShowcase3D } from "@/components/landing/ScrollShowcase3D";
import { CuratedCollectionsStrip } from "@/components/landing/CuratedCollectionsStrip";
import { CampusHubMap } from "@/components/landing/CampusHubMap";
import { PhilosophySection } from "@/components/landing/PhilosophySection";
import { CampusGuideAccordion } from "@/components/landing/CampusGuideAccordion";
import { FinalCtaSection } from "@/components/landing/FinalCtaSection";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { BackToTopButton } from "@/components/ui/BackToTopButton";
import { ScrollProgressBar } from "@/components/landing/ScrollProgressBar";
import { CustomCursor } from "@/components/landing/CustomCursor";
import { CampusTelemetry } from "@/components/landing/CampusTelemetry";
import { PreloaderCurtain } from "@/components/landing/PreloaderCurtain";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

export function LandingPage() {
  const [ready] = useState(true);
  const pageRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const reduced = usePrefersReducedMotion();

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
      duration: 0.9,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      onComplete: () => {
        ScrollTrigger.refresh();
      },
    });
  }, [reduced]);

  useEffect(() => {
    document.title = `${BRAND.name} — Used once. Useful again.`;
  }, []);

  useEffect(() => {
    if (reduced) return;
    // Never hijack scroll on touch devices or narrow mobile viewports (use native scroll)
    const isDesktopFinePointer =
      window.matchMedia?.("(pointer: fine)").matches && window.innerWidth >= 1024;
    if (!isDesktopFinePointer) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh, { passive: true });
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
      className="relative min-h-screen bg-[#f3ebdd] text-charcoal overflow-x-clip"
    >
      <PreloaderCurtain />
      <ScrollProgressBar />
      <CustomCursor />
      <CampusTelemetry />
      <HeroNavbar onScrollTop={scrollToTopFast} />
      <main>
        {/* 1. Hero (untouched) */}
        <CinematicHero ready={ready} />
        {/* 2. Kinetic campus marquee */}
        <KineticMarquee />
        {/* 3. Pinned horizontal scroll gallery */}
        <HorizontalGalleryRail />
        <HalftoneBand from="burgundy" to="ivory" heightClass="h-12 sm:h-16" />
        {/* 4. Sharp architectural pulse strip */}
        <ArchitecturalPulseStrip />
        {/* 5. Architectural category gallery */}
        <div className="cv-auto">
          <CategoriesShelf />
        </div>
        {/* 6. Halftone + illuminated manifesto with 3D brass armillary orb */}
        <HalftoneBand from="sandstone" to="burgundy" heightClass="h-14 sm:h-20" />
        <div className="cv-auto">
          <ManifestoSection />
        </div>
        {/* 7. Sticky 3D scroll storytelling */}
        <div className="cv-auto">
          <ScrollShowcase3D />
        </div>
        <HalftoneBand from="burgundy" to="ivory" heightClass="h-14 sm:h-20" />
        {/* 8. Curated campus collections */}
        <div className="cv-auto">
          <CuratedCollectionsStrip />
        </div>
        {/* 9. Recently Released / Discover section intentionally omitted */}
        {/* 10. Interactive campus hub schematic */}
        <div className="cv-auto">
          <CampusHubMap />
        </div>
        {/* 11. Parallax editorial philosophy */}
        <div className="cv-auto">
          <PhilosophySection />
        </div>
        {/* 12. FAQ accordion */}
        <div className="cv-auto">
          <CampusGuideAccordion />
        </div>
        {/* 13. Full-bleed golden-hour closing */}
        <div className="cv-auto">
          <FinalCtaSection />
        </div>
      </main>
      <SiteFooter />
      <BackToTopButton onScrollTop={scrollToTopFast} />
    </div>
  );
}
