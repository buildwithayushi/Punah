import { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Send,
  Store,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Listing } from "@/data/listings";
import {
  getContact,
  markListingSold,
  extendReservation,
  releaseReservation,
  confirmReceived,
  type ContactResult,
} from "@/services/listingActionsService";
import {
  getProfileSummary,
  getReservationMessages,
  sendReservationMessage,
  type ReservationMessage,
  type ReservationRecord,
} from "@/services/reservationService";
import { cn } from "@/lib/utils";

const MESSAGE_MAX = 300;

function formatRemaining(ms: number): string {
  if (ms <= 0) return "expired";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** Live countdown to a timestamp; calls onExpire once when it reaches zero. */
function useCountdown(iso: string, onExpire?: () => void) {
  const [remaining, setRemaining] = useState(() =>
    new Date(iso).getTime() - Date.now()
  );
  const firedRef = useRef(false);

  useEffect(() => {
    firedRef.current = false;
    const tick = () => {
      const ms = new Date(iso).getTime() - Date.now();
      setRemaining(ms);
      if (ms <= 0 && !firedRef.current) {
        firedRef.current = true;
        onExpire?.();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso]);

  return remaining;
}

interface ReservationPanelProps {
  listing: Listing;
  reservation: ReservationRecord;
  role: "buyer" | "seller";
  currentUserId: string;
  onChanged: () => void;
}

export function ReservationPanel({
  listing,
  reservation,
  role,
  currentUserId,
  onChanged,
}: ReservationPanelProps) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [contact, setContact] = useState<ContactResult | null>(null);
  const [counterpartName, setCounterpartName] = useState<string>(
    role === "buyer" ? listing.seller.name : "the buyer"
  );
  const [counterpartHostel, setCounterpartHostel] = useState<string>(
    role === "buyer" ? listing.seller.hostelName : ""
  );

  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ReservationMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const remaining = useCountdown(reservation.expiresAt, () => {
    // Lazy expiry: when the hold runs out, refetch so the real status shows.
    onChanged();
  });
  const isExpired = remaining <= 0;

  // Counterpart name + hostel (the seller already knows the buyer via profiles).
  useEffect(() => {
    if (role === "seller") {
      getProfileSummary(reservation.buyerId)
        .then((p) => {
          if (!p) return;
          setCounterpartName(p.name);
          setCounterpartHostel(p.hostelName ?? "");
        })
        .catch(() => {});
    }
  }, [role, reservation.buyerId]);

  // The private WhatsApp reveal - only for an active reservation.
  useEffect(() => {
    let active = true;
    getContact(listing.id)
      .then((c) => {
        if (active) setContact(c);
      })
      .catch(() => {
        if (active) setContact(null);
      });
    return () => {
      active = false;
    };
  }, [listing.id]);

  const loadMessages = useCallback(async () => {
    if (!chatOpen) return;
    setChatLoading(true);
    try {
      const rows = await getReservationMessages(reservation.id);
      setMessages(rows);
      setChatError(null);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Could not load messages.");
    } finally {
      setChatLoading(false);
    }
  }, [chatOpen, reservation.id]);

  // Poll the thread every 15s, only while it is open and the tab is visible.
  useEffect(() => {
    if (!chatOpen) return;
    void loadMessages();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadMessages();
    }, 15000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadMessages();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [chatOpen, loadMessages]);

  const run = async (fn: () => Promise<{ ok: boolean; message?: string } | void>, okMsg: string) => {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await fn();
      if (result && "ok" in result && !result.ok) {
        setError(result.message ?? "That action could not be completed.");
      } else {
        setFeedback(okMsg);
        onChanged();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "That action failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSend = async () => {
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setChatError(null);
    try {
      await sendReservationMessage(reservation.id, body);
      setDraft("");
      await loadMessages();
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Could not send the message.");
    } finally {
      setSending(false);
    }
  };

  const spot = reservation.meetupPoint || listing.pickupPoint || "campus";
  const waMessage =
    role === "buyer"
      ? `Hi, I reserved your "${listing.title}" on Punah. Can we meet at ${spot}?`
      : `Hi, I have your "${listing.title}" reserved on Punah. Can we meet at ${spot}?`;
  const waNumber = contact?.whatsapp_number?.replace(/[^0-9]/g, "") ?? "";
  const waHref = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`
    : null;

  return (
    <div className="min-w-0 rounded-2xl border border-brass/50 bg-ivory-warm p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-brass-dark" />
          <p className="font-editorial text-lg font-semibold text-maroon-deep">
            {role === "buyer" ? "Your reservation" : "Reserved by a buyer"}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]",
            isExpired
              ? "bg-maroon/15 text-maroon"
              : "bg-river/15 text-river-deep"
          )}
        >
          {isExpired ? "Expired" : "Active"}
        </span>
      </div>

      <div className="grid gap-1.5 text-xs text-charcoal-soft">
        <p className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-brass-dark" />
          {isExpired ? (
            "This hold has expired. The item is available again."
          ) : (
            <>
              Expires in{" "}
              <span className="font-mono font-semibold text-maroon-deep">
                {formatRemaining(remaining)}
              </span>
            </>
          )}
        </p>
        <p className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-brass-dark" />
          Meet: <span className="font-medium text-charcoal">{spot}</span>
        </p>
        {reservation.meetupTimeNote && (
          <p className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-brass-dark" />
            Time: <span className="font-medium text-charcoal">{reservation.meetupTimeNote}</span>
          </p>
        )}
        <p className="inline-flex items-center gap-1.5">
          <Store className="h-3.5 w-3.5 text-brass-dark" />
          {role === "buyer" ? "Seller" : "Buyer"}: {counterpartName}
          {counterpartHostel ? ` · ${counterpartHostel}` : ""}
        </p>
      </div>

      {feedback && (
        <p className="rounded-xl border border-river/35 bg-river-tint px-3 py-2 text-xs text-river-deep">
          {feedback}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-maroon/40 bg-maroon/10 px-3 py-2 text-xs text-maroon-deep">
          {error}
        </p>
      )}

      {/* Role actions */}
      <div className="flex flex-wrap gap-2">
        {role === "buyer" && !isExpired && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={busy}
              onClick={() =>
                run(() => releaseReservation(listing.id), "Reservation cancelled.")
              }
            >
              Cancel reservation
            </Button>
            <Button
              variant="gradient"
              size="sm"
              className="rounded-full"
              disabled={busy}
              onClick={() =>
                run(
                  () => confirmReceived(listing.id),
                  "Confirmed - thanks! The seller has been notified."
                )
              }
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              Confirm received
            </Button>
          </>
        )}

        {role === "seller" && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full"
              disabled={busy}
              onClick={() =>
                run(() => releaseReservation(listing.id), "Reservation released.")
              }
            >
              Release
            </Button>
            {!isExpired && (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full"
                disabled={busy}
                onClick={() =>
                  run(() => extendReservation(listing.id), "Extended by 24 hours.")
                }
              >
                Extend 24h
              </Button>
            )}
            <Button
              variant="gradient"
              size="sm"
              className="rounded-full"
              disabled={busy}
              onClick={() =>
                run(
                  () => markListingSold(listing.id, reservation.buyerId),
                  "Marked sold to this buyer."
                )
              }
            >
              <Check className="h-3.5 w-3.5" />
              Mark sold to {counterpartName}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={busy}
              onClick={() =>
                run(
                  () => markListingSold(listing.id, null),
                  "Marked sold elsewhere."
                )
              }
            >
              Sold elsewhere
            </Button>
          </>
        )}
      </div>

      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-river px-3.5 py-1.5 text-xs font-semibold text-ivory hover:bg-river-deep transition-colors"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Open WhatsApp
        </a>
      )}

      {/* Chat */}
      <div className="rounded-xl border border-sandstone bg-ivory-pure">
        <button
          type="button"
          onClick={() => setChatOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-maroon-deep"
        >
          <span className="inline-flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-brass-dark" />
            Messages
          </span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", chatOpen && "rotate-180")}
          />
        </button>

        {chatOpen && (
          <div className="border-t border-sandstone-light p-3">
            <div className="mb-3 max-h-56 space-y-2 overflow-y-auto">
              {chatLoading && messages.length === 0 ? (
                <p className="text-[11px] text-charcoal-muted">Loading messages...</p>
              ) : messages.length === 0 ? (
                <p className="text-[11px] text-charcoal-muted">
                  No messages yet. Say hello to arrange the handover.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUserId;
                  return (
                    <div
                      key={m.id}
                      className={cn("flex", mine ? "justify-end" : "justify-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[80%] rounded-xl px-3 py-1.5 text-xs",
                          mine
                            ? "bg-maroon text-ivory"
                            : "bg-ivory-warm text-charcoal"
                        )}
                      >
                        {m.body}
                        <div className={cn("mt-0.5 font-mono text-[10px]", mine ? "text-brass-pale/80" : "text-charcoal-muted")}>
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {chatError && (
              <p className="mb-2 text-[11px] text-maroon">{chatError}</p>
            )}

            <div className="flex items-end gap-2">
              <textarea
                rows={1}
                maxLength={MESSAGE_MAX}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-sandstone bg-ivory p-2.5 text-xs text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
              />
              <Button
                variant="gradient"
                size="sm"
                className="rounded-full"
                onClick={handleSend}
                disabled={sending || !draft.trim()}
              >
                {sending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
            <p className="mt-1 text-right font-mono text-[10px] text-charcoal-muted">
              {draft.length}/{MESSAGE_MAX}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
