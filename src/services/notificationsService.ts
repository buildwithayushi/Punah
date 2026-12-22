// ---------------------------------------------------------------------------
// In-app notifications backed by Cloudflare Worker D1 API.
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";
import type { AppNotification } from "@/data/notifications";

interface ApiNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt: string;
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

export async function getNotifications(limit = 50): Promise<AppNotification[]> {
  const res = await apiFetch<{ notifications: ApiNotification[] }>(
    `/api/notifications?limit=${encodeURIComponent(String(limit))}`,
    { method: "GET" }
  );
  return (res.notifications ?? []).map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    time: timeLabel(row.createdAt),
    read: row.read,
    link: row.link,
    createdAt: row.createdAt,
  }));
}

export async function getUnreadNotificationCount(): Promise<number> {
  const res = await apiFetch<{ count: number }>("/api/notifications/unread-count", {
    method: "GET",
  });
  return res.count ?? 0;
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiFetch("/api/notifications/read-all", { method: "POST" });
}

export async function hasPendingAvailabilityCheck(
  listingId: string
): Promise<boolean> {
  const res = await apiFetch<{ pending: boolean }>(
    `/api/notifications/availability-check/${encodeURIComponent(listingId)}`,
    { method: "GET" }
  );
  return res.pending === true;
}
