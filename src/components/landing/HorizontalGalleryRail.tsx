import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin } from "lucide-react";

const SAMPLE_DROPS = [
  {
    id: "kettle",
    title: "Prestige 1.5L Electric Kettle",
    category: "Hostel Gear",
    label: "Kitchen / Hostel",
    spot: "Limbdi Corner (LC)",
    condition: "Good",
    image: "/images/prod-kettle",
  },
  {
    id: "books",
    title: "Semester Calculus & Core Texts",
    category: "Books",
    label: "Books",
    spot: "LTC & ABLT Foyer",
    condition: "Like New",
    image: "/images/prod-books",
  },
  {
    id: "cycle",
    title: "Geared Commuter Cycle",
    category: "Cycles",
    label: "Cycles",
    spot: "Rajputana Gate",
    condition: "Good",
    image: "/images/prod-cycle",
  },
  {
    id: "lamp",
    title: "Articulated Brass Study Lamp",
    category: "Electronics",
    label: "Desk & Light",
    spot: "DG Hostel",
    condition: "Like New",
    image: "/images/prod-lamp",
  },
  {
    id: "headphones",
    title: "Over-Ear Studio Headphones",
    category: "Electronics",
    label: "Electronics",
    spot: "Morvi Hostel",
    condition: "Good",
    image: "/images/prod-headphones",
  },
  {
    id: "chair",
    title: "Ergonomic Mesh Study Chair",
    category: "Furniture",
    label: "Furniture",
    spot: "Hyderabad Gate",
    condition: "Good",
    image: "/images/prod-chair",
  },
];

/**
 * Pinned horizontal scroll showcase rail matching the Punah preview.
 * All cards are labelled Sample previews and route to real /browse?cat=... filters.
 */
export function HorizontalGalleryRail() {
  const sectionRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-54%"]);
  const watermarkX = useTransform(scrollYProgress, [0, 1], ["6%", "-18%"]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-x-clip h-auto py-16 lg:py-0 lg:h-[210dvh] bg-[#1D0A11] text-ivory"
    >
      <div className="relative lg:sticky lg:top-0 flex lg:h-[100dvh] flex-col justify-center overflow-hidden">
        <motion.div
          aria-hidden="true"
          style={{ x: watermarkX }}
          className="pointer-events-none absolute top-10 left-0 whitespace-nowrap font-editorial text-[24vw] font-medium leading-none tracking-[-0.04em] text-ivory/[0.035] select-none"
        >
          CIRCULATION • पुनः • IIT (BHU)
        </motion.div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-end justify-between px-5 sm:px-10 xl:pr-20 mb-7">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-brass-pale/85">
              02 / Horizontal Archive — Scroll to Glide · Sample Showcase
            </div>
            <h2 className="mt-2 font-editorial text-4xl sm:text-6xl font-medium leading-[1.02] tracking-[-0.02em] text-ivory">
              Curated <span className="italic text-brass-pale">Hostel Drops.</span>
            </h2>
          </div>

          <Link
            to="/browse"
            data-cursor="ALL"
            className="hidden sm:inline-flex items-center gap-2 border-b border-brass/60 pb-1 font-mono text-[11px] uppercase tracking-[0.2em] text-brass-pale hover:border-ivory hover:text-ivory transition-colors"
          >
            <span>Browse All Items</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Desktop scroll-scrubbed horizontal track */}
        <motion.div
          style={{ x }}
          className="relative z-10 hidden lg:flex items-stretch gap-7 pl-10 pr-24"
        >
          {SAMPLE_DROPS.map((item, idx) => (
            <Link
              key={item.id}
              to={`/browse?cat=${encodeURIComponent(item.category)}`}
              data-cursor="BROWSE"
              className="group relative flex h-[54vh] min-h-[370px] max-h-[520px] w-[32vw] shrink-0 flex-col justify-between overflow-hidden border border-brass/25 bg-maroon-deep text-left transition-colors duration-500 hover:border-brass-pale"
            >
              <img
                src={`${item.image}.webp`}
                srcSet={`${item.image}-sm.webp 800w, ${item.image}.webp 1400w`}
                sizes="(max-width: 1024px) 82vw, 32vw"
                width={1152}
                height={864}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.07]"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(22,8,13,0.45) 0%, rgba(22,8,13,0.08) 42%, rgba(22,8,13,0.92) 100%)",
                }}
              />

              <div className="relative z-10 flex items-start justify-between p-6">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs tracking-[0.2em] text-brass-pale">
                    0{idx + 1}
                  </span>
                  <span className="h-[1px] w-6 bg-brass/60" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ivory/85">
                    {item.label}
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-brass-pale bg-maroon-darker/75 px-2.5 py-1 backdrop-blur-sm border border-brass/35">
                  Sample
                </span>
              </div>

              <div className="relative z-10 p-6">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-brass-pale/90">
                  <MapPin className="h-3 w-3" />
                  <span>{item.spot}</span>
                  <span>•</span>
                  <span>{item.condition}</span>
                </div>
                <h3 className="mt-2 font-editorial text-3xl font-medium leading-[1.1] text-ivory line-clamp-2">
                  {item.title}
                </h3>
                <div className="mt-4 flex items-center justify-between border-t border-ivory/20 pt-3 text-[11px] font-mono uppercase tracking-[0.16em] text-ivory/75">
                  <span>{item.category}</span>
                  <span className="inline-flex items-center gap-1 text-brass-pale transition-transform group-hover:translate-x-1">
                    Explore on Browse <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </motion.div>

        {/* Mobile / tablet touch-swipe track */}
        <div className="relative z-10 flex lg:hidden snap-x snap-mandatory overflow-x-auto gap-4 px-5 pb-3">
          {SAMPLE_DROPS.map((item, idx) => (
            <Link
              key={`mob-${item.id}`}
              to={`/browse?cat=${encodeURIComponent(item.category)}`}
              className="group relative flex h-[380px] w-[82vw] max-w-[340px] shrink-0 snap-center flex-col justify-between overflow-hidden border border-brass/30 bg-maroon-deep text-left"
            >
              <img
                src={`${item.image}.webp`}
                srcSet={`${item.image}-sm.webp 800w, ${item.image}.webp 1400w`}
                sizes="82vw"
                width={1152}
                height={864}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(22,8,13,0.45) 0%, rgba(22,8,13,0.12) 45%, rgba(22,8,13,0.94) 100%)",
                }}
              />
              <div className="relative z-10 flex items-start justify-between p-4">
                <span className="font-mono text-[10px] tracking-[0.2em] text-brass-pale">
                  0{idx + 1} • {item.label}
                </span>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-brass-pale bg-maroon-darker/75 px-2 py-0.5 border border-brass/35">
                  Sample
                </span>
              </div>
              <div className="relative z-10 p-4">
                <div className="font-mono text-[10px] text-brass-pale flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {item.spot}
                </div>
                <h3 className="mt-1 font-editorial text-2xl font-medium leading-tight text-ivory line-clamp-2">
                  {item.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>

        <div className="relative z-10 mx-auto mt-8 hidden lg:flex w-full max-w-[1440px] items-center gap-4 px-5 sm:px-10">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-ivory/45">
            Track
          </span>
          <div className="h-[1px] flex-1 bg-ivory/15 overflow-hidden">
            <motion.div
              style={{ scaleX: scrollYProgress, transformOrigin: "0% 50%" }}
              className="h-full w-full bg-brass-light"
            />
          </div>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-brass-pale/75">
            Sample Visual Showcase
          </span>
        </div>
      </div>
    </section>
  );
}
