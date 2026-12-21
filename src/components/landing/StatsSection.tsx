import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BarChart3 } from "lucide-react";
import { VoxelPanel } from "@/components/ui/VoxelPanel";
import { SnowParticles } from "@/components/ui/SnowParticles";
import { useInView } from "@/hooks/useSectionHooks";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

gsap.registerPlugin(ScrollTrigger);

interface StatItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
  accent: string;
  blocks: number;
}

const DEMO_STATS: StatItem[] = [
  { id: "listings", label: "Listings posted", value: 420, suffix: "+", accent: "#ff8a2b", blocks: 6 },
  { id: "students", label: "Active students", value: 850, suffix: "+", accent: "#ff6f91", blocks: 9 },
  { id: "matched", label: "Requests matched", value: 190, suffix: "+", accent: "#4f9a2b", blocks: 4 },
  { id: "reused", label: "Items given a second life", value: 310, suffix: "+", accent: "#ffd23f", blocks: 5 },
];

function AnimatedCounter({
  target,
  suffix,
  start,
  reduced,
}: {
  target: number;
  suffix: string;
  start: boolean;
  reduced: boolean;
}) {
  const [count, setCount] = useState(reduced ? target : 0);

  useEffect(() => {
    if (reduced) {
      setCount(target);
      return;
    }
    if (!start) return;

    const duration = 1200;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [start, target, reduced]);

  return (
    <span className="tabular-nums">
      {count}
      {suffix}
    </span>
  );
}

export function StatsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { threshold: 0.2 });
  const reduced = usePrefersReducedMotion();
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if (inView && !hasStarted) setHasStarted(true);
  }, [inView, hasStarted]);

  useEffect(() => {
    if (reduced || !headingRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".stats-reveal",
        { autoAlpha: 0, y: 20 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: headingRef.current,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, headingRef);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="stats"
      ref={sectionRef}
      aria-label="Platform demo stats"
      className="relative overflow-hidden bg-[#0b0a12] pt-16 sm:pt-20 pb-14 sm:pb-16 px-4 sm:px-6 lg:px-8 pixel-block-bg"
    >
      <SnowParticles className="opacity-35" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <div ref={headingRef} className="mx-auto max-w-2xl text-center mb-10">
          <div className="stats-reveal mb-3 inline-flex items-center gap-2 rounded-full border border-[#5b4630] bg-[#17141d] px-3.5 py-1 font-pixel text-xs font-semibold uppercase tracking-[0.06em] text-[#ffd23f]">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            By the numbers
          </div>
          <h2
            className="stats-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f7fa]"
            style={{ fontSize: "clamp(1.75rem, 3.8vw, 2.75rem)" }}
          >
            A campus marketplace in{" "}
            <span className="text-gradient">numbers</span>
          </h2>
        </div>

        <VoxelPanel cornerSlot="SpotDeal · The Block Towers" className="p-5 sm:p-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 items-end">
            {DEMO_STATS.map((stat) => (
              <div
                key={stat.id}
                className="inventory-slot flex flex-col items-center justify-end rounded-xl p-4 sm:p-5 text-center"
              >
                {/* Pixel Sign Counter */}
                <p className="font-pixel text-2xl sm:text-3xl font-bold text-[#f5f7fa] mb-3">
                  <AnimatedCounter
                    target={stat.value}
                    suffix={stat.suffix}
                    start={hasStarted}
                    reduced={reduced}
                  />
                </p>

                {/* Growing Voxel Block Tower */}
                <div
                  aria-hidden="true"
                  className="flex flex-col-reverse items-center gap-1 min-h-[112px] justify-start mb-3"
                >
                  {Array.from({ length: stat.blocks }).map((_, idx) => (
                    <span
                      key={idx}
                      style={{
                        backgroundColor: stat.accent,
                        opacity: hasStarted || reduced ? 0.92 : 0.15,
                        transitionDelay: reduced ? "0ms" : `${idx * 65}ms`,
                      }}
                      className="h-2.5 w-10 sm:w-12 rounded-[2px] border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-opacity duration-300"
                    />
                  ))}
                </div>

                <p className="text-xs sm:text-sm text-[#a3b1c2] leading-snug">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-5 text-center font-pixel text-xs uppercase tracking-[0.06em] text-[#b9ad9f]">
            Demo numbers until launch.
          </p>
        </VoxelPanel>
      </div>
    </section>
  );
}
