// ---------------------------------------------------------------------------
// Listings live entirely in Supabase.
//
//   * reads come from the listings_public view (joins the seller's profile +
//     hostel and aggregates the listing_images paths)
//   * writes go to the listings / listing_images tables, where RLS (plus the
//     force_listing_seller trigger) guarantees the seller is always auth.uid()
//   * status changes that matter for a deal go through the RPCs in
//     listingActionsService (mark_sold, reserve, ...)
//
// The client NEVER sends seller_id.
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";
import { DEFAULT_COLLEGE_ID } from "@/data/colleges";
import {
  type ItemCondition,
  type Listing,
  type ListingSeller,
  type ListingStatus,
} from "@/data/listings";
import { categoryIdByName } from "@/services/categoriesService";
import { publicImageUrls, uploadListingImages } from "@/services/imageService";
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
  /** Only return listings whose seller is this user id (for "My Listings"). */
  sellerId?: string;
  /** Only return these listing ids (for the Saved tab). */
  ids?: string[];
}

export interface CreateListingInput {
  title: string;
  category: string; // category display name, e.g. "Books"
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

interface ListingViewRow {
  id: string;
  college_id: string;
  seller_id: string;
  title: string;
  description: string | null;
  category_id: string | null;
  category_name: string | null;
  condition: string;
  price: number;
  original_price: number | null;
  pickup_point: string | null;
  status: string;
  effective_status: string;
  reserved_until: string | null;
  buyer_confirm_pending: boolean | null;
  created_at: string;
  seller_name: string | null;
  seller_avatar_url: string | null;
  seller_department: string | null;
  seller_hostel: string | null;
  seller_hostel_id: string | null;
  seller_hostel_type: string | null;
  seller_batch_year: number | null;
  thumb_images: string[] | null;
  full_images: string[] | null;
  seller_rating_avg: number | null;
  seller_rating_count: number | null;
}

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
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

function rowToListing(row: ListingViewRow): Listing {
  const name = row.seller_name ?? "SpotDeal user";
  const seller: ListingSeller = {
    id: row.seller_id,
    name,
    initials: computeInitials(name),
    avatarUrl: row.seller_avatar_url,
    department: row.seller_department ?? "",
    year: computeYearOfStudy(row.seller_batch_year),
    batchYear: row.seller_batch_year,
    hostelId: row.seller_hostel_id,
    hostelName: row.seller_hostel ?? "",
    hostelType: row.seller_hostel_type,
  };

  return {
    id: row.id,
    collegeId: row.college_id,
    sellerId: row.seller_id,
    title: row.title,
    category: row.category_name ?? "",
    description: row.description ?? "",
    price: Number(row.price),
    originalPrice: row.original_price == null ? undefined : Number(row.original_price),
    condition: row.condition as ItemCondition,
    status: row.status as ListingStatus,
    effectiveStatus: row.effective_status,
    buyerConfirmPending: row.buyer_confirm_pending === true,
    reservedUntil: row.reserved_until ?? undefined,
    pickupPoint: row.pickup_point ?? "",
    thumbImages: publicImageUrls(row.thumb_images),
    fullImages: publicImageUrls(row.full_images),
    postedAt: row.created_at,
    postedLabel: formatPostedLabel(row.created_at),
    seller,
    sellerRatingAvg:
      row.seller_rating_avg == null ? null : Number(row.seller_rating_avg),
    sellerRatingCount: Number(row.seller_rating_count ?? 0),
  };
}

const VIEW_COLUMNS = "*";

export async function getListings(filters: ListingFilters = {}): Promise<Listing[]> {
  const sb = client();
  let query = sb.from("listings_public").select(VIEW_COLUMNS);

  if (filters.sellerId) query = query.eq("seller_id", filters.sellerId);

  if (filters.ids) {
    if (filters.ids.length === 0) return [];
    query = query.in("id", filters.ids);
  }

  if (filters.query && filters.query.trim()) {
    const term = filters.query.trim().replace(/[%,()]/g, " ");
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }

  if (filters.category && filters.category !== "All") {
    query = query.eq("category_name", filters.category);
  }

  if (filters.conditions && filters.conditions.length > 0) {
    query = query.in("condition", filters.conditions);
  }

  if (filters.statuses && filters.statuses.length > 0) {
    query = query.in("status", filters.statuses);
  } else if (!filters.showSold) {
    query = query.neq("effective_status", "sold").neq("status", "paused");
  }

  if (filters.hostelId && filters.hostelId !== "all") {
    query = query.eq("seller_hostel_id", filters.hostelId);
  }

  if (typeof filters.minPrice === "number") query = query.gte("price", filters.minPrice);
  if (typeof filters.maxPrice === "number") query = query.lte("price", filters.maxPrice);

  switch (filters.sort) {
    case "price_asc":
      query = query.order("price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as ListingViewRow[]).map(rowToListing);
}

export async function getListingById(id: string): Promise<Listing | null> {
  const sb = client();
  const { data, error } = await sb
    .from("listings_public")
    .select(VIEW_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToListing(data as ListingViewRow) : null;
}

/** Creates a listing for the signed-in user, then uploads its images.
 *  seller_id is never sent - the database sets it to auth.uid(). */
export async function createListing(input: CreateListingInput): Promise<Listing> {
  const sb = client();
  const categoryId = await categoryIdByName(input.category);

  const { data, error } = await sb
    .from("listings")
    .insert({
      title: input.title,
      description: input.description,
      category_id: categoryId,
      condition: input.condition,
      price: input.price,
      original_price: input.originalPrice ?? null,
      pickup_point: input.pickupPoint,
      status: "available",
      college_id: DEFAULT_COLLEGE_ID,
    })
    .select("id, college_id")
    .single();
  if (error) throw error;

  const listingId = data.id as string;
  const collegeId = data.college_id as string;

  if (input.files && input.files.length > 0) {
    const { data: auth } = await sb.auth.getUser();
    const uid = auth.user?.id;
    if (uid) {
      const uploaded = await uploadListingImages(input.files, uid);
      if (uploaded.length > 0) {
        const { error: imgError } = await sb.from("listing_images").insert(
          uploaded.map((img, index) => ({
            college_id: collegeId,
            listing_id: listingId,
            thumb_path: img.thumbPath,
            full_path: img.fullPath,
            position: index,
          }))
        );
        if (imgError) throw imgError;
      }
    }
  }

  const created = await getListingById(listingId);
  if (!created) throw new Error("Your listing was created but could not be loaded.");
  return created;
}

/** Edits a listing's content columns (RLS restricts this to the owner). */
export async function updateListing(
  id: string,
  patch: UpdateListingInput
): Promise<Listing | null> {
  const sb = client();
  const update: Record<string, unknown> = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.condition !== undefined) update.condition = patch.condition;
  if (patch.price !== undefined) update.price = patch.price;
  if (patch.originalPrice !== undefined) update.original_price = patch.originalPrice;
  if (patch.pickupPoint !== undefined) update.pickup_point = patch.pickupPoint;
  if (patch.category !== undefined) {
    update.category_id = await categoryIdByName(patch.category);
  }

  const { error } = await sb.from("listings").update(update).eq("id", id);
  if (error) throw error;
  return getListingById(id);
}

/** Pause / resume a listing. Only available <-> paused is allowed here; reserve
 *  and sold go through the RPCs so availability can never be forged. */
export async function setListingPaused(
  id: string,
  paused: boolean
): Promise<Listing | null> {
  const sb = client();
  const { error } = await sb
    .from("listings")
    .update({ status: paused ? "paused" : "available" })
    .eq("id", id);
  if (error) throw error;
  return getListingById(id);
}

export async function deleteListing(id: string): Promise<boolean> {
  const sb = client();
  // Collect the stored paths first so we can clean up the bucket afterwards.
  const { data: images } = await sb
    .from("listing_images")
    .select("thumb_path, full_path")
    .eq("listing_id", id);
  const paths = (images ?? []).flatMap((row) => [
    row.thumb_path as string,
    row.full_path as string,
  ]);

  const { error } = await sb.from("listings").delete().eq("id", id);
  if (error) throw error;

  if (paths.length > 0) {
    await sb.storage.from("listing-images").remove(paths).catch(() => {});
  }
  return true;
}
