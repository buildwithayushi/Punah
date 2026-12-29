import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { GoldenEmbers } from "@/components/landing/GoldenEmbers";
import { MagneticButton } from "@/components/landing/MagneticButton";

/**
 * Exact punah-ref HomeView section 13 full-bleed golden-hour closing band.
 */
export function FinalCtaSection() {
  return (
    <section
      id="final-cta"
      className="relative overflow-hidden py-28 sm:py-36 text-ivory bg-[#1B090F]"
    >
      <img
        src="/images/campus-corridor.webp"
        srcSet="/images/campus-corridor-sm.webp 800w, /images/campus-corridor.webp 1400w"
        sizes="100vw"
        width={1400}
        height={933}
        alt="Golden hour sandstone archway corridor evoking IIT (BHU) Varanasi heritage"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#1B090F]/95 via-maroon-deep/80 to-[#1B090F]/55"
      />
      <GoldenEmbers count={24} />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10 xl:pr-20">
        <div className="max-w-3xl">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.26em] text-brass-pale">
            IIT (BHU), Varanasi • Golden Hour
          </div>
          <h2 className="mt-4 font-editorial text-5xl sm:text-7xl font-medium leading-[1.02] tracking-[-0.025em]">
            Made for Our Campus.
            <br />
            <span className="italic text-brass-pale">Passed On by Our People.</span>
          </h2>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link to="/signup" className="inline-flex">
              <MagneticButton
                cursorLabel="JOIN"
                className="inline-flex items-center gap-2 rounded-full bg-brass px-8 py-4 text-sm font-semibold text-maroon-deep shadow-brass hover:bg-brass-light transition-colors"
              >
                <span>Join PUNAH</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </Link>
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 border-b border-ivory/50 pb-1 font-mono text-[11px] uppercase tracking-[0.22em] text-ivory hover:border-brass-pale hover:text-brass-pale transition-colors"
            >
              <span>Browse Listings</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
