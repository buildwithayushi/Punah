const MARQUEE_TOKENS = [
  { text: "MASKED CONTACT", devanagari: false },
  { text: "IIT (BHU), VARANASI", devanagari: false },
  { text: "STUDENT-TO-STUDENT", devanagari: false },
  { text: "VERIFIED CAMPUS ACCESS", devanagari: false },
  { text: "BUY · SELL · REUSE", devanagari: false },
  { text: "पुनः उपयोगः", devanagari: true },
  { text: "PASS IT FORWARD", devanagari: false },
];

/**
 * Exact bottom hero summary bar + infinity moving strip from the muse.ai Punah preview.
 */
export function KineticMarquee() {
  const strip = [...MARQUEE_TOKENS, ...MARQUEE_TOKENS, ...MARQUEE_TOKENS];

  return (
    <div className="relative w-full select-none">
      {/* Bottom hero stat ribbon (matches muse.ai Img 1) */}
      <div className="border-t border-brass/20 bg-[#2A0B15] text-ivory">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5 px-5 py-6 sm:px-10 md:flex-row md:items-center md:justify-between">
          <div className="grid grid-cols-3 gap-6 sm:gap-12">
            <div>
              <div className="font-editorial italic text-2xl sm:text-[28px] leading-none text-brass-pale">
                24 hrs
              </div>
              <div className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-ivory/60">
                Instant Reservation Hold
              </div>
            </div>
            <div>
              <div className="font-editorial italic text-2xl sm:text-[28px] leading-none text-brass-pale">
                3 max
              </div>
              <div className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-ivory/60">
                Active Holds Per Student
              </div>
            </div>
            <div>
              <div className="font-editorial italic text-2xl sm:text-[28px] leading-none text-brass-pale">
                Verified
              </div>
              <div className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-ivory/60">
                @itbhu.ac.in Campus Only
              </div>
            </div>
          </div>

          <div className="text-left md:text-right">
            <div className="font-editorial italic text-xl sm:text-2xl text-ivory/95 leading-snug">
              What leaves one room, finds a home in another.
            </div>
            <div className="mt-0.5 font-devanagari text-xs text-brass-pale/80 tracking-wide">
              अपना परिसर · अपना बाज़ार
            </div>
          </div>
        </div>
      </div>

      {/* Exact infinity moving maroon marquee strip (Img 1) */}
      <div className="relative overflow-hidden border-y border-brass/35 bg-[#521527] py-4 text-ivory">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-28 bg-gradient-to-r from-[#521527] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-28 bg-gradient-to-l from-[#521527] to-transparent"
        />

        <div className="animate-marquee items-center gap-9">
          {strip.map((item, idx) => (
            <div key={`${item.text}-${idx}`} className="flex shrink-0 items-center gap-9">
              {item.devanagari ? (
                <span className="font-devanagari text-sm sm:text-[15px] tracking-wide text-brass-pale">
                  {item.text}
                </span>
              ) : (
                <span className="font-mono text-[11.5px] sm:text-xs font-semibold tracking-[0.22em] text-ivory/95">
                  {item.text}
                </span>
              )}
              <span className="text-[10px] text-brass-light" aria-hidden="true">
                ◆
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
