import { motion } from "framer-motion";

interface MatchBeamProps {
  active: boolean;
  connected: boolean;
  reduced: boolean;
}

export function MatchBeam({ active, connected, reduced }: MatchBeamProps) {
  return (
    <div aria-hidden="true" className="relative flex h-8 sm:h-auto sm:w-14 items-center justify-center shrink-0">
      <div className="h-full w-[2px] sm:h-[2px] sm:w-full rounded-full bg-sandstone-light" />
      <motion.div
        initial={false}
        animate={active ? { opacity: 1, scaleX: 1, scaleY: 1 } : { opacity: 0, scaleX: 0, scaleY: 0 }}
        transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: "left top" }}
        className="absolute h-full w-[2px] sm:h-[2px] sm:w-full rounded-full bg-gradient-to-b sm:bg-gradient-to-r from-brass via-maroon to-river will-change-transform"
      />
      <motion.div
        initial={false}
        animate={connected ? { opacity: 1, scale: reduced ? 1 : [0.85, 1.3, 1] } : { opacity: 0, scale: 0.4 }}
        transition={{ duration: reduced ? 0 : 0.4 }}
        className="absolute h-3 w-3 rounded-full bg-river ring-2 ring-ivory will-change-transform"
      />
    </div>
  );
}
