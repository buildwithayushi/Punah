import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const CENTER_LINKS = [
  { label: "Browse", href: "#problem-solution", sectionId: "problem-solution" },
  { label: "How it works", href: "#live-availability", sectionId: "live-availability" },
  { label: "Trust", href: "#trust-reputation", sectionId: "trust-reputation" },
];

interface HeroNavbarProps {
  onScrollTop?: () => void;
}

export function HeroNavbar({ onScrollTop }: HeroNavbarProps) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const lastY = useRef(0);
  const mobileSheetRef = useRef<HTMLDivElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();

  // Close mobile sheet on Escape and trap Tab focus inside the sheet
  useEffect(() => {
    if (!menuOpen) return;
    const sheet = mobileSheetRef.current;
    const focusables = sheet
      ? Array.from(
          sheet.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
      : [];
    focusables[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && focusables.length > 0) {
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

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Both CTAs funnel everyone to the single Google sign-in screen (/signup is
  // the same screen). Signed-in visitors skip straight to the app instead.
  const goToAuth = (target: "/login" | "/signup") => {
    setMenuOpen(false);
    navigate(isLoggedIn ? "/browse" : target);
  };

  const handleTopClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onScrollTop) return;
    e.preventDefault();
    setMenuOpen(false);
    setActiveId(null);
    onScrollTop();
  };

  // Update the URL hash only on explicit nav link clicks (not during normal scrolling)
  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    sectionId: string
  ) => {
    e.preventDefault();
    setMenuOpen(false);
    setActiveId(sectionId);
    window.history.replaceState(null, "", href);
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  // Hide on scroll down, reveal on scroll up
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 30);

      if (y < 240) {
        setActiveId(null);
      }

      if (y > 90 && y > lastY.current + 6) {
        setHidden(true);
        setMenuOpen(false);
      } else if (y < lastY.current - 6 || y < 50) {
        setHidden(false);
      }
      lastY.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Scroll-spy: highlight a nav link ONLY while its own section is in view
  useEffect(() => {
    const sections = CENTER_LINKS.map((l) =>
      document.getElementById(l.sectionId)
    ).filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const updateActive = () => {
      const probe = window.scrollY + window.innerHeight * 0.42;
      let matched: string | null = null;
      for (const sec of sections) {
        const top = sec.offsetTop;
        const bottom = top + sec.offsetHeight;
        if (probe >= top && probe < bottom) {
          matched = sec.id;
          break;
        }
      }
      setActiveId(matched);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        hidden ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100",
        scrolled
          ? "bg-[#04070f]/78 backdrop-blur-xl border-b border-[#bae6fd]/12 py-3.5"
          : "bg-transparent py-5"
      )}
    >
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8"
        aria-label="Primary navigation"
      >
        {/* Left: Logo / Wordmark */}
        <a
          href="#hero"
          onClick={handleTopClick}
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed]"
        >
          <Wordmark size="md" />
        </a>

        {/* Center: Floating frosted pill links with active scroll-spy highlight */}
        <div className="hidden md:flex items-center gap-2 rounded-full border border-[#bae6fd]/18 bg-[#0c162a]/60 p-1.5 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(224,242,254,0.12)]">
          {CENTER_LINKS.map((link) => {
            const isActive = activeId === link.sectionId;
            return (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#38bdf8]/18 text-[#e0f2fe] shadow-[inset_0_1px_0_rgba(224,242,254,0.18)]"
                    : "text-[#94a3b8] hover:text-[#f0f7ff]"
                )}
                aria-current={isActive ? "true" : undefined}
              >
                {link.label}
              </a>
            );
          })}
        </div>

        {/* Right: Login + Glowing Get Started */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={() => goToAuth("/login")}
            className="px-3.5 py-2 text-sm font-medium text-[#d4d4d8] transition-colors hover:text-white"
          >
            {isLoggedIn ? "Open app" : "Login"}
          </button>
          <Button
            variant="gradient"
            size="sm"
            onClick={() => goToAuth("/signup")}
            className="h-10 px-5 rounded-full shadow-[0_0_24px_-4px_rgba(255,122,24,0.65)] hover:shadow-[0_0_32px_-2px_rgba(124,58,237,0.85)]"
          >
            Get Started
          </Button>
        </div>

        {/* Mobile Menu Trigger (>=44px tap target) */}
        <button
          ref={menuTriggerRef}
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#12121a]/85 text-[#f5f5f7] backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-sheet"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Full-height Opaque Mobile Menu Sheet with Focus Trap */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-sheet"
            ref={mobileSheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden fixed inset-0 z-[80] flex flex-col justify-between bg-[#0b0a12] backdrop-blur-md px-6 pt-5 pb-8"
          >
            {/* Top row: Brand + Close button */}
            <div className="flex items-center justify-between border-b border-[#5b4630]/55 pb-4">
              <Wordmark size="md" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  menuTriggerRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#5b4630] bg-[#17141d] text-[#f4efe6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Large >=48px Links */}
            <div className="flex flex-col gap-2 my-auto py-8">
              {CENTER_LINKS.map((link) => {
                const isActive = activeId === link.sectionId;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                    className={cn(
                      "flex min-h-[52px] items-center rounded-xl border px-4 font-display text-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]",
                      isActive
                        ? "border-[#5b4630] bg-[#17141d] text-[#ffd23f]"
                        : "border-transparent text-[#f4efe6] hover:bg-white/[0.06]"
                    )}
                  >
                    {link.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => goToAuth("/login")}
                className="flex min-h-[52px] items-center rounded-xl px-4 text-left font-display text-lg font-semibold text-[#b9ad9f] hover:bg-white/[0.06] hover:text-[#f4efe6]"
              >
                {isLoggedIn ? "Open app" : "Login"}
              </button>
            </div>

            {/* Bottom CTA */}
            <div className="border-t border-[#5b4630]/55 pt-5">
              <Button
                variant="gradient"
                size="lg"
                onClick={() => goToAuth("/signup")}
                className="min-h-[52px] w-full rounded-full text-base font-bold"
              >
                Get Started
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
