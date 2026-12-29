import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Clock, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";

/**
 * Parallax Editorial Philosophy band matching the Punah preview (`05-philosophy.png`).
 * Uses accurate SpotDeal backend rules (`worker/types.ts`).
 */
export function PhilosophySection() {
  const philoRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: philoRef,
    offset: ["start end", "end start"],
  });
  const philoImgY = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const philoWatermarkX = useTransform(scrollYProgress, [0, 1], ["-4%", "8%"]);

  return (
    <section
      id="philosophy"
      ref={philoRef}
      className="relative overflow-hidden sandstone-surface py-24 sm:py-32 px-5 sm:px-10"
    >
      <motion.div
        aria-hidden="true"
        style={{ x: philoWatermarkX }}
        className="pointer-events-none absolute right-0 top-12 font-devanagari text-[26vw] leading-none text-maroon/[0.035] select-none"
      >
        पुनः
      </motion.div>

      <div className="relative mx-auto max-w-[1440px] xl:pr-14">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 -left-5 h-full w-full rounded-t-[280px] border border-brass/65 bg-sandstone/20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-4 -right-4 h-3/4 w-3/4 border border-maroon/20 bg-maroon/10"
              />
              <div className="relative overflow-hidden rounded-t-[280px] border-2 border-sandstone shadow-heritage aspect-[4/3] bg-maroon-deep">
                <motion.img
                  style={{ y: philoImgY, scale: 1.12 }}
                  src="/images/philosophy-handoff.webp"
                  srcSet="/images/philosophy-handoff-sm.webp 800w, /images/philosophy-handoff.webp 1400w"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  width={1152}
                  height={864}
                  alt="Well-loved student essentials ready on a sunlit sandstone veranda"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-maroon-darker/35 via-transparent to-transparent" />
              </div>
              <div className="absolute -bottom-6 right-5 z-10 rounded-xl border border-brass/50 bg-maroon-deep px-5 py-3 text-ivory shadow-heritage">
                <div className="font-devanagari text-lg leading-none text-brass-pale">पुनः</div>
                <div className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.2em] text-ivory/80">
                  Again • Once More
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-brass-dark">
              05 / The Philosophy &amp; Trust •{" "}
              <span className="font-devanagari text-xs">वस्तूनां पुनः उपयोगः</span>
            </div>
            <h2 className="mt-3 font-editorial text-5xl sm:text-6xl font-medium leading-[1.03] tracking-[-0.02em] text-maroon-deep">
              Things Don’t Become Useless.
              <span className="block italic text-maroon-soft">
                They Just Find New Owners.
              </span>
            </h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-charcoal-soft">
              Every May in Varanasi, hundreds of kettles, study lamps, chairs, and cycles leave
              Limbdi, Rajputana, and DG behind — while every August, incoming batches buy the exact
              same things brand new.
            </p>

            <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 border-t border-sandstone pt-8">
              {[
                {
                  icon: RefreshCw,
                  title: "One Unified Feed",
                  text: "1st year to Ph.D scholars together on /browse.",
                },
                {
                  icon: Clock,
                  title: "24h / 48h Hold",
                  text: "24h pending, 48h accepted; max 3 active holds.",
                },
                {
                  icon: ShieldCheck,
                  title: "@itbhu.ac.in Only",
                  text: "Verified Google login keeps campus safe.",
                },
                {
                  icon: Sparkles,
                  title: "Zero Cut",
                  text: "Direct inspection & public campus payment.",
                },
              ].map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="flex items-start gap-3">
                    <Icon className="mt-1 h-4 w-4 text-brass-dark shrink-0" />
                    <div>
                      <h3 className="font-editorial text-2xl font-semibold leading-none text-maroon-deep">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-charcoal-muted">{pillar.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
