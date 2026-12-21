/**
 * Animated inline SVG pixel-art campus campfire skyline for the footer.
 * Original art: twinkling pixel stars, slow dusk gradient sky, clock tower with
 * chimney smoke puffs, pine trees, glowing tent, flickering campfire flame with
 * rising sparks, and two gently bobbing students sitting around the fire.
 */
export function VoxelCampFooterArt() {
  return (
    <div
      aria-hidden="true"
      className="footer-sky-shift pointer-events-none relative w-full overflow-hidden border-b border-[#5b4630]/50"
    >
      <svg
        viewBox="0 0 1200 132"
        preserveAspectRatio="xMidYMax slice"
        className="block h-24 sm:h-32 w-full"
      >
        {/* Twinkling pixel stars */}
        <g fill="#f4efe6">
          <rect x="90" y="18" width="4" height="4" className="animate-twinkle" />
          <rect x="210" y="30" width="3" height="3" className="animate-twinkle" style={{ animationDelay: "0.8s" }} />
          <rect x="440" y="14" width="4" height="4" className="animate-twinkle" style={{ animationDelay: "1.4s" }} />
          <rect x="560" y="26" width="3" height="3" className="animate-twinkle" style={{ animationDelay: "0.4s" }} />
          <rect x="680" y="16" width="4" height="4" className="animate-twinkle" style={{ animationDelay: "2.1s" }} />
          <rect x="890" y="22" width="4" height="4" className="animate-twinkle" style={{ animationDelay: "1.1s" }} />
          <rect x="1020" y="12" width="3" height="3" className="animate-twinkle" style={{ animationDelay: "1.9s" }} />
          <rect x="1130" y="28" width="4" height="4" className="animate-twinkle" style={{ animationDelay: "0.5s" }} />
        </g>

        {/* Distant hills */}
        <rect x="0" y="106" width="1200" height="26" fill="#17121e" />
        <rect x="80" y="94" width="140" height="16" fill="#1f1726" />
        <rect x="920" y="90" width="180" height="20" fill="#1f1726" />

        {/* Left voxel pine trees */}
        <g fill="#1c3825">
          <rect x="110" y="80" width="12" height="30" fill="#5a3720" />
          <rect x="94" y="64" width="44" height="18" />
          <rect x="102" y="50" width="28" height="16" />
          <rect x="110" y="40" width="12" height="12" />

          <rect x="180" y="88" width="10" height="22" fill="#5a3720" />
          <rect x="168" y="74" width="34" height="16" />
          <rect x="174" y="62" width="22" height="14" />
        </g>

        {/* Heritage Clock Tower silhouette + Chimney smoke puffs */}
        <g transform="translate(320, 10)">
          {/* Chimney smoke puffs */}
          <rect x="44" y="12" width="8" height="8" fill="#b9ad9f" className="animate-smoke-rise" />
          <rect x="48" y="6" width="7" height="7" fill="#eef4f8" className="animate-smoke-rise" style={{ animationDelay: "1.5s" }} />
          <rect x="42" y="14" width="6" height="6" fill="#b9ad9f" className="animate-smoke-rise" style={{ animationDelay: "2.9s" }} />

          <rect x="0" y="52" width="56" height="48" fill="#2a2030" />
          <rect x="14" y="26" width="28" height="28" fill="#36283d" />
          <rect x="20" y="14" width="16" height="14" fill="#46314c" />
          <rect x="25" y="6" width="6" height="8" fill="#5b3e5a" />
          {/* Warm lit clock face & windows */}
          <rect x="24" y="32" width="8" height="8" fill="#ffd23f" />
          <rect x="12" y="66" width="8" height="12" fill="#ff9e4f" opacity="0.82" />
          <rect x="36" y="66" width="8" height="12" fill="#ff9e4f" opacity="0.82" />
          <rect x="24" y="84" width="8" height="16" fill="#7ad7ff" opacity="0.45" />
        </g>

        {/* Camp tent (center-right) */}
        <g transform="translate(700, 72)">
          <rect x="0" y="28" width="68" height="10" fill="#2a2024" />
          <rect x="8" y="18" width="52" height="12" fill="#7a4a2b" />
          <rect x="18" y="8" width="32" height="12" fill="#9b6a3a" />
          <rect x="28" y="2" width="12" height="8" fill="#c87d52" />
          {/* Warm glowing tent door */}
          <rect x="26" y="18" width="16" height="20" fill="#ffd23f" opacity="0.78" />
        </g>

        {/* Animated Campfire + rising sparks + gently bobbing students */}
        <g transform="translate(830, 92)">
          {/* Warm ambient ground glow */}
          <ellipse cx="0" cy="14" rx="44" ry="8" fill="#ff8a2b" opacity="0.22" />
          {/* Logs */}
          <rect x="-12" y="12" width="24" height="6" fill="#5a3720" />
          {/* Flickering flame */}
          <g className="animate-flame-flicker">
            <rect x="-7" y="-4" width="14" height="16" fill="#ff8a2b" />
            <rect x="-4" y="1" width="8" height="10" fill="#ffd23f" />
          </g>
          {/* Rising sparks */}
          <rect x="-4" y="-8" width="3" height="3" fill="#ffd23f" className="animate-spark-rise" />
          <rect x="3" y="-12" width="3" height="3" fill="#ff8a2b" className="animate-spark-rise" style={{ animationDelay: "0.7s" }} />
          <rect x="-1" y="-10" width="2" height="2" fill="#fff5dc" className="animate-spark-rise" style={{ animationDelay: "1.3s" }} />

          {/* Sitting student left (gentle bob) */}
          <g className="animate-sign-sway-a">
            <rect x="-34" y="2" width="10" height="14" fill="#5e3142" />
            <rect x="-34" y="-8" width="10" height="10" fill="#eef4f8" />
          </g>
          {/* Sitting student right (staggered bob) */}
          <g className="animate-sign-sway-b">
            <rect x="24" y="2" width="10" height="14" fill="#4f9a2b" />
            <rect x="24" y="-8" width="10" height="10" fill="#e2b49a" />
          </g>
        </g>

        {/* Right voxel pine trees */}
        <g fill="#1c3825">
          <rect x="980" y="82" width="12" height="28" fill="#5a3720" />
          <rect x="964" y="66" width="44" height="18" />
          <rect x="972" y="52" width="28" height="16" />
          <rect x="1060" y="86" width="10" height="24" fill="#5a3720" />
          <rect x="1048" y="70" width="34" height="18" />
        </g>

        {/* Ground grass band */}
        <rect x="0" y="110" width="1200" height="7" fill="#4f9a2b" />
        <rect x="0" y="117" width="1200" height="15" fill="#17141d" />
      </svg>
    </div>
  );
}
