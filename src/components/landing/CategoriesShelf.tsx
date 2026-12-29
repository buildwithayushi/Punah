import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { CATEGORIES } from "@/data/listings";

const CATEGORY_BENTO_META: Record<
  (typeof CATEGORIES)[number],
  { sanskrit: string; desc: string; image: string; alt: string; span?: "wide" }
> = {
  Books: {
    sanskrit: "पुस्तकानि",
    desc: "Semester texts, GATE prep, notes & core engineering books.",
    image: "/images/prod-books",
    alt: "Books — stack of hardcover textbooks",
    span: "wide",
  },
  Calculators: {
    sanskrit: "गणकयन्त्रम्",
    desc: "Scientific calculators & lab instruments across years.",
    image: "/images/prod-calculator",
    alt: "Matte charcoal scientific calculator beside a wooden pencil with brass ferrule on a warm sandstone desk",
  },
  Cycles: {
    sanskrit: "द्विचक्रिका",
    desc: "Geared & commuter cycles ready for campus test rides.",
    image: "/images/prod-cycle",
    alt: "Cycles — burgundy geared commuter bicycle",
  },
  "Hostel Gear": {
    sanskrit: "निवासः",
    desc: "Kettles, steel tiffins, fans, lamps & daily room staples.",
    image: "/images/prod-kettle",
    alt: "Hostel Gear — stainless-steel electric kettle",
    span: "wide",
  },
  Electronics: {
    sanskrit: "यन्त्राणि",
    desc: "Headphones, study lamps, inductions & desk gadgets.",
    image: "/images/prod-headphones",
    alt: "Electronics — over-ear matte black and brass headphones",
  },
  Stationery: {
    sanskrit: "उपकरणानि",
    desc: "Mini drafters, drawing kits & everyday lecture essentials.",
    image: "/images/prod-stationery",
    alt: "Neatly arranged burgundy and oatmeal notebooks, black and brass pens, and a mini drafter set on a warm sandstone desk",
  },
  Clothes: {
    sanskrit: "वस्त्राणि",
    desc: "Lab coats, hoodies, winter gear & festwear.",
    image: "/images/prod-clothes",
    alt: "Neatly folded deep burgundy cotton hoodie with cream drawstrings on a warm sandstone surface",
  },
  Furniture: {
    sanskrit: "आसनम्",
    desc: "Study chairs, folding tables, shoe racks & storage.",
    image: "/images/prod-chair",
    alt: "Furniture — mesh rolling study chair",
  },
  Others: {
    sanskrit: "अन्यत्",
    desc: "Guitars, sports gear, fans & campus finds.",
    image: "/images/prod-guitar",
    alt: "Others — acoustic guitar on a wooden stand",
    span: "wide",
  },
};

/**
 * Full-bleed photographic Category Bento Grid matching punah-ref HomeView section 5.
 * Uses SpotDeal's exact CATEGORIES list and links to /browse?cat=<cat>.
 */
export function CategoriesShelf() {
  return (
    <section id="categories" className="sandstone-surface py-20 sm:py-28">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 xl:pr-20">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between border-b border-sandstone pb-8">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-brass-dark">
              03 / Curated Rooms •{" "}
              <span className="font-devanagari text-xs tracking-normal">श्रेणयः</span>
            </div>
            <h2 className="mt-2 font-editorial text-5xl sm:text-6xl font-medium tracking-[-0.02em] text-maroon-deep">
              Find What Your Room Needs.
            </h2>
          </div>
          <Link
            to="/browse"
            data-cursor="ALL"
            className="inline-flex w-fit items-center gap-1.5 border-b border-maroon pb-1 font-mono text-[11px] uppercase tracking-[0.2em] text-maroon hover:text-maroon-deep"
          >
            <span>All Categories</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-px bg-sandstone-light border border-sandstone-light sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((cat, idx) => {
            const meta = CATEGORY_BENTO_META[cat];
            const isWide = meta.span === "wide";
            return (
              <Link
                key={cat}
                to={`/browse?cat=${encodeURIComponent(cat)}`}
                data-cursor="OPEN"
                className={`group relative flex h-72 w-full flex-col justify-between overflow-hidden bg-maroon-deep p-6 text-left ${
                  isWide ? "sm:col-span-2 lg:h-80" : "lg:h-80"
                }`}
              >
                <img
                  src={`${meta.image}.webp`}
                  srcSet={`${meta.image}-sm.webp 800w, ${meta.image}.webp 1400w`}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  width={1152}
                  height={864}
                  alt={meta.alt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.08]"
                />
                <div
                  className="absolute inset-0 transition-opacity duration-500 group-hover:opacity-90"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(28,10,16,0.4) 0%, rgba(28,10,16,0.18) 45%, rgba(28,10,16,0.92) 100%)",
                  }}
                />

                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-brass-pale">
                    0{idx + 1} /{" "}
                    <span className="font-devanagari text-xs">{meta.sanskrit}</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ivory/85 border border-ivory/25 px-2.5 py-0.5 backdrop-blur-sm">
                    Browse
                  </span>
                </div>

                <div className="relative z-10">
                  <h3 className="font-editorial text-3xl sm:text-4xl font-medium leading-[1.05] text-ivory drop-shadow-sm">
                    {cat}
                  </h3>
                  <p className="mt-1.5 max-w-sm text-xs text-ivory/85 line-clamp-1 drop-shadow-sm">
                    {meta.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
