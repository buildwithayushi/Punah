// ---------------------------------------------------------------------------
// Hostels come from the Cloudflare Worker D1 API (GET /api/auth/hostels).
//
// The list changes very rarely, so we fetch it once and keep it in memory for
// the rest of the session (a "cached query"). Call clearHostelsCache() if you
// ever need to force a re-fetch (e.g. after an admin edit).
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";

export type HostelType = "girls" | "boys" | "other";

export interface Hostel {
  id: string;
  name: string;
  type: HostelType;
  displayOrder: number;
  /** True while we are unsure the type (girls/boys) is correct. */
  needsReview: boolean;
}

let cache: Hostel[] | null = null;
let inflight: Promise<Hostel[]> | null = null;

/** Rows from D1 hostels (active only), ordered for display. Cached. */
export async function getHostels(): Promise<Hostel[]> {
  if (cache) return cache;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const res = await apiFetch<{ hostels: Hostel[] }>("/api/auth/hostels", {
        method: "GET",
      });
      const rows: Hostel[] = (res.hostels ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        type: row.type,
        displayOrder: row.displayOrder,
        needsReview: Boolean(row.needsReview),
      }));
      cache = rows;
      return rows;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

/** The already-fetched list, or null when it has not been loaded yet. */
export function getCachedHostels(): Hostel[] | null {
  return cache;
}

export function clearHostelsCache(): void {
  cache = null;
  inflight = null;
}

export function findHostel(
  hostels: Hostel[],
  id: string | null | undefined
): Hostel | null {
  if (!id) return null;
  return hostels.find((h) => h.id === id) ?? null;
}

export interface GroupedHostels {
  girls: Hostel[];
  boys: Hostel[];
  other: Hostel[];
}

/** Splits the list into the three groups used by the onboarding select. */
export function groupHostelsByType(hostels: Hostel[]): GroupedHostels {
  return {
    girls: hostels.filter((h) => h.type === "girls"),
    boys: hostels.filter((h) => h.type === "boys"),
    other: hostels.filter((h) => h.type === "other"),
  };
}
