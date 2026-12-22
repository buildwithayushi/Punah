// Type for buyer requests. Data comes from the Cloudflare Worker D1 API via
// src/services/requestsService.ts - no mock rows live here.

export type RequestStatus = "open" | "matched" | "expired" | "closed";

export interface BuyerRequest {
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
  daysLeft: number;
  expiresAt: string;
  createdAt: string;
  isMine?: boolean;
}
