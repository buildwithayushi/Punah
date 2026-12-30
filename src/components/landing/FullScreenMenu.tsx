import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Plus, X } from "lucide-react";
import { PunahMark } from "@/components/brand/PunahMark";
import { VaranasiLiveClock } from "@/components/landing/CampusTelemetry";
import { useAuth } from "@/context/AuthContext";

interface FullScreenMenuProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

const MENU_LINKS: Array<{
  num: string;
  label: string;
  sanskrit: string;
  to: string;
  sectionId?: string;
  preview: string;
  caption: string;
}> = [
  {
    num: "01",
    label: "Marketplace",
    sanskrit: "पण्यशाला",
    to: "/browse",
    preview: "/images/prod-kettle.webp",
    caption: "Filter kettles, cycles, books, chairs & hostel gear",
  },
  {
    num: "02",
    label: "Categories",
    sanskrit: "श्रेणयः",
    to: "/#categories",
    sectionId: "categories",
    preview: "/images/prod-books.webp",
    caption: "Browse books, calculators, cycles, electronics & more",
  },
  {
    num: "03",
    label: "How It Works",
    sanskrit: "विधिः",
    to: "/#how-it-works",
    sectionId: "how-it-works",
    preview: "/images/campus-corridor.webp",
    caption: "24h/48h holds, public campus handoffs & zero commission",
  },
  {
    num: "04",
    label: "Campus Guide",
    sanskrit: "नियमाः",
    to: "/safety",
    preview: "/images/hero-fallback.webp",
    caption: "Verified @itbhu.ac.in rules & public handoff checklist",
  },
  {
    num: "05",
    label: "Requests",
    sanskrit: "अपेक्षाः",
    to: "/requests",
    preview: "/images/philosophy-handoff.webp",
    caption: "Post what you need with keyword-based matching",
  },
];

/**
 * Full-screen editorial navigation overlay rendered in a document.body portal
 * so ancestor backdrop-filter / transform rules (e.g. fixed blurred headers)
 * can never trap or clip it.
 */
export function FullScreenMenu({
  open,
  onClose,
  returnFocusRef,
}: FullScreenMenuProps) {
  const [hoveredIdx, setHoveredIdx] = useState(0);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn } = useAuth();
  const current = MENU_LINKS[hoveredIdx] || MENU_LINKS[0];

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus inside the dialog for keyboard accessibility
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        returnFocusRef?.current?.focus();
        return;
      }
      if (e.key === "Tab" && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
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
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, returnFocusRef]);

  const handleClose = () => {
    onClose();
    returnFocusRef?.current?.focus();
  };

  const handleLink = (to: string, sectionId?: string) => {
    onClose();
    if (sectionId && location.pathname === "/") {
      window.history.replaceState(null, "", `#${sectionId}`);
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 60);
      return;
    }
    navigate(to);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-label="Full navigation menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[120] flex flex-col justify-between bg-maroon-darker text-ivory overflow-y-auto"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.16]"
            style={{
              backgroundImage:
                "radial-gradient(rgba(207, 168, 105, 0.6) 1px, transparent 1px)",
              backgroundSize: "22px 22px",
            }}
          />

          {/* Top Bar */}
          <div className="relative flex shrink-0 items-center justify-between px-5 py-4 sm:px-10 sm:py-5 border-b border-brass/20">
            <div className="flex items-center gap-3">
              <PunahMark className="h-8 w-8" variant="brass" />
              <div className="leading-none">
                <span className="font-editorial text-2xl font-semibold tracking-[0.08em] text-ivory">
                  PUNAH{" "}
                  <span className="font-devanagari text-sm text-brass-pale">पुनः</span>
                </span>
                <div className="mt-0.5 text-[9px] font-mono uppercase tracking-[0.22em] text-ivory/60">
                  IIT (BHU) Community
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:block">
                <VaranasiLiveClock variant="dark" />
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={handleClose}
                aria-label="Close navigation menu"
                className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-brass/45 text-brass-pale hover:bg-brass hover:text-maroon-deep transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-pale"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Center Two-Column Editorial Links + Live Preview */}
          <div className="relative mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-5 py-6 sm:px-10 sm:py-10 lg:grid-cols-12">
            <nav
              aria-label="Overlay navigation"
              className="flex flex-col divide-y divide-brass/20 lg:col-span-7"
            >
              {MENU_LINKS.map((link, idx) => (
                <button
                  key={link.label}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => handleLink(link.to, link.sectionId)}
                  className="group flex w-full items-center justify-between py-3.5 sm:py-4.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-pale rounded-md"
                >
                  <div className="flex items-baseline gap-3.5 sm:gap-6">
                    <span className="font-mono text-xs text-brass-pale/80 tabular-nums">
                      {link.num}
                    </span>
                    <span className="font-editorial text-[32px] sm:text-5xl lg:text-6xl font-medium leading-tight tracking-tight text-ivory transition-all duration-200 group-hover:translate-x-2 group-hover:italic group-hover:text-brass-pale">
                      {link.label}
                    </span>
                    <span className="hidden sm:inline font-devanagari text-sm text-ivory/50 group-hover:text-brass-pale/90">
                      {link.sanskrit}
                    </span>
                  </div>
                  <ArrowUpRight className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-brass-pale/60 transition-all group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-brass-light" />
                </button>
              ))}
            </nav>

            <div className="hidden lg:block lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-t-[200px] rounded-b-2xl border border-brass/40 bg-maroon-deep shadow-heritage">
                {MENU_LINKS.map((item, idx) => (
                  <motion.img
                    key={item.label}
                    src={item.preview}
                    alt={item.label}
                    initial={false}
                    animate={{
                      opacity: idx === hoveredIdx ? 1 : 0,
                      scale: idx === hoveredIdx ? 1 : 1.06,
                    }}
                    transition={{ duration: 0.4 }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-maroon-darker/85 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-6 right-6">
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-brass-pale">
                    {current.num} • {current.label}
                  </div>
                  <div className="mt-1 font-editorial text-2xl text-ivory">
                    {current.caption}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="relative shrink-0 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between border-t border-brass/20 px-5 py-5 sm:px-10 text-xs text-ivory/80">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => handleLink("/sell")}
                className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-brass px-5 py-2.5 text-sm font-semibold text-maroon-deep hover:bg-brass-light transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>List an item</span>
              </button>
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => handleLink("/dashboard")}
                  className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center rounded-full border border-brass/50 px-5 py-2.5 text-sm font-semibold text-ivory hover:bg-brass/15 transition-colors"
                >
                  Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleLink("/login")}
                    className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center rounded-full border border-brass/50 px-5 py-2.5 text-sm font-medium text-ivory hover:bg-brass/15 transition-colors"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLink("/signup")}
                    className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-full bg-ivory px-5 py-2.5 text-sm font-semibold text-maroon-deep hover:bg-brass-pale transition-colors"
                  >
                    Get Started
                  </button>
                </>
              )}
              <span className="hidden xl:inline font-mono text-[10px] uppercase tracking-[0.2em]">
                @itbhu.ac.in verified
              </span>
            </div>
            <div className="font-devanagari text-xs sm:text-sm text-brass-pale/85">
              वस्तूनां पुनः उपयोगः • IIT (BHU), Varanasi
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
