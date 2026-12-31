export interface Env {
  DB: D1Database;
  IMAGES: KVNamespace;
  DEV_ALLOW_ANY_GOOGLE?: string;
  ALLOWED_TEST_EMAILS?: string;
  ADMIN_EMAILS?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  IMAGE_BASE_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REDIRECT_URI?: string;
  ADMIN_MODE_TTL_MS?: string;
  ADMIN_MODE_MAX_SESSION_AGE_MS?: string;
}

export const REMOVAL_REASONS = [
  "Prohibited item",
  "Misleading listing",
  "Spam",
  "Inappropriate content",
  "Other",
] as const;

export type RemovalReason = (typeof REMOVAL_REASONS)[number];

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
  sessionTokenHash?: string;
  sessionCreatedAt?: number;
  adminModeUntil?: number | null;
}

export interface AppVariables {
  requestId: string;
  user: SessionUser | null;
}

/** Shared marketplace rule constants (single source of truth). */
export const MARKETPLACE_RULES = {
  COLLEGE_EMAIL_DOMAIN: "itbhu.ac.in",
  PENDING_RESERVATION_TTL_MS: 24 * 60 * 60 * 1000,
  ACCEPTED_RESERVATION_TTL_MS: 48 * 60 * 60 * 1000,
  RESERVATION_TTL_MS: 24 * 60 * 60 * 1000,
  MAX_ACTIVE_RESERVATIONS_PER_BUYER: 3,
  MAX_RESERVATIONS_PER_BUYER_PER_ITEM: 3,
  MAX_RESERVATIONS_PER_BUYER_PER_DAY_IST: 3,
  MAX_RESERVATIONS_PER_BUYER_PER_SELLER: 3,
  MAX_LISTINGS_PER_USER_PER_DAY_IST: 5,
  MAX_REPORTS_PER_USER_PER_DAY_IST: 5,
  NO_SHOW_UPHELD_THRESHOLD: 3,
  NO_SHOW_BLOCK_DURATION_MS: 7 * 24 * 60 * 60 * 1000,
  REVIEW_PAIR_COOLDOWN_MS: 30 * 24 * 60 * 60 * 1000,
  MAX_IMAGE_BYTES: 1 * 1024 * 1024,
  MAX_LISTING_PRICE: 1_000_000,
  ADMIN_MODE_TTL_MS: 30 * 60 * 1000,
  ADMIN_MODE_MAX_SESSION_AGE_MS: 12 * 60 * 60 * 1000,
} as const;

export const MAX_RESERVATIONS_PER_BUYER_PER_SELLER =
  MARKETPLACE_RULES.MAX_RESERVATIONS_PER_BUYER_PER_SELLER;
export const MAX_RESERVATIONS_PER_BUYER_PER_DAY_IST =
  MARKETPLACE_RULES.MAX_RESERVATIONS_PER_BUYER_PER_DAY_IST;
