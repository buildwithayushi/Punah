import { INITIAL_REQUESTS, type BuyerRequest, type RequestStatus } from "@/data/requests";
import { HOSTEL_BY_ID, type Hostel } from "@/data/hostels.js";
import { DEFAULT_COLLEGE_ID } from "@/data/colleges";
import type { Category } from "@/data/listings";

let requestsStore: BuyerRequest[] = [...INITIAL_REQUESTS];

const delay = (ms = 260) => new Promise((resolve) => window.setTimeout(resolve, ms));

export interface RequestFilters {
  category?: string;
  status?: RequestStatus | "all";
  maxBudget?: number;
  sort?: "newest" | "budget_desc" | "expiring";
  onlyMine?: boolean;
}

export async function getRequests(
  filters: RequestFilters = {}
): Promise<BuyerRequest[]> {
  await delay(240);
  let result = [...requestsStore];

  if (filters.onlyMine) {
    result = result.filter((r) => r.isMine);
  }
  if (filters.category && filters.category !== "All") {
    result = result.filter((r) => r.category === filters.category);
  }
  if (filters.status && filters.status !== "all") {
    result = result.filter((r) => r.status === filters.status);
  }
  if (typeof filters.maxBudget === "number") {
    result = result.filter((r) => r.budget <= filters.maxBudget!);
  }

  switch (filters.sort) {
    case "budget_desc":
      result.sort((a, b) => b.budget - a.budget);
      break;
    case "expiring":
      result.sort((a, b) => a.daysLeft - b.daysLeft);
      break;
    case "newest":
    default:
      break;
  }

  return result;
}

export async function createRequest(data: {
  item: string;
  description: string;
  category: Category;
  budget: number;
  daysTotal: 7 | 14 | 30;
  requesterName: string;
  hostelId: Hostel["id"];
}): Promise<BuyerRequest> {
  await delay(350);
  const newReq: BuyerRequest = {
    id: `req-${Date.now()}`,
    collegeId: DEFAULT_COLLEGE_ID,
    item: data.item,
    description: data.description,
    category: data.category,
    budget: data.budget,
    requesterName: data.requesterName,
    requesterId: "u-me",
    hostelId: data.hostelId,
    hostelName: HOSTEL_BY_ID[data.hostelId].name,
    status: "open",
    daysTotal: data.daysTotal,
    daysLeft: data.daysTotal,
    createdAt: "Just now",
    isMine: true,
  };
  requestsStore = [newReq, ...requestsStore];
  return newReq;
}

export async function markRequestMatched(id: string): Promise<BuyerRequest | null> {
  await delay(200);
  const idx = requestsStore.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  requestsStore[idx] = { ...requestsStore[idx], status: "matched" };
  return requestsStore[idx];
}
