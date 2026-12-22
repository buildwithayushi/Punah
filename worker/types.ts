export interface Env {
  DB: D1Database;
  IMAGES: R2Bucket;
  DEV_ALLOW_ANY_GOOGLE?: string;
  ALLOWED_TEST_EMAILS?: string;
  IMAGE_BASE_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REDIRECT_URI?: string;
}

export interface SessionUser {
  id: string;
  collegeId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  department: string | null;
  batchYear: number | null;
  hostelId: string | null;
  role: "user" | "admin";
  status: "active" | "suspended";
}

export interface AppVariables {
  requestId: string;
  user: SessionUser | null;
}

/** Shared marketplace rule constants (single source of truth). */
export const MARKETPLACE_RULES = {
  COLLEGE_EMAIL_DOMAIN: "itbhu.ac.in",
  RESERVATION_TTL_MS: 24 * 60 * 60 * 1000,
  MAX_ACTIVE_RESERVATIONS_PER_BUYER: 2,
  MAX_RESERVATIONS_PER_BUYER_PER_SELLER: 3,
} as const;

export const MAX_RESERVATIONS_PER_BUYER_PER_SELLER =
  MARKETPLACE_RULES.MAX_RESERVATIONS_PER_BUYER_PER_SELLER;
