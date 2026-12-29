import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { HeritageStamp } from "@/components/landing/HeritageStamp";
import { VaranasiLiveClock } from "@/components/landing/CampusTelemetry";
import { MagneticButton } from "@/components/landing/MagneticButton";

const HeroScene3D = lazy(() =>
  import("@/components/hero/HeroScene3D").then((m) => ({
    default: m.HeroScene3D,
  }))
);

interface CinematicHeroProps {
  ready: boolean;
}

const SCENE_CAT_TO_BROWSE: Record<string, string> = {
  kitchen: "Hostel Gear",
  electronics: "Electronics",
  accessories: "Hostel Gear",
  books: "Books",
};

function HeroFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-maroon-deep">
      <img
        src="/images/hero-fallback.webp"
        srcSet="/images/hero-fallback-sm.webp 800w, /images/hero-fallback.webp 1400w"
        sizes="100vw"
        width={1400}
        height={933}
        decoding="async"
        fetchPriority="high"
        alt="Punah campus essentials"
        className="h-full w-full object-cover opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#1D0A11]/92 via-[#1D0A11]/45 to-transparent" />
    </div>
  );
}

/**
 * Deep maroon Punah hero with giant editorial serif headline ("Used once. / Useful again."),
 * Devanagari accent (पुनः), and existing /browse and /sell actions.
 */
export function CinematicHero(_props: CinematicHeroProps) {
  const reduced = usePrefersReducedMotion();
  const [mount3D, setMount3D] = useState(false);
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Let headline, navbar, and CTAs paint first; skip downloading Three.js entirely on mobile.
  useEffect(() => {
    if (reduced) return;
    const isDesktop =
      window.matchMedia?.("(min-width: 768px) and (pointer: fine)").matches;
    if (!isDesktop) return;
    const raf = window.requestAnimationFrame(() => {
      setMount3D(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [reduced]);

  const handleSellClick = () => {
    if (isLoggedIn) {
      navigate("/sell");
    } else {
      navigate("/login", { state: { from: "/sell" } });
    }
  };

  const handleSelectSceneCategory = (cat: string) => {
    const mapped = SCENE_CAT_TO_BROWSE[cat];
    navigate(mapped ? `/browse?cat=${encodeURIComponent(mapped)}` : "/browse");
  };

  return (
    <section
      id="hero"
      className="maroon-stage relative min-h-[100svh] lg:h-[100svh] lg:max-h-[1040px] w-full overflow-hidden text-ivory"
    >
      {/* Giant subtle background watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[14%] flex justify-center overflow-hidden select-none"
      >
        <span className="font-editorial text-[26vw] font-medium leading-[0.82] tracking-[-0.05em] text-ivory/[0.04]">
          PUNAH
        </span>
      </div>

      {/* 3D Stage */}
      <div className="absolute inset-0 z-10">
        {reduced || !mount3D ? (
          <HeroFallback />
        ) : (
          <Suspense fallback={<HeroFallback />}>
            <HeroScene3D onSelectCategory={handleSelectSceneCategory} />
          </Suspense>
        )}
      </div>

      {/* Readability scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 lg:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(29,10,17,0.38) 0%, rgba(29,10,17,0.78) 42%, rgba(29,10,17,0.88) 70%, rgba(29,10,17,0.52) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 z-20 w-[54%]"
        style={{
          background:
            "linear-gradient(90deg, rgba(29,10,17,0.94) 0%, rgba(29,10,17,0.74) 52%, rgba(29,10,17,0) 100%)",
        }}
      />

      {/* Foreground Copy (visible by default, never gated on opacity:0) */}
      <div className="pointer-events-none relative z-30 mx-auto flex min-h-[100svh] lg:h-full max-w-[1440px] flex-col justify-between px-5 pt-24 pb-7 sm:px-10 xl:px-20 sm:pt-28">
        <div className="flex items-center justify-between gap-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-brass-pale/90">
            01 / IIT (BHU) Varanasi — Est. 1919 Heritage
          </div>
          <div className="hidden md:block font-mono text-[10px] uppercase tracking-[0.22em] text-ivory/50">
            @itbhu.ac.in • Unified Campus Feed
          </div>
        </div>

        <div className="pointer-events-auto max-w-xl my-auto py-8">
          <div className="font-devanagari text-lg text-brass-pale/90 mb-3">
            पुनः — वस्तूनां पुनः उपयोगः
          </div>

          <h1 className="font-editorial text-[42px] sm:text-6xl xl:text-[68px] font-medium leading-[0.96] tracking-[-0.03em] text-ivory">
            <span className="block overflow-hidden">
              <motion.span
                initial={false}
                animate={reduced ? undefined : { y: [14, 0] }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="block"
              >
                Your Campus.
              </motion.span>
            </span>
            <span className="block overflow-hidden">
              <motion.span
                initial={false}
                animate={reduced ? undefined : { y: [15, 0] }}
                transition={{ duration: 0.58, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="block"
              >
                Your Things.
              </motion.span>
            </span>
            <span className="block overflow-hidden">
              <motion.span
                initial={false}
                animate={reduced ? undefined : { y: [16, 0] }}
                transition={{ duration: 0.62, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="block italic text-brass-pale"
              >
                Their Next Chapter.
              </motion.span>
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm sm:text-[15px] leading-relaxed text-ivory/80">
            One calm, verified marketplace for IIT (BHU) hostels. Buy, sell, and hold everyday
            essentials for 24 hours — zero noisy WhatsApp scroll.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              to="/browse"
              data-cursor="EXPLORE"
              className="group inline-flex items-center gap-2.5 rounded-full bg-brass px-7 py-3.5 text-sm font-semibold text-maroon-deep shadow-brass transition-colors hover:bg-brass-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ivory"
            >
              <span>Browse items</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <MagneticButton
              type="button"
              onClick={handleSellClick}
              cursorLabel="SELL"
              className="inline-flex items-center gap-2 rounded-full border border-ivory/35 bg-maroon-darker/45 px-6 py-3.5 text-sm font-medium text-ivory backdrop-blur-sm transition-colors hover:border-brass-pale hover:bg-ivory/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
            >
              <span>Sell an item</span>
            </MagneticButton>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <HeritageStamp className="hidden sm:flex h-20 w-20" variant="light" />
            <VaranasiLiveClock variant="dark" />
          </div>
          <div className="hidden lg:flex items-center gap-2 rounded-full border border-brass/30 bg-maroon-darker/70 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-ivory/90 backdrop-blur-md">
            <span>Scroll to Glide</span>
            <ArrowDown className="h-3.5 w-3.5 text-brass-light animate-bounce" />
          </div>
          <div className="w-0 sm:w-44" />
        </div>
      </div>
    </section>
  );
}
