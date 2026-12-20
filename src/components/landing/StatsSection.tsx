import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BarChart3 } from "lucide-react";
import { useInView } from "@/hooks/useSectionHooks";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { getPublicStats, type PublicStats } from "@/services/listingActionsService";

gsap.registerPlugin(ScrollTrigger);

interface StatItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
  accent: string;
}

/**
 * Below this many active students the section stays hidden, so early users see
 * real content instead of "0+" counters.
 */
const MIN_STUDENTS_TO_SHOW = 20;

function buildStatItems(stats: PublicStats): StatItem[] {
  return [
    {
      id: "listings",
      label: "Active listings",
      value: stats.activeListings,
      suffix: "+",
      accent: "#7c3aed",
    },
    {
      id: "students",
      label: "Active students",
      value: stats.students,
      suffix: "+",
      accent: "#ff7a18",
    },
    {
      id: "matched",
      label: "Requests matched",
      value: stats.matchedRequests,
      suffix: "+",
      accent: "#22c55e",
    },
    {
      id: "sold",
      label: "Items given a second life",
      value: stats.itemsSold,
      suffix: "+",
      accent: "#a78bfa",
    },
  ];
}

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
  const headingRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { threshold: 0.25 });
  const reduced = usePrefersReducedMotion();
  const [hasStarted, setHasStarted] = useState(false);
  const [stats, setStats] = useState<PublicStats | null>(null);

  // Real numbers come from the get_public_stats() RPC (counts only, safe for anon).
  useEffect(() => {
    let active = true;
    getPublicStats()
      .then((next) => {
        if (active) setStats(next);
      })
      .catch(() => {
        /* Leave the section hidden if the counts cannot be loaded. */
      });
    return () => {
      active = false;
    };
  }, []);

  // Trigger count-up once when scrolled into view
  useEffect(() => {
    if (inView && !hasStarted) {
      setHasStarted(true);
    }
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

  // Hidden until the numbers are worth showing (see MIN_STUDENTS_TO_SHOW).
  if (!stats || stats.students < MIN_STUDENTS_TO_SHOW) return null;

  const items = buildStatItems(stats);

  return (
    <section
      id="stats"
      ref={sectionRef}
      aria-label="SpotDeal by the numbers"
      className="relative overflow-hidden bg-[#0a0a0f] pt-16 sm:pt-20 pb-14 sm:pb-16 px-4 sm:px-6 lg:px-8"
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
        <div ref={headingRef} className="mx-auto max-w-2xl text-center mb-10">
          <div className="stats-reveal mb-3 inline-flex items-center gap-2 rounded-full border border-[#7c3aed]/35 bg-[#7c3aed]/12 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#c4b5fd]">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            By the numbers
          </div>
          <h2
            className="stats-reveal font-display font-bold leading-[1.18] tracking-tight text-[#f5f5f7]"
            style={{ fontSize: "clamp(1.75rem, 3.8vw, 2.75rem)" }}
          >
            A campus marketplace in{" "}
            <span className="text-gradient">numbers</span>
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {items.map((stat) => (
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
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
