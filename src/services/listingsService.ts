import {
  INITIAL_LISTINGS,
  MOCK_SELLERS,
  type Category,
  type ItemCondition,
  type Listing,
  type ListingStatus,
} from "@/data/listings";
import { HOSTEL_BY_ID, type Hostel } from "@/data/hostels.js";
import { DEFAULT_COLLEGE_ID } from "@/data/colleges";

let listingsStore: Listing[] = [...INITIAL_LISTINGS];

const delay = (ms = 280) => new Promise((resolve) => window.setTimeout(resolve, ms));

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
}

export async function getListings(filters: ListingFilters = {}): Promise<Listing[]> {
  await delay(260);
  let result = [...listingsStore];

  if (filters.query && filters.query.trim()) {
    const q = filters.query.trim().toLowerCase();
    result = result.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.pickupPoint.toLowerCase().includes(q)
    );
  }

  if (filters.category && filters.category !== "All") {
    result = result.filter((item) => item.category === filters.category);
  }

  if (filters.conditions && filters.conditions.length > 0) {
    result = result.filter((item) => filters.conditions!.includes(item.condition));
  }

  if (filters.statuses && filters.statuses.length > 0) {
    result = result.filter((item) => filters.statuses!.includes(item.status));
  } else if (!filters.showSold) {
    result = result.filter((item) => item.status !== "sold");
  }

  if (filters.hostelId && filters.hostelId !== "all") {
    result = result.filter((item) => item.hostelId === filters.hostelId);
  }

  if (typeof filters.minPrice === "number") {
    result = result.filter((item) => item.price >= filters.minPrice!);
  }

  if (typeof filters.maxPrice === "number") {
    result = result.filter((item) => item.price <= filters.maxPrice!);
  }

  switch (filters.sort) {
    case "price_asc":
      result.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      result.sort((a, b) => b.price - a.price);
      break;
    case "newest":
    default:
      result.sort(
        (a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
      );
      break;
  }

  return result;
}

export async function getListingById(id: string): Promise<Listing | null> {
  await delay(220);
  return listingsStore.find((item) => item.id === id) ?? null;
}

export async function createListing(data: {
  title: string;
  category: Category;
  subcategory?: string;
  description: string;
  price: number;
  originalPrice?: number;
  condition: ItemCondition;
  pickupPoint: string;
  hostelId: Hostel["id"];
  images?: string[];
}): Promise<Listing> {
  await delay(420);
  const newItem: Listing = {
    id: `lst-${Date.now()}`,
    collegeId: DEFAULT_COLLEGE_ID,
    title: data.title,
    category: data.category,
    subcategory: data.subcategory,
    description: data.description,
    price: data.price,
    originalPrice: data.originalPrice,
    condition: data.condition,
    status: "available",
    pickupPoint: data.pickupPoint,
    hostelId: data.hostelId,
    hostelName: HOSTEL_BY_ID[data.hostelId].name,
    images: data.images ?? [],
    postedAt: new Date().toISOString(),
    postedLabel: "Just now",
    enquiriesCount: 0,
    seller: MOCK_SELLERS.ananya,
  };
  listingsStore = [newItem, ...listingsStore];
  return newItem;
}

export async function updateListingStatus(
  id: string,
  status: ListingStatus
): Promise<Listing | null> {
  await delay(220);
  const idx = listingsStore.findIndex((i) => i.id === id);
  if (idx === -1) return null;
  const updated: Listing = {
    ...listingsStore[idx],
    status,
    reservedUntil:
      status === "reserved"
        ? new Date(Date.now() + 24 * 3600 * 1000).toISOString()
        : undefined,
  };
  listingsStore[idx] = updated;
  return updated;
}

export async function deleteListing(id: string): Promise<boolean> {
  await delay(220);
  listingsStore = listingsStore.filter((i) => i.id !== id);
  return true;
}

/**
 * Placeholder for Cloudinary / S3 image uploads.
 * Currently returns local object URLs without touching any backend.
 */
export async function uploadImages(files: File[]): Promise<string[]> {
  await delay(300);
  return files.map((file) => URL.createObjectURL(file));
}
