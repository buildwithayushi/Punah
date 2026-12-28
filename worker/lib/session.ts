import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { AppVariables, Env, SessionUser } from "../types";
import { nowMs } from "./db";
import { ApiError } from "./errors";

export const SESSION_COOKIE_NAME = "sd_session";
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

/** Generate a cryptographically random opaque session token (base64url). */
export function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/** Store only SHA-256 hex hashes of session tokens in D1. */
export async function hashSessionToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function setSessionCookie(c: Context, token: string, isSecure: boolean) {
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: "Lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(c: Context, isSecure: boolean) {
  deleteCookie(c, SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecure,
    sameSite: "Lax",
    path: "/",
  });
}

/**
 * Look up the active session user from the httpOnly cookie.
 * Returns null when missing, expired, or not found (never trusts client-supplied ids).
 */
export async function getSessionUser(
  c: Context<{ Bindings: Env; Variables: AppVariables }>
): Promise<SessionUser | null> {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (!token) return null;

  const tokenHash = await hashSessionToken(token);
  const now = nowMs();

  const row = await c.env.DB.prepare(
    `SELECT u.id, u.college_id, u.email, u.name, u.avatar_url, u.department, u.batch_year, u.hostel_id, u.role, u.status
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?
     LIMIT 1`
  )
    .bind(tokenHash, now)
    .first<{
      id: string;
      college_id: string;
      email: string;
      name: string;
      avatar_url: string | null;
      department: string | null;
      batch_year: number | null;
      hostel_id: string | null;
      role: "user" | "admin";
      status: "active" | "suspended";
    }>();

  if (!row) return null;

  return {
    id: row.id,
    collegeId: row.college_id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    department: row.department,
    batchYear: row.batch_year,
    hostelId: row.hostel_id,
    role: row.role,
    status: row.status,
  };
}

/** Ensure state-changing requests originate from the same host (CSRF defense). */
export function verifySameOrigin(c: Context): void {
  const method = c.req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const origin = c.req.header("Origin");
  if (!origin) return;

  const reqUrl = new URL(c.req.url);
  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    throw new ApiError("CSRF_FAILED", "Invalid Origin header.", 403);
  }

  if (originUrl.host !== reqUrl.host) {
    throw new ApiError("CSRF_FAILED", "Cross-origin request rejected.", 403);
  }
}

/** Require an authenticated, active (non-suspended) user. */
export function requireActiveUser(user: SessionUser | null): SessionUser {
  if (!user) {
    throw new ApiError("UNAUTHORIZED", "Please sign in to continue.", 401);
  }
  if (user.status !== "active") {
    throw new ApiError("FORBIDDEN", "This account is suspended.", 403);
  }
  return user;
}

/** True if user has DB role='admin' OR exact email match in ADMIN_EMAILS env var. */
export function isAdminEmail(email: string, env: Env): boolean {
  const raw = env.ADMIN_EMAILS;
  if (!raw) return false;
  const set = new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  return set.has(email.trim().toLowerCase());
}

export function isAdminUser(user: SessionUser, env: Env): boolean {
  return user.role === "admin" || isAdminEmail(user.email, env);
}
