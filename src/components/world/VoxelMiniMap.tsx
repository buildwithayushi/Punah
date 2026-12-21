import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "hero", label: "Camp" },
  { id: "problem-solution", label: "Story" },
  { id: "live-availability", label: "Live" },
  { id: "trust-reputation", label: "Guild" },
  { id: "stats", label: "Stats" },
  { id: "final-cta", label: "Portal" },
];

/**
 * Vertical pixel mini-map fixed on the right edge of the landing page (desktop only).
 * Shows one pixel block dot per section; click to scroll smoothly there.
 */
export function VoxelMiniMap() {
  const [activeId, setActiveId] = useState("hero");

  useEffect(() => {
    const onScroll = () => {
      const probe = window.scrollY + window.innerHeight * 0.42;
      let current = "hero";
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && probe >= el.offsetTop) {
          current = s.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav
      aria-label="Section mini-map"
      className="fixed right-4 top-1/2 z-40 hidden xl:flex -translate-y-1/2 flex-col items-end gap-2.5"
    >
      {SECTIONS.map((sec) => {
        const active = activeId === sec.id;
        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => jumpTo(sec.id)}
            aria-label={`Jump to ${sec.label}`}
            className="group flex items-center gap-2 focus-visible:outline-none"
          >
            <span
              className={`font-pixel text-[9px] uppercase tracking-wider transition-opacity duration-200 ${
                active
                  ? "opacity-100 text-[#ffbf3f]"
                  : "opacity-0 group-hover:opacity-100 text-[#a3b1c2]"
              }`}
            >
              {sec.label}
            </span>
            <span
              className={`block rounded-[2px] border transition-all duration-200 ${
                active
                  ? "h-3 w-3 border-[#fde68a] bg-[#ff9e4f] shadow-[0_0_10px_#ff9e4f]"
                  : "h-2 w-2 border-white/25 bg-[#16181d] group-hover:border-[#ff9e4f]/70 group-hover:bg-[#ff9e4f]/40"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
