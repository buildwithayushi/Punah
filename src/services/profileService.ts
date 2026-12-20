// ---------------------------------------------------------------------------
// Dashboard + profile data: real count queries and the user's reservations.
// Every query is scoped to the signed-in user, and RLS enforces that too.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";
import type { Listing } from "@/data/listings";
import { getListings } from "@/services/listingsService";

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
  /** The other party (the buyer, seen from the seller's side). */
  counterpart: ReservationCounterpart | null;
}

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  const empty: DashboardCounts = {
    activeListings: 0,
    saved: 0,
    activeReservations: 0,
    unreadNotifications: 0,
    openRequests: 0,
  };
  if (!userId) return empty;

  const nowIso = new Date().toISOString();

  const [listingsRes, savedRes, reservationsRes, unreadRes, requestsRes] = await Promise.all([
    sb
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", userId)
      .in("status", ["available", "reserved"]),
    sb
      .from("saved_listings")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    sb
      .from("reservations")
      .select("id", { count: "exact", head: true })
      .eq("status", "active")
      .gt("expires_at", nowIso)
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`),
    sb
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null),
    sb
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("requester_id", userId)
      .eq("status", "open"),
  ]);

  return {
    activeListings: listingsRes.count ?? 0,
    saved: savedRes.count ?? 0,
    activeReservations: reservationsRes.count ?? 0,
    unreadNotifications: unreadRes.count ?? 0,
    openRequests: requestsRes.count ?? 0,
  };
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

export async function getMyReservations(): Promise<ReservationItem[]> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return [];

  const { data, error } = await sb
    .from("reservations")
    .select("id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_time_note, expires_at, created_at")
    .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const rows = (data ?? []) as ReservationRow[];
  const listingIds = Array.from(new Set(rows.map((r) => r.listing_id)));
  const listings = listingIds.length > 0 ? await getListings({ ids: listingIds, showSold: true }) : [];
  const byId = new Map(listings.map((l) => [l.id, l]));

  // The buyer's name + hostel, so a seller can see WHO reserved their item.
  const buyerIds = Array.from(
    new Set(rows.filter((r) => r.buyer_id !== userId).map((r) => r.buyer_id))
  );
  const counterpartById = new Map<string, ReservationCounterpart>();
  if (buyerIds.length > 0) {
    const { data: profs, error: profErr } = await sb
      .from("profiles")
      .select("id, name, hostel:hostels(name)")
      .in("id", buyerIds);
    if (profErr) throw profErr;
    for (const p of (profs ?? []) as unknown as {
      id: string;
      name: string | null;
      hostel: { name: string } | { name: string }[] | null;
    }[]) {
      const hostel = Array.isArray(p.hostel) ? p.hostel[0] : p.hostel;
      counterpartById.set(p.id, {
        id: p.id,
        name: p.name ?? "SpotDeal user",
        hostel: hostel?.name ?? null,
      });
    }
  }

  return rows.map((row) => ({
    id: row.id,
    listingId: row.listing_id,
    buyerId: row.buyer_id,
    status: row.status,
    role: row.buyer_id === userId ? "buyer" : "seller",
    meetupPoint: row.meetup_point,
    meetupTimeNote: row.meetup_time_note,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    listing: byId.get(row.listing_id) ?? null,
    counterpart: counterpartById.get(row.buyer_id) ?? null,
  }));
}
