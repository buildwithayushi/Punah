import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface CountdownBadgeProps {
  expiresAt: string;
  compact?: boolean;
  onExpire?: () => void;
  className?: string;
}

export function formatRemaining(ms: number, compact = false): string {
  if (ms <= 0) return "Expired";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (compact) {
    return `${h}h ${String(m).padStart(2, "0")}m left`;
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CountdownBadge({
  expiresAt,
  compact = false,
  onExpire,
  className = "",
}: CountdownBadgeProps) {
  const [remaining, setRemaining] = useState(
    () => new Date(expiresAt).getTime() - Date.now()
  );

  useEffect(() => {
    const tick = () => {
      const next = new Date(expiresAt).getTime() - Date.now();
      setRemaining(next);
      if (next <= 0 && onExpire) {
        onExpire();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt, onExpire]);

  const urgent = remaining > 0 && remaining < 3 * 60 * 60 * 1000;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono tabular-nums ${
        urgent ? "text-maroon" : "text-charcoal"
      } ${className}`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{formatRemaining(remaining, compact)}</span>
    </span>
  );
}
