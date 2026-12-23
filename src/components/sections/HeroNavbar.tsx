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

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);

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
          ? "bg-[#09090B]/88 backdrop-blur-xl border-b border-white/[0.08] py-3.5"
          : "bg-transparent py-5"
      )}
    >
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8"
        aria-label="Primary navigation"
      >
        <a
          href="#hero"
          onClick={handleTopClick}
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <Wordmark size="md" />
        </a>

        {/* Center pill nav */}
        <div className="hidden md:flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#121215]/90 p-1 backdrop-blur-xl">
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
                    ? "bg-white/[0.08] text-[#FAFAFA]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                )}
                aria-current={isActive ? "true" : undefined}
              >
                {link.label}
              </a>
            );
          })}
        </div>

        {/* Right: Login + Solid White Get Started */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={() => goToAuth("/login")}
            className="px-3.5 py-2 text-sm font-medium text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
          >
            {isLoggedIn ? "Open app" : "Login"}
          </button>
          <Button
            variant="default"
            size="sm"
            onClick={() => goToAuth("/signup")}
            className="h-9 px-5 rounded-full"
          >
            Get Started
          </Button>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          ref={menuTriggerRef}
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121215] text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-sheet"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Menu Sheet */}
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
            className="md:hidden fixed inset-0 z-[80] flex flex-col justify-between bg-[#09090B] px-6 pt-5 pb-8"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <Wordmark size="md" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  menuTriggerRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121215] text-[#FAFAFA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2 my-auto py-8">
              {CENTER_LINKS.map((link) => {
                const isActive = activeId === link.sectionId;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                    className={cn(
                      "flex min-h-[52px] items-center rounded-xl border px-4 font-display text-lg font-semibold transition-colors",
                      isActive
                        ? "border-[#10B981]/35 bg-[#121215] text-[#FAFAFA]"
                        : "border-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#FAFAFA]"
                    )}
                  >
                    {link.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => goToAuth("/login")}
                className="flex min-h-[52px] items-center rounded-xl px-4 text-left font-display text-lg font-semibold text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#FAFAFA]"
              >
                {isLoggedIn ? "Open app" : "Login"}
              </button>
            </div>

            <div className="border-t border-white/[0.08] pt-5">
              <Button
                variant="default"
                size="lg"
                onClick={() => goToAuth("/signup")}
                className="min-h-[52px] w-full rounded-full text-base font-semibold"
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
