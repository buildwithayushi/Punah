import { useEffect, useRef, useState } from "react";
import { useInView } from "@/hooks/useSectionHooks";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface StatItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
  sub: string;
}

const DEMO_STATS: StatItem[] = [
  { id: "listings", label: "Listings posted", value: 420, suffix: "+", sub: "Demo number" },
  { id: "students", label: "Active students", value: 850, suffix: "+", sub: "Demo number" },
  { id: "matched", label: "Requests matched", value: 190, suffix: "+", sub: "Demo number" },
  { id: "reused", label: "Given a second life", value: 310, suffix: "+", sub: "Demo number" },
];

function AnimatedCounter({ target, suffix, start, reduced }: { target: number; suffix: string; start: boolean; reduced: boolean }) {
  const [count, setCount] = useState(target);
  useEffect(() => {
    if (reduced || !start) return;
    const duration = 850;
    const startTime = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [start, target, reduced]);
  return <span className="tabular-nums">{count}{suffix}</span>;
}

export function StatsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { threshold: 0.2 });
  const reduced = usePrefersReducedMotion();
  const [hasStarted, setHasStarted] = useState(false);
  useEffect(() => { if ((inView || reduced) && !hasStarted) setHasStarted(true); }, [inView, reduced, hasStarted]);

  return (
    <section id="stats" ref={sectionRef} aria-label="Platform demo stats" className="border-b border-sandstone bg-ivory-pure">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-y divide-x divide-sandstone-light/85 sm:grid-cols-4 sm:divide-y-0">
        {DEMO_STATS.map((stat) => (
          <div key={stat.id} className="px-6 py-9 text-center">
            <div className="font-editorial text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-maroon-deep">
              <AnimatedCounter target={stat.value} suffix={stat.suffix} start={hasStarted} reduced={reduced} />
            </div>
            <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-brass-dark">{stat.label}</div>
            <div className="mt-1 text-[11px] text-charcoal-muted">{stat.sub}</div>
          </div>
        ))}
      </div>
      <div className="border-t border-sandstone-light/60 bg-ivory py-2 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-charcoal-muted">
        Demo numbers until launch
      </div>
    </section>
  );
}
