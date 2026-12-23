import { useState } from "react";
import { Loader2, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type TimePreference = "today_evening" | "tomorrow_morning" | "custom";

const TIME_OPTIONS: { id: TimePreference; label: string }[] = [
  { id: "today_evening", label: "Today evening" },
  { id: "tomorrow_morning", label: "Tomorrow morning" },
  { id: "custom", label: "Custom note" },
];

const NOTE_MAX = 200;

interface ReserveSheetProps {
  itemTitle: string;
  pickupOptions: string[];
  defaultPickup?: string;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (meetupPoint: string, meetupNote: string) => void;
}

/**
 * Small sheet shown before a buyer reserves. It collects the meetup spot and a
 * time preference; the server enforces the 200-character note limit again.
 */
export function ReserveSheet({
  itemTitle,
  pickupOptions,
  defaultPickup,
  busy,
  onClose,
  onSubmit,
}: ReserveSheetProps) {
  const [pickup, setPickup] = useState(defaultPickup || pickupOptions[0] || "");
  const [preference, setPreference] = useState<TimePreference>("today_evening");
  const [customNote, setCustomNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (preference === "custom") {
      const note = customNote.trim();
      if (note.length > NOTE_MAX) {
        setNoteError(`Please keep it under ${NOTE_MAX} characters.`);
        return;
      }
      onSubmit(pickup, note);
      return;
    }
    const label =
      preference === "today_evening" ? "Today evening" : "Tomorrow morning";
    onSubmit(pickup, label);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl border border-white/12 bg-[#121215] p-6 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#FAFAFA]">
            Reserve {"\u201C"}
            {itemTitle}
            {"\u201D"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reserve sheet"
            disabled={busy}
            className="rounded-lg p-1.5 text-[#a1a1aa] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-[#a1a1aa]">
          This holds the item for 24 hours. You can have two active reservations
          at a time.
        </p>

        <label
          htmlFor="reserve-spot"
          className="mb-1 block text-xs font-medium text-[#d4d4d8]"
        >
          Meetup spot
        </label>
        <div className="relative mb-4">
          <MapPin
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#10B981]"
            aria-hidden="true"
          />
          <select
            id="reserve-spot"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
            className="h-11 w-full rounded-xl border border-white/12 bg-[#09090B] pl-9 pr-3 text-sm text-[#FAFAFA]"
          >
            {pickupOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <p className="mb-2 text-xs font-medium text-[#d4d4d8]">Time preference</p>
        <div className="grid grid-cols-3 gap-2">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPreference(opt.id)}
              className={cn(
                "rounded-xl border px-2 py-2 text-xs font-semibold transition-colors",
                preference === opt.id
                  ? "border-[#10B981] bg-[#10B981]/20 text-white"
                  : "border-white/10 bg-[#09090B] text-[#a1a1aa]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {preference === "custom" && (
          <div className="mt-3">
            <textarea
              rows={2}
              maxLength={NOTE_MAX + 40}
              value={customNote}
              onChange={(e) => {
                setCustomNote(e.target.value);
                setNoteError(null);
              }}
              placeholder="e.g. Tomorrow around 6pm near the library gate"
              className="w-full rounded-xl border border-white/12 bg-[#09090B] p-3 text-sm text-[#FAFAFA]"
            />
            <p className="mt-1 text-right text-[11px] text-[#71717a]">
              {customNote.trim().length}/{NOTE_MAX}
            </p>
            {noteError && (
              <p className="text-[11px] text-[#fca5a5]">{noteError}</p>
            )}
          </div>
        )}

        <Button
          variant="gradient"
          size="lg"
          className="mt-5 w-full rounded-xl"
          onClick={handleSubmit}
          disabled={busy || !pickup}
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Reserve for 24 hours
        </Button>
      </div>
    </div>
  );
}
