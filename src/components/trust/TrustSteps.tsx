import { BadgeCheck, Flag, MailCheck, Radio } from "lucide-react";
import { TRUST_STEPS } from "@/data/trustData";

interface TrustStepsProps {
  reduced: boolean;
}

const STEP_ICONS = [MailCheck, Radio, BadgeCheck, Flag];

export function TrustSteps(_props: TrustStepsProps) {
  return (
    <ol className="space-y-3">
      {TRUST_STEPS.map((step, idx) => {
        const Icon = STEP_ICONS[idx] ?? MailCheck;
        return (
          <li key={step.id} className="group flex items-start gap-4 rounded-xl border border-sandstone-light bg-ivory-pure p-4 transition-colors duration-200 hover:border-brass/70 shadow-sm">
            <div aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sandstone-light bg-ivory-warm text-maroon transition-colors group-hover:bg-maroon group-hover:text-brass-pale">
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-brass-dark">
                Step 0{idx + 1}
              </p>
              <h3 className="mt-0.5 font-editorial text-xl font-semibold text-maroon-deep leading-tight">
                {step.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-charcoal-muted">
                {step.description}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
