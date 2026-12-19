// ---------------------------------------------------------------------------
// Hostels come from the public.hostels table (the full IIT BHU list).
//
// The list changes very rarely, so we fetch it once and keep it in memory for
// the rest of the session (a "cached query"). Call clearHostelsCache() if you
// ever need to force a re-fetch (e.g. after an admin edit).
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";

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

/** Rows from public.hostels (active only), ordered for display. Cached. */
export async function getHostels(): Promise<Hostel[]> {
  if (cache) return cache;
  if (inflight) return inflight;

  inflight = (async () => {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("hostels")
      .select("id, name, type, display_order, needs_review")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (error) throw error;
    const rows: Hostel[] = (data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      type: row.type as HostelType,
      displayOrder: row.display_order as number,
      needsReview: Boolean(row.needs_review),
    }));
    cache = rows;
    inflight = null;
    return rows;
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
