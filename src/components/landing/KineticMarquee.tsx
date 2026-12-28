const CAMPUS_TOKENS = [
  { text: "LIMBDI CORNER (LC)", hint: "Chai & Adda" },
  { text: "HYDERABAD GATE (HG)", hint: "South Edge" },
  { text: "VISHWANATH TEMPLE (VT)", hint: "Cold Coffee" },
  { text: "ABLT & LTC", hint: "Lecture Halls" },
  { text: "DHANRAJGIRI (DG)", hint: "Heritage Hostel" },
  { text: "RAJPUTANA 1927", hint: "Courtyard" },
  { text: "GYMKHANA", hint: "Cycle Test" },
  { text: "GSMC & NIVEDITA", hint: "Girls Zone" },
  { text: "BENCO EST. 1919", hint: "Legacy" },
  { text: "PC RAY & MORVI", hint: "Wings" },
  { text: "KASHIYATRA • TECHNEX", hint: "Campus Spirit" },
  { text: "ASSI GHAT & LANKA", hint: "Varanasi" },
];

export function KineticMarquee() {
  const strip = [...CAMPUS_TOKENS, ...CAMPUS_TOKENS];

  return (
    <div className="relative overflow-hidden border-y border-brass/30 bg-maroon-deep py-4 text-ivory select-none">
      {/* Subtle left/right fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-28 bg-gradient-to-r from-maroon-deep to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-28 bg-gradient-to-l from-maroon-deep to-transparent"
      />

      <div className="animate-marquee items-center gap-8">
        {strip.map((item, idx) => (
          <div key={`${item.text}-${idx}`} className="flex shrink-0 items-center gap-8">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-[11.5px] font-semibold tracking-[0.2em] text-ivory/95">
                {item.text}
              </span>
              <span className="font-editorial italic text-sm text-brass-pale/80">
                {item.hint}
              </span>
            </div>
            <span className="text-brass text-xs" aria-hidden="true">
              ✦
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
