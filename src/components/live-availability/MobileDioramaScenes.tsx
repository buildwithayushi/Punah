import type { LiveStatus } from "@/data/liveAvailabilityData";

/**
 * Real 2.5D layered voxel SVG fallback for The Shelf (mobile / low-tier / reduced motion).
 * Mirrors Available (green flag + sparkles), Reserved (amber hourglass), and Sold (red board).
 */
export function MobileShelfScene({ status }: { status: LiveStatus }) {
  return (
    <div className="poster-golden relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#5b4630]">
      <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMax slice">
        {/* Distant hills */}
        <rect x="0" y="146" width="400" height="79" fill="#2b1e29" />
        <rect x="18" y="128" width="130" height="26" fill="#3a2630" />
        <rect x="255" y="120" width="130" height="36" fill="#3a2630" />
        {/* Terrace grass & dirt */}
        <rect x="30" y="168" width="340" height="22" fill="#4f9a2b" />
        <rect x="30" y="186" width="340" height="28" fill="#5a3720" />
        {/* Warm lantern post */}
        <rect x="64" y="96" width="10" height="74" fill="#5a3720" />
        <rect x="58" y="82" width="22" height="20" fill="#ffd23f" />
        {/* Wooden shelf counter */}
        <rect x="92" y="142" width="210" height="18" fill="#9b6a3a" />
        <rect x="108" y="160" width="16" height="26" fill="#5a3720" />
        <rect x="270" y="160" width="16" height="26" fill="#5a3720" />
        {/* Small item card */}
        <rect x="148" y="144" width="84" height="26" fill="#2b211a" stroke="#5b4630" strokeWidth="2" />
        <text x="190" y="161" textAnchor="middle" fill="#ffd23f" fontSize="10" fontFamily="monospace" fontWeight="bold">
          Maths · ₹200
        </text>
        {/* Voxel Book stack */}
        <g opacity={status === "sold" ? 0.5 : 1} transform={status === "sold" ? "rotate(-6 190 120)" : undefined}>
          <rect x="146" y="114" width="88" height="26" fill="#c87d52" />
          <rect x="152" y="120" width="76" height="14" fill="#eef4f8" />
          <rect x="158" y="98" width="68" height="16" fill="#6cb33d" />
          <rect x="176" y="102" width="7" height="32" fill="#ffd23f" />
        </g>
        {/* Flagpole */}
        <rect x="266" y="54" width="7" height="88" fill="#8a8f98" />
        <rect x="263" y="48" width="13" height="11" fill="#ffd23f" />
        {/* Flag height reacts to status */}
        <rect
          x="273"
          y={status === "available" ? 56 : status === "reserved" ? 86 : 114}
          width="48"
          height="24"
          fill="#2ecc5f"
        />
        {/* State overlays */}
        {status === "available" && (
          <g fill="#ffd23f">
            <rect x="132" y="88" width="6" height="6" />
            <rect x="234" y="76" width="6" height="6" />
            <rect x="210" y="64" width="5" height="5" />
          </g>
        )}
        {status === "reserved" && (
          <g transform="translate(174, 46)">
            <rect x="0" y="0" width="32" height="6" fill="#5a3720" />
            <rect x="4" y="6" width="24" height="18" fill="#7ad7ff" opacity="0.85" />
            <rect x="4" y="24" width="24" height="18" fill="#ffd23f" />
            <rect x="0" y="42" width="32" height="6" fill="#5a3720" />
            <rect x="14" y="18" width="4" height="14" fill="#ffd23f" />
          </g>
        )}
        {status === "sold" && (
          <g transform="translate(128, 76) rotate(-8 60 22)">
            <rect x="0" y="0" width="124" height="44" fill="#5c1f20" stroke="#d9534f" strokeWidth="4" />
            <text x="62" y="29" textAnchor="middle" fill="#f4efe6" fontSize="22" fontFamily="monospace" fontWeight="bold">
              SOLD
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Real 2.5D layered voxel SVG fallback for The Quest Board (mobile / low-tier / reduced motion).
 * Mirrors scroll pin (stage >= 1), Rajputana lit window (stage >= 2), and courier delivery (stage >= 2..4).
 */
export function MobileQuestBoardScene({ stage }: { stage: 0 | 1 | 2 | 3 | 4 }) {
  const courierX = stage >= 3 ? 136 : stage === 2 ? 196 : 254;
  return (
    <div className="poster-golden relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#5b4630]">
      <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMax slice">
        {/* Distant hills */}
        <rect x="0" y="146" width="400" height="79" fill="#2b1e29" />
        {/* Ground & dirt path */}
        <rect x="0" y="166" width="400" height="30" fill="#4f9a2b" />
        <rect x="26" y="180" width="348" height="22" fill="#7a4a2b" />
        {/* Quest Notice Board */}
        <rect x="50" y="76" width="98" height="76" fill="#9b6a3a" />
        <rect x="58" y="84" width="82" height="58" fill={stage >= 3 ? "#fff2cc" : "#eadbc0"} />
        <rect x="44" y="66" width="110" height="12" fill="#c87d52" />
        <rect x="56" y="152" width="10" height="26" fill="#5a3720" />
        <rect x="132" y="152" width="10" height="26" fill="#5a3720" />
        <circle cx="99" cy="92" r="4" fill="#d9534f" />
        <text x="99" y="112" textAnchor="middle" fill="#3a2515" fontSize="9" fontFamily="monospace" fontWeight="bold">
          {stage >= 1 ? "PINNED!" : "WANTED"}
        </text>
        <text x="99" y="128" textAnchor="middle" fill="#7a4a2b" fontSize="9" fontFamily="monospace" fontWeight="bold">
          Calc · ₹700
        </text>
        {/* Rajputana Hostel Building */}
        <rect x="282" y="66" width="88" height="106" fill="#8a8f98" />
        <rect x="274" y="48" width="104" height="20" fill="#8c3b3b" />
        <rect x="296" y="130" width="22" height="42" fill="#5a3720" />
        <rect
          x="332"
          y="96"
          width="24"
          height="24"
          fill={stage >= 2 ? "#ffd23f" : "#4a433d"}
        />
        <rect x="288" y="72" width="76" height="16" fill="#4d331f" />
        <text x="326" y="83" textAnchor="middle" fill="#f4efe6" fontSize="8" fontFamily="monospace" fontWeight="bold">
          RAJPUTANA
        </text>
        {/* Voxel Courier with Calculator Box */}
        <g transform={`translate(${courierX}, 136)`}>
          <rect x="6" y="28" width="7" height="16" fill="#4a4e57" />
          <rect x="16" y="28" width="7" height="16" fill="#4a4e57" />
          <rect x="4" y="10" width="20" height="20" fill="#c87d52" />
          <rect x="5" y="-6" width="18" height="16" fill="#eef4f8" />
          <rect x="4" y="-10" width="20" height="5" fill="#5a3720" />
          <rect x="-12" y="12" width="15" height="13" fill="#2ecc5f" />
        </g>
        {/* Ambient fireflies */}
        <rect x="186" y="62" width="5" height="5" fill="#ffd23f" opacity="0.85" />
        <rect x="234" y="88" width="4" height="4" fill="#ff9e4f" opacity="0.8" />
        <rect x="34" y="54" width="4" height="4" fill="#ffd23f" opacity="0.7" />
      </svg>
    </div>
  );
}
