// ---------------------------------------------------------------------------
// Categories come from the public.categories table (Books, Calculators, ...).
// The list is tiny and almost never changes, so it is fetched once and cached.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  position: number;
}

let cache: CategoryRow[] | null = null;
let inflight: Promise<CategoryRow[]> | null = null;

export async function getCategories(): Promise<CategoryRow[]> {
  if (cache) return cache;
  if (inflight) return inflight;

  inflight = (async () => {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, position")
      .order("position", { ascending: true });
    if (error) throw error;
    const rows: CategoryRow[] = (data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      position: row.position as number,
    }));
    cache = rows;
    inflight = null;
    return rows;
  })();

  return inflight;
}

export function getCachedCategories(): CategoryRow[] | null {
  return cache;
}

/** Resolves a category display name (e.g. "Books") to its id. */
export async function categoryIdByName(name: string): Promise<string | null> {
  const rows = await getCategories();
  return rows.find((c) => c.name === name)?.id ?? null;
}
