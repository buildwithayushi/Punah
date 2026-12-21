import { useEffect, useRef, useState } from "react";
import { View } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Filter, MessageSquareOff, Radio, Search, Sparkles } from "lucide-react";
import { SOLUTION_CHIPS } from "@/data/problemSolutionData";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { SegmentedProgressBar } from "@/components/ui/SegmentedProgressBar";
import { SnowParticles } from "@/components/ui/SnowParticles";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { ProblemSolutionSceneContent } from "./ProblemSolutionDiorama";

gsap.registerPlugin(ScrollTrigger);

const PROBLEM_LINES = [
  "Your listing got buried.",
  "Nobody knows what's sold.",
  "You scroll 300 messages to find one calculator.",
];

const CHIP_ICONS = [Search, Radio, Sparkles];

const BEATS = [
  { id: "problem", label: "Problem", threshold: 0 },
  { id: "shift", label: "Shift", threshold: 0.34 },
  { id: "solution", label: "Solution", threshold: 0.65 },
];

export function ProblemSolutionSection() {
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const stormBgRef = useRef<HTMLDivElement>(null);
  const goldenBgRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);

  const [inView, setInView] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  // Mount R3F diorama ONLY when near viewport, unmount when far off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "220px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One GSAP ScrollTrigger scrub timeline driving the three beats & sky crossfade
  useEffect(() => {
    if (reduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: isMobile ? "+=190%" : "+=280%",
        pin: true,
        pinSpacing: true,
        scrub: 0.85,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          setScrollPct(self.progress);
        },
      });

      if (stormBgRef.current && goldenBgRef.current) {
        gsap.set(goldenBgRef.current, { opacity: 0 });
        gsap.to(stormBgRef.current, {
          opacity: 0,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: isMobile ? "+=110%" : "+=160%",
            scrub: 0.8,
          },
        });
        gsap.to(goldenBgRef.current, {
          opacity: 1,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: isMobile ? "+=110%" : "+=160%",
            scrub: 0.8,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [isMobile, reduced]);

  const activeBeat = scrollPct >= 0.62 ? 2 : scrollPct >= 0.32 ? 1 : 0;

  if (reduced) {
    return (
      <section
        id="problem-solution"
        className="relative bg-[#0b1b2e] py-20 px-4 sm:px-8 space-y-8"
      >
        <div className="mx-auto max-w-5xl space-y-6">
          <VoxelPanel cornerSlot="Problem · Storm">
            <div className="space-y-2">
              {PROBLEM_LINES.map((l) => (
                <h2 key={l} className="font-display text-2xl sm:text-4xl font-bold text-[#f5f7fa]">
                  {l}
                </h2>
              ))}
            </div>
          </VoxelPanel>
          <VoxelPanel cornerSlot="Shift · Golden Hour">
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-gradient">
              What if every listing had a home?
            </h2>
          </VoxelPanel>
          <VoxelPanel cornerSlot="Solution · Marketplace Square">
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#f5f7fa]">
              One organized feed. Live availability. Zero buried messages.
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {SOLUTION_CHIPS.map((c) => (
                <span key={c} className="rounded-full border border-white/15 bg-[#0b1b2e] px-3 py-1 text-xs text-[#f5f7fa]">
                  {c}
                </span>
              ))}
            </div>
          </VoxelPanel>
        </div>
      </section>
    );
  }

  return (
    <section
      id="problem-solution"
      ref={sectionRef}
      className="relative flex h-[100svh] w-full items-center justify-center overflow-hidden bg-[#0b0a12] px-4 sm:px-6 lg:px-8"
    >
      {/* Background Layer A: Cold stormy plum-maroon dusk */}
      <div
        ref={stormBgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 pixel-block-bg"
        style={{
          background:
            "radial-gradient(ellipse 65% 58% at 65% 48%, rgba(58,22,38,0.65), transparent 68%), linear-gradient(180deg, #14101f 0%, #2a1426 65%, #0b0a12 100%)",
        }}
      />

      {/* Background Layer B: Warm golden-hour sunset */}
      <div
        ref={goldenBgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 pixel-block-bg"
        style={{
          background:
            "radial-gradient(ellipse 68% 60% at 72% 45%, rgba(255,158,79,0.28), transparent 68%), radial-gradient(ellipse 52% 48% at 28% 72%, rgba(255,122,162,0.22), transparent 68%), linear-gradient(180deg, #1d1b33 0%, #170f1e 65%, #0b0a12 100%)",
        }}
      />

      {/* Lightweight snow / firefly dust overlay */}
      <SnowParticles className="opacity-45" />

      {/* Framed Cinematic Viewport Panel */}
      <div className="relative z-10 w-full max-w-6xl">
        <VoxelPanel
          cornerSlot={`SpotDeal · ${BEATS[activeBeat].label}`}
          className="p-4 sm:p-6 overflow-hidden"
        >
          <div className="grid gap-5 lg:grid-cols-12 items-center min-h-[380px] sm:min-h-[440px]">
            {/* Left Copy Column (always readable, visible by default) */}
            <div className="lg:col-span-4 space-y-4">
              {activeBeat === 0 && (
                <div>
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#ef4444]/40 bg-[#ef4444]/15 px-3 py-1 font-pixel text-[10px] uppercase tracking-wider text-[#fca5a5]">
                    <MessageSquareOff className="h-3.5 w-3.5" />
                    The Problem
                  </div>
                  <div className="space-y-2.5">
                    {PROBLEM_LINES.map((line, i) => (
                      <h2
                        key={line}
                        className={`font-display font-bold leading-[1.18] tracking-tight ${
                          i === 2
                            ? "text-xl sm:text-2xl text-[#fca5a5]"
                            : "text-2xl sm:text-3xl text-[#f5f7fa]"
                        }`}
                      >
                        {line}
                      </h2>
                    ))}
                  </div>
                </div>
              )}

              {activeBeat === 1 && (
                <div>
                  <p className="mb-2 font-pixel text-[10px] uppercase tracking-wider text-[#ffbf3f]">
                    There&apos;s a better way
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold leading-[1.16] text-[#f5f7fa]">
                    What if every listing had a{" "}
                    <span className="text-gradient">home?</span>
                  </h2>
                </div>
              )}

              {activeBeat === 2 && (
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold leading-[1.2] text-[#f5f7fa]">
                    One organized feed.{" "}
                    <span className="text-gradient">Live availability.</span>{" "}
                    Zero buried messages.
                  </h2>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {SOLUTION_CHIPS.map((chip, idx) => {
                      const Icon = CHIP_ICONS[idx] ?? Filter;
                      return (
                        <span
                          key={chip}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0b1b2e]/90 px-3 py-1 text-xs font-medium text-[#f5f7fa]"
                        >
                          <Icon className="h-3.5 w-3.5 text-[#ff9e4f]" />
                          {chip}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right 65%: Shared-Canvas R3F Voxel View with instant poster behind */}
            <div
              className={`lg:col-span-8 relative aspect-[16/9] min-h-[260px] max-h-[460px] w-full overflow-hidden rounded-xl border border-[#5b4630] transition-colors duration-500 ${
                activeBeat === 0 ? "poster-storm" : "poster-golden"
              }`}
            >
              {!isMobile && inView && (
                <View className="absolute inset-0 h-full w-full">
                  <ProblemSolutionSceneContent progressRef={progressRef} />
                </View>
              )}
              {isMobile && (
                <div className="relative h-full w-full overflow-hidden">
                  {/* Real layered 2.5D SVG village scene synced to activeBeat */}
                  <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMax slice">
                    {/* Distant hills */}
                    <rect x="0" y="150" width="400" height="75" fill="#2a1d28" />
                    <rect x="20" y="128" width="120" height="35" fill="#3a2630" />
                    <rect x="250" y="122" width="140" height="40" fill="#3a2630" />
                    {/* Sun rising during Shift / Solution */}
                    {activeBeat >= 1 && (
                      <circle
                        cx="210"
                        cy={activeBeat === 1 ? "128" : "76"}
                        r="32"
                        fill="#ffc58a"
                        opacity={activeBeat === 1 ? "0.7" : "0.95"}
                      />
                    )}
                    {/* Ground grass & cobbles */}
                    <rect x="0" y="176" width="400" height="49" fill="#4f9a2b" />
                    <rect x="155" y="176" width="90" height="49" fill="#8a8f98" />
                    {/* Four hostel silhouettes */}
                    {[35, 115, 240, 320].map((hx, idx) => (
                      <g key={hx}>
                        <rect x={hx} y="128" width="52" height="48" fill="#6a6e78" />
                        <rect x={hx - 4} y="116" width="60" height="14" fill={idx % 2 === 0 ? "#7a3842" : "#9b6a3a"} />
                        <rect x={hx + 18} y="140" width="16" height="12" fill="#ffd23f" />
                      </g>
                    ))}
                    {/* Beat 1: Signpost + piling chat bubbles */}
                    {activeBeat === 0 && (
                      <g>
                        <rect x="195" y="138" width="10" height="44" fill="#5a3720" />
                        <rect x="152" y="118" width="96" height="34" fill="#f4efe6" stroke="#7a4a2b" strokeWidth="3" />
                        <rect x="140" y="156" width="58" height="20" fill="#4a1f2b" stroke="#ff6f91" strokeWidth="2" />
                        <rect x="202" y="152" width="62" height="22" fill="#2d2638" stroke="#9b6a3a" strokeWidth="2" />
                        <rect x="168" y="138" width="64" height="20" fill="#4a1f2b" stroke="#ff6f91" strokeWidth="2" />
                      </g>
                    )}
                    {/* Beat 2: Campfire + bursting cubes */}
                    {activeBeat === 1 && (
                      <g>
                        <rect x="190" y="160" width="20" height="20" fill="#ff8a2b" />
                        <rect x="195" y="164" width="10" height="12" fill="#ffd23f" />
                        <rect x="115" y="110" width="12" height="12" fill="#ff9e4f" />
                        <rect x="265" y="102" width="12" height="12" fill="#ffd23f" />
                        <rect x="150" y="88" width="10" height="10" fill="#2ecc5f" />
                        <rect x="238" y="92" width="10" height="10" fill="#ff7aa2" />
                      </g>
                    )}
                    {/* Beat 3: Stalls + status flags */}
                    {activeBeat === 2 && (
                      <g>
                        {[
                          { x: 48, f: "#2ecc5f" },
                          { x: 132, f: "#ffd23f" },
                          { x: 216, f: "#2ecc5f" },
                          { x: 300, f: "#d9534f" },
                        ].map((s) => (
                          <g key={s.x}>
                            <rect x={s.x} y="152" width="54" height="28" fill="#9b6a3a" />
                            <rect x={s.x - 4} y="128" width="62" height="10" fill="#a85258" />
                            <rect x={s.x + 18} y="138" width="18" height="14" fill="#eef4f8" />
                            <rect x={s.x + 42} y="116" width="14" height="10" fill={s.f} />
                          </g>
                        ))}
                      </g>
                    )}
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Segmented Orange-to-Pink Progress Bar + 3 Labeled Dots */}
          <div className="mt-4 pt-3 border-t border-[#5b4630]/55 space-y-2">
            <SegmentedProgressBar progress={scrollPct} segments={12} />
            <div className="flex items-center justify-between text-xs font-pixel uppercase tracking-[0.06em]">
              {BEATS.map((beat, idx) => (
                <span
                  key={beat.id}
                  className={
                    idx === activeBeat ? "text-[#ffd23f]" : "text-[#b9ad9f]/70"
                  }
                >
                  ● {beat.label}
                </span>
              ))}
            </div>
          </div>
        </VoxelPanel>
      </div>
    </section>
  );
}
