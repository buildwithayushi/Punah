import { motion } from "framer-motion";
import { BadgeCheck, Flag, MailCheck, Radio } from "lucide-react";
import { TRUST_STEPS } from "@/data/trustData";

interface TrustStepsProps {
  reduced: boolean;
}

const STEP_ICONS = [MailCheck, Radio, BadgeCheck, Flag];

export function TrustSteps({ reduced }: TrustStepsProps) {
  return (
    <ol className="space-y-3">
      {TRUST_STEPS.map((step, idx) => {
        const Icon = STEP_ICONS[idx] ?? MailCheck;
        return (
          <motion.li
            key={step.id}
            initial={reduced ? false : { opacity: 0, x: 14 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{
              duration: 0.42,
              delay: reduced ? 0 : idx * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="group flex items-start gap-4 rounded-xl border border-white/[0.08] bg-[#0F0F12] p-4 transition-colors duration-200 hover:border-white/[0.16]"
          >
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#18181B] text-[#10B981] transition-colors group-hover:border-[#10B981]/35"
            >
              <Icon className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#71717A]">
                Step 0{idx + 1}
              </p>
              <h3 className="mt-0.5 font-display text-sm sm:text-base font-semibold text-[#FAFAFA]">
                {step.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#A1A1AA]">
                {step.description}
              </p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
