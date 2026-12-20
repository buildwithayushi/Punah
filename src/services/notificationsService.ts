// ---------------------------------------------------------------------------
// In-app notifications. Rows are only ever INSERTed by the SECURITY DEFINER
// database functions / triggers (reserve / mark sold / new message / ...); the
// client can read its own and mark them read. The human text lives in the
// `payload` jsonb: { listing_id, reservation_id, request_id, report_id,
// title, message, actions? }.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";
import type { AppNotification } from "@/data/notifications";

interface NotificationRow {
  id: string;
  type: string;
  payload: {
    listing_id?: string;
    reservation_id?: string;
    request_id?: string;
    report_id?: string;
    title?: string;
    message?: string;
    actions?: string[];
    [key: string]: unknown;
  } | null;
  read_at: string | null;
  created_at: string;
}

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

function timeLabel(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/** Where a notification should take you when clicked. */
function deepLink(payload: NotificationRow["payload"]): string | undefined {
  const p = payload ?? {};
  if (p.listing_id) return `/listing/${p.listing_id}`;
  if (p.request_id) return `/requests?request=${p.request_id}`;
  return undefined;
}

function rowToNotification(row: NotificationRow): AppNotification {
  const payload = row.payload ?? {};
  const actions = Array.isArray(payload.actions)
    ? (payload.actions as string[])
    : undefined;
  return {
    id: row.id,
    type: row.type,
    title: (payload.title as string) ?? "Notification",
    body: (payload.message as string) ?? "",
    time: timeLabel(row.created_at),
    read: row.read_at !== null,
    link: deepLink(payload),
    listingId: payload.listing_id as string | undefined,
    reservationId: payload.reservation_id as string | undefined,
    requestId: payload.request_id as string | undefined,
    reportId: payload.report_id as string | undefined,
    actions,
    createdAt: row.created_at,
  };
}

export async function getNotifications(limit = 50): Promise<AppNotification[]> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return [];

  const { data, error } = await sb
    .from("notifications")
    .select("id, type, payload, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as NotificationRow[]).map(rowToNotification);
}

/** Unread count only - used by the header polling loop (cheap, head request). */
export async function getUnreadNotificationCount(): Promise<number> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return 0;

  const { count, error } = await sb
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}

export async function markNotificationRead(id: string): Promise<void> {
  const sb = client();
  const { error } = await sb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  if (error) throw error;
}

export async function markAllNotificationsRead(): Promise<void> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return;

  const { error } = await sb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

/** True when the seller has an unanswered "Is this still available?" nudge for
 *  this listing (used to show the Yes/No prompt on the listing page). */
export async function hasPendingAvailabilityCheck(
  listingId: string
): Promise<boolean> {
  const sb = client();
  const { data, error } = await sb
    .from("notifications")
    .select("id")
    .eq("type", "listing_still_available_check")
    .eq("payload->>listing_id", listingId)
    .is("read_at", null)
    .limit(1);
  if (error) throw error;
  return (data ?? []).length > 0;
}
