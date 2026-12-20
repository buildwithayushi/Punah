// ---------------------------------------------------------------------------
// Reservations + the in-reservation chat.
//
// Status changes never happen here - they go through the SECURITY DEFINER RPCs
// in listingActionsService (reserve / release / extend / mark_sold /
// confirm_received). This file only READS reservations and reads/writes the
// reservation_messages thread (RLS limits both to the buyer + seller of that
// reservation; the database also caps the thread at 30 messages and rate-limits).
//
// Polling (not Realtime) is used for the chat while the thread is open.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export interface ReservationRecord {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string | null;
  status: string;
  meetupPoint: string | null;
  meetupTimeNote: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface ReservationMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}

interface ReservationRow {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string | null;
  status: string;
  meetup_point: string | null;
  meetup_time_note: string | null;
  expires_at: string;
  created_at: string;
}

function rowToReservation(row: ReservationRow): ReservationRecord {
  return {
    id: row.id,
    listingId: row.listing_id,
    buyerId: row.buyer_id,
    sellerId: row.seller_id,
    status: row.status,
    meetupPoint: row.meetup_point,
    meetupTimeNote: row.meetup_time_note,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  };
}

const RES_COLUMNS =
  "id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_time_note, expires_at, created_at";

/** The current (active) reservation for a listing, or null. RLS hides it from
 *  anyone who is neither the buyer nor the seller. */
export async function getActiveReservationForListing(
  listingId: string
): Promise<ReservationRecord | null> {
  const sb = client();
  const { data, error } = await sb
    .from("reservations")
    .select(RES_COLUMNS)
    .eq("listing_id", listingId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToReservation(data as ReservationRow) : null;
}

export async function getReservationById(
  reservationId: string
): Promise<ReservationRecord | null> {
  const sb = client();
  const { data, error } = await sb
    .from("reservations")
    .select(RES_COLUMNS)
    .eq("id", reservationId)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToReservation(data as ReservationRow) : null;
}

export async function getReservationMessages(
  reservationId: string
): Promise<ReservationMessage[]> {
  const sb = client();
  const { data, error } = await sb
    .from("reservation_messages")
    .select("id, sender_id, body, created_at")
    .eq("reservation_id", reservationId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id as string,
    senderId: row.sender_id as string,
    body: row.body as string,
    createdAt: row.created_at as string,
  }));
}

export async function sendReservationMessage(
  reservationId: string,
  body: string
): Promise<void> {
  const sb = client();
  const trimmed = body.trim();
  if (!trimmed) throw new Error("Message cannot be empty.");
  if (trimmed.length > 300) throw new Error("Messages are limited to 300 characters.");

  // sender_id defaults to auth.uid() and college_id is filled by a trigger.
  const { error } = await sb
    .from("reservation_messages")
    .insert({ reservation_id: reservationId, body: trimmed });
  if (error) throw error;
}

export interface ProfileSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
  hostelName: string | null;
}

/** Public-safe profile fields (name + hostel + avatar) for the counterpart in
 *  a deal. */
export async function getProfileSummary(
  userId: string
): Promise<ProfileSummary | null> {
  const sb = client();
  const { data, error } = await sb
    .from("profiles")
    .select("id, name, avatar_url, hostel:hostels(name)")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as {
    id: string;
    name: string | null;
    avatar_url: string | null;
    hostel: { name: string } | { name: string }[] | null;
  };
  const hostel = Array.isArray(row.hostel) ? row.hostel[0] : row.hostel;
  return {
    id: row.id,
    name: row.name ?? "SpotDeal user",
    avatarUrl: row.avatar_url ?? null,
    hostelName: hostel?.name ?? null,
  };
}
