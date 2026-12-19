// ---------------------------------------------------------------------------
// In-app notifications. Rows are only ever INSERTed by the SECURITY DEFINER
// RPCs (reserve / mark sold / ...); the client can read its own and mark them
// read. The human text lives in the `payload` jsonb: { listing_id, title,
// message }.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";
import type { AppNotification } from "@/data/notifications";

interface NotificationRow {
  id: string;
  type: string;
  payload: {
    listing_id?: string;
    title?: string;
    message?: string;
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

function rowToNotification(row: NotificationRow): AppNotification {
  const payload = row.payload ?? {};
  const listingId = payload.listing_id;
  return {
    id: row.id,
    type: row.type,
    title: (payload.title as string) ?? "Notification",
    body: (payload.message as string) ?? "",
    time: timeLabel(row.created_at),
    read: row.read_at !== null,
    link: listingId ? `/listing/${listingId}` : undefined,
    createdAt: row.created_at,
  };
}

export async function getNotifications(): Promise<AppNotification[]> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return [];

  const { data, error } = await sb
    .from("notifications")
    .select("id, type, payload, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as NotificationRow[]).map(rowToNotification);
}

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
