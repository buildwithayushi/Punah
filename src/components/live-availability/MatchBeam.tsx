import { motion } from "framer-motion";

interface MatchBeamProps {
  active: boolean;
  connected: boolean;
  reduced: boolean;
}

/**
 * Animated glowing connector beam traveling from the Buyer Request card
 * to the matched New Listing card. Uses transform & opacity only.
 */
export function MatchBeam({ active, connected, reduced }: MatchBeamProps) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-8 sm:h-auto sm:w-14 items-center justify-center shrink-0"
    >
      {/* Static faint track line */}
      <div className="h-full w-[2px] sm:h-[2px] sm:w-full rounded-full bg-white/10" />

      {/* Traveling glowing beam */}
      <motion.div
        initial={false}
        animate={
          active
            ? { opacity: 1, scaleX: 1, scaleY: 1 }
            : { opacity: 0, scaleX: 0, scaleY: 0 }
        }
        transition={{
          duration: reduced ? 0 : 0.65,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ transformOrigin: "left top" }}
        className="absolute h-full w-[2px] sm:h-[2px] sm:w-full rounded-full bg-gradient-to-b sm:bg-gradient-to-r from-[#10B981] via-[#10B981] to-[#22c55e] shadow-[0_0_16px_rgba(255,122,24,0.85)] will-change-transform"
      />

      {/* Center pulse orb when the two cards connect */}
      <motion.div
        initial={false}
        animate={
          connected
            ? { opacity: 1, scale: reduced ? 1 : [0.8, 1.35, 1] }
            : { opacity: 0, scale: 0.4 }
        }
        transition={{ duration: reduced ? 0 : 0.45 }}
        className="absolute h-3.5 w-3.5 rounded-full bg-[#22c55e] shadow-[0_0_20px_#22c55e] will-change-transform"
      />
    </div>
  );
}
