// ---------------------------------------------------------------------------
// Server-validated listing actions backed by Cloudflare Worker D1 API.
// ---------------------------------------------------------------------------
import { apiFetch, ApiClientError } from "@/lib/api";

export interface RpcResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export interface ReserveResult extends RpcResult {
  code?: string;
  reservation_id?: string;
}

export interface ContactResult extends RpcResult {
  party?: "seller" | "buyer";
  name?: string;
  whatsapp_number?: string | null;
  reservation_id?: string;
}

export interface MaintenanceSummary {
  expiredReservations: number;
  expiredRequests: number;
  staleNotified: number;
}

export interface ListingStats {
  savedCount: number;
  enquiriesCount: number;
}

export interface PublicStats {
  activeListings: number;
  students: number;
  matchedRequests: number;
  itemsSold: number;
}

export async function reserveListing(
  listingId: string,
  meetupPoint?: string,
  meetupNote?: string
): Promise<ReserveResult> {
  try {
    return await apiFetch<ReserveResult>(
      `/api/listings/${encodeURIComponent(listingId)}/reserve`,
      {
        method: "POST",
        body: { meetupPoint: meetupPoint ?? null, meetupNote: meetupNote ?? null },
      }
    );
  } catch (err) {
    if (
      err instanceof ApiClientError &&
      (err.status === 403 || err.status === 409 || err.status === 429)
    ) {
      return { ok: false, code: err.code, message: err.message };
    }
    throw err;
  }
}

export async function answerAvailabilityCheck(
  listingId: string,
  stillAvailable: boolean
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/listings/${encodeURIComponent(listingId)}/availability-check`,
    { method: "POST", body: { stillAvailable } }
  );
}

export async function runMaintenance(): Promise<MaintenanceSummary | null> {
  return apiFetch<MaintenanceSummary>("/api/maintenance/run", { method: "POST" });
}

export async function iHaveThis(
  requestId: string,
  listingId: string
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/requests/${encodeURIComponent(requestId)}/offer`,
    { method: "POST", body: { listingId } }
  );
}

export async function adminResolveReport(
  reportId: string,
  action: "remove" | "dismiss"
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/admin/reports/${encodeURIComponent(reportId)}/resolve`,
    { method: "POST", body: { action } }
  );
}

export async function getContact(listingId: string): Promise<ContactResult> {
  return apiFetch<ContactResult>(
    `/api/listings/${encodeURIComponent(listingId)}/contact`,
    { method: "GET" }
  );
}

export async function reportListing(
  listingId: string,
  reason: string,
  details?: string
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/listings/${encodeURIComponent(listingId)}/report`,
    { method: "POST", body: { reason, details: details ?? null } }
  );
}

export async function reportUser(
  userId: string,
  reason: string,
  details?: string
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/users/${encodeURIComponent(userId)}/report`,
    { method: "POST", body: { reason, details: details ?? null } }
  );
}

export async function reportNoShow(
  reservationId: string,
  reason?: string
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/reservations/${encodeURIComponent(reservationId)}/no-show`,
    { method: "POST", body: { reason: reason ?? "Buyer did not show up" } }
  );
}

export async function disputeNoShow(
  noShowId: string,
  note: string
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/no-shows/${encodeURIComponent(noShowId)}/dispute`,
    { method: "POST", body: { note } }
  );
}

export async function createReview(
  listingId: string,
  rating: number,
  body: string
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/listings/${encodeURIComponent(listingId)}/review`,
    { method: "POST", body: { rating, body } }
  );
}

export async function markListingSold(
  listingId: string,
  buyerId?: string | null
): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/listings/${encodeURIComponent(listingId)}/sold`,
    { method: "POST", body: { buyerId: buyerId ?? null } }
  );
}

export async function releaseReservation(listingId: string): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/listings/${encodeURIComponent(listingId)}/release`,
    { method: "POST" }
  );
}

export async function extendReservation(listingId: string): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/listings/${encodeURIComponent(listingId)}/extend`,
    { method: "POST" }
  );
}

export async function confirmReceived(listingId: string): Promise<RpcResult> {
  return apiFetch<RpcResult>(
    `/api/listings/${encodeURIComponent(listingId)}/confirm-received`,
    { method: "POST" }
  );
}

export async function getListingStats(listingId: string): Promise<ListingStats> {
  return apiFetch<ListingStats>(
    `/api/listings/${encodeURIComponent(listingId)}/stats`,
    { method: "GET" }
  );
}

export async function getPublicStats(): Promise<PublicStats> {
  return apiFetch<PublicStats>("/api/stats/public", { method: "GET" });
}
