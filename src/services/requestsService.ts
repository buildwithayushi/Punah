// ---------------------------------------------------------------------------
// Buyer requests backed by Cloudflare Worker D1 API (/api/requests*).
// ---------------------------------------------------------------------------
import { apiFetch } from "@/lib/api";
import type { BuyerRequest, RequestStatus } from "@/data/requests";

export interface RequestFilters {
  category?: string;
  status?: RequestStatus | "all";
  maxBudget?: number;
  sort?: "newest" | "budget_desc" | "expiring";
  onlyMine?: boolean;
}

export interface CreateRequestInput {
  title: string;
  description: string;
  category: string;
  budget: number;
  daysTotal: 7 | 14 | 30;
}

interface ApiRequestRow {
  id: string;
  collegeId: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  requesterId: string;
  requesterName: string;
  hostelId: string | null;
  hostelName: string;
  status: RequestStatus;
  expiresAt: string;
  createdAt: string;
  isMine: boolean;
}

export function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(ms)) return 0;
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

function mapApiRequest(row: ApiRequestRow): BuyerRequest {
  return {
    ...row,
    daysLeft: daysUntil(row.expiresAt),
  };
}

export async function getRequests(filters: RequestFilters = {}): Promise<BuyerRequest[]> {
  const params = new URLSearchParams();
  if (filters.onlyMine) params.set("onlyMine", "1");
  if (filters.category && filters.category !== "All") params.set("category", filters.category);
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (typeof filters.maxBudget === "number") params.set("maxBudget", String(filters.maxBudget));
  if (filters.sort) params.set("sort", filters.sort);

  const qs = params.toString();
  const res = await apiFetch<{ requests: ApiRequestRow[] }>(
    `/api/requests${qs ? `?${qs}` : ""}`,
    { method: "GET" }
  );
  return (res.requests ?? []).map(mapApiRequest);
}

export async function createRequest(input: CreateRequestInput): Promise<BuyerRequest> {
  const res = await apiFetch<{ request: ApiRequestRow }>("/api/requests", {
    method: "POST",
    body: input,
  });
  return mapApiRequest(res.request);
}

export async function closeRequest(id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/requests/${encodeURIComponent(id)}/close`, {
    method: "PATCH",
  });
}
