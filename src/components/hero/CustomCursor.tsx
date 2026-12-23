import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

/**
 * Minimal crisp monochrome + emerald cursor for fine pointers on the landing page.
 */
export function CustomCursor() {
  const reduced = usePrefersReducedMotion();
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced || typeof window === "undefined") {
      setEnabled(false);
      return;
    }

    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [reduced]);

  useEffect(() => {
    if (!enabled) return;

    document.body.classList.add("landing-custom-cursor");

    const target = { x: -100, y: -100 };
    const ring = { x: -100, y: -100 };
    let isHovering = false;
    let isVisible = false;
    let rafId = 0;

    const updateHoverState = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y) as HTMLElement | null;
      const onInteractive = Boolean(
        el?.closest("a, button, [role='button'], summary")
      );
      if (onInteractive !== isHovering) {
        isHovering = onInteractive;
        if (ringRef.current) {
          if (isHovering) {
            ringRef.current.style.width = "36px";
            ringRef.current.style.height = "36px";
            ringRef.current.style.borderColor = "rgba(16, 185, 129, 0.7)";
            ringRef.current.style.backgroundColor = "rgba(16, 185, 129, 0.06)";
          } else {
            ringRef.current.style.width = "26px";
            ringRef.current.style.height = "26px";
            ringRef.current.style.borderColor = "rgba(250, 250, 250, 0.28)";
            ringRef.current.style.backgroundColor = "transparent";
          }
        }
      }
    };

    const onMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!isVisible) {
        isVisible = true;
        ring.x = target.x;
        ring.y = target.y;
        setVisible(true);
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) translate(-50%, -50%)`;
      }
      updateHoverState(target.x, target.y);
    };

    const onScroll = () => {
      if (isVisible) updateHoverState(target.x, target.y);
    };

    const onLeave = () => {
      isVisible = false;
      setVisible(false);
    };

    const onEnter = () => {
      if (target.x >= 0 && target.y >= 0) {
        isVisible = true;
        setVisible(true);
      }
    };

    const animate = () => {
      ring.x += (target.x - ring.x) * 0.34;
      ring.y += (target.y - ring.y) * 0.34;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);
    rafId = requestAnimationFrame(animate);

    return () => {
      document.body.classList.remove("landing-custom-cursor");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[9999] transition-opacity duration-150 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-[26px] w-[26px] rounded-full border border-[#FAFAFA]/28 transition-[width,height,border-color,background-color] duration-150 will-change-transform"
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-[5px] w-[5px] rounded-full bg-[#FAFAFA] will-change-transform"
      />
    </div>
  );
}
