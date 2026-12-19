import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { SellerProfileCard } from "./SellerProfileCard";
import { TrustSteps } from "./TrustSteps";
import { ReviewMarquee } from "./ReviewMarquee";
import { ReportPopover } from "./ReportPopover";

const HEADING_WORDS = ["Trade", "with", "people", "you", "can", "trust."];

export function TrustSection() {
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const disableTilt = isMobile || reduced;

  return (
    <section
      id="trust-reputation"
      className="relative overflow-hidden bg-[#0a0a0f] py-24 sm:py-32 px-4 sm:px-6 lg:px-8"
    >
      {/* Subtle drifting violet & orange background glow blobs (HTML/CSS only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className={`absolute top-12 right-[10%] h-[360px] w-[360px] rounded-full bg-[#7c3aed]/16 blur-[120px] ${
            reduced ? "" : "animate-float-slow"
          }`}
        />
        <div
          className={`absolute bottom-16 left-[8%] h-[320px] w-[320px] rounded-full bg-[#ff7a18]/14 blur-[120px] ${
            reduced ? "" : "animate-pulse-slow"
          }`}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Split-text Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#22c55e]/35 bg-[#22c55e]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#4ade80]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Trust &amp; Reputation
          </div>

          <h2
            className="font-display font-bold leading-[1.18] tracking-tight text-[#f5f5f7]"
            style={{ fontSize: "clamp(2rem, 4.5vw, 3.65rem)" }}
          >
            {HEADING_WORDS.map((word, idx) => (
              <span
                key={word}
                className="inline-block overflow-hidden align-bottom mr-[0.22em] pb-2"
              >
                <motion.span
                  initial={reduced ? false : { y: "105%", opacity: 0 }}
                  whileInView={{ y: "0%", opacity: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: 0.52,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`inline-block ${
                    idx === 5 ? "text-gradient" : ""
                  }`}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h2>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            className="mt-4 text-base sm:text-lg text-[#a1a1aa]"
          >
            Verified students. Real ratings. Reviews only after real deals.
          </motion.p>
        </div>

        {/* Part 1 (Seller Profile Card) + Part 2 (How Trust Works) */}
        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-12 items-start">
          <div className="lg:col-span-6">
            <SellerProfileCard disableTilt={disableTilt} reduced={reduced} />
          </div>

          <div className="lg:col-span-6">
            <TrustSteps reduced={reduced} />
          </div>
        </div>
      </div>

      {/* Part 3: Full-bleed Reviews Marquee */}
      <div className="relative z-10 mt-20">
        <ReviewMarquee isMobile={isMobile} reduced={reduced} />
      </div>

      {/* Part 4: Report Safety Demo & Disclaimer */}
      <div className="relative z-10 mx-auto mt-16 max-w-6xl">
        <ReportPopover reduced={reduced} />

        <p className="mt-8 text-center text-xs sm:text-[13px] text-[#a1a1aa] max-w-2xl mx-auto leading-relaxed">
          SpotDeal connects students. It does not guarantee product quality or
          transaction safety. Always meet in public campus spots.
        </p>
      </div>
    </section>
  );
}
