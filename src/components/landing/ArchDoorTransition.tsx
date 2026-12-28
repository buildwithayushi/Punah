import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

/**
 * Exact arched door gradient transition from the muse.ai Punah preview (Img 1):
 * fades seamlessly from deep maroon (#521527) into warm cream paper (#f1e8d8)
 * with a centered double-line pointed Indo-Gothic gold arch outline.
 */
export function ArchDoorTransition() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const pathDraw = useTransform(scrollYProgress, [0.05, 0.7], [0.45, 1]);
  const archY = useTransform(scrollYProgress, [0, 1], [18, -14]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative h-64 sm:h-80 w-full overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #521527 0%, #6B2A3A 24%, #A87A7C 54%, #DDD0BE 82%, #F1E8D8 100%)",
      }}
    >
      {/* Subtle architectural dot-grid & vertical hairlines */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(rgba(178,138,74,0.22) 1px, transparent 1px), linear-gradient(to right, rgba(207,168,105,0.12) 1px, transparent 1px)",
          backgroundSize: "24px 24px, 240px 100%",
        }}
      />

      {/* Centered double-line Indo-Gothic pointed arch doorway */}
      <motion.div
        style={{ y: archY }}
        className="absolute inset-x-0 bottom-0 flex justify-center"
      >
        <svg
          viewBox="0 0 260 280"
          className="h-56 w-52 sm:h-72 sm:w-64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer pointed arch */}
          <motion.path
            d="M36 270 V142 C36 86 78 44 130 22 C182 44 224 86 224 142 V270"
            stroke="url(#archGoldOuter)"
            strokeWidth="1.25"
            style={{ pathLength: pathDraw }}
          />
          {/* Inner pointed arch */}
          <motion.path
            d="M52 270 V148 C52 98 86 60 130 40 C174 60 208 98 208 148 V270"
            stroke="url(#archGoldInner)"
            strokeWidth="1"
            style={{ pathLength: pathDraw }}
          />
          {/* Tiny keystone circle jewel */}
          <circle cx="130" cy="14" r="4" stroke="#E4CD9E" strokeWidth="1" fill="none" opacity="0.85" />
          <defs>
            <linearGradient id="archGoldOuter" x1="130" y1="22" x2="130" y2="270" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E4CD9E" stopOpacity="0.85" />
              <stop offset="65%" stopColor="#B28A4A" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#B28A4A" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="archGoldInner" x1="130" y1="40" x2="130" y2="270" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#CFA869" stopOpacity="0.7" />
              <stop offset="70%" stopColor="#8C6932" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#8C6932" stopOpacity="0.04" />
            </linearGradient>
          </defs>
        </svg>
      </motion.div>
    </div>
  );
}
