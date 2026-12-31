import type { Env } from "../types";
import { nowMs } from "./db";

export interface ListingApiDto {
  id: string;
  collegeId: string;
  sellerId: string;
  title: string;
  category: string;
  description: string;
  price: number;
  originalPrice?: number;
  condition: "New" | "Like New" | "Good" | "Fair";
  status: "available" | "reserved" | "sold" | "paused";
  effectiveStatus: string;
  buyerConfirmPending: boolean;
  reservedUntil?: string;
  pickupPoint: string;
  thumbImages: string[];
  fullImages: string[];
  postedAt: string;
  seller: {
    id: string;
    name: string;
    avatarUrl: string | null;
    department: string;
    batchYear: number | null;
    hostelId: string | null;
    hostelName: string;
    hostelType: string | null;
  };
  sellerRatingAvg: number | null;
  sellerRatingCount: number;
  sellerResponseRate: number | null;
  removedAt?: string | null;
  removalReason?: string | null;
}

export interface RawListingRow {
  id: string;
  college_id: string;
  seller_id: string;
  title: string;
  description: string;
  category_name: string | null;
  condition: "New" | "Like New" | "Good" | "Fair";
  price: number;
  original_price: number | null;
  pickup_point: string | null;
  status: "available" | "reserved" | "sold" | "paused";
  reserved_until: number | null;
  sold_to: string | null;
  buyer_confirmed_at: number | null;
  created_at: number;
  seller_name: string;
  seller_status: string;
  seller_avatar_url: string | null;
  seller_department: string | null;
  seller_batch_year: number | null;
  seller_hostel_id: string | null;
  seller_hostel_name: string | null;
  seller_hostel_type: string | null;
  seller_rating_avg: number | null;
  seller_rating_count: number;
  seller_res_total: number;
  seller_res_responded: number;
  removed_at: number | null;
  removed_by: string | null;
  removal_reason: string | null;
}

export function buildImageUrl(env: Env, objectKey: string | null | undefined): string {
  if (!objectKey) return "";
  if (/^https?:\/\//i.test(objectKey)) return objectKey;
  const base = (env.IMAGE_BASE_URL || "/api/images").replace(/\/+$/, "");
  return `${base}/${objectKey.replace(/^\/+/, "")}`;
}

export const LISTING_SELECT_BASE = `
  SELECT
    l.id,
    l.college_id,
    l.seller_id,
    l.title,
    l.description,
    c.name AS category_name,
    l.condition,
    l.price,
    l.original_price,
    l.pickup_point,
    l.status,
    l.reserved_until,
    l.sold_to,
    l.buyer_confirmed_at,
    l.created_at,
    u.name AS seller_name,
    u.status AS seller_status,
    u.avatar_url AS seller_avatar_url,
    u.department AS seller_department,
    u.batch_year AS seller_batch_year,
    u.hostel_id AS seller_hostel_id,
    h.name AS seller_hostel_name,
    h.type AS seller_hostel_type,
    (SELECT AVG(r.rating) FROM reviews r WHERE r.reviewee_id = l.seller_id AND r.counts_for_rating = 1) AS seller_rating_avg,
    (SELECT COUNT(*) FROM reviews r WHERE r.reviewee_id = l.seller_id AND r.counts_for_rating = 1) AS seller_rating_count,
    (SELECT COUNT(*) FROM reservations res WHERE res.seller_id = l.seller_id) AS seller_res_total,
    (SELECT COUNT(*) FROM reservations res WHERE res.seller_id = l.seller_id AND (res.accepted_at IS NOT NULL OR res.rejected_at IS NOT NULL OR res.status = 'completed')) AS seller_res_responded,
    l.removed_at,
    l.removed_by,
    l.removal_reason
  FROM listings l
  INNER JOIN users u ON u.id = l.seller_id
  LEFT JOIN categories c ON c.id = l.category_id
  LEFT JOIN hostels h ON h.id = u.hostel_id
`;

/** Hydrate listing rows with their ordered R2 image URLs in ONE batched query (no N+1). */
export async function hydrateListings(
  env: Env,
  rows: RawListingRow[],
  viewerId: string | null,
  viewerIsAdmin = false
): Promise<ListingApiDto[]> {
  if (rows.length === 0) return [];
  const now = nowMs();

  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(", ");
  const imgRes = await env.DB.prepare(
    `SELECT listing_id, object_key, thumb_key
     FROM listing_images
     WHERE listing_id IN (${placeholders})
     ORDER BY listing_id ASC, position ASC`
  )
    .bind(...ids)
    .all<{ listing_id: string; object_key: string; thumb_key: string | null }>();

  const imageMap = new Map<string, { thumbs: string[]; fulls: string[] }>();
  for (const img of imgRes.results ?? []) {
    let bucket = imageMap.get(img.listing_id);
    if (!bucket) {
      bucket = { thumbs: [], fulls: [] };
      imageMap.set(img.listing_id, bucket);
    }
    const fullUrl = buildImageUrl(env, img.object_key);
    const thumbUrl = buildImageUrl(env, img.thumb_key || img.object_key);
    if (thumbUrl) bucket.thumbs.push(thumbUrl);
    if (fullUrl) bucket.fulls.push(fullUrl);
  }

  return rows.map((row) => {
    const isExpiredHold =
      row.status === "reserved" &&
      row.reserved_until != null &&
      row.reserved_until <= now;
    const effectiveStatus = isExpiredHold ? "available" : row.status;
    const imgs = imageMap.get(row.id) ?? { thumbs: [], fulls: [] };

    return {
      id: row.id,
      collegeId: row.college_id,
      sellerId: row.seller_id,
      title: row.title,
      category: row.category_name ?? "",
      description: row.description ?? "",
      price: Number(row.price),
      originalPrice: row.original_price == null ? undefined : Number(row.original_price),
      condition: row.condition,
      status: row.status,
      effectiveStatus,
      buyerConfirmPending:
        row.status === "sold" &&
        viewerId != null &&
        row.sold_to === viewerId &&
        row.buyer_confirmed_at == null,
      reservedUntil:
        row.status === "reserved" && !isExpiredHold && row.reserved_until != null
          ? new Date(row.reserved_until).toISOString()
          : undefined,
      pickupPoint: row.pickup_point ?? "",
      thumbImages: imgs.thumbs,
      fullImages: imgs.fulls,
      postedAt: new Date(row.created_at).toISOString(),
      seller: {
        id: row.seller_id,
        name: row.seller_name,
        avatarUrl: row.seller_avatar_url,
        department: row.seller_department ?? "",
        batchYear: row.seller_batch_year,
        hostelId: row.seller_hostel_id,
        hostelName: row.seller_hostel_name ?? "",
        hostelType: row.seller_hostel_type,
      },
      sellerRatingAvg:
        row.seller_rating_avg == null ? null : Number(Number(row.seller_rating_avg).toFixed(2)),
      sellerRatingCount: Number(row.seller_rating_count ?? 0),
      sellerResponseRate:
        Number(row.seller_res_total ?? 0) > 0
          ? Math.round((Number(row.seller_res_responded ?? 0) / Number(row.seller_res_total)) * 100)
          : null,
      ...(row.removed_at != null && (viewerIsAdmin || (viewerId != null && row.seller_id === viewerId))
        ? {
            removedAt: new Date(row.removed_at).toISOString(),
            removalReason: row.removal_reason ?? null,
          }
        : {}),
    };
  });
}

export async function fetchListingById(
  env: Env,
  id: string,
  viewerId: string | null,
  viewerIsAdmin = false
): Promise<ListingApiDto | null> {
  const row = await env.DB.prepare(
    `${LISTING_SELECT_BASE} WHERE l.id = ? AND l.deleted_at IS NULL LIMIT 1`
  )
    .bind(id)
    .first<RawListingRow>();
  if (!row) return null;

  // Hide paused, removed, and suspended sellers' listings from other users (404)
  const isOwner = viewerId != null && row.seller_id === viewerId;
  if (
    !isOwner &&
    !viewerIsAdmin &&
    (row.status === "paused" || row.removed_at != null || row.seller_status !== "active")
  ) {
    return null;
  }

  const hydrated = await hydrateListings(env, [row], viewerId, viewerIsAdmin);
  return hydrated[0] ?? null;
}

/** Build a safe FTS5 prefix MATCH expression from arbitrary user search text. */
export function buildSafeFtsQuery(raw: string): string | null {
  const tokens = raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .slice(0, 6);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `"${t}"*`).join(" AND ");
}
