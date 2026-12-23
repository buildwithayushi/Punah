import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCircle2, Flag, MapPin, Speaker, X } from "lucide-react";
import { REPORT_DEMO_LISTING, REPORT_REASONS } from "@/data/trustData";
import { Button } from "@/components/ui/button";

interface ReportPopoverProps {
  reduced: boolean;
}

interface PopoverCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
}

export function ReportPopover({ reduced }: ReportPopoverProps) {
  const [open, setOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [submitted, setSubmitted] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isNarrow = vw < 640;

    if (isNarrow) {
      setCoords({ bottom: 16, left: 12, width: vw - 24 });
      return;
    }

    const panelW = Math.min(460, vw - 32);
    const left = Math.max(16, Math.min(rect.right - panelW, vw - panelW - 16));
    const spaceBelow = vh - rect.bottom;
    const estimatedHeight = 320;

    if (spaceBelow < estimatedHeight && rect.top > estimatedHeight) {
      setCoords({ bottom: vh - rect.top + 10, left, width: panelW });
    } else {
      setCoords({ top: Math.min(rect.bottom + 10, vh - estimatedHeight), left, width: panelW });
    }
  }, []);

  const closePopover = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, { passive: true });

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
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, updatePosition, closePopover]);

  const handleOpen = () => {
    setSubmitted(false);
    updatePosition();
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const popoverPortal =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.div
                ref={popoverRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-dialog-title"
                initial={reduced ? false : { opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? undefined : { opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: reduced ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: "fixed",
                  top: coords.top,
                  bottom: coords.bottom,
                  left: coords.left,
                  width: coords.width,
                  zIndex: 90,
                }}
                className="rounded-xl border-2 border-[#9b6a3a] bg-[#1b1518] p-5 shadow-[0_24px_70px_-16px_rgba(0,0,0,0.94)] will-change-transform"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <Bell className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                    <div>
                      <h5
                        id="report-dialog-title"
                        className="font-display text-base font-bold text-[#FAFAFA]"
                      >
                        Report this listing
                      </h5>
                      <p className="text-xs text-[#A1A1AA]">
                        UI demo only — press Esc to close
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closePopover}
                    aria-label="Close report dialog"
                    className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {submitted ? (
                  <motion.div
                    initial={reduced ? false : { scale: 0.92, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 320, damping: 20 }}
                    className="flex items-center gap-3 rounded-lg border-2 border-[#10B981]/50 bg-[#13261b] px-4 py-3 text-sm text-[#eef4f8]"
                  >
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />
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
                            className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-medium transition-colors ${
                              active
                                ? "border-[#10B981] bg-[#2a1d14] text-[#FAFAFA]"
                                : "border-[rgba(255,255,255,0.08)] bg-[#09090B]/70 text-[#A1A1AA] hover:border-[#9b6a3a]"
                            }`}
                          >
                            <input
                              type="radio"
                              name="report-reason"
                              value={reason}
                              checked={active}
                              onChange={() => setSelectedReason(reason)}
                              className="accent-[#10B981]"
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
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div className="relative mx-auto max-w-xl">
      {/* Mini Wooden Listing Notice Card */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border-2 border-[#7c5e3f] bg-gradient-to-b from-[#2b1f1a] to-[#121215] p-4 sm:p-5 shadow-[inset_0_2px_0_rgba(255,224,182,0.16)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#9b6a3a] bg-[#09090B] text-[#10B981]">
            <Speaker className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-pixel text-xs uppercase tracking-[0.06em] text-[#10B981]">
              Safety System Demo
            </p>
            <h4 className="truncate font-display text-base font-bold text-[#FAFAFA]">
              {REPORT_DEMO_LISTING.title} · {REPORT_DEMO_LISTING.price}
            </h4>
            <p className="flex items-center gap-1 text-xs text-[#A1A1AA]">
              <MapPin className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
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
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border-2 border-[#d9534f]/60 bg-[#4a1f2b] px-4 py-2 font-pixel text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#ff6f91] hover:bg-[#5e2432] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Report
        </button>
      </div>

      {popoverPortal}
    </div>
  );
}
