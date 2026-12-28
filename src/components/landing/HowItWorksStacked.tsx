import { Link } from "react-router-dom";

const STEPS = [
  {
    num: "01 / 04",
    roman: "I",
    title: "Discover",
    desc: "Browse listings from the campus community. Filter by category, price, condition and hostel.",
    sanskrit: "अन्वेषणम्",
    gloss: "to seek",
    to: "/browse",
  },
  {
    num: "02 / 04",
    roman: "II",
    title: "Reserve",
    desc: "Hold an item for 24 hours while pending (48 hours once accepted). Fair limits keep everyone honest — max 3 active holds.",
    sanskrit: "संरक्षणम्",
    gloss: "to hold",
    to: "/browse",
  },
  {
    num: "03 / 04",
    roman: "III",
    title: "Inspect & Meet",
    desc: "Meet in daylight at a public campus landmark — Limbdi Corner, Central Library steps, VT gate, or hostel entrances.",
    sanskrit: "सम्पर्कः",
    gloss: "to meet",
    to: "/safety",
  },
  {
    num: "04 / 04",
    roman: "IV",
    title: "Pass It On",
    desc: "Confirm the handoff, leave a review once marked sold, and list what you outgrow next semester.",
    sanskrit: "पुनः उपयोगः",
    gloss: "to reuse",
    to: "/sell",
  },
];

/**
 * Exact (04) HOW IT WORKS · विधिः stacked editorial card section from muse.ai preview (Img 6).
 * Uses sticky CSS stacking for smooth scroll choreography with zero opacity:0 traps.
 */
export function HowItWorksStacked() {
  return (
    <section
      id="how-it-works"
      className="cream-editorial-grid relative border-b border-[#D5C3A6] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 xl:px-20">
        {/* Header matching Img 6 */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between pb-12 sm:pb-16">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-[#8C6932]">
              (04) How It Works ·{" "}
              <span className="font-devanagari text-xs tracking-normal">विधिः</span>
            </div>
            <h2 className="mt-3 font-editorial text-5xl sm:text-6xl lg:text-[72px] font-medium leading-[0.98] tracking-[-0.025em] text-[#2A0E18]">
              From One Room
              <span className="block italic text-[#8A746E]">to Another.</span>
            </h2>
          </div>

          <p className="max-w-xs text-sm leading-relaxed text-[#5C5148] lg:pb-2">
            No shipping, no strangers, no markups. Just students passing useful things along the
            corridor — organised, private and fair.
          </p>
        </div>

        {/* Stacked editorial cream cards */}
        <div className="mx-auto flex max-w-4xl flex-col gap-8">
          {STEPS.map((step, idx) => (
            <Link
              key={step.roman}
              to={step.to}
              data-cursor="OPEN"
              style={{ top: `${88 + idx * 20}px` }}
              className="group lg:sticky block rounded-2xl border border-[#D8C7AE] bg-[#FAF4E8] p-8 sm:p-12 shadow-[0_24px_60px_-28px_rgba(53,19,31,0.22)] transition-transform duration-300 hover:-translate-y-1 hover:border-[#B28A4A]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-6 sm:gap-10">
                  <span
                    aria-hidden="true"
                    className="roman-outline shrink-0 text-[64px] sm:text-[96px] font-medium leading-[0.82] select-none"
                  >
                    {step.roman}
                  </span>

                  <div className="pt-1">
                    <h3 className="font-editorial text-4xl sm:text-5xl font-medium leading-[1.02] text-[#2A0E18] group-hover:text-maroon transition-colors">
                      {step.title}
                    </h3>
                    <p className="mt-3 max-w-md text-sm sm:text-[15px] leading-relaxed text-[#5C5148]">
                      {step.desc}
                    </p>
                    <div className="mt-6 flex items-center gap-2 text-sm text-[#466B68]">
                      <span className="font-devanagari">{step.sanskrit}</span>
                      <span className="text-[#B28A4A]">—</span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#665B53]">
                        {step.gloss}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="shrink-0 font-editorial italic text-sm sm:text-base text-[#B28A4A] tabular-nums">
                  {step.num}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
