// ---------------------------------------------------------------------------
// Saved listings (the bookmark / heart). Backed by public.saved_listings, which
// is protected by RLS so a user can only read / write their own rows.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";
import type { Listing } from "@/data/listings";
import { getListings } from "@/services/listingsService";

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

/** All listing ids the signed-in user has saved. */
export async function getSavedIds(): Promise<string[]> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return [];

  const { data, error } = await sb
    .from("saved_listings")
    .select("listing_id")
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).map((row) => row.listing_id as string);
}

/** Adds a listing to the user's saved list. Idempotent (unique user+listing). */
export async function saveListing(listingId: string, collegeId: string): Promise<void> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("You must be signed in to save a listing.");

  const { error } = await sb
    .from("saved_listings")
    .upsert(
      { college_id: collegeId, user_id: userId, listing_id: listingId },
      { onConflict: "user_id,listing_id", ignoreDuplicates: true }
    );
  if (error) throw error;
}

export async function unsaveListing(listingId: string): Promise<void> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("You must be signed in to save a listing.");

  const { error } = await sb
    .from("saved_listings")
    .delete()
    .eq("user_id", userId)
    .eq("listing_id", listingId);
  if (error) throw error;
}

/** Full listing rows for the user's saved items (most recently saved first). */
export async function getSavedListings(): Promise<Listing[]> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return [];

  const { data, error } = await sb
    .from("saved_listings")
    .select("listing_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const ids = (data ?? []).map((row) => row.listing_id as string);
  if (ids.length === 0) return [];

  const listings = await getListings({ ids, showSold: true });
  // Preserve the saved order rather than the listing's created order.
  const byId = new Map(listings.map((l) => [l.id, l]));
  return ids.map((id) => byId.get(id)).filter((l): l is Listing => Boolean(l));
}
