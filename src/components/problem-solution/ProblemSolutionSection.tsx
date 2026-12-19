import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Filter,
  MessageSquareOff,
  Radio,
  Search,
  Sparkles,
} from "lucide-react";
import {
  type ListingStatus,
  SOLUTION_CHIPS,
  SOLUTION_PRODUCTS,
} from "@/data/problemSolutionData";
import { WhatsAppMock } from "./WhatsAppMock";
import { ProductCardMini } from "./ProductCardMini";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

/**
 * Easy-to-tweak timeline timing markers (out of 10.0 normalized timeline units).
 * With scrub: 1, GSAP smoothly interpolates scroll position onto this timeline:
 *   0.0 -> 3.0  : Scene 1 — Chaotic chat scrolls upward, lines reveal
 *   2.7 -> 3.9  : Calm Moment — Phone blurs slightly, bg crossfades
 *   3.4 -> 4.9  : Beat 1 — Transition headline fades in & HOLDS fully visible (no cards yet!)
 *   4.9 -> 6.8  : Beat 2 — Cards fly strictly inside the lower CARDS ZONE & land straight (0 deg)
 *   6.5 -> 7.6  : Beat 3 — Solution headline + chips replace transition headline in upper TEXT ZONE
 *   7.6 -> 10.0 : Featured card cycles Available -> Reserved -> Sold (dims & slides slightly down)
 */
export const TIMELINE_BEATS = {
  problemEnd: 3.0,
  calmStart: 2.7,
  headlineIn: 3.3,
  cardsEnter: 4.9,
  solutionTextIn: 6.4,
  statusReservedAt: 7.6,
  statusSoldAt: 8.7,
  total: 10.0,
} as const;

const PROBLEM_LINES = [
  "Your listing got buried.",
  "Nobody knows what's sold.",
  "You scroll 300 messages to find one calculator.",
];

const CHIP_ICONS = [Search, Radio, Sparkles];

// Small rotation ONLY during mid-flight; cards always land strictly at 0deg
const FLIGHT_ROTATIONS = [-10, 8, -6, 9, -7, 6];

export function ProblemSolutionSection() {
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const chatListRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const scene1Ref = useRef<HTMLDivElement>(null);
  const scene2TextRef = useRef<HTMLDivElement>(null);
  const solutionHeaderRef = useRef<HTMLDivElement>(null);
  const cardsZoneRef = useRef<HTMLDivElement>(null);
  const chaosBgRef = useRef<HTMLDivElement>(null);
  const cleanBgRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Ref-guarded status so React only re-renders when crossing Reserved / Sold thresholds
  const lastStatusRef = useRef<ListingStatus>("available");
  const [featuredStatus, setFeaturedStatus] =
    useState<ListingStatus>("available");

  useEffect(() => {
    if (reduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const cards = cardRefs.current.filter(
        (el): el is HTMLDivElement => el !== null
      );

      // Compute FLIP start deltas strictly relative to the CARDS ZONE center
      // so cards NEVER fly up into or cross through the upper TEXT ZONE.
      const zoneRect = cardsZoneRef.current?.getBoundingClientRect();
      const zoneCenterX = zoneRect
        ? zoneRect.left + zoneRect.width / 2
        : window.innerWidth * 0.5;
      const zoneOriginY = zoneRect
        ? zoneRect.top + zoneRect.height * 0.58
        : window.innerHeight * 0.72;

      const flipDeltas = cards.map((card, idx) => {
        const rect = card.getBoundingClientRect();
        const cardCenterX = rect.left + rect.width / 2;
        const cardCenterY = rect.top + rect.height / 2;
        return {
          x: zoneCenterX - cardCenterX,
          // Keep vertical travel inside the lower cards zone only (never negative skyward jumps past zone top)
          y: Math.max(zoneOriginY - cardCenterY, 24),
          r: FLIGHT_ROTATIONS[idx % FLIGHT_ROTATIONS.length],
        };
      });

      // Initial GPU states (transform & opacity only)
      gsap.set(scene2TextRef.current, {
        opacity: 0,
        y: 22,
        scale: 0.96,
        force3D: true,
      });
      gsap.set(solutionHeaderRef.current, {
        opacity: 0,
        y: 20,
        force3D: true,
      });
      gsap.set(cleanBgRef.current, { opacity: 0, force3D: true });
      gsap.set(".problem-line", { opacity: 0, y: 26, force3D: true });
      gsap.set(".solution-chip", { opacity: 0, y: 12, force3D: true });

      cards.forEach((card, idx) => {
        const d = flipDeltas[idx];
        gsap.set(card, {
          x: d.x,
          y: d.y + 42,
          scale: 0.5,
          rotation: d.r,
          opacity: 0,
          force3D: true,
        });
      });

      // Single master pinned timeline with scrub: 1 for buttery inertia smoothing
      const scrollDistance = isMobile ? "+=260%" : "+=360%";
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut", force3D: true },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: scrollDistance,
          pin: true,
          pinSpacing: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * TIMELINE_BEATS.total;
            const nextStatus: ListingStatus =
              t >= TIMELINE_BEATS.statusSoldAt
                ? "sold"
                : t >= TIMELINE_BEATS.statusReservedAt
                ? "reserved"
                : "available";

            if (nextStatus !== lastStatusRef.current) {
              lastStatusRef.current = nextStatus;
              setFeaturedStatus(nextStatus);
            }
          },
        },
      });

      // --- SCENE 1: THE PROBLEM (0.0 -> 3.0) ---
      if (chatListRef.current) {
        tl.to(
          chatListRef.current,
          {
            yPercent: isMobile ? -40 : -46,
            duration: 2.9,
            ease: "power1.inOut",
          },
          0
        );
      }

      tl.to(
        ".problem-line",
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.5,
          ease: "power2.out",
        },
        0.2
      );

      // --- CALM MOMENT & TWO-LAYER BG CROSSFADE (2.7 -> 4.3) ---
      if (phoneRef.current) {
        tl.to(
          phoneRef.current,
          {
            scale: 0.9,
            filter: "blur(5px)",
            opacity: 0.25,
            duration: 0.95,
            ease: "power2.inOut",
          },
          TIMELINE_BEATS.calmStart
        );
      }

      tl.to(
        chaosBgRef.current,
        { opacity: 0, duration: 1.6, ease: "power2.inOut" },
        TIMELINE_BEATS.calmStart
      );
      tl.to(
        cleanBgRef.current,
        { opacity: 1, duration: 1.6, ease: "power2.inOut" },
        "<"
      );

      tl.to(
        scene1Ref.current,
        {
          opacity: 0,
          y: -28,
          scale: 0.95,
          duration: 0.85,
          ease: "power2.inOut",
        },
        TIMELINE_BEATS.calmStart + 0.25
      );

      // --- BEAT 1: TRANSITION HEADLINE IN & HOLD FULLY VISIBLE (3.3 -> 4.9) ---
      // Stays 100% readable in the upper TEXT ZONE before any card starts moving
      tl.to(
        scene2TextRef.current,
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.75,
          ease: "expo.out",
        },
        TIMELINE_BEATS.headlineIn
      );

      // --- BEAT 2: CARDS FLY IN & LAND STRAIGHT INSIDE CARDS ZONE (4.9 -> 6.5) ---
      // Cards enter at full opacity quickly (never ghostly over text) and land at rotation: 0
      tl.to(
        cards,
        {
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          rotation: 0,
          duration: 1.25,
          stagger: { each: 0.08, from: "center" },
          ease: "expo.inOut",
        },
        TIMELINE_BEATS.cardsEnter
      );

      // --- BEAT 3: SWAP UPPER TEXT ZONE HEADLINE TO SOLUTION + CHIPS (6.4 -> 7.6) ---
      tl.to(
        scene2TextRef.current,
        {
          opacity: 0,
          y: -20,
          scale: 0.97,
          duration: 0.65,
          ease: "power2.inOut",
        },
        TIMELINE_BEATS.solutionTextIn - 0.35
      );

      tl.to(
        solutionHeaderRef.current,
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: "power2.out",
        },
        TIMELINE_BEATS.solutionTextIn
      );

      tl.to(
        ".solution-chip",
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.08,
          ease: "power2.out",
        },
        TIMELINE_BEATS.solutionTextIn + 0.3
      );

      // Featured card dims & gently nudges down inside its own slot when Sold
      tl.to(
        ".featured-cycle-card",
        {
          opacity: 0.42,
          y: 12,
          scale: 0.95,
          duration: 0.75,
          ease: "power2.inOut",
        },
        TIMELINE_BEATS.statusSoldAt
      );

      // Trailing hold so user can inspect the settled grid cleanly
      tl.to({}, { duration: 0.55 }, TIMELINE_BEATS.total - 0.55);
    }, sectionRef);

    return () => ctx.revert();
  }, [isMobile, reduced]);

  // --- REDUCED MOTION: clean static stacked blocks ---
  if (reduced) {
    return (
      <section
        id="problem-solution"
        className="relative bg-[#0a0a0f] py-20 px-5 sm:px-8 space-y-24"
      >
        <div className="mx-auto max-w-6xl grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5">
            <WhatsAppMock />
          </div>
          <div className="lg:col-span-7 space-y-4">
            {PROBLEM_LINES.map((line) => (
              <h2
                key={line}
                className="font-display text-3xl sm:text-5xl font-bold text-[#f5f5f7]"
              >
                {line}
              </h2>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-display text-4xl sm:text-6xl font-bold text-gradient">
            What if every listing had a home?
          </h2>
        </div>

        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#f5f5f7] text-center">
            One organized feed. Live availability. Zero buried messages.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTION_PRODUCTS.map((product) => (
              <ProductCardMini key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="problem-solution"
      ref={sectionRef}
      className="relative h-[100svh] w-full overflow-hidden bg-[#0a0a0f]"
    >
      {/* Background Layer A: Red-tinted chaos */}
      <div
        ref={chaosBgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
        style={{
          background:
            "radial-gradient(ellipse 65% 58% at 28% 50%, rgba(255, 77, 77, 0.2), transparent 68%), radial-gradient(ellipse 50% 45% at 80% 70%, rgba(127, 29, 29, 0.24), transparent 70%), #0a0a0f",
        }}
      />

      {/* Background Layer B: Clean violet-orange calm glow */}
      <div
        ref={cleanBgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
        style={{
          background:
            "radial-gradient(ellipse 68% 60% at 68% 35%, rgba(124, 58, 237, 0.26), transparent 68%), radial-gradient(ellipse 52% 48% at 26% 74%, rgba(255, 122, 24, 0.2), transparent 68%), #0a0a0f",
        }}
      />

      {/* Top seam blend from Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-gradient-to-b from-[#0a0a0f] to-transparent"
      />

      {/* --- SCENE 1: THE PROBLEM --- */}
      <div
        ref={scene1Ref}
        className="absolute inset-0 z-10 flex items-center justify-center px-5 sm:px-8 pt-12 will-change-transform"
      >
        <div className="mx-auto grid w-full max-w-6xl gap-6 lg:gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5">
            <WhatsAppMock ref={phoneRef} listRef={chatListRef} />
          </div>

          <div className="lg:col-span-7 text-center lg:text-left">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#FF4D4D]/35 bg-[#FF4D4D]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#FF8B8B]">
              <MessageSquareOff className="h-3.5 w-3.5" />
              The Problem
            </div>

            <div className="space-y-3 sm:space-y-4">
              {PROBLEM_LINES.map((line, i) => (
                <h2
                  key={line}
                  className={`problem-line font-display font-bold tracking-tight pb-1 will-change-transform ${
                    i === 2
                      ? "text-[#FF8B8B] leading-[1.2]"
                      : "text-[#F5F5F7] leading-[1.18]"
                  }`}
                  style={{
                    fontSize:
                      i === 2
                        ? "clamp(1.45rem, 3.2vw, 2.75rem)"
                        : "clamp(1.75rem, 4.1vw, 3.35rem)",
                  }}
                >
                  {line}
                </h2>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* --- SCENE 2 & 3 SEPARATED FIXED ZONES (zero overlap possible) --- */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-4 sm:px-8 pt-16 sm:pt-20 pb-5 sm:pb-8">
        {/* UPPER TEXT ZONE (top ~36%, always z-30 above cards) */}
        <div className="relative z-30 flex min-h-[34%] sm:min-h-[36%] w-full items-center justify-center text-center">
          {/* Subtle dark radial readability scrim behind headlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -inset-y-6 mx-auto max-w-4xl rounded-full"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(10,10,15,0.78) 0%, rgba(10,10,15,0) 72%)",
            }}
          />

          {/* Scene 2 Transition Headline */}
          <div
            ref={scene2TextRef}
            className="relative z-10 mx-auto max-w-4xl will-change-transform"
          >
            <p className="mb-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.26em] text-[#C4B5FD]">
              There&apos;s a better way
            </p>
            <h2
              className="font-display font-bold leading-[1.18] tracking-tight text-[#F5F5F7] pb-1.5"
              style={{
                fontSize: "clamp(1.9rem, 4.8vw, 3.75rem)",
                textShadow: "0 8px 32px rgba(10,10,15,0.85)",
              }}
            >
              What if every listing had a{" "}
              <span className="text-gradient">home?</span>
            </h2>
          </div>

          {/* Scene 3 Solution Headline + Feature Chips (swaps cleanly into same upper zone) */}
          <div
            ref={solutionHeaderRef}
            className="absolute inset-x-0 z-10 mx-auto max-w-3xl will-change-transform"
          >
            <h2
              className="font-display font-bold leading-[1.22] tracking-tight text-[#F5F5F7] pb-2"
              style={{
                fontSize: "clamp(1.45rem, 3.4vw, 2.65rem)",
                textShadow: "0 8px 28px rgba(10,10,15,0.85)",
              }}
            >
              <span className="inline-block pb-1">
                One organized feed.{" "}
                <span className="text-gradient">Live availability.</span>
              </span>
              <br className="hidden sm:inline" />{" "}
              <span className="inline-block pb-1">Zero buried messages.</span>
            </h2>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {SOLUTION_CHIPS.map((chip, idx) => {
                const Icon = CHIP_ICONS[idx] ?? Filter;
                return (
                  <span
                    key={chip}
                    className="solution-chip inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#12121A]/85 px-3 py-1 text-[11px] sm:text-xs font-medium text-[#E4E4E7] backdrop-blur-md will-change-transform"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#FF7A18]" />
                    {chip}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* LOWER CARDS ZONE (bottom ~60%, strictly below upper text zone, z-20) */}
        <div
          ref={cardsZoneRef}
          className="relative z-20 mx-auto flex h-[58%] sm:h-[58%] w-full max-w-6xl items-center justify-center pointer-events-auto"
        >
          <div className="grid w-full grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {SOLUTION_PRODUCTS.map((product, idx) => {
              const isFeatured = product.isFeaturedCycle;
              return (
                <div
                  key={product.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className={`solution-card will-change-transform ${
                    isFeatured ? "featured-cycle-card" : ""
                  }`}
                >
                  <ProductCardMini
                    product={product}
                    status={isFeatured ? featuredStatus : product.initialStatus}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
