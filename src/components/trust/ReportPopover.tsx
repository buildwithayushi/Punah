import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCircle2, Flag, MapPin, Speaker, X } from "lucide-react";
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
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  };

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
      {/* Mini Wooden Listing Notice Card */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border-2 border-[#7c5e3f] bg-gradient-to-b from-[#2b1f1a] to-[#17141d] p-4 sm:p-5 shadow-[inset_0_2px_0_rgba(255,224,182,0.16)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#9b6a3a] bg-[#0b0a12] text-[#ff8a2b]">
            <Speaker className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-xs uppercase tracking-[0.06em] text-[#ffd23f]">
              Safety System Demo
            </p>
            <h4 className="truncate font-display text-base font-bold text-[#f4efe6]">
              {REPORT_DEMO_LISTING.title} · {REPORT_DEMO_LISTING.price}
            </h4>
            <p className="flex items-center gap-1 text-xs text-[#b9ad9f]">
              <MapPin className="h-3 w-3 text-[#ff8a2b]" aria-hidden="true" />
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
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border-2 border-[#d9534f]/60 bg-[#4a1f2b] px-4 py-2 font-pixel text-xs font-semibold text-[#f4efe6] transition-colors hover:border-[#ff6f91] hover:bg-[#5e2432] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Report
        </button>
      </div>

      {/* Wooden Notice Popover (absolute on desktop, fixed bottom sheet on mobile) */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-dialog-title"
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-4 z-50 sm:absolute sm:inset-x-0 sm:bottom-auto sm:top-[calc(100%+12px)] rounded-xl border-2 border-[#9b6a3a] bg-[#1b1518] p-5 shadow-[0_24px_70px_-16px_rgba(0,0,0,0.92)] will-change-transform"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <Bell className="h-4 w-4 text-[#ffd23f]" aria-hidden="true" />
                <div>
                  <h5
                    id="report-dialog-title"
                    className="font-display text-base font-bold text-[#f4efe6]"
                  >
                    Report this listing
                  </h5>
                  <p className="text-xs text-[#b9ad9f]">
                    UI demo only — press Esc to close
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePopover}
                aria-label="Close report dialog"
                className="rounded-lg p-1 text-[#b9ad9f] hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitted ? (
              <motion.div
                initial={reduced ? false : { scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 20 }}
                className="flex items-center gap-3 rounded-lg border-2 border-[#2ecc5f]/50 bg-[#13261b] px-4 py-3 text-sm text-[#eef4f8]"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2ecc5f]" />
                <span>Thanks. Our moderators will review this.</span>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <legend className="sr-only">Select a reason</legend>
                  {REPORT_REASONS.map((reason) => {
                    const active = selectedReason === reason;
                    return (
                      <label
                        key={reason}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#ffd23f] bg-[#2a1d14] text-[#f4efe6]"
                            : "border-[#5b4630] bg-[#0b0a12]/70 text-[#b9ad9f] hover:border-[#9b6a3a]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="report-reason"
                          value={reason}
                          checked={active}
                          onChange={() => setSelectedReason(reason)}
                          className="accent-[#ffd23f]"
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
