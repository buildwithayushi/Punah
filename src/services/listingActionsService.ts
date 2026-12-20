// ---------------------------------------------------------------------------
// Listing actions that must be validated on the server. Every one of these is a
// SECURITY DEFINER RPC in Supabase, because the rules (you cannot reserve /
// report / review your own listing, at most two active reservations, ...) must
// not be bypassable from the browser.
//
// Two of them RAISE a clear Postgres error instead of returning an object:
//   * reserve_listing  -> "You cannot reserve your own listing"
//   * get_contact      -> "You cannot contact yourself about your own listing"
//   * report_listing   -> "You cannot report your own listing"
//   * create_review    -> "You cannot review your own listing"
// The UI hides these buttons on your own listing, so these are the backstop.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export interface RpcResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export interface ReserveResult extends RpcResult {
  code?: string;
  reservation_id?: string;
}

export async function reserveListing(
  listingId: string,
  meetupPoint?: string,
  meetupNote?: string
): Promise<ReserveResult> {
  const sb = client();
  const { data, error } = await sb.rpc("reserve_listing", {
    p_listing_id: listingId,
    p_meetup_point: meetupPoint ?? null,
    p_meetup_note: meetupNote ?? null,
  });
  if (error) throw error;
  return (data ?? { ok: false }) as ReserveResult;
}

export interface ContactResult extends RpcResult {
  party?: "seller" | "buyer";
  name?: string;
  whatsapp_number?: string | null;
  reservation_id?: string;
}

/** Seller answers the "Is this still available?" nudge. Yes refreshes the
 *  activity clock; No pauses the listing. */
export async function answerAvailabilityCheck(
  listingId: string,
  stillAvailable: boolean
): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("answer_availability_check", {
    p_listing_id: listingId,
    p_still_available: stillAvailable,
  });
  if (error) throw error;
  return (data ?? { ok: false }) as RpcResult;
}

export interface MaintenanceSummary {
  expiredReservations: number;
  expiredRequests: number;
  staleNotified: number;
}

/** Lazy upkeep: retire expired holds, expire stale requests, nudge stale
 *  listings. Safe to call on app load; writes notifications server-side. */
export async function runMaintenance(): Promise<MaintenanceSummary | null> {
  const sb = client();
  const { data, error } = await sb.rpc("run_maintenance");
  if (error) throw error;
  const payload = (data ?? {}) as {
    skipped?: boolean;
    expired_reservations?: number;
    expired_requests?: number;
    stale_notified?: number;
  };
  if (payload.skipped) return null;
  return {
    expiredReservations: Number(payload.expired_reservations ?? 0),
    expiredRequests: Number(payload.expired_requests ?? 0),
    staleNotified: Number(payload.stale_notified ?? 0),
  };
}

/** "I have this" - a seller offers one of their listings to a request. The
 *  database validates ownership and notifies the requester. */
export async function iHaveThis(
  requestId: string,
  listingId: string
): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("i_have_this", {
    p_request_id: requestId,
    p_listing_id: listingId,
  });
  if (error) throw error;
  return (data ?? { ok: false }) as RpcResult;
}

/** Admin decision: remove (pause listing) or dismiss. Admin role is checked in
 *  the database; the reporter is notified. */
export async function adminResolveReport(
  reportId: string,
  action: "remove" | "dismiss"
): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("admin_resolve_report", {
    p_report_id: reportId,
    p_action: action,
  });
  if (error) throw error;
  return (data ?? { ok: false }) as RpcResult;
}

export async function getContact(listingId: string): Promise<ContactResult> {
  const sb = client();
  const { data, error } = await sb.rpc("get_contact", { p_listing_id: listingId });
  if (error) throw error;
  return (data ?? { ok: false }) as ContactResult;
}

export async function reportListing(
  listingId: string,
  reason: string,
  details?: string
): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("report_listing", {
    p_listing_id: listingId,
    p_reason: reason,
    p_details: details ?? null,
  });
  if (error) throw error;
  return (data ?? { ok: true }) as RpcResult;
}

export async function createReview(
  listingId: string,
  rating: number,
  body: string
): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("create_review", {
    p_listing_id: listingId,
    p_rating: rating,
    p_body: body,
  });
  if (error) throw error;
  return (data ?? { ok: true }) as RpcResult;
}

export async function markListingSold(
  listingId: string,
  buyerId?: string | null
): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("mark_sold", {
    p_listing_id: listingId,
    p_buyer_id: buyerId ?? null,
  });
  if (error) throw error;
  return (data ?? { ok: false }) as RpcResult;
}

export async function releaseReservation(listingId: string): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("release_reservation", { p_listing_id: listingId });
  if (error) throw error;
  return (data ?? { ok: false }) as RpcResult;
}

export async function extendReservation(listingId: string): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("extend_reservation", { p_listing_id: listingId });
  if (error) throw error;
  return (data ?? { ok: false }) as RpcResult;
}

export async function confirmReceived(listingId: string): Promise<RpcResult> {
  const sb = client();
  const { data, error } = await sb.rpc("confirm_received", { p_listing_id: listingId });
  if (error) throw error;
  return (data ?? { ok: false }) as RpcResult;
}

export interface ListingStats {
  savedCount: number;
  enquiriesCount: number;
}

export async function getListingStats(listingId: string): Promise<ListingStats> {
  const sb = client();
  const { data, error } = await sb.rpc("get_listing_stats", { p_listing_id: listingId });
  if (error) throw error;
  const payload = (data ?? {}) as { saved_count?: number; enquiries_count?: number };
  return {
    savedCount: Number(payload.saved_count ?? 0),
    enquiriesCount: Number(payload.enquiries_count ?? 0),
  };
}

export interface PublicStats {
  activeListings: number;
  students: number;
  matchedRequests: number;
  itemsSold: number;
}

export async function getPublicStats(): Promise<PublicStats> {
  const sb = client();
  const { data, error } = await sb.rpc("get_public_stats");
  if (error) throw error;
  const payload = (data ?? {}) as {
    active_listings?: number;
    students?: number;
    matched_requests?: number;
    items_sold?: number;
  };
  return {
    activeListings: Number(payload.active_listings ?? 0),
    students: Number(payload.students ?? 0),
    matchedRequests: Number(payload.matched_requests ?? 0),
    itemsSold: Number(payload.items_sold ?? 0),
  };
}
