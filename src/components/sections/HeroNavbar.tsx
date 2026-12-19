import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CENTER_LINKS = [
  { label: "Browse", href: "#browse" },
  { label: "Requests", href: "#requests" },
  { label: "How it works", href: "#how-it-works" },
];

interface HeroNavbarProps {
  onScrollTop?: () => void;
}

export function HeroNavbar({ onScrollTop }: HeroNavbarProps) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastY = useRef(0);

  const handleTopClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onScrollTop) return;
    e.preventDefault();
    setMenuOpen(false);
    onScrollTop();
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 30);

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

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        hidden ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100",
        scrolled
          ? "bg-[#0a0a0f]/75 backdrop-blur-xl border-b border-white/[0.08] py-3.5"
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

        {/* Center: Links */}
        <div className="hidden md:flex items-center gap-8 rounded-full border border-white/[0.08] bg-[#12121a]/55 px-6 py-2 backdrop-blur-md">
          {CENTER_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-[#d4d4d8] transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Right: Login + Glowing Get Started */}
        <div className="hidden md:flex items-center gap-3">
          <a
            href="#hero"
            onClick={handleTopClick}
            className="px-3.5 py-2 text-sm font-medium text-[#d4d4d8] transition-colors hover:text-white"
          >
            Login
          </a>
          <a href="#get-started">
            <Button
              variant="gradient"
              size="sm"
              className="h-10 px-5 rounded-full shadow-[0_0_24px_-4px_rgba(255,122,24,0.65)] hover:shadow-[0_0_32px_-2px_rgba(124,58,237,0.85)]"
            >
              Get Started
            </Button>
          </a>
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
              {CENTER_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-[#f5f5f7] hover:bg-white/[0.06]"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#hero"
                onClick={handleTopClick}
                className="rounded-xl px-4 py-3 text-sm font-medium text-[#d4d4d8] hover:bg-white/[0.06]"
              >
                Login
              </a>
              <a
                href="#get-started"
                onClick={() => setMenuOpen(false)}
                className="mt-2 block"
              >
                <Button variant="gradient" className="w-full rounded-xl">
                  Get Started
                </Button>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
