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
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-maroon-darker/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl border border-sandstone bg-ivory-pure p-5 sm:p-6 shadow-heritage sm:rounded-2xl"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mb-4 flex items-center justify-between border-b border-sandstone-light pb-3">
          <h2 className="font-editorial text-2xl font-semibold text-maroon-deep">
            Reserve {"\u201C"}
            {itemTitle}
            {"\u201D"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reserve sheet"
            disabled={busy}
            className="rounded-full p-1.5 text-charcoal-muted hover:bg-ivory-warm hover:text-maroon"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-charcoal-muted">
          This holds the item for 24 hours. You can have two active reservations
          at a time.
        </p>

        <label
          htmlFor="reserve-spot"
          className="mb-1 block text-xs font-semibold text-charcoal-soft"
        >
          Meetup spot
        </label>
        <div className="relative mb-4">
          <MapPin
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brass-dark"
            aria-hidden="true"
          />
          <select
            id="reserve-spot"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
            className="h-11 w-full rounded-xl border border-sandstone bg-ivory pl-9 pr-3 text-sm text-charcoal focus:border-maroon focus:outline-none"
          >
            {pickupOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <p className="mb-2 text-xs font-semibold text-charcoal-soft">Time preference</p>
        <div className="grid grid-cols-3 gap-2">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPreference(opt.id)}
              className={cn(
                "rounded-full border px-2 py-2 text-xs font-semibold transition-colors",
                preference === opt.id
                  ? "border-maroon bg-maroon text-ivory"
                  : "border-sandstone-light bg-ivory text-charcoal-soft hover:border-brass"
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
              className="w-full rounded-xl border border-sandstone bg-ivory p-3 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
            />
            <p className="mt-1 text-right font-mono text-[10.5px] text-charcoal-muted">
              {customNote.trim().length}/{NOTE_MAX}
            </p>
            {noteError && (
              <p className="text-[11px] text-maroon">{noteError}</p>
            )}
          </div>
        )}

        <Button
          variant="gradient"
          size="lg"
          className="mt-5 w-full rounded-full"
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
