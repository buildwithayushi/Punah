// ---------------------------------------------------------------------------
// Admin moderation data. Everything here is backed by the public.reports table
// (read / updated by the "admins manage reports" RLS policy) plus the same
// aggregate counters the landing page uses. No mock rows.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";
import { adminResolveReport, getPublicStats } from "@/services/listingActionsService";
import { getCategories } from "@/services/categoriesService";

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export interface AdminReport {
  id: string;
  listingId: string | null;
  listingTitle: string | null;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
}

/** Open reports for the moderation queue, newest first. */
export async function getOpenReports(): Promise<AdminReport[]> {
  const sb = client();
  const { data, error } = await sb
    .from("reports")
    .select("id, listing_id, reason, details, status, created_at, listings(title)")
    .eq("status", "open")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (data ?? []).map((row) => {
    const listing = Array.isArray(row.listings) ? row.listings[0] : row.listings;
    return {
      id: row.id as string,
      listingId: (row.listing_id as string) ?? null,
      listingTitle: (listing?.title as string) ?? null,
      reason: row.reason as string,
      details: (row.details as string) ?? null,
      status: row.status as string,
      createdAt: row.created_at as string,
    };
  });
}

/** Admin decision: "remove" pauses the listing, "dismiss" takes no action. The
 *  admin role is checked inside the SECURITY DEFINER RPC and the reporter is
 *  notified with a report_update message. */
export async function resolveReport(
  id: string,
  action: "remove" | "dismiss"
): Promise<void> {
  const result = await adminResolveReport(id, action);
  if (!result.ok) {
    throw new Error(result.message ?? "Could not update the report.");
  }
}

export interface AdminCounts {
  openReports: number;
  students: number;
  categories: number;
}

export async function getAdminCounts(): Promise<AdminCounts> {
  const [stats, categories] = await Promise.all([getPublicStats(), getCategories()]);
  const sb = client();
  const { count, error } = await sb
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("status", "open");
  if (error) throw error;

  return {
    openReports: count ?? 0,
    students: stats.students,
    categories: categories.length,
  };
}
