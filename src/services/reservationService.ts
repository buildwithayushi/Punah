// ---------------------------------------------------------------------------
// Reservations + in-reservation chat backed by Cloudflare Worker D1 API.
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";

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

export interface ProfileSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
  hostelName: string | null;
}

export async function getActiveReservationForListing(
  listingId: string
): Promise<ReservationRecord | null> {
  const res = await apiFetch<{ reservation: ReservationRecord | null }>(
    `/api/listings/${encodeURIComponent(listingId)}/reservation`,
    { method: "GET" }
  );
  return res.reservation ?? null;
}

export async function getReservationById(
  reservationId: string
): Promise<ReservationRecord | null> {
  const res = await apiFetch<{ reservation: ReservationRecord | null }>(
    `/api/reservations/${encodeURIComponent(reservationId)}`,
    { method: "GET" }
  );
  return res.reservation ?? null;
}

export async function getReservationMessages(
  reservationId: string
): Promise<ReservationMessage[]> {
  const res = await apiFetch<{ messages: ReservationMessage[] }>(
    `/api/reservations/${encodeURIComponent(reservationId)}/messages`,
    { method: "GET" }
  );
  return res.messages ?? [];
}

export async function sendReservationMessage(
  reservationId: string,
  body: string
): Promise<void> {
  const trimmed = body.trim();
  if (!trimmed) throw new Error("Message cannot be empty.");
  if (trimmed.length > 300) throw new Error("Messages are limited to 300 characters.");
  await apiFetch(`/api/reservations/${encodeURIComponent(reservationId)}/messages`, {
    method: "POST",
    body: { body: trimmed },
  });
}

export async function getProfileSummary(
  userId: string
): Promise<ProfileSummary | null> {
  const res = await apiFetch<{ profile: ProfileSummary | null }>(
    `/api/profiles/${encodeURIComponent(userId)}/summary`,
    { method: "GET" }
  );
  return res.profile ?? null;
}
