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
      ? `Hi, I reserved your "${listing.title}" on SpotDeal. Can we meet at ${spot}?`
      : `Hi, I have your "${listing.title}" reserved on SpotDeal. Can we meet at ${spot}?`;
  const waNumber = contact?.whatsapp_number?.replace(/[^0-9]/g, "") ?? "";
  const waHref = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`
    : null;

  return (
    <div className="rounded-2xl border border-[#7c3aed]/40 bg-[#7c3aed]/10 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-[#c4b5fd]" />
          <p className="font-display text-sm font-bold text-[#f5f5f7]">
            {role === "buyer" ? "Your reservation" : "Reserved by a buyer"}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase",
            isExpired
              ? "bg-[#ef4444]/20 text-[#fca5a5]"
              : "bg-[#22c55e]/20 text-[#4ade80]"
          )}
        >
          {isExpired ? "Expired" : "Active"}
        </span>
      </div>

      <div className="grid gap-1.5 text-xs text-[#d4d4d8]">
        <p className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-[#ff7a18]" />
          {isExpired ? (
            "This hold has expired. The item is available again."
          ) : (
            <>
              Expires in <span className="font-semibold text-[#f5f5f7]">
                {formatRemaining(remaining)}
              </span>
            </>
          )}
        </p>
        <p className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#ff7a18]" />
          Meet: <span className="text-[#f5f5f7]">{spot}</span>
        </p>
        {reservation.meetupTimeNote && (
          <p className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#ff7a18]" />
            Time: <span className="text-[#f5f5f7]">{reservation.meetupTimeNote}</span>
          </p>
        )}
        <p className="inline-flex items-center gap-1.5">
          <Store className="h-3.5 w-3.5 text-[#ff7a18]" />
          {role === "buyer" ? "Seller" : "Buyer"}: {counterpartName}
          {counterpartHostel ? ` · ${counterpartHostel}` : ""}
        </p>
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#22c55e]/35 bg-[#22c55e]/10 px-3 py-2 text-xs text-[#bbf7d0]">
          {feedback}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 text-xs text-[#fca5a5]">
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
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#22c55e]/15 px-3 py-1.5 text-xs font-semibold text-[#4ade80] hover:bg-[#22c55e]/25"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Open WhatsApp
        </a>
      )}

      {/* Chat */}
      <div className="rounded-xl border border-white/10 bg-[#0a0a0f]/60">
        <button
          type="button"
          onClick={() => setChatOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-[#e4e4e7]"
        >
          <span className="inline-flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-[#c4b5fd]" />
            Messages
          </span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", chatOpen && "rotate-180")}
          />
        </button>

        {chatOpen && (
          <div className="border-t border-white/[0.08] p-3">
            <div className="mb-3 max-h-56 space-y-2 overflow-y-auto">
              {chatLoading && messages.length === 0 ? (
                <p className="text-[11px] text-[#71717a]">Loading messages...</p>
              ) : messages.length === 0 ? (
                <p className="text-[11px] text-[#71717a]">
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
                            ? "bg-[#7c3aed]/25 text-[#f5f5f7]"
                            : "bg-white/[0.06] text-[#e4e4e7]"
                        )}
                      >
                        {m.body}
                        <div className="mt-0.5 text-[10px] text-[#a1a1aa]">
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
              <p className="mb-2 text-[11px] text-[#fca5a5]">{chatError}</p>
            )}

            <div className="flex items-end gap-2">
              <textarea
                rows={1}
                maxLength={MESSAGE_MAX}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-white/12 bg-[#12121a] p-2.5 text-xs text-[#f5f5f7]"
              />
              <Button
                variant="gradient"
                size="sm"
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
            <p className="mt-1 text-right text-[10px] text-[#71717a]">
              {draft.length}/{MESSAGE_MAX}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
