import { GoldenEmbers } from "@/components/landing/GoldenEmbers";

/**
 * Exact golden-hour Varanasi Ghats banner from muse.ai preview (Img 4).
 * Per user request: NO buttons in this section.
 */
export function FinalCtaSection() {
  return (
    <section
      id="final-cta"
      className="relative overflow-hidden min-h-[460px] sm:min-h-[540px] flex items-center text-ivory bg-[#2A1014]"
    >
      <img
        src="/images/varanasi-ghats.jpg"
        alt="Golden hour Varanasi ghats along the Ganges river"
        className="absolute inset-0 h-full w-full object-cover object-center"
        style={{
          filter: "sepia(0.42) saturate(1.48) hue-rotate(-14deg) brightness(0.92) contrast(1.06)",
        }}
      />
      {/* Warm golden-sunset atmospheric wash + left readability scrim matching Img 4 */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 52% 65% at 14% 72%, rgba(255,176,72,0.34) 0%, transparent 62%), linear-gradient(90deg, rgba(42,14,16,0.86) 0%, rgba(72,28,16,0.52) 48%, rgba(36,16,12,0.18) 100%)",
        }}
      />
      <GoldenEmbers count={22} />

      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-24 sm:px-10 sm:py-32 xl:px-20">
        <div className="max-w-2xl">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.26em] text-brass-pale/95">
            <span className="font-devanagari text-sm normal-case tracking-normal mr-2">
              वाराणसी
            </span>
            · Renewal, in Kashi
          </div>
          <h2 className="mt-4 font-editorial text-5xl sm:text-6xl lg:text-[72px] font-medium leading-[1.0] tracking-[-0.025em] text-ivory">
            Made for Our Campus.
            <span className="block italic text-brass-pale">
              Passed On by Our People.
            </span>
          </h2>
          <p className="mt-6 max-w-lg text-sm sm:text-[15px] text-ivory/90 leading-relaxed drop-shadow-sm">
            Banaras has always understood return — the river comes back, the ghats endure, nothing
            useful truly ends. Join the students keeping campus things in circulation.
          </p>
        </div>
      </div>
    </section>
  );
}
