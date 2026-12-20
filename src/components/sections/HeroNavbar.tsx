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
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();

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

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-[#12121a]/75 text-[#f5f5f7] backdrop-blur-md"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="md:hidden mx-4 mt-2 rounded-2xl border border-white/10 bg-[#12121a]/95 p-4 backdrop-blur-xl shadow-2xl"
          >
            <div className="flex flex-col gap-1">
              {CENTER_LINKS.map((link) => {
                const isActive = activeId === link.sectionId;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href, link.sectionId)}
                    className={cn(
                      "rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-white/10 text-white"
                        : "text-[#d4d4d8] hover:bg-white/[0.06]"
                    )}
                  >
                    {link.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => goToAuth("/login")}
                className="rounded-xl px-4 py-3 text-left text-sm font-medium text-[#d4d4d8] hover:bg-white/[0.06]"
              >
                {isLoggedIn ? "Open app" : "Login"}
              </button>
              <Button
                variant="gradient"
                onClick={() => goToAuth("/signup")}
                className="mt-2 w-full rounded-xl"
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
