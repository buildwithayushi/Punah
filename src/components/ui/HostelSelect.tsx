import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import {
  groupHostelsByType,
  type Hostel,
  type HostelType,
} from "@/services/hostelsService";
import { cn } from "@/lib/utils";

// A small searchable select for hostels. It groups the options into the three
// real sections (Girls / Boys / Other) and lets the student type to filter,
// because the full IIT (BHU) list is long. Used by onboarding, the sell form
// and the dashboard profile settings so all three stay consistent.
const GROUP_LABELS: Record<HostelType, string> = {
  girls: "Girls",
  boys: "Boys",
  other: "Other",
};
const GROUP_ORDER: HostelType[] = ["girls", "boys", "other"];

interface HostelSelectProps {
  hostels: Hostel[];
  value: string;
  onChange: (id: string) => void;
  inputId?: string;
  placeholder?: string;
  disabled?: boolean;
}

export function HostelSelect({
  hostels,
  value,
  onChange,
  inputId,
  placeholder = "Select your hostel",
  disabled = false,
}: HostelSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = hostels.find((h) => h.id === value) ?? null;

  // Fresh search box each time the menu opens.
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  // Close when clicking outside.
  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const groups = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = term
      ? hostels.filter((h) => h.name.toLowerCase().includes(term))
      : hostels;
    return groupHostelsByType(filtered);
  }, [hostels, query]);

  const hasResults =
    groups.girls.length + groups.boys.length + groups.other.length > 0;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={inputId}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0a0a0f] px-3.5 text-left text-sm text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none disabled:opacity-60"
      >
        <span className={cn("truncate", !selected && "text-[#71717a]")}>
          {selected ? selected.name : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[#71717a]" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-white/12 bg-[#14141f] p-2 shadow-2xl backdrop-blur-xl">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#71717a]" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hostels..."
              aria-label="Search hostels"
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0a0a0f] pl-8 pr-3 text-xs text-[#f5f5f7] focus:border-[#7c3aed] focus:outline-none"
            />
          </div>

          <div className="max-h-60 overflow-y-auto" role="listbox">
            {!hasResults && (
              <p className="px-2 py-3 text-xs text-[#71717a]">
                No hostels match &ldquo;{query}&rdquo;.
              </p>
            )}
            {GROUP_ORDER.map((type) => {
              const list = groups[type];
              if (list.length === 0) return null;
              return (
                <div key={type} className="mb-1">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#71717a]">
                    {GROUP_LABELS[type]}
                  </p>
                  {list.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      role="option"
                      aria-selected={h.id === value}
                      onClick={() => {
                        onChange(h.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-white/[0.06]",
                        h.id === value ? "text-white" : "text-[#d4d4d8]"
                      )}
                    >
                      <span className="truncate">{h.name}</span>
                      {h.id === value && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" />
                      )}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
