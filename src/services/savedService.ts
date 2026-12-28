// ---------------------------------------------------------------------------
// Saved listings (bookmarks) backed by Cloudflare Worker D1 API (/api/saved*).
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";
import type { Listing } from "@/data/listings";
import { mapApiListing } from "@/services/listingsService";

/** All listing ids the signed-in user has saved. */
export async function getSavedIds(): Promise<string[]> {
  const res = await apiFetch<{ ids: string[] }>("/api/saved/ids", { method: "GET" });
  return res.ids ?? [];
}

/** Adds a listing to the user's saved list. Idempotent on the server. */
export async function saveListing(listingId: string, _collegeId?: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/saved/${encodeURIComponent(listingId)}`, {
    method: "POST",
  });
}

export async function unsaveListing(listingId: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/saved/${encodeURIComponent(listingId)}`, {
    method: "DELETE",
  });
}

/** Full listing rows for the user's saved items (most recently saved first). */
export async function getSavedListings(): Promise<Listing[]> {
  const res = await apiFetch<{ listings: Parameters<typeof mapApiListing>[0][] }>(
    "/api/saved",
    { method: "GET" }
  );
  return (res.listings ?? []).map(mapApiListing);
}
