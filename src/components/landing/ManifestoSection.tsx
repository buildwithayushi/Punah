import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const AmbientOrb3D = lazy(() =>
  import("./AmbientOrb3D").then((m) => ({ default: m.AmbientOrb3D }))
);

function OrbFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-55"
    >
      <div className="h-[420px] w-[420px] sm:h-[580px] sm:w-[580px] rounded-full border border-brass/25 opacity-60" />
    </div>
  );
}

function IlluminatedWord({
  word,
  progress,
  range,
  italic,
  staticMode,
}: {
  word: string;
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  range: [number, number];
  italic?: boolean;
  staticMode?: boolean;
}) {
  const opacity = useTransform(progress, range, [0.38, 1]);
  const color = useTransform(progress, range, ["#B59A74", "#FAF5EC"]);

  if (staticMode) {
    return (
      <span
        className={`inline-block mr-[0.26em] ${
          italic ? "italic text-brass-pale" : "text-ivory"
        }`}
      >
        {word}
      </span>
    );
  }

  return (
    <motion.span
      style={{ opacity, color }}
      className={`inline-block mr-[0.26em] ${italic ? "italic !text-brass-pale" : ""}`}
    >
      {word}
    </motion.span>
  );
}

/**
 * Exact punah-ref IlluminatedStatement band with the rotating 3D Brass Armillary Orb.
 * Words stay readable (>= 0.38 opacity) even before scroll progress fills in.
 */
export function ManifestoSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [shouldLoadOrb, setShouldLoadOrb] = useState(false);
  const [isMobileStatic, setIsMobileStatic] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth < 768 ||
        Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
      : false
  );
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.45"],
  });

  useEffect(() => {
    const mq = window.matchMedia?.("(max-width: 767px)");
    const rm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update = () => setIsMobileStatic(Boolean(mq?.matches || rm?.matches));
    update();
    mq?.addEventListener?.("change", update);
    rm?.addEventListener?.("change", update);
    return () => {
      mq?.removeEventListener?.("change", update);
      rm?.removeEventListener?.("change", update);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    // Skip downloading Three.js / AmbientOrb3D on mobile & touch devices
    const isDesktop = window.matchMedia?.("(min-width: 768px) and (pointer: fine)").matches;
    if (!isDesktop) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldLoadOrb(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoadOrb(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const words = [
    { text: "In", italic: false },
    { text: "Banaras,", italic: true },
    { text: "nothing", italic: false },
    { text: "worth", italic: false },
    { text: "keeping", italic: false },
    { text: "is", italic: false },
    { text: "ever", italic: false },
    { text: "thrown", italic: false },
    { text: "away.", italic: false },
    { text: "It", italic: false },
    { text: "simply", italic: false },
    { text: "crosses", italic: false },
    { text: "the", italic: false },
    { text: "quad", italic: false },
    { text: "—", italic: true },
    { text: "from", italic: false },
    { text: "a", italic: false },
    { text: "senior’s", italic: true },
    { text: "room", italic: false },
    { text: "into", italic: false },
    { text: "yours.", italic: true },
  ];

  return (
    <section
      id="manifesto"
      ref={ref}
      className="relative overflow-hidden bg-maroon-darker py-24 sm:py-32 text-ivory"
    >
      {/* Subtle architectural radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[860px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(207,168,105,0.45) 0%, rgba(85,27,43,0.2) 55%, transparent 78%)",
        }}
      />

      {/* Banaras Man Singh Observatory inspired 3D Brass Armillary Relic */}
      {shouldLoadOrb ? (
        <Suspense fallback={<OrbFallback />}>
          <AmbientOrb3D />
        </Suspense>
      ) : (
        <OrbFallback />
      )}

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brass/35 bg-maroon-deep/70 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-brass-pale">
          <span className="font-devanagari text-xs">वस्तूनां पुनः उपयोगः</span>
          <span>•</span>
          <span>Campus Manifesto</span>
        </div>

        <p className="mt-8 font-editorial text-4xl sm:text-6xl lg:text-[66px] font-medium leading-[1.12] tracking-[-0.015em]">
          {words.map((w, i) => {
            const start = i / words.length;
            const end = start + 1 / words.length + 0.08;
            return (
              <IlluminatedWord
                key={`${w.text}-${i}`}
                word={w.text}
                progress={scrollYProgress}
                range={[start * 0.85, Math.min(1, end * 0.85)]}
                italic={w.italic}
                staticMode={isMobileStatic}
              />
            );
          })}
        </p>

        <div className="mt-10 font-mono text-[10.5px] uppercase tracking-[0.24em] text-brass-pale/65">
          Limbdi • Rajputana • Dhanrajgiri • Morvi • Aryabhatta • GSMC • Nivedita
        </div>
      </div>
    </section>
  );
}
