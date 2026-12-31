import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { AppVariables, Env, SessionUser } from "../types";
import { MARKETPLACE_RULES } from "../types";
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
    `SELECT u.id, u.college_id, u.email, u.name, u.avatar_url, u.department, u.batch_year, u.hostel_id, u.role, u.status,
            s.token_hash AS session_token_hash, s.created_at AS session_created_at, s.admin_mode_until AS admin_mode_until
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
      session_token_hash: string;
      session_created_at: number;
      admin_mode_until: number | null;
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
    sessionTokenHash: row.session_token_hash,
    sessionCreatedAt: row.session_created_at,
    adminModeUntil: row.admin_mode_until,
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

/** Configured admin-mode sliding idle TTL (defaults to 30 min). */
export function getAdminModeTtlMs(env: Env): number {
  const raw = Number(env.ADMIN_MODE_TTL_MS);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : MARKETPLACE_RULES.ADMIN_MODE_TTL_MS;
}

/** Configured max session age allowed when entering admin mode (defaults to 12 hours). */
export function getAdminModeMaxSessionAgeMs(env: Env): number {
  const raw = Number(env.ADMIN_MODE_MAX_SESSION_AGE_MS);
  return Number.isFinite(raw) && raw > 0
    ? Math.floor(raw)
    : MARKETPLACE_RULES.ADMIN_MODE_MAX_SESSION_AGE_MS;
}

/** Authoritative admin check: server-stored role set from admin_emails at login. */
export function isAdminUser(user: SessionUser, _env?: Env): boolean {
  return user.role === "admin";
}

/** True only when user is active, has DB role='admin', and sessions.admin_mode_until is in the future. */
export function isAdminModeActive(user: SessionUser | null, now = nowMs()): boolean {
  return Boolean(
    user &&
      user.status === "active" &&
      user.role === "admin" &&
      user.adminModeUntil != null &&
      user.adminModeUntil > now
  );
}

/**
 * Guard for all /api/admin/* endpoints: requires valid session, active status,
 * server-side role='admin', AND active server-side admin mode.
 * Also refreshes the sliding admin_mode_until window.
 */
export async function requireAdminMode(
  user: SessionUser | null,
  env: Env
): Promise<{ user: SessionUser; adminModeUntil: number }> {
  if (!user || user.status !== "active" || !isAdminUser(user, env)) {
    throw new ApiError("FORBIDDEN", "Admin access required.", 403);
  }
  const now = nowMs();
  if (!user.adminModeUntil || user.adminModeUntil <= now) {
    throw new ApiError(
      "ADMIN_MODE_EXPIRED",
      "Admin mode is not active or has expired. Turn on Admin mode to continue.",
      403
    );
  }
  const nextUntil = now + getAdminModeTtlMs(env);
  if (user.sessionTokenHash) {
    await env.DB.prepare("UPDATE sessions SET admin_mode_until = ? WHERE token_hash = ?")
      .bind(nextUntil, user.sessionTokenHash)
      .run();
  }
  return { user, adminModeUntil: nextUntil };
}
