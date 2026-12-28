import { useEffect, useRef, useState } from "react";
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
    preview: "/images/prod-kettle.jpg",
    caption: "Filter kettles, cycles, books, chairs & hostel gear",
  },
  {
    num: "02",
    label: "Campus Hubs",
    sanskrit: "संकुलानि",
    to: "/#campus-map",
    sectionId: "campus-map",
    preview: "/images/campus-corridor.jpg",
    caption: "Limbdi Corner, Hyderabad Gate, LTC & VT Lawns",
  },
  {
    num: "03",
    label: "Buyer Requests",
    sanskrit: "अपेक्षाः",
    to: "/requests",
    preview: "/images/prod-books.jpg",
    caption: "Post what you need with keyword-based matching",
  },
  {
    num: "04",
    label: "My Campus Desk",
    sanskrit: "मम स्थानम्",
    to: "/dashboard",
    preview: "/images/philosophy-handoff.jpg",
    caption: "Active holds, listings, saved items & notifications",
  },
  {
    num: "05",
    label: "Safety & Guide",
    sanskrit: "नियमाः",
    to: "/safety",
    preview: "/images/hero-fallback.jpg",
    caption: "Verified @itbhu.ac.in rules & public handoff checklist",
  },
];

/**
 * Full-screen editorial navigation overlay ported from punah-reference.
 * Strictly wired to existing SpotDeal routes — zero Discover link.
 */
export function FullScreenMenu({
  open,
  onClose,
  returnFocusRef,
}: FullScreenMenuProps) {
  const [hoveredIdx, setHoveredIdx] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn } = useAuth();
  const current = MENU_LINKS[hoveredIdx] || MENU_LINKS[0];

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        returnFocusRef?.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, returnFocusRef]);

  const handleLink = (to: string, sectionId?: string) => {
    onClose();
    if (sectionId && location.pathname === "/") {
      window.history.replaceState(null, "", `#${sectionId}`);
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    navigate(to);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-label="Full navigation menu"
          initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
          animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }}
          exit={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-maroon-darker text-ivory overflow-y-auto"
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
          <div className="relative flex items-center justify-between px-5 py-5 sm:px-10 border-b border-brass/20">
            <div className="flex items-center gap-3">
              <PunahMark className="h-8 w-8" variant="brass" />
              <span className="font-editorial text-2xl font-semibold tracking-[0.08em]">
                PUNAH{" "}
                <span className="font-devanagari text-sm text-brass-pale">पुनः</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:block">
                <VaranasiLiveClock variant="dark" />
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  returnFocusRef?.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-brass/40 text-brass-pale hover:bg-brass hover:text-maroon-deep transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Two-Column Editorial Links + Live Preview */}
          <div className="relative mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-5 py-10 sm:px-10 lg:grid-cols-12">
            <nav className="flex flex-col divide-y divide-brass/15 lg:col-span-7">
              {MENU_LINKS.map((link, idx) => (
                <motion.button
                  key={link.label}
                  type="button"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.06 + idx * 0.04, duration: 0.4 }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => handleLink(link.to, link.sectionId)}
                  className="group flex items-center justify-between py-4 sm:py-5 text-left"
                >
                  <div className="flex items-baseline gap-4 sm:gap-6">
                    <span className="font-mono text-xs text-brass-pale/70">
                      {link.num}
                    </span>
                    <span className="font-editorial text-4xl sm:text-6xl font-medium tracking-tight text-ivory transition-all duration-300 group-hover:translate-x-2 group-hover:italic group-hover:text-brass-pale">
                      {link.label}
                    </span>
                    <span className="hidden sm:inline font-devanagari text-sm text-ivory/40 group-hover:text-brass-pale/80">
                      {link.sanskrit}
                    </span>
                  </div>
                  <ArrowUpRight className="h-6 w-6 text-brass/40 transition-all group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-brass-light" />
                </motion.button>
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

          {/* Bottom Strip */}
          <div className="relative flex flex-wrap items-center justify-between gap-4 border-t border-brass/20 px-5 py-5 sm:px-10 text-xs text-ivory/70">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleLink("/sell")}
                className="inline-flex items-center gap-1.5 rounded-full bg-brass px-5 py-2.5 font-semibold text-maroon-deep hover:bg-brass-light transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                List an item
              </button>
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => handleLink("/dashboard")}
                  className="inline-flex items-center rounded-full border border-brass/45 px-4 py-2.5 font-semibold text-ivory hover:bg-brass/15 transition-colors"
                >
                  Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleLink("/login")}
                    className="inline-flex items-center rounded-full border border-brass/45 px-4 py-2.5 font-medium text-ivory hover:bg-brass/15 transition-colors"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLink("/signup")}
                    className="inline-flex items-center rounded-full bg-ivory px-4 py-2.5 font-semibold text-maroon-deep hover:bg-brass-pale transition-colors"
                  >
                    Get Started
                  </button>
                </>
              )}
              <span className="hidden xl:inline font-mono text-[10px] uppercase tracking-[0.2em]">
                @iitbhu.ac.in / @itbhu.ac.in verified
              </span>
            </div>
            <div className="font-devanagari text-sm text-brass-pale/80">
              वस्तूनां पुनः उपयोगः • IIT (BHU), Varanasi
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
