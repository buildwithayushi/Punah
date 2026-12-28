import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Menu, Search, X } from "lucide-react";
import { PunahMark } from "@/components/brand/PunahMark";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const CENTER_LINKS: Array<
  | { label: string; href: string; sectionId: string; isRoute?: false }
  | { label: string; to: string; isRoute: true }
> = [
  { label: "Categories", href: "#categories", sectionId: "categories" },
  { label: "How it works", href: "#how-it-works", sectionId: "how-it-works" },
  { label: "Trust", href: "#trust", sectionId: "trust" },
  { label: "Requests", to: "/requests", isRoute: true },
];

interface HeroNavbarProps {
  onScrollTop?: () => void;
}

/**
 * Floating rounded pill navbar in Punah maroon / cream / gold design language.
 * Keeps existing anchors, routes, auth state (/login, /signup, /dashboard), and
 * search icon routing straight to /browse. No sample profile, no bottom mobile nav.
 */
export function HeroNavbar({ onScrollTop }: HeroNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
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
    navigate(isLoggedIn ? "/dashboard" : target);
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
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 36);
      if (y < 240) setActiveId(null);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sectionLinks = CENTER_LINKS.filter(
      (l): l is { label: string; href: string; sectionId: string } => !l.isRoute
    );
    const sections = sectionLinks
      .map((l) => document.getElementById(l.sectionId))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const updateActive = () => {
      const probe = window.scrollY + window.innerHeight * 0.4;
      let matched: string | null = null;
      for (const sec of sections) {
        if (probe >= sec.offsetTop && probe < sec.offsetTop + sec.offsetHeight) {
          matched = sec.id;
          break;
        }
      }
      setActiveId(matched);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    return () => window.removeEventListener("scroll", updateActive);
  }, []);

  const isDarkHero = !scrolled;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <nav
        aria-label="Primary navigation"
        className={cn(
          "pointer-events-auto mx-auto flex h-14 sm:h-[62px] max-w-6xl items-center justify-between rounded-full border px-4 sm:px-6 backdrop-blur-xl transition-colors duration-200",
          isDarkHero
            ? "border-brass/30 bg-maroon-deep/75 text-ivory shadow-[0_14px_38px_-14px_rgba(29,10,17,0.7)]"
            : "border-sandstone bg-ivory-pure/95 text-charcoal shadow-heritage"
        )}
      >
        <a
          href="#hero"
          onClick={handleTopClick}
          className="group flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
        >
          <PunahMark
            className="h-7 w-7 sm:h-8 sm:w-8 transition-transform duration-300 group-hover:scale-105"
            variant={isDarkHero ? "brass" : "dark"}
          />
          <span className="flex items-baseline gap-1.5 leading-none">
            <span
              className={cn(
                "font-editorial text-xl sm:text-2xl font-semibold tracking-[0.06em]",
                isDarkHero ? "text-ivory" : "text-maroon-deep"
              )}
            >
              PUNAH
            </span>
            <span
              className={cn(
                "font-devanagari text-xs sm:text-sm",
                isDarkHero ? "text-brass-pale" : "text-brass-dark"
              )}
            >
              पुनः
            </span>
          </span>
        </a>

        <div className="hidden md:flex items-center gap-6 lg:gap-7">
          {CENTER_LINKS.map((link) => {
            if (link.isRoute) {
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  className={cn(
                    "relative py-1 text-[13px] font-medium tracking-[0.02em] transition-colors",
                    isDarkHero
                      ? "text-ivory/80 hover:text-ivory"
                      : "text-charcoal-soft hover:text-maroon"
                  )}
                >
                  {link.label}
                </Link>
              );
            }
            const isActive = activeId === link.sectionId;
            return (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative py-1 text-[13px] font-medium tracking-[0.02em] transition-colors",
                  isDarkHero
                    ? isActive
                      ? "text-brass-pale"
                      : "text-ivory/80 hover:text-ivory"
                    : isActive
                    ? "text-maroon font-semibold"
                    : "text-charcoal-soft hover:text-maroon"
                )}
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 -bottom-0.5 h-[1.5px]",
                      isDarkHero ? "bg-brass-light" : "bg-maroon"
                    )}
                  />
                )}
              </a>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/browse"
            aria-label="Browse and search items"
            title="Browse items"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
              isDarkHero
                ? "border-brass/35 text-ivory/85 hover:border-brass hover:bg-brass/15"
                : "border-sandstone text-charcoal-soft hover:border-maroon hover:text-maroon"
            )}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>

          {isLoggedIn ? (
            <Link
              to="/dashboard"
              className={cn(
                "hidden md:inline-flex items-center justify-center rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-all",
                isDarkHero
                  ? "bg-brass text-maroon-deep hover:bg-brass-light"
                  : "bg-maroon text-ivory hover:bg-maroon-deep"
              )}
            >
              Dashboard
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => goToAuth("/login")}
                className={cn(
                  "hidden md:inline-flex items-center rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                  isDarkHero
                    ? "border-brass/45 text-ivory hover:bg-brass/15"
                    : "border-maroon/30 text-maroon hover:bg-maroon/5"
                )}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => goToAuth("/signup")}
                className={cn(
                  "hidden md:inline-flex items-center justify-center rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-all",
                  isDarkHero
                    ? "bg-brass text-maroon-deep hover:bg-brass-light shadow-brass"
                    : "bg-maroon text-ivory hover:bg-maroon-deep shadow-card"
                )}
              >
                Get Started
              </button>
            </>
          )}

          <button
            ref={menuTriggerRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={cn(
              "md:hidden flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
              isDarkHero
                ? "border-brass/35 text-ivory hover:bg-brass/15"
                : "border-sandstone text-charcoal hover:border-maroon"
            )}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-sheet"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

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
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto md:hidden fixed inset-0 z-[80] flex flex-col justify-between bg-[#1D0A11] text-ivory px-6 pt-5 pb-8"
          >
            <div className="flex items-center justify-between border-b border-brass/25 pb-4">
              <div className="flex items-center gap-2.5">
                <PunahMark className="h-8 w-8" variant="brass" />
                <span className="font-editorial text-2xl font-semibold tracking-[0.06em] text-ivory">
                  PUNAH
                </span>
                <span className="font-devanagari text-sm text-brass-pale">पुनः</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  menuTriggerRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-brass/35 text-ivory hover:bg-brass/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2 my-auto py-8">
              <Link
                to="/browse"
                onClick={() => setMenuOpen(false)}
                className="font-editorial flex min-h-[54px] items-center border-b border-ivory/10 px-2 text-3xl font-medium text-ivory hover:text-brass-pale"
              >
                Browse
              </Link>
              {CENTER_LINKS.map((link) => {
                if (link.isRoute) {
                  return (
                    <Link
                      key={link.label}
                      to={link.to}
                      onClick={() => setMenuOpen(false)}
                      className="font-editorial flex min-h-[54px] items-center border-b border-ivory/10 px-2 text-3xl font-medium text-ivory hover:text-brass-pale"
                    >
                      {link.label}
                    </Link>
                  );
                }
                const isActive = activeId === link.sectionId;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                    className={cn(
                      "font-editorial flex min-h-[54px] items-center border-b border-ivory/10 px-2 text-3xl font-medium transition-colors",
                      isActive ? "text-brass-pale italic" : "text-ivory hover:text-brass-pale"
                    )}
                  >
                    {link.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => goToAuth("/login")}
                className="font-editorial flex min-h-[54px] items-center border-b border-ivory/10 px-2 text-left text-3xl font-medium text-ivory/75 hover:text-brass-pale"
              >
                {isLoggedIn ? "Dashboard" : "Login"}
              </button>
            </div>

            <div className="border-t border-brass/25 pt-5">
              <button
                type="button"
                onClick={() => goToAuth("/signup")}
                className="flex min-h-[52px] w-full items-center justify-center rounded-full bg-brass text-sm font-semibold text-maroon-deep shadow-brass hover:bg-brass-light transition-colors"
              >
                {isLoggedIn ? "Open Dashboard" : "Get Started"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
