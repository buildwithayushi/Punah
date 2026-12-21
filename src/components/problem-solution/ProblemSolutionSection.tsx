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
                  {/* Sky crossfade layer: storm -> sunrise golden hour */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                    style={{
                      background:
                        activeBeat === 0
                          ? "linear-gradient(180deg, #14101f 0%, #2a1426 60%, #3a1626 100%)"
                          : "linear-gradient(180deg, #1d1b33 0%, #5e3142 48%, #ff9e4f 92%, #ffc58a 100%)",
                    }}
                  />

                  {/* Thin, short, semi-transparent CSS rain streaks in Storm beat */}
                  {activeBeat === 0 && !reduced && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                      {Array.from({ length: 36 }).map((_, i) => (
                        <span
                          key={i}
                          style={{
                            left: `${(i * 2.85 + (i % 3) * 1.1) % 98}%`,
                            top: `${(i % 4) * -12}%`,
                            height: `${12 + (i % 3) * 5}px`,
                            animationDuration: `${0.85 + (i % 5) * 0.14}s`,
                            animationDelay: `${(i * 0.13) % 1.2}s`,
                          }}
                          className="animate-rain-fall absolute w-[1px] bg-[#eef4f8]/40 rounded-full"
                        />
                      ))}
                    </div>
                  )}

                  {/* Real multi-layer 2.5D SVG village scene synced to activeBeat */}
                  <svg
                    viewBox="0 0 400 225"
                    className="relative z-10 h-full w-full"
                    preserveAspectRatio="xMidYMax slice"
                  >
                    {/* Far hills layer */}
                    <rect x="0" y="148" width="400" height="77" fill="#231926" />
                    <rect x="12" y="124" width="128" height="32" fill="#322130" />
                    <rect x="248" y="118" width="144" height="38" fill="#322130" />

                    {/* Twinkling stars (storm) or Rising Sun (shift / solution) */}
                    {activeBeat === 0 ? (
                      <g fill="#f4efe6">
                        <rect x="52" y="24" width="3" height="3" className="animate-twinkle" />
                        <rect x="184" y="18" width="4" height="4" className="animate-twinkle" />
                        <rect x="318" y="28" width="3" height="3" className="animate-twinkle" />
                      </g>
                    ) : (
                      <circle
                        cx="206"
                        cy={activeBeat === 1 ? "124" : "68"}
                        r="34"
                        fill="#ffc58a"
                        opacity={activeBeat === 1 ? "0.78" : "0.96"}
                      />
                    )}

                    {/* Midground: 4 campus hostel houses with windows & roof trim */}
                    {[
                      { x: 24, name: "Limbdi", roof: "#8c3b3b" },
                      { x: 108, name: "GSMC", roof: "#9b6a3a" },
                      { x: 238, name: "Rajputana", roof: "#8c3b3b" },
                      { x: 320, name: "P.C. Ray", roof: "#9b6a3a" },
                    ].map((h) => (
                      <g key={h.name}>
                        <rect x={h.x} y="124" width="56" height="52" fill="#6d727d" />
                        <rect x={h.x - 4} y="112" width="64" height="14" fill={h.roof} />
                        <rect x={h.x + 12} y="136" width="12" height="12" fill="#ffd23f" opacity={activeBeat === 0 ? "0.55" : "0.95"} />
                        <rect x={h.x + 32} y="136" width="12" height="12" fill="#ffd23f" opacity={activeBeat === 0 ? "0.4" : "0.95"} />
                        <rect x={h.x + 22} y="156" width="12" height="20" fill="#5a3720" />
                      </g>
                    ))}

                    {/* Ground grass & cobble road */}
                    <rect x="0" y="176" width="400" height="49" fill="#4f9a2b" />
                    <rect x="150" y="176" width="100" height="49" fill="#8a8f98" />
                    <rect x="160" y="182" width="22" height="8" fill="#6d727d" />
                    <rect x="210" y="196" width="28" height="8" fill="#6d727d" />

                    {/* Beat 1: Foreground signpost buried by labeled chat bubbles */}
                    {activeBeat === 0 && (
                      <g>
                        <rect x="195" y="132" width="10" height="48" fill="#5a3720" />
                        <rect x="140" y="106" width="120" height="36" fill="#f4efe6" stroke="#7a4a2b" strokeWidth="3" />
                        <text x="200" y="128" textAnchor="middle" fill="#3a2515" fontSize="9" fontFamily="monospace" fontWeight="bold">
                          Maths · ₹200
                        </text>
                        <g className="animate-sign-sway-a">
                          <rect x="108" y="150" width="84" height="22" rx="3" fill="#4a1f2b" stroke="#ff6f91" strokeWidth="2" />
                          <text x="150" y="164" textAnchor="middle" fill="#f4efe6" fontSize="8" fontFamily="monospace">
                            Still avail??
                          </text>
                        </g>
                        <g className="animate-sign-sway-b">
                          <rect x="202" y="144" width="82" height="22" rx="3" fill="#2d2638" stroke="#9b6a3a" strokeWidth="2" />
                          <text x="243" y="158" textAnchor="middle" fill="#ffd23f" fontSize="8" fontFamily="monospace">
                            Price pls?
                          </text>
                        </g>
                        <rect x="156" y="130" width="88" height="20" rx="3" fill="#4a1f2b" stroke="#d9534f" strokeWidth="2" />
                        <text x="200" y="143" textAnchor="middle" fill="#f4efe6" fontSize="8" fontFamily="monospace" fontWeight="bold">
                          Sold!! sorry
                        </text>
                      </g>
                    )}

                    {/* Beat 2: Campfire, flickering flame, sparks & mining cube burst */}
                    {activeBeat === 1 && (
                      <g>
                        <rect x="184" y="164" width="32" height="8" fill="#5a3720" />
                        <g className="animate-flame-flicker">
                          <rect x="190" y="144" width="20" height="22" fill="#ff8a2b" />
                          <rect x="195" y="150" width="10" height="12" fill="#ffd23f" />
                        </g>
                        <rect x="198" y="134" width="4" height="4" fill="#ffd23f" className="animate-spark-rise" />
                        <rect x="108" y="102" width="14" height="14" fill="#ff9e4f" className="animate-sign-sway-a" />
                        <rect x="276" y="96" width="14" height="14" fill="#ffd23f" className="animate-sign-sway-b" />
                        <rect x="148" y="84" width="12" height="12" fill="#2ecc5f" className="animate-spark-rise" />
                        <rect x="242" y="88" width="12" height="12" fill="#ff7aa2" className="animate-spark-rise" />
                      </g>
                    )}

                    {/* Beat 3: Clean market stalls with props, awnings & live status flags */}
                    {activeBeat === 2 && (
                      <g>
                        {[
                          { x: 38, f: "#2ecc5f", awning: "#c87d52" },
                          { x: 124, f: "#ffd23f", awning: "#8c3b3b" },
                          { x: 210, f: "#2ecc5f", awning: "#c87d52" },
                          { x: 296, f: "#d9534f", awning: "#8c3b3b" },
                        ].map((s) => (
                          <g key={s.x}>
                            <rect x={s.x} y="150" width="60" height="30" fill="#9b6a3a" />
                            <rect x={s.x - 4} y="124" width="68" height="12" fill={s.awning} />
                            <rect x={s.x + 2} y="136" width="6" height="14" fill="#5a3720" />
                            <rect x={s.x + 52} y="136" width="6" height="14" fill="#5a3720" />
                            <rect x={s.x + 20} y="138" width="20" height="14" fill="#eef4f8" />
                            <rect x={s.x + 48} y="108" width="3" height="22" fill="#8a8f98" />
                            <rect x={s.x + 51} y="108" width="14" height="10" fill={s.f} />
                          </g>
                        ))}
                        {/* Golden fireflies */}
                        <rect x="92" y="76" width="4" height="4" fill="#ffd23f" className="animate-twinkle" />
                        <rect x="256" y="64" width="4" height="4" fill="#ff9e4f" className="animate-twinkle" />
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
