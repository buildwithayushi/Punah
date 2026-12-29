import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, MapPin } from "lucide-react";

interface StoryChapter {
  time: string;
  spot: string;
  sanskrit: string;
  title: string;
  caption: string;
  image: string;
  category: string;
  ctaLabel: string;
}

const CHAPTERS: StoryChapter[] = [
  {
    time: "08:15 AM",
    spot: "Limbdi Corner (LC)",
    sanskrit: "प्रातःकालः",
    title: "Before the 8:30 Lecture Bell.",
    caption:
      "Pick up a pre-loved kettle right outside LC steps over cutting chai — zero Lanka trip, zero shipping wait.",
    image: "/images/prod-kettle",
    category: "Hostel Gear",
    ctaLabel: "Browse Hostel Gear",
  },
  {
    time: "01:15 PM",
    spot: "LTC & ABLT Foyer",
    sanskrit: "मध्याह्नः",
    title: "Semester Books, Zero Scroll.",
    caption:
      "Core Thermodynamics, Calculus, and Mechanics bundles handed across between tutorials — no buried WhatsApp links.",
    image: "/images/prod-books",
    category: "Books",
    ctaLabel: "Browse Books",
  },
  {
    time: "05:40 PM",
    spot: "Gymkhana & VT Lawns",
    sanskrit: "सायंवेला",
    title: "Golden-Hour Test Rides.",
    caption:
      "Try out a geared commuter cycle around Gymkhana track or strum an acoustic guitar near VT Lawns before paying.",
    image: "/images/prod-cycle",
    category: "Cycles",
    ctaLabel: "Browse Cycles",
  },
  {
    time: "11:30 PM",
    spot: "DG • Morvi • Aryabhatta",
    sanskrit: "निशीथः",
    title: "24h / 48h Hold for Midnight Finds.",
    caption:
      "Pending reservations hold for 24 hours; once the seller accepts, it extends to 48 hours. Max 3 active holds per buyer.",
    image: "/images/prod-induction",
    category: "Electronics",
    ctaLabel: "Browse Electronics",
  },
];

export function ScrollShowcase3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(CHAPTERS.length - 1, Math.floor(v * CHAPTERS.length));
    setActiveIndex(idx);
  });

  const ringRotate = useTransform(scrollYProgress, [0, 1], [0, 180]);
  const cardRotateY = useTransform(scrollYProgress, [0, 0.5, 1], [-8, 0, 8]);
  const archPathLength = useTransform(scrollYProgress, [0, 0.9], [0.25, 1]);

  const active = CHAPTERS[activeIndex];

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      className="relative overflow-hidden bg-maroon-darker text-ivory"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 60% 55% at 22% 45%, rgba(178,138,74,0.18) 0%, transparent 60%), radial-gradient(ellipse 50% 45% at 82% 75%, rgba(70,107,104,0.16) 0%, transparent 55%)",
      }}
    >
      <div
        aria-hidden="true"
        className="heritage-grid pointer-events-none absolute inset-0 opacity-35"
      />
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:px-8 xl:pr-20 lg:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky 3D Showcase Frame */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 lg:self-start">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brass-pale">
              How It Works • A Day Inside IIT (BHU)
            </div>
            <h2 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium leading-[1.06]">
              From Morning Chai to{" "}
              <span className="italic text-brass-pale">Midnight Maggi.</span>
            </h2>

            <div className="perspective-1000 relative mt-8">
              <svg
                aria-hidden="true"
                viewBox="0 0 480 420"
                className="pointer-events-none absolute -inset-4 h-[calc(100%+32px)] w-[calc(100%+32px)] opacity-55"
                fill="none"
              >
                <motion.path
                  d="M28 400 V190 C28 90 120 26 240 16 C360 26 452 90 452 190 V400"
                  stroke="#CFA869"
                  strokeWidth="1.25"
                  style={{ pathLength: archPathLength }}
                />
              </svg>

              <motion.div
                style={{ rotate: ringRotate }}
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full border border-dashed border-brass/50 hidden sm:flex items-center justify-center"
              >
                <span className="font-mono text-[8px] uppercase tracking-[0.22em] text-brass-pale">
                  BENCO 1919
                </span>
              </motion.div>

              <motion.div
                style={{ rotateY: cardRotateY, transformStyle: "preserve-3d" }}
                className="relative aspect-[4/3] overflow-hidden rounded-t-[200px] rounded-b-2xl border border-brass/40 bg-maroon-deep shadow-heritage"
              >
                {CHAPTERS.map((ch, i) => (
                  <motion.img
                    key={ch.spot}
                    src={`${ch.image}.webp`}
                    srcSet={`${ch.image}-sm.webp 800w, ${ch.image}.webp 1400w`}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    width={1152}
                    height={864}
                    alt={ch.title}
                    loading="lazy"
                    decoding="async"
                    initial={false}
                    animate={{
                      opacity: i === activeIndex ? 1 : 0,
                      scale: i === activeIndex ? 1 : 1.07,
                    }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-maroon-darker/95 via-maroon-darker/40 to-transparent" />
                <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.18em] text-brass-pale">
                      <Clock className="h-3 w-3" />
                      <span>{active.time}</span>
                      <span>•</span>
                      <span className="font-devanagari text-xs">{active.sanskrit}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 font-editorial text-2xl font-semibold text-ivory">
                      <MapPin className="h-4 w-4 text-brass-light shrink-0" />
                      <span>{active.spot}</span>
                    </div>
                  </div>
                  <Link
                    to={`/browse?cat=${encodeURIComponent(active.category)}`}
                    className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brass px-4 py-2 text-xs font-semibold text-maroon-deep hover:bg-brass-light transition-colors"
                  >
                    <span>{active.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.div>

              <div className="mt-4 flex items-center gap-2">
                {CHAPTERS.map((c, idx) => (
                  <button
                    key={c.spot}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? "w-10 bg-brass-light"
                        : "w-2.5 bg-ivory/25 hover:bg-ivory/45"
                    }`}
                    aria-label={`View ${c.spot}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Narrative Chapters (always visible by default) */}
          <div className="flex flex-col gap-6 lg:col-span-6 lg:pt-16">
            {CHAPTERS.map((ch, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={ch.spot}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  className={`cursor-pointer rounded-2xl border p-6 sm:p-8 transition-all duration-300 lg:min-h-[210px] ${
                    isCurrent
                      ? "border-brass/70 bg-maroon-deep/90 shadow-brass translate-x-0 lg:translate-x-2"
                      : "border-ivory/15 bg-maroon-deep/40 hover:border-brass/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.2em]">
                    <span className="text-brass-pale">
                      0{idx + 1} / {ch.time}
                    </span>
                    <span className="font-devanagari text-xs text-ivory/65">{ch.sanskrit}</span>
                  </div>
                  <h3 className="mt-3 font-editorial text-3xl font-semibold text-ivory">
                    {ch.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-ivory/75">{ch.caption}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-ivory/10 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-brass-pale">
                      <MapPin className="h-3.5 w-3.5" />
                      {ch.spot}
                    </span>
                    <Link
                      to={`/browse?cat=${encodeURIComponent(ch.category)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-semibold text-ivory hover:text-brass-pale transition-colors"
                    >
                      <span>{ch.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
