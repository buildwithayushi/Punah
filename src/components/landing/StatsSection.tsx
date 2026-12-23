import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { useInView } from "@/hooks/useSectionHooks";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface StatItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
  barPct: number;
}

const DEMO_STATS: StatItem[] = [
  { id: "listings", label: "Listings posted", value: 420, suffix: "+", barPct: 68 },
  { id: "students", label: "Active students", value: 850, suffix: "+", barPct: 92 },
  { id: "matched", label: "Requests matched", value: 190, suffix: "+", barPct: 54 },
  { id: "reused", label: "Items given a second life", value: 310, suffix: "+", barPct: 76 },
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

    const duration = 1100;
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
  const inView = useInView(sectionRef, { threshold: 0.2 });
  const reduced = usePrefersReducedMotion();
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if ((inView || reduced) && !hasStarted) {
      setHasStarted(true);
    }
  }, [inView, reduced, hasStarted]);

  return (
    <section
      id="stats"
      ref={sectionRef}
      aria-label="Platform demo stats"
      className="relative overflow-hidden border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-2xl text-center mb-12"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#121215] px-3.5 py-1 text-xs font-medium text-[#A1A1AA]">
            <BarChart3 className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            By the numbers
          </div>
          <h2
            className="font-display font-bold leading-[1.12] tracking-[-0.03em] text-[#FAFAFA]"
            style={{ fontSize: "clamp(1.85rem, 3.8vw, 2.9rem)" }}
          >
            A campus marketplace in{" "}
            <span className="text-[#10B981]">numbers</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {DEMO_STATS.map((stat, idx) => (
            <motion.div
              key={stat.id}
              initial={reduced ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.4,
                delay: reduced ? 0 : idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 sm:p-6 transition-colors hover:border-white/[0.16]"
            >
              <p className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA]">
                <AnimatedCounter
                  target={stat.value}
                  suffix={stat.suffix}
                  start={hasStarted}
                  reduced={reduced}
                />
              </p>

              <p className="mt-2 text-xs sm:text-sm text-[#A1A1AA] leading-snug">
                {stat.label}
              </p>

              <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <motion.div
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={
                    hasStarted || reduced ? { scaleX: stat.barPct / 100 } : { scaleX: 0 }
                  }
                  transition={{ duration: 0.9, delay: 0.1 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: "left center" }}
                  className="h-full w-full rounded-full bg-[#10B981]"
                />
              </div>
            </motion.div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-[#71717A]">
          Demo numbers until launch.
        </p>
      </div>
    </section>
  );
}
