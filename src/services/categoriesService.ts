// ---------------------------------------------------------------------------
// Categories come from the Cloudflare Worker D1 API (GET /api/categories).
// The list is tiny and almost never changes, so it is fetched once and cached.
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";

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
    try {
      const res = await apiFetch<{ categories: CategoryRow[] }>("/api/categories", {
        method: "GET",
      });
      const rows: CategoryRow[] = (res.categories ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        position: row.position,
      }));
      cache = rows;
      return rows;
    } finally {
      inflight = null;
    }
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
