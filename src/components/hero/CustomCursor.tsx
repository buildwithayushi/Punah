import { useEffect, useRef, useState } from "react";
import { useIsMobile, usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

export function CustomCursor() {
  const isMobile = useIsMobile(768);
  const reduced = usePrefersReducedMotion();
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isMobile || reduced) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: target.x, y: target.y };
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      setVisible(true);
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) translate(-50%, -50%)`;
      }
      const el = e.target as HTMLElement | null;
      setHovering(Boolean(el?.closest("a, button, [role='button']")));
    };

    const onLeave = () => setVisible(false);

    const animate = () => {
      ring.x += (target.x - ring.x) * 0.24;
      ring.y += (target.y - ring.y) * 0.24;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%) scale(${hovering ? 1.55 : 1})`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [isMobile, reduced, hovering]);

  if (isMobile || reduced) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[90] transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Trailing glowing halo ring */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-10 w-10 rounded-full border border-[#ff7a18]/55 bg-[#7c3aed]/10 shadow-[0_0_24px_rgba(124,58,237,0.45)] transition-[border-color,background-color] duration-200 will-change-transform"
        style={{
          borderColor: hovering
            ? "rgba(255, 122, 24, 0.9)"
            : "rgba(167, 139, 250, 0.55)",
        }}
      />
      {/* Crisp inner dot */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full bg-[#ff7a18] shadow-[0_0_10px_#ff7a18] will-change-transform"
      />
    </div>
  );
}
