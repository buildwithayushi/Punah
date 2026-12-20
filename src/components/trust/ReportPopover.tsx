import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Flag, MapPin, Speaker, X } from "lucide-react";
import { REPORT_DEMO_LISTING, REPORT_REASONS } from "@/data/trustData";
import { Button } from "@/components/ui/button";

interface ReportPopoverProps {
  reduced: boolean;
}

export function ReportPopover({ reduced }: ReportPopoverProps) {
  const [open, setOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [submitted, setSubmitted] = useState(false);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const closePopover = () => {
    setOpen(false);
    // Restore keyboard focus cleanly back to the Report button
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  };

  // Focus trap + Escape key handling while popover is open
  useEffect(() => {
    if (!open) return;

    const container = popoverRef.current;
    const focusables = container?.querySelectorAll<HTMLElement>(
      'button, input, [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closePopover();
        return;
      }

      if (e.key === "Tab" && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const handleOpen = () => {
    setSubmitted(false);
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="relative mx-auto max-w-xl">
      {/* Mini Listing Card with Report Button */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#12121a]/82 p-4 sm:p-5 backdrop-blur-md">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#ff9b54]">
            <Speaker className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a1a1aa]">
              Safety System Demo
            </p>
            <h4 className="truncate font-display text-base font-bold text-[#f5f5f7]">
              {REPORT_DEMO_LISTING.title} · {REPORT_DEMO_LISTING.price}
            </h4>
            <p className="flex items-center gap-1 text-xs text-[#a1a1aa]">
              <MapPin className="h-3 w-3 text-[#ff7a18]" aria-hidden="true" />
              {REPORT_DEMO_LISTING.seller} · {REPORT_DEMO_LISTING.hostelName}
            </p>
          </div>
        </div>

        <button
          ref={triggerRef}
          type="button"
          onClick={handleOpen}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/10 px-4 py-2 text-xs font-semibold text-[#fca5a5] transition-colors hover:bg-[#ef4444]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef4444]"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Report
        </button>
      </div>

      {/* Animated Accessible Report Popover (absolutely positioned — zero layout shift) */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-dialog-title"
            initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 top-[calc(100%+12px)] z-30 rounded-2xl border border-white/14 bg-[#14141f]/96 p-5 shadow-[0_24px_70px_-16px_rgba(0,0,0,0.85)] backdrop-blur-xl will-change-transform"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h5
                  id="report-dialog-title"
                  className="font-display text-base font-bold text-[#f5f5f7]"
                >
                  Report this listing
                </h5>
                <p className="text-xs text-[#a1a1aa]">
                  UI demo only — press Esc to close
                </p>
              </div>
              <button
                type="button"
                onClick={closePopover}
                aria-label="Close report dialog"
                className="rounded-lg p-1 text-[#a1a1aa] hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitted ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#22c55e]/35 bg-[#22c55e]/12 px-4 py-3 text-sm text-[#dcfce7]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#4ade80]" />
                <span>
                  Preview only — no report was sent. Open any real listing and use
                  the flag button to report it.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <legend className="sr-only">Select a reason</legend>
                  {REPORT_REASONS.map((reason) => {
                    const active = selectedReason === reason;
                    return (
                      <label
                        key={reason}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#7c3aed] bg-[#7c3aed]/15 text-[#f5f5f7]"
                            : "border-white/10 bg-[#0a0a0f]/70 text-[#a1a1aa] hover:border-white/25"
                        }`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={reason}
                          checked={active}
                          onChange={() => setSelectedReason(reason)}
                          className="accent-[#7c3aed]"
                        />
                        {reason}
                      </label>
                    );
                  })}
                </fieldset>

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={closePopover}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="gradient" size="sm">
                    Submit
                  </Button>
                </div>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
