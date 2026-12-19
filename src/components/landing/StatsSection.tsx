import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/useSectionHooks";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface StatItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
  accent: string;
}

const DEMO_STATS: StatItem[] = [
  {
    id: "listings",
    label: "Listings posted",
    value: 420,
    suffix: "+",
    accent: "#7c3aed",
  },
  {
    id: "students",
    label: "Active students",
    value: 850,
    suffix: "+",
    accent: "#ff7a18",
  },
  {
    id: "matched",
    label: "Requests matched",
    value: 190,
    suffix: "+",
    accent: "#22c55e",
  },
  {
    id: "reused",
    label: "Items given a second life",
    value: 310,
    suffix: "+",
    accent: "#a78bfa",
  },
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
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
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
  const inView = useInView(sectionRef, { threshold: 0.25 });
  const reduced = usePrefersReducedMotion();
  const [hasStarted, setHasStarted] = useState(false);

  // Trigger count-up once when scrolled into view
  useEffect(() => {
    if (inView && !hasStarted) {
      setHasStarted(true);
    }
  }, [inView, hasStarted]);

  return (
    <section
      id="stats"
      ref={sectionRef}
      aria-label="Platform demo stats"
      className="relative overflow-hidden bg-[#0a0a0f] py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
    >
      {/* Subtle CSS-only glowing dot matrix & gradient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(124, 58, 237, 0.14), transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {DEMO_STATS.map((stat) => (
            <div
              key={stat.id}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#12121a]/78 p-5 sm:p-6 text-center backdrop-blur-xl transition-colors duration-300 hover:border-white/20"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-20 w-24 rounded-full blur-2xl opacity-30 transition-opacity duration-300 group-hover:opacity-55"
                style={{ backgroundColor: stat.accent }}
              />
              <p className="relative font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#f5f5f7]">
                <AnimatedCounter
                  target={stat.value}
                  suffix={stat.suffix}
                  start={hasStarted}
                  reduced={reduced}
                />
              </p>
              <p className="relative mt-2 text-xs sm:text-sm text-[#a1a1aa] leading-snug">
                {stat.label}
              </p>
              <span className="relative mt-2 inline-block rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#71717a]">
                Demo
              </span>
            </div>
          ))}
        </div>

        <p className="mt-5 text-center text-xs text-[#71717a]">
          Demo numbers until launch.
        </p>
      </div>
    </section>
  );
}
