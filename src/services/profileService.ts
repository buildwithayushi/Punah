// ---------------------------------------------------------------------------
// Dashboard counts + user's reservations backed by Cloudflare Worker D1 API.
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";
import type { Listing } from "@/data/listings";
import { mapApiListing } from "@/services/listingsService";

export interface DashboardCounts {
  activeListings: number;
  saved: number;
  activeReservations: number;
  unreadNotifications: number;
  openRequests: number;
}

export interface ReservationCounterpart {
  id: string;
  name: string;
  hostel: string | null;
}

export interface ReservationItem {
  id: string;
  listingId: string;
  buyerId: string;
  status: string;
  role: "buyer" | "seller";
  meetupPoint: string | null;
  meetupTimeNote: string | null;
  expiresAt: string;
  createdAt: string;
  listing: Listing | null;
  counterpart: ReservationCounterpart | null;
}

export async function getDashboardCounts(): Promise<DashboardCounts> {
  return apiFetch<DashboardCounts>("/api/dashboard/counts", { method: "GET" });
}

export async function getMyReservations(): Promise<ReservationItem[]> {
  const res = await apiFetch<{
    reservations: (Omit<ReservationItem, "listing"> & {
      listing: Parameters<typeof mapApiListing>[0] | null;
    })[];
  }>("/api/reservations/mine", { method: "GET" });

  return (res.reservations ?? []).map((r) => ({
    ...r,
    listing: r.listing ? mapApiListing(r.listing) : null,
  }));
}
