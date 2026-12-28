// ---------------------------------------------------------------------------
// Admin moderation data backed by Cloudflare Worker D1 API (/api/admin/*).
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";
import { adminResolveReport } from "@/services/listingActionsService";

export interface AdminReport {
  id: string;
  listingId: string | null;
  reportedUserId: string | null;
  reporterId: string;
  reporterName: string;
  listingTitle: string | null;
  reportedUserName: string | null;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
}

export interface AdminNoShow {
  id: string;
  reservationId: string;
  listingId: string;
  buyerId: string;
  buyerName: string;
  listingTitle: string;
  reason: string;
  status: string;
  disputeNote: string | null;
  createdAt: string;
}

export interface AdminCounts {
  openReports: number;
  students: number;
  categories: number;
}

export async function getOpenReports(): Promise<AdminReport[]> {
  const res = await apiFetch<{ reports: AdminReport[] }>("/api/admin/reports", {
    method: "GET",
  });
  return res.reports ?? [];
}

export async function resolveReport(
  id: string,
  action: "remove" | "dismiss"
): Promise<void> {
  const result = await adminResolveReport(id, action);
  if (!result.ok) {
    throw new Error(result.message ?? "Could not update the report.");
  }
}

export async function adminHideListing(listingId: string): Promise<void> {
  await apiFetch(`/api/admin/listings/${encodeURIComponent(listingId)}/hide`, {
    method: "POST",
  });
}

export async function adminBlockUser(userId: string, blocked = true): Promise<void> {
  await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}/block`, {
    method: "POST",
    body: { blocked },
  });
}

export async function getNoShowReports(): Promise<AdminNoShow[]> {
  const res = await apiFetch<{ noShows: AdminNoShow[] }>("/api/admin/no-shows", {
    method: "GET",
  });
  return res.noShows ?? [];
}

export async function resolveNoShowReport(
  id: string,
  action: "uphold" | "dismiss"
): Promise<{ ok: boolean; blockedUntil: number | null; message: string }> {
  return apiFetch(`/api/admin/no-shows/${encodeURIComponent(id)}/resolve`, {
    method: "POST",
    body: { action },
  });
}

export async function getAdminCounts(): Promise<AdminCounts> {
  return apiFetch<AdminCounts>("/api/admin/counts", { method: "GET" });
}
