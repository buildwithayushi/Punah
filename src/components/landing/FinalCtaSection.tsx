import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

export function FinalCtaSection() {
  const reduced = usePrefersReducedMotion();

  return (
    <section
      id="final-cta"
      className="relative overflow-hidden border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-28 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#121215] px-6 py-14 sm:px-12 sm:py-20 text-center"
        >
          {/* Subtle top emerald sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[460px] -translate-x-1/2 rounded-full bg-[#10B981]/14 blur-[90px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
          />

          <div className="relative z-10 mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#09090B] px-3.5 py-1 text-xs font-medium text-[#A1A1AA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Exclusive to @itbhu.ac.in
            </span>

            <h2
              className="mt-6 font-display font-bold leading-[1.08] tracking-[-0.035em] text-[#FAFAFA]"
              style={{ fontSize: "clamp(2rem, 4.6vw, 3.6rem)" }}
            >
              Your campus has what you need.{" "}
              <span className="text-[#10B981]">Find it.</span>
            </h2>

            <p className="mx-auto mt-4 max-w-lg text-sm sm:text-base text-[#A1A1AA]">
              Join verified IIT (BHU) students buying and selling essentials with live status and zero spam.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <MagneticButton className="w-full sm:w-auto">
                <Link to="/browse" className="block w-full">
                  <Button
                    variant="default"
                    size="lg"
                    className="w-full sm:w-auto min-h-[48px] px-8"
                  >
                    Browse Items
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </MagneticButton>

              <MagneticButton className="w-full sm:w-auto">
                <Link to="/requests" className="block w-full">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto min-h-[48px] px-8"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Post a request
                  </Button>
                </Link>
              </MagneticButton>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
