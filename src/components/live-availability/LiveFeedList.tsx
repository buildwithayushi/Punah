import { useState } from "react";
import { LIVE_FEED_ITEMS, type LiveStatus } from "@/data/liveAvailabilityData";
import { useInterval } from "@/hooks/useSectionHooks";
import { StatusBadge } from "./StatusBadge";

interface LiveFeedListProps {
  isActive: boolean;
}

const STATUS_CYCLE: LiveStatus[] = ["available", "reserved", "sold"];

export function LiveFeedList({ isActive }: LiveFeedListProps) {
  const [statuses, setStatuses] = useState<Record<string, LiveStatus>>(() =>
    Object.fromEntries(LIVE_FEED_ITEMS.map((i) => [i.id, i.initialStatus]))
  );

  useInterval(
    () => {
      const target = LIVE_FEED_ITEMS[Math.floor(Math.random() * LIVE_FEED_ITEMS.length)];
      setStatuses((prev) => {
        const current = prev[target.id];
        const nextOptions = STATUS_CYCLE.filter((s) => s !== current);
        const next = nextOptions[Math.floor(Math.random() * nextOptions.length)];
        return { ...prev, [target.id]: next };
      });
    },
    isActive ? 2800 : null
  );

  return (
    <div className="mt-5 rounded-xl border border-sandstone-light bg-ivory p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-charcoal-muted">
          Live campus feed · Sample
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-river">
          <span className={`h-1.5 w-1.5 rounded-full bg-river ${isActive ? "animate-pulse" : ""}`} />
          {isActive ? "Simulated preview" : "Paused"}
        </span>
      </div>

      <ul className="space-y-2" aria-label="Sample campus item feed">
        {LIVE_FEED_ITEMS.map((item) => {
          const status = statuses[item.id];
          return (
            <li
              key={item.id}
              className={`flex items-center justify-between gap-3 rounded-lg border border-sandstone-light/85 bg-ivory-pure px-3 py-2 transition-opacity duration-300 ${
                status === "sold" ? "opacity-60" : "opacity-100"
              }`}
            >
              <div className="min-w-0">
                <p className={`truncate text-xs font-semibold text-charcoal ${status === "sold" ? "line-through text-charcoal-muted" : ""}`}>
                  {item.title}
                </p>
                <p className="truncate font-mono text-[10.5px] text-charcoal-muted">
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
