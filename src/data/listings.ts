// Types + the static category list for listings.
// There is NO mock data here any more: real listings, sellers and images all
// come from the Cloudflare Worker D1 API through src/services/listingsService.ts.

export type ListingStatus = "available" | "reserved" | "sold" | "paused";
export type ItemCondition = "New" | "Like New" | "Good" | "Fair";

/**
 * Static display order for the category chips and selects. The canonical rows
 * live in the public.categories table; this list is only used for UI ordering
 * and as a fallback when the category table cannot be reached.
 */
export const CATEGORIES = [
  "Books",
  "Calculators",
  "Cycles",
  "Hostel Gear",
  "Electronics",
  "Stationery",
  "Clothes",
  "Furniture",
  "Others",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface ListingSeller {
  id: string;
  name: string;
  initials: string;
  avatarUrl: string | null;
  department: string; // department code, e.g. "met"
  year: string; // human label, e.g. "3rd year"
  batchYear: number | null;
  hostelId: string | null;
  hostelName: string;
  hostelType: string | null;
}

export interface Listing {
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
  /** Buyer-facing status: an expired hold counts as available again. */
  effectiveStatus: string;
  /** True when the signed-in viewer is the buyer this was sold to and the
   *  seller is waiting for them to confirm they received it. */
  buyerConfirmPending: boolean;
  reservedUntil?: string;
  pickupPoint: string;
  /** Public URLs of the ~400px thumbnails (used in feeds). */
  thumbImages: string[];
  /** Public URLs of the ~1200px images (used on the detail page). */
  fullImages: string[];
  postedAt: string;
  postedLabel: string;
  seller: ListingSeller;
  /** Aggregate of the reviews this seller has received (null when none yet). */
  sellerRatingAvg: number | null;
  sellerRatingCount: number;
  /** Percentage (0–100) of reservations the seller responded to (null when none yet). */
  sellerResponseRate?: number | null;
  /** Set only for owner/admin when a moderator soft-removed the listing. */
  removedAt?: string | null;
  removalReason?: string | null;
}
