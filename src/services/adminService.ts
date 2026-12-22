// ---------------------------------------------------------------------------
// Admin moderation data backed by Cloudflare Worker D1 API (/api/admin/*).
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";
import { adminResolveReport } from "@/services/listingActionsService";

export interface AdminReport {
  id: string;
  listingId: string | null;
  listingTitle: string | null;
  reason: string;
  details: string | null;
  status: string;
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

export async function getAdminCounts(): Promise<AdminCounts> {
  return apiFetch<AdminCounts>("/api/admin/counts", { method: "GET" });
}
