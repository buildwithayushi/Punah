import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink, Navigation, ShieldCheck } from "lucide-react";

interface CampusHub {
  id: string;
  name: string;
  shortLabel: string;
  zoneTag: string;
  hours: string;
  tip: string;
  coords: [number, number];
  /** Normalized position (%) on the schematic IIT (BHU) map */
  x: number;
  y: number;
}

const CAMPUS_HUBS: CampusHub[] = [
  {
    id: "lc",
    name: "Limbdi Corner (LC)",
    shortLabel: "Limbdi Corner",
    zoneTag: "Social Hub",
    hours: "8:00 AM – 9:30 PM",
    tip: "Bustling chai & hangout hub between classes — ideal for daylight handoffs.",
    coords: [25.2612, 82.9856],
    x: 43,
    y: 62,
  },
  {
    id: "hg",
    name: "Hyderabad Gate",
    shortLabel: "HG / Lanka",
    zoneTag: "South Gate",
    hours: "7:00 AM – 10:00 PM",
    tip: "Well-lit south entrance with foot traffic all day — great for quick pickups.",
    coords: [25.2618, 82.9817],
    x: 17,
    y: 55,
  },
  {
    id: "raj",
    name: "Rajputana Hostel Courtyard Gate",
    shortLabel: "Rajputana",
    zoneTag: "1927 Belt",
    hours: "7:30 AM – 9:00 PM",
    tip: "Right on the main Limbdi–Rajputana axis; convenient for cycle test rides.",
    coords: [25.2622, 82.9853],
    x: 39,
    y: 48,
  },
  {
    id: "ltc",
    name: "Lecture Theatre Complex (LTC)",
    shortLabel: "ABLT & LTC",
    zoneTag: "Academics",
    hours: "8:00 AM – 7:00 PM",
    tip: "Easy book, calculator, and drafter handoffs right between tutorial hours.",
    coords: [25.26281, 82.98855],
    x: 62,
    y: 44,
  },
  {
    id: "vt",
    name: "Vishwanath Temple (VT) Lawns",
    shortLabel: "VT Lawns",
    zoneTag: "BHU Core",
    hours: "7:00 AM – 8:30 PM",
    tip: "Open landmark lawns in the heart of BHU — calm spot for inspecting electronics.",
    coords: [25.266, 82.9878],
    x: 56,
    y: 20,
  },
  {
    id: "gym",
    name: "IIT (BHU) Gymkhana Ground",
    shortLabel: "Gymkhana",
    zoneTag: "Sports Zone",
    hours: "6:30 AM – 8:00 PM",
    tip: "Flat open track area — ideal for evening cycle and sports gear checks.",
    coords: [25.263, 82.9915],
    x: 82,
    y: 42,
  },
  {
    id: "gsmc",
    name: "GSMC / Girls Hostel Main Gate",
    shortLabel: "GSMC Gate",
    zoneTag: "Girls Zone",
    hours: "7:00 AM – 9:00 PM",
    tip: "Guarded public hostel gate — keep room numbers private and meet outside.",
    coords: [25.26054, 82.98444],
    x: 33,
    y: 74,
  },
];

/**
 * Interactive Chunar-sandstone IIT (BHU) pickup hub map matching the Punah preview
 * (`03-campus-map.png`). Uses zero extra dependencies (no Leaflet needed), real
 * verified lat/lng coordinates for Google Maps directions, and links to /browse.
 */
export function CampusHubMap() {
  const [selectedId, setSelectedId] = useState<string>("lc");
  const active = CAMPUS_HUBS.find((h) => h.id === selectedId) || CAMPUS_HUBS[0];
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${active.coords[0]},${active.coords[1]}`;

  return (
    <section
      id="campus-map"
      className="border-y border-sandstone-light bg-ivory-pure py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-10 xl:pr-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-brass-dark">
              IIT (BHU) Pickup Hubs • Verified Public Landmarks
            </div>
            <h2 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium text-maroon-deep">
              Pick Up Where Campus Meets.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedId("lc")}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-sandstone px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-charcoal-soft hover:border-maroon hover:text-maroon transition-colors"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Reset Campus View</span>
          </button>
        </div>

        {/* Landmark pills */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          {CAMPUS_HUBS.map((hub) => {
            const isSelected = hub.id === selectedId;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setSelectedId(hub.id)}
                className={`shrink-0 rounded-full px-4 py-2.5 sm:py-2 text-xs font-semibold transition-all ${
                  isSelected
                    ? "bg-maroon text-ivory shadow-sm"
                    : "border border-sandstone-light bg-ivory text-charcoal-soft hover:border-brass"
                }`}
              >
                {hub.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sandstone Architectural Campus Schematic */}
          <div className="relative lg:col-span-8 overflow-hidden rounded-2xl border border-brass/40 bg-[#E6D9C3] shadow-heritage h-[360px] sm:h-[440px] lg:h-[480px]">
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 600"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
            >
              {/* Soft parchment terrain */}
              <defs>
                <radialGradient id="campusWash" cx="50%" cy="48%" r="65%">
                  <stop offset="0%" stopColor="#F5ECDD" />
                  <stop offset="70%" stopColor="#E4D6BF" />
                  <stop offset="100%" stopColor="#D6C4A6" />
                </radialGradient>
                <pattern id="mapGrid" width="48" height="48" patternUnits="userSpaceOnUse">
                  <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#B28A4A" strokeOpacity="0.16" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="1000" height="600" fill="url(#campusWash)" />
              <rect width="1000" height="600" fill="url(#mapGrid)" />

              {/* Subtle architectural green lawns */}
              <ellipse cx="560" cy="120" rx="145" ry="62" fill="#466B68" fillOpacity="0.14" stroke="#466B68" strokeOpacity="0.24" strokeDasharray="5 5" />
              <ellipse cx="820" cy="252" rx="115" ry="68" fill="#466B68" fillOpacity="0.12" stroke="#466B68" strokeOpacity="0.22" />

              {/* Primary IIT (BHU) connecting avenues */}
              <path d="M 100 330 Q 280 315 390 290 T 620 264 T 880 250" fill="none" stroke="#FAF5EC" strokeWidth="14" strokeLinecap="round" opacity="0.88" />
              <path d="M 100 330 Q 280 315 390 290 T 620 264 T 880 250" fill="none" stroke="#B28A4A" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.55" />

              <path d="M 430 372 Q 490 245 560 120" fill="none" stroke="#FAF5EC" strokeWidth="10" strokeLinecap="round" opacity="0.84" />
              <path d="M 330 444 L 430 372 L 390 290" fill="none" stroke="#FAF5EC" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
              <path d="M 620 264 L 620 430" fill="none" stroke="#FAF5EC" strokeWidth="7" strokeLinecap="round" opacity="0.72" />

              {/* Connecting dashed arc highlighting active spot to Limbdi Corner */}
              <path
                d={`M 430 372 Q ${(430 + active.x * 10) / 2} ${Math.min(372, active.y * 6) - 40} ${active.x * 10} ${active.y * 6}`}
                fill="none"
                stroke="#551B2B"
                strokeWidth="2"
                strokeDasharray="6 6"
                opacity="0.55"
              />

              {/* Subtle compass mark */}
              <g transform="translate(925, 72)" opacity="0.55">
                <circle r="24" fill="none" stroke="#551B2B" strokeWidth="1" />
                <path d="M 0 -18 L 5 0 L 0 18 L -5 0 Z" fill="#551B2B" />
                <text y="-28" textAnchor="middle" fill="#35131F" fontSize="10" fontFamily="JetBrains Mono, monospace">N</text>
              </g>
            </svg>

            {/* Interactive Brass / Maroon Pins */}
            {CAMPUS_HUBS.map((hub) => {
              const isSelected = hub.id === selectedId;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setSelectedId(hub.id)}
                  style={{ left: `${hub.x}%`, top: `${hub.y}%` }}
                  aria-label={`Select ${hub.name}`}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus:outline-none z-10"
                >
                  <span className="relative flex items-center justify-center">
                    {isSelected && (
                      <span className="absolute h-11 w-11 rounded-full border-2 border-brass-light bg-brass/25 animate-ping" />
                    )}
                    <span
                      className={`relative flex items-center justify-center rounded-full border-2 font-mono text-[10px] font-bold transition-all duration-200 ${
                        isSelected
                          ? "h-9 w-9 border-ivory bg-maroon text-ivory shadow-heritage scale-110"
                          : "h-7 w-7 border-brass-light bg-maroon-deep text-brass-pale group-hover:scale-110"
                      }`}
                    >
                      •
                    </span>
                  </span>
                  <span
                    className={`mt-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] shadow-sm transition-colors ${
                      isSelected
                        ? "border-maroon bg-ivory-pure font-bold text-maroon-deep"
                        : "border-brass/40 bg-maroon-deep/90 text-ivory"
                    }`}
                  >
                    {hub.shortLabel}
                  </span>
                </button>
              );
            })}

            {/* Coordinates pill */}
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden sm:flex items-center gap-2 rounded-full border border-brass/40 bg-maroon-darker/90 px-3 py-1 font-mono text-[9.5px] text-brass-pale backdrop-blur-sm">
              <span>
                {active.coords[0].toFixed(4)}° N, {active.coords[1].toFixed(4)}° E
              </span>
              <span className="opacity-45">•</span>
              <span>Varanasi, IN</span>
            </div>
          </div>

          {/* Right Live Hub Inspector */}
          <motion.div
            key={active.id}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col justify-between rounded-2xl border border-sandstone-light bg-ivory p-6 sm:p-7 shadow-card lg:col-span-4"
          >
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-brass/40 bg-brass/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-brass-dark">
                <span>{active.zoneTag}</span>
                <span>•</span>
                <span>{active.hours}</span>
              </div>
              <h3 className="mt-4 font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-maroon-deep">
                {active.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-charcoal-soft">{active.tip}</p>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-sandstone-light/90 bg-ivory-pure p-4">
                <div>
                  <div className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-maroon-deep">
                    Daylight
                  </div>
                  <div className="mt-1 text-[11px] text-charcoal-muted">Recommended window</div>
                </div>
                <div>
                  <div className="flex items-center gap-1 font-mono text-xs font-semibold text-river-deep">
                    <ShieldCheck className="h-4 w-4" />
                    Public Spot
                  </div>
                  <div className="mt-1 text-[11px] text-charcoal-muted">No room # shared</div>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <Link
                to="/browse"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-maroon px-6 py-3.5 text-sm font-semibold text-ivory shadow-card transition-all hover:bg-maroon-deep"
              >
                <span>Browse Campus Listings</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-sandstone px-5 py-2.5 text-xs font-medium text-charcoal-soft hover:border-maroon hover:text-maroon transition-colors"
              >
                <span>Open Directions on Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
