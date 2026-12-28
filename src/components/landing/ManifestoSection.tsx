import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const QUOTE_TOKENS: Array<{ text: string; italic?: boolean; gold?: boolean }> = [
  { text: "We" },
  { text: "believe" },
  { text: "a" },
  { text: "kettle" },
  { text: "should" },
  { text: "outlive" },
  { text: "one" },
  { text: "hostel" },
  { text: "room" },
  { text: "—" },
  { text: "that" },
  { text: "what" },
  { text: "served" },
  { text: "one" },
  { text: "student" },
  { text: "faithfully" },
  { text: "deserves" },
  { text: "to" },
  { text: "be" },
  { text: "handed on,", italic: true, gold: true },
  { text: "not" },
  { text: "forgotten" },
  { text: "in" },
  { text: "a" },
  { text: "store" },
  { text: "room." },
  { text: "In" },
  { text: "Banaras," },
  { text: "nothing" },
  { text: "useful" },
  { text: "truly" },
  { text: "ends" },
  { text: "—" },
  { text: "it" },
  { text: "simply" },
  { text: "crosses" },
  { text: "the" },
  { text: "quad" },
  { text: "and" },
  { text: "begins again.", italic: true, gold: true },
];

function IlluminatedWord({
  token,
  progress,
  range,
}: {
  token: { text: string; italic?: boolean; gold?: boolean };
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.58, 1]);
  const color = useTransform(
    progress,
    range,
    token.gold ? ["#B28A4A", "#E4CD9E"] : ["#B59A92", "#FAF5EC"]
  );

  return (
    <motion.span
      style={{ opacity, color }}
      className={`inline-block mr-[0.22em] ${token.italic ? "italic" : ""}`}
    >
      {token.text}
    </motion.span>
  );
}

/**
 * Exact (03) THE PUNAH PHILOSOPHY · MANIFESTO section from muse.ai preview (Img 7).
 * Uses pure CSS/Framer scroll illumination (zero second WebGL context so HeroScene3D
 * never loses its WebGL context when scrolling!).
 */
export function ManifestoSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.45"],
  });

  const watermarkX = useTransform(scrollYProgress, [0, 1], ["-2%", "6%"]);

  return (
    <section
      id="manifesto"
      ref={ref}
      className="maroon-dot-grid relative overflow-hidden border-y border-brass/25 py-24 sm:py-32 text-ivory"
    >
      {/* Subtle oversized Devanagari watermark on the right (matches Img 7) */}
      <motion.div
        aria-hidden="true"
        style={{ x: watermarkX }}
        className="pointer-events-none absolute right-[-2%] top-6 font-devanagari text-[24vw] leading-none text-ivory/[0.045] select-none"
      >
        पुनः
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10 xl:px-20">
        {/* Top split header matching Img 7 */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-ivory/15 pb-10">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-brass-pale/85">
              (03) The Punah Philosophy · Manifesto
            </div>
            <h2 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-[72px] font-medium leading-[0.98] tracking-[-0.025em] text-ivory">
              Things Don’t Become Useless.
              <span className="block italic text-brass-pale/90">
                They Just Find New Owners.
              </span>
            </h2>
          </div>

          <div className="max-w-xs lg:text-left space-y-3 pb-1">
            <p className="text-sm leading-relaxed text-ivory/75">
              One student’s unused possession is another student’s everyday essential. Pass it
              forward — give things another story.
            </p>
            <div className="font-devanagari text-sm text-brass-pale/85">
              वस्तूनां पुनः उपयोगः
            </div>
          </div>
        </div>

        {/* Giant editorial slow-read scroll-illuminating quote */}
        <div className="mt-14 sm:mt-16 max-w-5xl">
          <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-brass-pale/80 mb-6">
            Read Slowly
          </div>
          <p className="font-editorial text-[34px] sm:text-5xl lg:text-[62px] font-medium leading-[1.15] tracking-[-0.015em]">
            {QUOTE_TOKENS.map((token, i) => {
              const start = i / QUOTE_TOKENS.length;
              const end = start + 1 / QUOTE_TOKENS.length + 0.1;
              return (
                <IlluminatedWord
                  key={`${token.text}-${i}`}
                  token={token}
                  progress={scrollYProgress}
                  range={[start * 0.85, Math.min(1, end * 0.85)]}
                />
              );
            })}
          </p>
        </div>
      </div>
    </section>
  );
}
