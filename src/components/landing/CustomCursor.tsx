import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/**
 * Contextual labeled brass cursor badge for desktop fine-pointer devices.
 * Disabled on touch devices and when prefers-reduced-motion is enabled.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const springX = useSpring(mouseX, { stiffness: 420, damping: 32, mass: 0.4 });
  const springY = useSpring(mouseY, { stiffness: 420, damping: 32, mass: 0.4 });

  useEffect(() => {
    const fine = window.matchMedia?.("(pointer: fine)").matches;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);
      const target = (e.target as HTMLElement | null)?.closest?.("[data-cursor]");
      setLabel(target ? target.getAttribute("data-cursor") : null);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [mouseX, mouseY]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: springX, y: springY }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: label ? 1 : 0.72,
      }}
      transition={{ duration: 0.16 }}
      className="pointer-events-none fixed top-0 left-0 z-[90] -translate-x-1/2 -translate-y-1/2 hidden lg:flex items-center justify-center"
    >
      {label ? (
        <span className="whitespace-nowrap rounded-full border border-brass-pale/70 bg-maroon-darker/95 px-3 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-brass-pale shadow-brass backdrop-blur-sm">
          {label}
        </span>
      ) : (
        <span className="h-3.5 w-3.5 rounded-full border border-brass/75 bg-brass/15 backdrop-blur-[1px]" />
      )}
    </motion.div>
  );
}
