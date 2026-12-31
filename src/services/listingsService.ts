// ---------------------------------------------------------------------------
// Listings backed by the Cloudflare Worker D1 + R2 API (/api/listings*).
// ---------------------------------------------------------------------------
import { apiFetch, ApiClientError } from "@/lib/api";
import {
  type ItemCondition,
  type Listing,
  type ListingSeller,
  type ListingStatus,
} from "@/data/listings";
import { uploadListingImagesForListing } from "@/services/imageService";
import { computeInitials, computeYearOfStudy } from "@/services/authService";

export interface ListingFilters {
  query?: string;
  category?: string;
  conditions?: ItemCondition[];
  statuses?: ListingStatus[];
  showSold?: boolean;
  hostelId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  sellerId?: string;
  ids?: string[];
}

export interface CreateListingInput {
  title: string;
  category: string;
  description: string;
  price: number;
  originalPrice?: number;
  condition: ItemCondition;
  pickupPoint: string;
  files?: File[];
}

export interface UpdateListingInput {
  title?: string;
  category?: string;
  description?: string;
  condition?: ItemCondition;
  price?: number;
  originalPrice?: number | null;
  pickupPoint?: string;
}

interface ApiListing {
  id: string;
  collegeId: string;
  sellerId: string;
  title: string;
  category: string;
  description: string;
  price: number;
  originalPrice?: number;
  condition: ItemCondition;
  status: ListingStatus;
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
  sellerResponseRate?: number | null;
  removedAt?: string | null;
  removalReason?: string | null;
}

/** Human label for a listing timestamp, e.g. "Just now", "3h ago", "2d ago". */
export function formatPostedLabel(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function mapApiListing(row: ApiListing): Listing {
  const name = row.seller.name || "Punah user";
  const seller: ListingSeller = {
    id: row.seller.id,
    name,
    initials: computeInitials(name),
    avatarUrl: row.seller.avatarUrl,
    department: row.seller.department,
    year: computeYearOfStudy(row.seller.batchYear),
    batchYear: row.seller.batchYear,
    hostelId: row.seller.hostelId,
    hostelName: row.seller.hostelName,
    hostelType: row.seller.hostelType,
  };

  return {
    id: row.id,
    collegeId: row.collegeId,
    sellerId: row.sellerId,
    title: row.title,
    category: row.category,
    description: row.description,
    price: row.price,
    originalPrice: row.originalPrice,
    condition: row.condition,
    status: row.status,
    effectiveStatus: row.effectiveStatus,
    buyerConfirmPending: row.buyerConfirmPending,
    reservedUntil: row.reservedUntil,
    pickupPoint: row.pickupPoint,
    thumbImages: row.thumbImages,
    fullImages: row.fullImages,
    postedAt: row.postedAt,
    postedLabel: formatPostedLabel(row.postedAt),
    seller,
    sellerRatingAvg: row.sellerRatingAvg,
    sellerRatingCount: row.sellerRatingCount,
    sellerResponseRate: row.sellerResponseRate ?? null,
    removedAt: row.removedAt ?? null,
    removalReason: row.removalReason ?? null,
  };
}

export async function getListings(filters: ListingFilters = {}): Promise<Listing[]> {
  if (filters.ids && filters.ids.length === 0) return [];

  const params = new URLSearchParams();
  if (filters.sellerId) params.set("sellerId", filters.sellerId);
  if (filters.ids) params.set("ids", filters.ids.join(","));
  if (filters.query?.trim()) params.set("query", filters.query.trim());
  if (filters.category && filters.category !== "All") params.set("category", filters.category);
  if (filters.conditions?.length) params.set("conditions", filters.conditions.join(","));
  if (filters.statuses?.length) params.set("statuses", filters.statuses.join(","));
  if (filters.showSold) params.set("showSold", "1");
  if (filters.hostelId && filters.hostelId !== "all") params.set("hostelId", filters.hostelId);
  if (typeof filters.minPrice === "number") params.set("minPrice", String(filters.minPrice));
  if (typeof filters.maxPrice === "number") params.set("maxPrice", String(filters.maxPrice));
  if (filters.sort) params.set("sort", filters.sort);

  const qs = params.toString();
  const res = await apiFetch<{ listings: ApiListing[] }>(
    `/api/listings${qs ? `?${qs}` : ""}`,
    { method: "GET" }
  );
  return (res.listings ?? []).map(mapApiListing);
}

export async function getListingById(id: string): Promise<Listing | null> {
  try {
    const res = await apiFetch<{ listing: ApiListing }>(
      `/api/listings/${encodeURIComponent(id)}`,
      { method: "GET" }
    );
    return res.listing ? mapApiListing(res.listing) : null;
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) return null;
    throw err;
  }
}

export async function createListing(input: CreateListingInput): Promise<Listing> {
  const res = await apiFetch<{ listing: ApiListing }>("/api/listings", {
    method: "POST",
    body: {
      title: input.title,
      category: input.category,
      description: input.description,
      price: input.price,
      originalPrice: input.originalPrice ?? null,
      condition: input.condition,
      pickupPoint: input.pickupPoint,
    },
  });

  const listingId = res.listing.id;
  if (input.files && input.files.length > 0) {
    await uploadListingImagesForListing(input.files, listingId);
    const reloaded = await getListingById(listingId);
    if (reloaded) return reloaded;
  }

  return mapApiListing(res.listing);
}

export async function updateListing(
  id: string,
  patch: UpdateListingInput
): Promise<Listing | null> {
  const res = await apiFetch<{ listing: ApiListing }>(
    `/api/listings/${encodeURIComponent(id)}`,
    { method: "PATCH", body: patch }
  );
  return res.listing ? mapApiListing(res.listing) : null;
}

export async function setListingPaused(
  id: string,
  paused: boolean
): Promise<Listing | null> {
  const res = await apiFetch<{ listing: ApiListing }>(
    `/api/listings/${encodeURIComponent(id)}/pause`,
    { method: "PATCH", body: { paused } }
  );
  return res.listing ? mapApiListing(res.listing) : null;
}

export async function deleteListing(id: string): Promise<boolean> {
  await apiFetch<{ ok: boolean }>(`/api/listings/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return true;
}
