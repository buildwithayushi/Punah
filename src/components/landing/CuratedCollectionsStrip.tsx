import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, Package, Tag } from "lucide-react";

const COLLECTIONS = [
  {
    key: "moving-out",
    icon: GraduationCap,
    eyebrow: "Graduating Seniors",
    title: "Moving Out?",
    desc: "Chairs, cycles, inductions & room combos before you catch the train from Cantt.",
    to: "/browse",
  },
  {
    key: "hostel-essentials",
    icon: Package,
    eyebrow: "Fresher Starter Kit",
    title: "Hostel Essentials",
    desc: "Kettle, brass lamp, steel tiffin, fan & room staples — zero Lanka run needed.",
    to: "/browse?cat=Hostel%20Gear",
  },
  {
    key: "under-500",
    icon: Tag,
    eyebrow: "Pocket Friendly",
    title: "Under ₹500",
    desc: "Core books, kettles & steelware without denting the monthly allowance.",
    to: "/browse",
  },
];

/**
 * Exact 3-column hairline hover-invert collection strip from punah-ref HomeView section 8.
 */
export function CuratedCollectionsStrip() {
  return (
    <section className="border-b border-sandstone-light bg-ivory-pure py-14">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 xl:pr-20">
        <div className="grid grid-cols-1 gap-px bg-sandstone-light border border-sandstone-light md:grid-cols-3">
          {COLLECTIONS.map((col) => {
            const Icon = col.icon;
            return (
              <Link
                key={col.key}
                to={col.to}
                data-cursor="BROWSE"
                className="group flex flex-col justify-between bg-ivory-pure p-8 text-left transition-colors duration-300 hover:bg-maroon-deep hover:text-ivory"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-dark group-hover:text-brass-pale">
                    {col.eyebrow}
                  </span>
                  <Icon className="h-5 w-5 text-maroon group-hover:text-brass-light transition-colors" />
                </div>
                <div className="mt-10">
                  <h3 className="font-editorial text-4xl font-medium leading-tight text-maroon-deep group-hover:text-ivory">
                    {col.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-charcoal-muted group-hover:text-ivory/75">
                    {col.desc}
                  </p>
                  <div className="mt-5 inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.2em] text-maroon group-hover:text-brass-pale">
                    <span>View Collection</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
