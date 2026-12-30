import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { cn } from "@/lib/utils";

interface CampusLoaderProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

type LoaderItem =
  | { id: string; kind: "img"; src: string; alt: string; width: number }
  | { id: string; kind: "calculator"; alt: string; width: number };

const LOADER_ITEMS: readonly LoaderItem[] = [
  { id: "book", kind: "img", src: "/assets/hero/hero-books.webp", alt: "Books", width: 60 },
  { id: "calculator", kind: "calculator", alt: "Calculator", width: 50 },
  { id: "lamp", kind: "img", src: "/assets/hero/hero-lamp.webp", alt: "Table lamp", width: 56 },
  { id: "headphones", kind: "img", src: "/assets/hero/accent-earphones.webp", alt: "Headphones", width: 54 },
  { id: "cycle", kind: "img", src: "/assets/hero/hero-bicycle.webp", alt: "Cycle", width: 72 },
];

const DROP_INTERVAL_MS = 640;

function CalculatorMark() {
  return (
    <svg viewBox="0 0 56 68" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-auto w-[48px]" aria-hidden="true">
      <rect x="4" y="4" width="48" height="60" rx="10" fill="#FAF5EC" stroke="#CFA869" strokeWidth="2.8" />
      <rect x="11" y="11" width="34" height="15" rx="4" fill="#35131F" />
      <rect x="15" y="16" width="18" height="5" rx="2" fill="#CFA869" />
      <rect x="11" y="33" width="9" height="7" rx="2" fill="#551B2B" />
      <rect x="23.5" y="33" width="9" height="7" rx="2" fill="#551B2B" />
      <rect x="36" y="33" width="9" height="7" rx="2" fill="#466B68" />
      <rect x="11" y="43" width="9" height="7" rx="2" fill="#551B2B" />
      <rect x="23.5" y="43" width="9" height="7" rx="2" fill="#551B2B" />
      <rect x="36" y="43" width="9" height="15" rx="2.5" fill="#B28A4A" />
      <rect x="11" y="53" width="21.5" height="5" rx="2" fill="#551B2B" />
    </svg>
  );
}

/**
 * Existing bag loader animation, restyled to Punah / deep maroon / cream / gold.
 */
export function CampusLoader({
  label = "Loading...",
  fullScreen = false,
  className,
}: CampusLoaderProps) {
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % LOADER_ITEMS.length);
    }, DROP_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [reduced]);

  const activeItem = LOADER_ITEMS[step];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "flex flex-col items-center justify-center gap-4 select-none",
        fullScreen ? "min-h-[100dvh] w-full bg-[#1D0A11] px-6" : "py-10 px-4",
        className
      )}
    >
      <div className="relative flex h-[176px] w-[160px] flex-col items-center justify-end overflow-visible">
        <motion.div
          aria-hidden="true"
          key={`shadow-${reduced ? "static" : step}`}
          initial={reduced ? false : { scaleX: 0.9, opacity: 0.25 }}
          animate={
            reduced
              ? { scaleX: 1, opacity: 0.25 }
              : { scaleX: [0.9, 1.18, 0.95, 1], opacity: [0.22, 0.42, 0.26, 0.22] }
          }
          transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-2 h-3.5 w-24 rounded-full bg-black/55 blur-[7px] will-change-transform"
        />

        {!reduced && (
          <motion.div
            key={`item-${step}`}
            initial={{ y: -112, scaleX: 0.86, scaleY: 1.16, opacity: 0, rotate: -10 }}
            animate={{
              y: [-112, -24, -40, 12],
              scaleX: [0.86, 1.18, 0.94, 0.62],
              scaleY: [1.16, 0.82, 1.08, 0.62],
              opacity: [0, 1, 1, 0],
              rotate: [-10, 4, -3, 8],
            }}
            transition={{ duration: 0.58, times: [0, 0.45, 0.68, 1], ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-0 z-10 flex items-center justify-center will-change-transform"
          >
            {activeItem.kind === "calculator" ? (
              <CalculatorMark />
            ) : (
              <img
                src={activeItem.src}
                alt=""
                width={activeItem.width}
                height={activeItem.width}
                className="h-auto object-contain"
                style={{ width: activeItem.width }}
                decoding="async"
              />
            )}
          </motion.div>
        )}

        <motion.div
          key={`bag-${reduced ? "static" : step}`}
          initial={reduced ? false : { scaleX: 1, scaleY: 1 }}
          animate={
            reduced
              ? { scaleX: 1, scaleY: 1 }
              : { scaleX: [1, 1, 1.08, 0.96, 1], scaleY: [1, 1, 0.91, 1.03, 1] }
          }
          transition={{ duration: 0.58, times: [0, 0.65, 0.78, 0.9, 1], ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 origin-bottom will-change-transform"
        >
          <svg
            viewBox="0 0 120 128"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-[114px] drop-shadow-[0_14px_26px_rgba(0,0,0,0.45)]"
            aria-label="Punah tote bag"
          >
            <path d="M44 46V30C44 21.16 51.16 14 60 14C68.84 14 76 21.16 76 30V46" stroke="#8C6932" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="60" cy="48" rx="34" ry="8" fill="#1D0A11" fillOpacity="0.65" />
            <path d="M24 48C24 45.8 25.8 44 28 44H92C94.2 44 96 45.8 96 48L101 104C101.6 110.6 96.4 116 89.8 116H30.2C23.6 116 18.4 110.6 19 104L24 48Z" fill="#FAF5EC" stroke="#B28A4A" strokeWidth="2.4" />
            <path d="M20 100H100L101 106C101.5 111.6 96.8 116 91.2 116H28.8C23.2 116 18.5 111.6 19 106L20 100Z" fill="#551B2B" />
            <path d="M40 50V32C40 20.95 48.95 12 60 12C71.05 12 80 20.95 80 32V50" stroke="#CFA869" strokeWidth="7.5" strokeLinecap="round" />
            <path d="M51 81V71C51 65.5 55.2 61.8 60 59.8C64.8 61.8 69 65.5 69 71V81" stroke="#551B2B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="48" y1="81" x2="72" y2="81" stroke="#B28A4A" strokeWidth="2" strokeLinecap="round" />
            <text x="60" y="95" textAnchor="middle" fill="#35131F" fontSize="13" fontWeight="600" fontFamily="Cormorant Garamond, Georgia, serif" letterSpacing="0.1em">
              PUNAH
            </text>
          </svg>
        </motion.div>
      </div>

      <p
        className={cn(
          "font-mono text-xs uppercase tracking-[0.18em]",
          fullScreen ? "text-brass-pale" : "text-charcoal-muted"
        )}
      >
        {label}
      </p>
    </div>
  );
}
