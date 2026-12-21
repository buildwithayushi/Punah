import { lazy, Suspense, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Filter, MessageSquareOff, Radio, Search, Sparkles } from "lucide-react";
import { SOLUTION_CHIPS } from "@/data/problemSolutionData";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { SegmentedProgressBar } from "@/components/ui/SegmentedProgressBar";
import { SnowParticles } from "@/components/ui/SnowParticles";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

const ProblemSolutionDiorama = lazy(() => import("./ProblemSolutionDiorama"));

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
      className="relative flex h-[100svh] w-full items-center justify-center overflow-hidden bg-[#0b1b2e] px-4 sm:px-6 lg:px-8"
    >
      {/* Background Layer A: Cold stormy dusk */}
      <div
        ref={stormBgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 pixel-block-bg"
        style={{
          background:
            "radial-gradient(ellipse 65% 58% at 65% 48%, rgba(220,38,38,0.22), transparent 68%), #07121e",
        }}
      />

      {/* Background Layer B: Warm golden-hour sunset */}
      <div
        ref={goldenBgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 pixel-block-bg"
        style={{
          background:
            "radial-gradient(ellipse 68% 60% at 72% 45%, rgba(255,158,79,0.28), transparent 68%), radial-gradient(ellipse 52% 48% at 28% 72%, rgba(255,122,162,0.2), transparent 68%), #0b1b2e",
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
          <div className="grid gap-6 lg:grid-cols-12 items-center min-h-[380px] sm:min-h-[440px]">
            {/* Left Copy Column (always readable, visible by default) */}
            <div className="lg:col-span-5 space-y-4">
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

            {/* Right 60%: Lazy-loaded R3F Voxel Diorama (desktop) or 2.5D poster fallback (mobile) */}
            <div className="lg:col-span-7 relative h-[240px] sm:h-[340px] lg:h-[400px] overflow-hidden rounded-2xl border border-white/10 bg-[#07121e]/80">
              {!isMobile && inView ? (
                <Suspense
                  fallback={
                    <div className="flex h-full w-full items-center justify-center font-pixel text-xs text-[#a3b1c2]">
                      Loading diorama...
                    </div>
                  }
                >
                  <ProblemSolutionDiorama progressRef={progressRef} />
                </Suspense>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center pixel-block-bg">
                  <div className="grid grid-cols-3 gap-2">
                    {["#22c55e", "#f59e0b", "#ff7a18", "#38bdf8", "#ec4899", "#22c55e"].map(
                      (c, i) => (
                        <span
                          key={i}
                          className="h-10 w-10 rounded-md border-2 border-white/20"
                          style={{ backgroundColor: `${c}55` }}
                        />
                      )
                    )}
                  </div>
                  <p className="font-pixel text-[11px] text-[#fde68a]">
                    {BEATS[activeBeat].label}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Segmented Orange-to-Pink Progress Bar + 3 Labeled Dots */}
          <div className="mt-5 pt-4 border-t border-white/[0.08] space-y-2.5">
            <SegmentedProgressBar progress={scrollPct} segments={12} />
            <div className="flex items-center justify-between text-[11px] font-pixel uppercase tracking-wider">
              {BEATS.map((beat, idx) => (
                <span
                  key={beat.id}
                  className={
                    idx === activeBeat ? "text-[#ffbf3f]" : "text-[#64748b]"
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
