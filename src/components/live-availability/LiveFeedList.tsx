import { useState } from "react";
import { LIVE_FEED_ITEMS, type LiveStatus } from "@/data/liveAvailabilityData";
import { useInterval } from "@/hooks/useSectionHooks";
import { StatusBadge } from "./StatusBadge";

interface LiveFeedListProps {
  /** Only ticks while the parent section is in view and reduced-motion is off */
  isActive: boolean;
}

const STATUS_CYCLE: LiveStatus[] = ["available", "reserved", "sold"];

export function LiveFeedList({ isActive }: LiveFeedListProps) {
  // Store current status keyed by product ID
  const [statuses, setStatuses] = useState<Record<string, LiveStatus>>(() =>
    Object.fromEntries(LIVE_FEED_ITEMS.map((i) => [i.id, i.initialStatus]))
  );

  // Randomly flip one feed item every 2.8s to simulate real-time WebSocket updates
  useInterval(
    () => {
      const target =
        LIVE_FEED_ITEMS[Math.floor(Math.random() * LIVE_FEED_ITEMS.length)];
      setStatuses((prev) => {
        const current = prev[target.id];
        const nextOptions = STATUS_CYCLE.filter((s) => s !== current);
        const next =
          nextOptions[Math.floor(Math.random() * nextOptions.length)];
        return { ...prev, [target.id]: next };
      });
    },
    isActive ? 2800 : null
  );

  return (
    <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#0a0a0f]/75 p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
          Live campus feed
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#4ade80]">
          <span
            className={`h-1.5 w-1.5 rounded-full bg-[#22c55e] ${
              isActive ? "animate-pulse" : ""
            }`}
          />
          {isActive ? "Updating live" : "Paused"}
        </span>
      </div>

      <ul className="space-y-2" aria-label="Live campus item feed">
        {LIVE_FEED_ITEMS.map((item) => {
          const status = statuses[item.id];
          return (
            <li
              key={item.id}
              className={`flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#12121a]/80 px-3 py-2 transition-opacity duration-300 ${
                status === "sold" ? "opacity-55" : "opacity-100"
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`truncate text-xs font-semibold text-[#f5f5f7] ${
                    status === "sold" ? "line-through text-[#9ca3af]" : ""
                  }`}
                >
                  {item.title}
                </p>
                <p className="truncate text-[11px] text-[#a1a1aa]">
                  ₹{item.price} · {item.hostelName}
                </p>
              </div>
              <StatusBadge status={status} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
