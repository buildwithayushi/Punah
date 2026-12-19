import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BadgeCheck, Flag, MailCheck, Radio } from "lucide-react";
import { TRUST_STEPS } from "@/data/trustData";

gsap.registerPlugin(ScrollTrigger);

interface TrustStepsProps {
  reduced: boolean;
}

const STEP_ICONS = [MailCheck, Radio, BadgeCheck, Flag];

export function TrustSteps({ reduced }: TrustStepsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      // Connecting line draws downward smoothly as user scrolls through this section
      if (lineRef.current) {
        gsap.fromTo(
          lineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            transformOrigin: "top center",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 75%",
              end: "bottom 65%",
              scrub: 0.7,
            },
          }
        );
      }

      // Each step reveals in sync as the line reaches it
      gsap.utils.toArray<HTMLElement>(".trust-step-item").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, x: 18 },
          {
            opacity: 1,
            x: 0,
            duration: 0.55,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 82%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={containerRef} className="relative pl-10 sm:pl-12">
      {/* Faint background track line */}
      <div
        aria-hidden="true"
        className="absolute left-[19px] sm:left-[23px] top-3 bottom-3 w-[2px] rounded-full bg-white/10"
      />

      {/* Animated gradient line drawn by GSAP ScrollTrigger scrub */}
      <div
        ref={lineRef}
        aria-hidden="true"
        style={{ transformOrigin: "top center" }}
        className={`absolute left-[19px] sm:left-[23px] top-3 bottom-3 w-[2px] rounded-full bg-gradient-to-b from-[#7c3aed] via-[#ff7a18] to-[#22c55e] shadow-[0_0_12px_rgba(124,58,237,0.6)] will-change-transform ${
          reduced ? "scale-y-100" : "scale-y-0"
        }`}
      />

      <ol className="space-y-4">
        {TRUST_STEPS.map((step, idx) => {
          const Icon = STEP_ICONS[idx] ?? MailCheck;
          return (
            <li
              key={step.id}
              className="trust-step-item group relative rounded-2xl border border-white/[0.08] bg-[#12121a]/75 p-4 sm:p-5 backdrop-blur-md transition-all duration-300 hover:border-[#7c3aed]/40 hover:bg-[#161622]/90 will-change-transform"
            >
              {/* Node icon positioned directly on the connecting line */}
              <div
                aria-hidden="true"
                className="absolute -left-10 sm:-left-12 top-5 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/12 bg-[#0a0a0f] text-[#c4b5fd] shadow-[0_0_18px_-6px_rgba(124,58,237,0.6)] transition-colors group-hover:border-[#ff7a18]/50 group-hover:text-[#ff9b54]"
              >
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>

              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a1a1aa]">
                Step 0{idx + 1}
              </p>
              <h3 className="mt-1 font-display text-base sm:text-lg font-bold text-[#f5f5f7]">
                {step.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#a1a1aa]">
                {step.description}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
