// ---------------------------------------------------------------------------
// Buyer requests ("I want to buy X"). Stored in public.requests and read back
// through the requests_public view (adds the requester's name + hostel and the
// category name).
// ---------------------------------------------------------------------------
import { supabase } from "@/lib/supabase";
import { DEFAULT_COLLEGE_ID } from "@/data/colleges";
import type { BuyerRequest, RequestStatus } from "@/data/requests";
import { categoryIdByName } from "@/services/categoriesService";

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

interface RequestViewRow {
  id: string;
  college_id: string;
  requester_id: string;
  title: string;
  description: string | null;
  category_name: string | null;
  budget: number | null;
  expires_at: string;
  status: string;
  created_at: string;
  requester_name: string | null;
  requester_hostel_id: string | null;
  requester_hostel: string | null;
}

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

export function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(ms)) return 0;
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

function rowToRequest(row: RequestViewRow, currentUserId: string | null): BuyerRequest {
  return {
    id: row.id,
    collegeId: row.college_id,
    title: row.title,
    description: row.description ?? "",
    category: row.category_name ?? "",
    budget: Number(row.budget ?? 0),
    requesterId: row.requester_id,
    requesterName: row.requester_name ?? "SpotDeal user",
    hostelId: row.requester_hostel_id,
    hostelName: row.requester_hostel ?? "",
    status: row.status as RequestStatus,
    daysLeft: daysUntil(row.expires_at),
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    isMine: currentUserId ? row.requester_id === currentUserId : false,
  };
}

export async function getRequests(filters: RequestFilters = {}): Promise<BuyerRequest[]> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id ?? null;

  let query = sb.from("requests_public").select("*");

  if (filters.onlyMine) {
    if (!userId) return [];
    query = query.eq("requester_id", userId);
  }
  if (filters.category && filters.category !== "All") {
    query = query.eq("category_name", filters.category);
  }
  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (typeof filters.maxBudget === "number") {
    query = query.lte("budget", filters.maxBudget);
  }

  switch (filters.sort) {
    case "budget_desc":
      query = query.order("budget", { ascending: false });
      break;
    case "expiring":
      query = query.order("expires_at", { ascending: true });
      break;
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as RequestViewRow[]).map((row) => rowToRequest(row, userId));
}

export async function createRequest(input: CreateRequestInput): Promise<BuyerRequest> {
  const sb = client();
  const { data: auth } = await sb.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("You must be signed in to post a request.");

  const categoryId = await categoryIdByName(input.category);
  const expiresAt = new Date(Date.now() + input.daysTotal * 86_400_000).toISOString();

  const { data, error } = await sb
    .from("requests")
    .insert({
      college_id: DEFAULT_COLLEGE_ID,
      requester_id: userId,
      title: input.title,
      description: input.description,
      category_id: categoryId,
      budget: input.budget,
      expires_at: expiresAt,
      status: "open",
    })
    .select("id")
    .single();
  if (error) throw error;

  const created = await getRequestById(data.id as string, userId);
  if (!created) throw new Error("Your request was created but could not be loaded.");
  return created;
}

async function getRequestById(
  id: string,
  userId: string | null
): Promise<BuyerRequest | null> {
  const sb = client();
  const { data, error } = await sb
    .from("requests_public")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToRequest(data as RequestViewRow, userId) : null;
}

export async function markRequestMatched(id: string): Promise<void> {
  const sb = client();
  const { error } = await sb.from("requests").update({ status: "matched" }).eq("id", id);
  if (error) throw error;
}

export async function closeRequest(id: string): Promise<void> {
  const sb = client();
  const { error } = await sb.from("requests").update({ status: "closed" }).eq("id", id);
  if (error) throw error;
}
