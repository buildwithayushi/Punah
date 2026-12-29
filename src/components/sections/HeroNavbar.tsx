import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Plus, Search, User } from "lucide-react";
import { PunahMark } from "@/components/brand/PunahMark";
import { FullScreenMenu } from "@/components/landing/FullScreenMenu";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const CENTER_LINKS: Array<
  | { label: string; href: string; sectionId: string; isRoute?: false }
  | { label: string; to: string; isRoute: true }
> = [
  { label: "Marketplace", to: "/browse", isRoute: true },
  { label: "Categories", href: "#categories", sectionId: "categories" },
  { label: "How It Works", href: "#how-it-works", sectionId: "how-it-works" },
  { label: "Campus Guide", href: "#trust", sectionId: "trust" },
  { label: "Requests", to: "/requests", isRoute: true },
];

interface HeroNavbarProps {
  onScrollTop?: () => void;
}

export function HeroNavbar({ onScrollTop }: HeroNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isHome = location.pathname === "/";
  const isDarkHero = isHome && !scrolled;

  const goToAuth = (target: "/login" | "/signup") => {
    setMenuOpen(false);
    navigate(isLoggedIn ? "/dashboard" : target);
  };

  const handleTopClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMenuOpen(false);
    setActiveId(null);
    if (!isHome) {
      e.preventDefault();
      navigate("/");
      return;
    }
    if (!onScrollTop) return;
    e.preventDefault();
    onScrollTop();
  };

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    sectionId: string
  ) => {
    e.preventDefault();
    setMenuOpen(false);
    if (!isHome) {
      navigate(`/${href}`);
      return;
    }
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
    if (!isHome) {
      setActiveId(null);
      return;
    }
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
  }, [isHome]);

  return (
    <>
      <header
        style={!isDarkHero ? { backgroundColor: "rgba(250, 245, 236, 0.96)" } : undefined}
        className={cn(
          "fixed top-0 left-0 right-0 z-40 transition-all duration-300",
          isDarkHero
            ? "bg-maroon-deep/55 backdrop-blur-md border-b border-brass/20 text-ivory"
            : "backdrop-blur-xl border-b border-sandstone/80 text-charcoal shadow-sm"
        )}
      >
      <div className="mx-auto flex h-16 sm:h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Wordmark + Devanagari */}
        <a
          href="#hero"
          onClick={handleTopClick}
          className="group flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brass rounded-md"
        >
          <PunahMark
            className="h-8 w-8 transition-transform duration-300 group-hover:scale-105"
            variant={isDarkHero ? "brass" : "dark"}
          />
          <div className="leading-none">
            <div className="flex items-baseline gap-2">
              <span
                className={cn(
                  "font-editorial text-2xl font-semibold tracking-[0.06em]",
                  isDarkHero ? "text-ivory" : "text-maroon-deep"
                )}
              >
                PUNAH
              </span>
              <span
                className={cn(
                  "font-devanagari text-sm",
                  isDarkHero ? "text-brass-pale" : "text-brass-dark"
                )}
              >
                पुनः
              </span>
            </div>
            <div
              className={cn(
                "hidden sm:block mt-0.5 text-[9px] font-mono uppercase tracking-[0.22em]",
                isDarkHero ? "text-ivory/60" : "text-charcoal-muted"
              )}
            >
              IIT (BHU) Community
            </div>
          </div>
        </a>

        {/* Center: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          {CENTER_LINKS.map((link) => {
            if (link.isRoute) {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative py-1 text-[13px] font-medium tracking-[0.02em] transition-colors",
                    isDarkHero
                      ? active
                        ? "text-brass-pale"
                        : "text-ivory/80 hover:text-ivory"
                      : active
                      ? "text-maroon font-semibold"
                      : "text-charcoal-soft hover:text-maroon"
                  )}
                >
                  {link.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 -bottom-1 h-[1.5px]",
                        isDarkHero ? "bg-brass-light" : "bg-maroon"
                      )}
                    />
                  )}
                </Link>
              );
            }
            const active = isHome && activeId === link.sectionId;
            return (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "relative py-1 text-[13px] font-medium tracking-[0.02em] transition-colors",
                  isDarkHero
                    ? active
                      ? "text-brass-pale"
                      : "text-ivory/80 hover:text-ivory"
                    : active
                    ? "text-maroon font-semibold"
                    : "text-charcoal-soft hover:text-maroon"
                )}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 -bottom-1 h-[1.5px]",
                      isDarkHero ? "bg-brass-light" : "bg-maroon"
                    )}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/browse"
            title="Search marketplace"
            aria-label="Search marketplace"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
              isDarkHero
                ? "border-brass/30 text-ivory/85 hover:border-brass hover:bg-brass/15"
                : "border-sandstone-light text-charcoal-soft hover:border-maroon/40 hover:bg-ivory-warm"
            )}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            to="/sell"
            className={cn(
              "hidden sm:inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold tracking-[0.01em] transition-all",
              isDarkHero
                ? "bg-brass text-maroon-deep hover:bg-brass-light shadow-brass"
                : "bg-maroon text-ivory hover:bg-maroon-deep shadow-card"
            )}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>List an item</span>
          </Link>

          {isLoggedIn ? (
            <Link
              to="/dashboard"
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[12px] font-semibold transition-colors",
                isDarkHero
                  ? "border-brass/45 bg-maroon-darker/60 text-ivory hover:border-brass hover:bg-brass/15"
                  : "border-maroon/30 bg-ivory-pure text-maroon hover:bg-maroon/5"
              )}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => goToAuth("/login")}
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-colors",
                  isDarkHero
                    ? "border-brass/45 text-ivory hover:bg-brass/15"
                    : "border-maroon/30 text-maroon hover:bg-maroon/5"
                )}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={() => goToAuth("/signup")}
                className={cn(
                  "hidden sm:inline-flex items-center justify-center rounded-full px-4 py-2 text-[12px] font-semibold transition-all",
                  isDarkHero
                    ? "bg-ivory text-maroon-deep hover:bg-brass-pale"
                    : "bg-brass text-maroon-deep hover:bg-brass-light shadow-brass"
                )}
              >
                Get Started
              </button>
            </>
          )}

          {/* Fullscreen Editorial Menu Toggle */}
          <button
            ref={menuTriggerRef}
            type="button"
            onClick={() => setMenuOpen(true)}
            data-cursor="MENU"
            aria-label="Open full navigation menu"
            aria-expanded={menuOpen}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
              isDarkHero
                ? "border-brass/35 text-ivory hover:bg-brass/15"
                : "border-sandstone-light text-charcoal hover:border-maroon/40 hover:bg-ivory-warm"
            )}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>
      </header>

      <FullScreenMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        returnFocusRef={menuTriggerRef}
      />
    </>
  );
}
