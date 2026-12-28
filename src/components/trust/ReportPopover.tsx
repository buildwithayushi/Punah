import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCircle2, Flag, MapPin, ShieldAlert, Speaker, X } from "lucide-react";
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
    if (vw < 640) {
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
    const focusables = container?.querySelectorAll<HTMLElement>('button, input, a[href], [tabindex]:not([tabindex="-1"])');
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); closePopover(); return; }
      if (e.key === "Tab" && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, updatePosition, closePopover]);

  const handleOpen = () => { setSubmitted(false); updatePosition(); setOpen(true); };
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); setSubmitted(true); };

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
                style={{ position: "fixed", top: coords.top, bottom: coords.bottom, left: coords.left, width: coords.width, zIndex: 90 }}
                className="rounded-2xl border border-sandstone bg-ivory-pure p-5 shadow-heritage will-change-transform text-charcoal"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <Bell className="h-4 w-4 text-brass-dark" aria-hidden="true" />
                    <div>
                      <h5 id="report-dialog-title" className="font-editorial text-xl font-semibold text-maroon-deep">
                        Report this listing (Demo)
                      </h5>
                      <p className="text-xs text-charcoal-muted">Safety demo only — nothing is sent. Press Esc to close.</p>
                    </div>
                  </div>
                  <button type="button" onClick={closePopover} aria-label="Close report dialog" className="rounded-full p-1.5 text-charcoal-muted hover:bg-ivory-warm hover:text-maroon">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {submitted ? (
                  <div className="space-y-3 rounded-xl border border-river/35 bg-river-tint px-4 py-3.5 text-sm text-charcoal">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-river mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-semibold text-maroon-deep">Demo only — no report was submitted.</p>
                        <p className="text-xs text-charcoal-soft leading-relaxed">
                          On a live listing page, submitting a report flags the item for campus moderators to review.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <Link to="/safety" onClick={closePopover} className="font-semibold text-river hover:underline">
                        Read campus safety tips
                      </Link>
                      <button type="button" onClick={closePopover} className="font-medium text-charcoal-muted hover:text-maroon">
                        Close
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <legend className="sr-only">Select a reason</legend>
                      {REPORT_REASONS.map((reason) => {
                        const active = selectedReason === reason;
                        return (
                          <label key={reason} className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${active ? "border-maroon bg-maroon/10 text-maroon-deep" : "border-sandstone-light bg-ivory text-charcoal-soft hover:border-brass"}`}>
                            <input type="radio" name="report-reason" value={reason} checked={active} onChange={() => setSelectedReason(reason)} className="accent-maroon" />
                            {reason}
                          </label>
                        );
                      })}
                    </fieldset>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link to="/safety" onClick={closePopover} className="text-xs font-semibold text-river hover:underline">Safety tips</Link>
                      <div className="flex gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={closePopover}>Cancel</Button>
                        <Button type="submit" variant="default" size="sm">Preview submit</Button>
                      </div>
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
    <div className="relative mx-auto max-w-2xl">
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-sandstone bg-ivory p-4 sm:p-5 shadow-card">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sandstone-light bg-ivory-pure text-maroon">
            <Speaker className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brass-dark">
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              Safety demo · Interactive preview
            </p>
            <h4 className="truncate font-editorial text-xl font-semibold text-maroon-deep">
              {REPORT_DEMO_LISTING.title} · {REPORT_DEMO_LISTING.price}
            </h4>
            <p className="flex items-center gap-1 text-xs text-charcoal-muted">
              <MapPin className="h-3 w-3 text-brass-dark" aria-hidden="true" />
              {REPORT_DEMO_LISTING.seller} · {REPORT_DEMO_LISTING.hostelName} (sample listing)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <Link to="/safety" className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-sandstone bg-ivory-pure px-3.5 text-xs font-semibold text-charcoal-soft transition-colors hover:border-maroon hover:text-maroon">
            Safety tips
          </Link>
          <button ref={triggerRef} type="button" onClick={handleOpen} aria-expanded={open} aria-haspopup="dialog" className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-maroon px-4 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-maroon-deep">
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            Report (Demo)
          </button>
        </div>
      </div>

      {popoverPortal}
    </div>
  );
}
