import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  MessageSquareOff,
  Plus,
  Radio,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { HeroProductShowcase } from "@/components/hero/HeroProductShowcase";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface CinematicHeroProps {
  ready: boolean;
}

const HEADLINE_WORDS = ["Stop", "scrolling.", "Start", "finding."];

const BADGES = [
  { label: "Verified students only", icon: CheckCircle2 },
  { label: "Live availability", icon: Radio },
  { label: "No buried WhatsApp messages", icon: MessageSquareOff },
];

export function CinematicHero({ ready }: CinematicHeroProps) {
  const reduced = usePrefersReducedMotion();
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // Keep hero clean and accessible without heavy scroll-pinning lag
  }, []);

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative flex min-h-[100svh] w-full items-center overflow-hidden bg-[#09090B] pt-24 pb-16 sm:pt-28 sm:pb-20"
    >
      {/* Subtle architectural hairline grid & studio vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 subtle-grid-bg opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 72% 48%, rgba(16, 185, 129, 0.065), transparent 65%), radial-gradient(ellipse 55% 45% at 22% 30%, rgba(250, 250, 250, 0.03), transparent 70%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#09090B] to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Side: Editorial Typography & CTAs */}
          <div className="lg:col-span-6 text-center lg:text-left">
            {/* Subtle campus badge */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={ready || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#121215] px-3.5 py-1.5 text-xs font-medium text-[#A1A1AA]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              IIT (BHU) Student Marketplace
            </motion.div>

            {/* Tight Editorial Headline */}
            <h1
              className="font-display font-bold leading-[1.06] tracking-[-0.04em] text-[#FAFAFA]"
              style={{ fontSize: "clamp(2.6rem, 5.4vw, 4.9rem)" }}
            >
              {HEADLINE_WORDS.map((word, idx) => (
                <span
                  key={word}
                  className="inline-block overflow-hidden align-bottom mr-[0.2em] pb-1"
                >
                  <motion.span
                    initial={reduced ? false : { y: "105%", opacity: 0 }}
                    animate={
                      ready || reduced
                        ? { y: "0%", opacity: 1 }
                        : { y: "105%", opacity: 0 }
                    }
                    transition={{
                      duration: 0.62,
                      delay: reduced ? 0 : 0.06 + idx * 0.07,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`inline-block ${
                      idx >= 2 ? "text-[#10B981]" : "text-[#FAFAFA]"
                    }`}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            {/* Subtext */}
            <motion.p
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={ready || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{
                duration: 0.5,
                delay: reduced ? 0 : 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mx-auto mt-5 max-w-lg text-[16px] sm:text-lg leading-relaxed text-[#A1A1AA] lg:mx-0"
            >
              {BRAND.heroSubtext}
            </motion.p>

            {/* Primary CTA (solid white, black text) + Secondary Outline CTA */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={ready || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{
                duration: 0.48,
                delay: reduced ? 0 : 0.36,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-8 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start"
            >
              <MagneticButton>
                <Link to="/browse">
                  <Button
                    size="lg"
                    className="min-h-[48px] px-7 rounded-full bg-[#FAFAFA] text-[#09090B] font-semibold hover:bg-[#E4E4E7]"
                  >
                    Browse Items
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </MagneticButton>

              <MagneticButton>
                <Link to="/requests">
                  <Button
                    variant="outline"
                    size="lg"
                    className="min-h-[48px] px-7 rounded-full border-white/[0.14] bg-[#121215]/60 text-[#FAFAFA] hover:border-white/30 hover:bg-[#121215]"
                  >
                    <Plus className="h-4 w-4" />
                    Post a request
                  </Button>
                </Link>
              </MagneticButton>
            </motion.div>

            {/* Minimal Status Badges */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={ready || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{
                duration: 0.45,
                delay: reduced ? 0 : 0.44,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 lg:justify-start"
            >
              {BADGES.map((badge) => {
                const Icon = badge.icon;
                return (
                  <span
                    key={badge.label}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#10B981]" />
                    {badge.label}
                  </span>
                );
              })}
            </motion.div>
          </div>

          {/* Right Side: Studio-lit layered 2.5D Product Showcase */}
          <div className="lg:col-span-6">
            <HeroProductShowcase ready={ready} reduced={reduced} />
          </div>
        </div>
      </div>

      {/* Minimal Scroll Cue */}
      <a
        href="#problem-solution"
        aria-label="Scroll to explore"
        className="hidden sm:flex absolute bottom-6 left-1/2 -translate-x-1/2 flex-col items-center gap-1 text-[#71717A] transition-colors hover:text-[#FAFAFA]"
      >
        <span className="text-[10px] font-medium uppercase tracking-[0.28em]">
          Scroll
        </span>
        <ChevronDown className="h-3.5 w-3.5 animate-bounce" />
      </a>
    </section>
  );
}
