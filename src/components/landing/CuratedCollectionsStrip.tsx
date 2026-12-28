import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const SHELVES = [
  {
    key: "moving-out",
    devanagari: "विदाई",
    title: "Moving Out?",
    desc: "Graduating or shifting rooms? Whole-room essentials from students who are leaving — chairs, cycles, fridges and more.",
    cta: "BROWSE THE FAREWELL SHELF",
    to: "/browse",
  },
  {
    key: "hostel-essentials",
    devanagari: "नवागन्तुक",
    title: "Hostel Essentials",
    desc: "New to campus? The first-week kit — kettle, lamp, calculator, backpack — at student prices.",
    cta: "BUILD YOUR FIRST ROOM",
    to: "/browse?cat=Hostel%20Gear",
  },
  {
    key: "under-500",
    devanagari: "पाँच सौ",
    title: "Under ₹500",
    desc: "Small prices, real usefulness. Everything here is five hundred rupees or less.",
    cta: "SEE THE SMALL SHELF",
    to: "/browse",
  },
];

/**
 * Exact 3-column open editorial strip from the muse.ai Punah preview (Img 2).
 */
export function CuratedCollectionsStrip() {
  return (
    <section className="cream-editorial-grid border-y border-[#D5C3A6]">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 xl:px-20">
        <div className="grid grid-cols-1 divide-y divide-[#D5C3A6] md:grid-cols-3 md:divide-y-0 md:divide-x">
          {SHELVES.map((shelf) => (
            <Link
              key={shelf.key}
              to={shelf.to}
              data-cursor="BROWSE"
              className="group flex flex-col justify-between py-12 md:px-9 first:md:pl-2 last:md:pr-2 transition-colors duration-300 hover:bg-[#EAE0CE]/60"
            >
              <div>
                <div className="font-devanagari text-sm text-[#466B68]">
                  {shelf.devanagari}
                </div>
                <h3 className="mt-2 font-editorial text-4xl sm:text-[42px] font-medium leading-[1.05] text-[#2A0E18] group-hover:text-maroon transition-colors">
                  {shelf.title}
                </h3>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#5C5148]">
                  {shelf.desc}
                </p>
              </div>

              <div className="mt-8 inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#551B2B]">
                <span className="border-b border-transparent group-hover:border-[#551B2B] pb-0.5 transition-colors">
                  {shelf.cta}
                </span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
