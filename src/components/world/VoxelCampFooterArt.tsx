/**
 * Lightweight inline SVG pixel-art campus campfire skyline for the footer.
 * Original art: clock tower silhouette, pine trees, glowing tent, campfire flame,
 * and two small blocky students sitting around the fire.
 */
export function VoxelCampFooterArt() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-full overflow-hidden border-b border-white/[0.06]"
    >
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="xMidYMax slice"
        className="block h-20 sm:h-28 w-full"
      >
        {/* Distant hills */}
        <rect x="0" y="96" width="1200" height="24" fill="#0d1422" />
        <rect x="80" y="84" width="140" height="16" fill="#0f172a" />
        <rect x="920" y="80" width="180" height="20" fill="#0f172a" />

        {/* Left voxel pine trees */}
        <g fill="#122820">
          <rect x="110" y="70" width="12" height="30" fill="#3e2723" />
          <rect x="94" y="54" width="44" height="18" />
          <rect x="102" y="40" width="28" height="16" />
          <rect x="110" y="30" width="12" height="12" />

          <rect x="180" y="78" width="10" height="22" fill="#3e2723" />
          <rect x="168" y="64" width="34" height="16" />
          <rect x="174" y="52" width="22" height="14" />
        </g>

        {/* Heritage Clock Tower silhouette */}
        <g transform="translate(320, 0)">
          <rect x="0" y="52" width="56" height="48" fill="#1b1826" />
          <rect x="14" y="26" width="28" height="28" fill="#231c2e" />
          <rect x="20" y="14" width="16" height="14" fill="#2c2236" />
          <rect x="25" y="6" width="6" height="8" fill="#3b2d44" />
          {/* Warm lit clock face & windows */}
          <rect x="24" y="32" width="8" height="8" fill="#ffbf3f" opacity="0.9" />
          <rect x="12" y="66" width="8" height="12" fill="#ff9e4f" opacity="0.65" />
          <rect x="36" y="66" width="8" height="12" fill="#ff9e4f" opacity="0.65" />
          <rect x="24" y="84" width="8" height="16" fill="#3ec3ff" opacity="0.45" />
        </g>

        {/* Camp tent (center-right) */}
        <g transform="translate(700, 62)">
          <rect x="0" y="28" width="68" height="10" fill="#1e293b" />
          <rect x="8" y="18" width="52" height="12" fill="#7c2d12" />
          <rect x="18" y="8" width="32" height="12" fill="#9a3412" />
          <rect x="28" y="2" width="12" height="8" fill="#c2410c" />
          {/* Warm glowing tent door */}
          <rect x="26" y="18" width="16" height="20" fill="#ffbf3f" opacity="0.7" />
        </g>

        {/* Animated Campfire + two tiny sitting students */}
        <g transform="translate(830, 82)">
          {/* Logs */}
          <rect x="-12" y="12" width="24" height="6" fill="#5c3d2e" />
          {/* Flickering flame */}
          <rect x="-6" y="-2" width="12" height="14" fill="#ff7a18" className="animate-pulse" />
          <rect x="-3" y="2" width="6" height="8" fill="#fde047" />
          {/* Sitting student left */}
          <rect x="-34" y="2" width="10" height="14" fill="#334155" />
          <rect x="-34" y="-8" width="10" height="10" fill="#e2b49a" />
          {/* Sitting student right */}
          <rect x="24" y="2" width="10" height="14" fill="#475569" />
          <rect x="24" y="-8" width="10" height="10" fill="#d4a386" />
        </g>

        {/* Right voxel pine trees */}
        <g fill="#122820">
          <rect x="980" y="72" width="12" height="28" fill="#3e2723" />
          <rect x="964" y="56" width="44" height="18" />
          <rect x="972" y="42" width="28" height="16" />
          <rect x="1060" y="76" width="10" height="24" fill="#3e2723" />
          <rect x="1048" y="60" width="34" height="18" />
        </g>

        {/* Ground grass band */}
        <rect x="0" y="100" width="1200" height="6" fill="#1e5631" />
        <rect x="0" y="106" width="1200" height="14" fill="#13161d" />
      </svg>
    </div>
  );
}
