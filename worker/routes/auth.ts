import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import type { AppVariables, Env, SessionUser } from "../types";
import { MARKETPLACE_RULES } from "../types";
import { newId, nowMs } from "../lib/db";
import { ApiError } from "../lib/errors";
import {
  clearSessionCookie,
  generateSessionToken,
  getSessionUser,
  hashSessionToken,
  isAdminModeActive,
  isAdminUser,
  requireActiveUser,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  setSessionCookie,
} from "../lib/session";
import { readJsonBody } from "../lib/validation";
import {
  base64UrlEncode,
  computeCodeChallenge,
  isLocalhostUrl,
  parseAllowedTestEmails,
  parseStudentEmailMeta,
  timingSafeEqual,
  verifyGoogleDomainPolicy,
  verifyGoogleIdToken,
} from "../lib/googleAuth";

const OAUTH_STATE_COOKIE = "sd_oauth_state";
const OAUTH_VERIFIER_COOKIE = "sd_oauth_verifier";
const OAUTH_COOKIE_PATH = "/api/auth/google/callback";
const DEFAULT_COLLEGE_ID = "00000000-0000-0000-0000-000000000001";

const onboardingSchema = z.object({
  name: z.string().trim().min(2).max(80),
  department: z.string().trim().min(1).max(24).nullable().optional(),
  batchYear: z.number().int().min(2015).max(2035).nullable().optional(),
  hostelId: z.string().trim().min(1).max(80).nullable().optional(),
  whatsappNumber: z.string().trim().min(8).max(20).nullable().optional(),
});

function getRedirectUri(c: { env: Env; req: { url: string } }): string {
  if (c.env.GOOGLE_REDIRECT_URI) return c.env.GOOGLE_REDIRECT_URI;
  const origin = new URL(c.req.url).origin;
  return `${origin}/api/auth/google/callback`;
}

function isHttpsRequest(url: string): boolean {
  return new URL(url).protocol === "https:";
}

function isDevAllowAnyGoogle(env: Env): boolean {
  return env.DEV_ALLOW_ANY_GOOGLE === "true";
}

function toPublicUser(u: SessionUser, env?: Env) {
  return {
    id: u.id,
    collegeId: u.collegeId,
    email: u.email,
    name: u.name,
    avatarUrl: u.avatarUrl,
    department: u.department,
    batchYear: u.batchYear,
    hostelId: u.hostelId,
    role: env ? (isAdminUser(u, env) ? "admin" : "student") : u.role === "admin" ? "admin" : "student",
    status: u.status,
  };
}

export const authRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

/**
 * 1) Start Google OAuth 2.0 (Authorization Code + PKCE + state CSRF cookie).
 * Uses `hd=itbhu.ac.in` as a UX hint; the real enforcement happens in the callback.
 */
authRoutes.get("/google", async (c) => {
  const clientId = c.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new ApiError("INTERNAL_ERROR", "Google OAuth is not configured.", 500);
  }

  const secure = isHttpsRequest(c.req.url);
  const stateBytes = new Uint8Array(24);
  crypto.getRandomValues(stateBytes);
  const state = base64UrlEncode(stateBytes);

  const verifierBytes = new Uint8Array(32);
  crypto.getRandomValues(verifierBytes);
  const verifier = base64UrlEncode(verifierBytes);
  const challenge = await computeCodeChallenge(verifier);

  setCookie(c, OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure,
    sameSite: "Lax",
    path: OAUTH_COOKIE_PATH,
    maxAge: 600,
  });
  setCookie(c, OAUTH_VERIFIER_COOKIE, verifier, {
    httpOnly: true,
    secure,
    sameSite: "Lax",
    path: OAUTH_COOKIE_PATH,
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri(c),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });

  const isLocal = isLocalhostUrl(c.req.url);
  const testEmails = parseAllowedTestEmails(c.env.ALLOWED_TEST_EMAILS);
  if (!isDevAllowAnyGoogle(c.env) && !(isLocal && testEmails.size > 0)) {
    params.set("hd", MARKETPLACE_RULES.COLLEGE_EMAIL_DOMAIN);
  }

  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, 302);
});

/**
 * 2) Google OAuth callback.
 * Verifies CSRF state, exchanges code with PKCE, verifies Google's RS256 ID token
 * signature, and strictly enforces email_verified === true && hd === "itbhu.ac.in"
 * && email ends with "@itbhu.ac.in" BEFORE creating any user or session.
 */
authRoutes.get("/google/callback", async (c) => {
  const secure = isHttpsRequest(c.req.url);
  const code = c.req.query("code");
  const state = c.req.query("state");
  const storedState = getCookie(c, OAUTH_STATE_COOKIE);
  const verifier = getCookie(c, OAUTH_VERIFIER_COOKIE);

  // Always clear short-lived OAuth cookies immediately
  deleteCookie(c, OAUTH_STATE_COOKIE, { path: OAUTH_COOKIE_PATH, secure });
  deleteCookie(c, OAUTH_VERIFIER_COOKIE, { path: OAUTH_COOKIE_PATH, secure });

  if (!code || !state || !storedState || !verifier || !timingSafeEqual(state, storedState)) {
    return c.redirect("/login?error=oauth_state_invalid", 302);
  }

  const clientId = c.env.GOOGLE_CLIENT_ID;
  const clientSecret = c.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return c.redirect("/login?error=oauth_not_configured", 302);
  }

  // Exchange authorization code for tokens
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: getRedirectUri(c),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }).toString(),
  });

  if (!tokenRes.ok) {
    return c.redirect("/login?error=oauth_exchange_failed", 302);
  }

  const tokens = (await tokenRes.json()) as { id_token?: string };
  if (!tokens.id_token) {
    return c.redirect("/login?error=oauth_missing_id_token", 302);
  }

  // Cryptographically verify signature, issuer, audience, and expiry
  let claims;
  try {
    claims = await verifyGoogleIdToken(tokens.id_token, clientId);
  } catch {
    return c.redirect("/login?error=oauth_invalid_token", 302);
  }

  // Check optional dev-only allowlist ONLY when DEV_ALLOW_ANY_GOOGLE === "true"
  const allowAnyDev = isDevAllowAnyGoogle(c.env);
  let isAllowlisted = false;
  if (allowAnyDev && typeof claims.email === "string" && claims.email.trim()) {
    const allowedRow = await c.env.DB.prepare(
      "SELECT 1 AS ok FROM email_allowlist WHERE email = ? LIMIT 1"
    )
      .bind(claims.email.trim().toLowerCase())
      .first<{ ok: number }>();
    isAllowlisted = allowedRow?.ok === 1;
  }

  const isLocal = isLocalhostUrl(c.req.url);
  const policy = verifyGoogleDomainPolicy(claims, {
    devAllowAnyGoogle: allowAnyDev,
    isAllowlisted,
    isLocalhost: isLocal,
    allowedTestEmails: parseAllowedTestEmails(c.env.ALLOWED_TEST_EMAILS),
  });

  if (!policy.ok) {
    // Log only the rejection reason code in local dev (never tokens, codes, or emails)
    if (isLocal) {
      console.log(JSON.stringify({ event: "oauth_rejected", reason: policy.code }));
    }
    clearSessionCookie(c, secure);
    return c.redirect(`/login?error=${policy.code.toLowerCase()}`, 302);
  }

  const email = policy.email;
  const isTestUser = policy.isTestUser === true;
  const now = nowMs();

  // Derive admin role strictly from admin_emails table at login. No API endpoint may ever change role.
  const adminEmailRow = await c.env.DB.prepare(
    "SELECT 1 AS ok FROM admin_emails WHERE email = lower(?) LIMIT 1"
  )
    .bind(email.trim())
    .first<{ ok: number }>();
  const loginRole: "user" | "admin" = adminEmailRow?.ok === 1 ? "admin" : "user";

  // Look up existing user by email
  let user = await c.env.DB.prepare(
    `SELECT id, college_id, email, name, avatar_url, department, batch_year, hostel_id, role, status
     FROM users WHERE email = ? LIMIT 1`
  )
    .bind(email)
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

  if (!user) {
    const meta = parseStudentEmailMeta(email);
    const id = newId();
    const displayName =
      (typeof claims.name === "string" && claims.name.trim()) || email.split("@")[0];
    const avatarUrl = typeof claims.picture === "string" ? claims.picture : null;

    // Validate parsed department exists in dept_codes before storing FK
    // Use safe placeholder defaults for localhost test accounts when email lacks dept/year.
    let validDept: string | null = null;
    const deptCandidate = meta.department ?? (isTestUser ? "cse" : null);
    if (deptCandidate) {
      const deptRow = await c.env.DB.prepare(
        "SELECT code FROM dept_codes WHERE code = ? LIMIT 1"
      )
        .bind(deptCandidate)
        .first<{ code: string }>();
      validDept = deptRow?.code ?? null;
    }
    const batchYear = meta.batchYear ?? (isTestUser ? 2026 : null);

    await c.env.DB.prepare(
      `INSERT INTO users
         (id, college_id, email, name, avatar_url, department, batch_year, role, status, is_test_user, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
    )
      .bind(
        id,
        DEFAULT_COLLEGE_ID,
        email,
        displayName,
        avatarUrl,
        validDept,
        batchYear,
        loginRole,
        isTestUser ? 1 : 0,
        now
      )
      .run();

    user = {
      id,
      college_id: DEFAULT_COLLEGE_ID,
      email,
      name: displayName,
      avatar_url: avatarUrl,
      department: validDept,
      batch_year: batchYear,
      hostel_id: null,
      role: loginRole,
      status: "active",
    };
  } else if (user.role !== loginRole) {
    await c.env.DB.prepare("UPDATE users SET role = ? WHERE id = ?")
      .bind(loginRole, user.id)
      .run();
    user.role = loginRole;
  }

  if (user.status !== "active") {
    clearSessionCookie(c, secure);
    return c.redirect("/login?error=account_suspended", 302);
  }

  // Create hashed session token in D1
  const rawToken = generateSessionToken();
  const tokenHash = await hashSessionToken(rawToken);
  const expiresAt = now + SESSION_TTL_MS;

  await c.env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  )
    .bind(tokenHash, user.id, expiresAt, now)
    .run();

  setSessionCookie(c, rawToken, secure);

  const nextPath = user.hostel_id ? "/browse" : "/onboarding";
  return c.redirect(nextPath, 302);
});

/** Current session lookup for the frontend AuthContext (no whatsapp_number exposed). */
authRoutes.get("/me", async (c) => {
  const user = await getSessionUser(c);
  if (!user || user.status !== "active") {
    return c.json({
      user: null,
      needsOnboarding: false,
      suspended: user?.status === "suspended",
      isAdmin: false,
      adminModeActive: false,
      adminModeUntil: null,
    });
  }
  const admin = isAdminUser(user, c.env);
  const modeActive = admin && isAdminModeActive(user);
  return c.json({
    user: toPublicUser(user, c.env),
    needsOnboarding: !user.hostelId,
    suspended: false,
    isAdmin: admin,
    adminModeActive: modeActive,
    adminModeUntil: modeActive ? user.adminModeUntil ?? null : null,
  });
});

/** Sign out and delete the server-side session row. */
authRoutes.post("/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (token) {
    const tokenHash = await hashSessionToken(token);
    await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
  }
  clearSessionCookie(c, isHttpsRequest(c.req.url));
  return c.json({ ok: true });
});

/** Save first-login onboarding details for the signed-in user only. */
authRoutes.put("/onboarding", async (c) => {
  const sessionUser = requireActiveUser(await getSessionUser(c));
  const body = await readJsonBody(c.req.raw, onboardingSchema);

  if (body.department) {
    const dept = await c.env.DB.prepare("SELECT code FROM dept_codes WHERE code = ? LIMIT 1")
      .bind(body.department)
      .first<{ code: string }>();
    if (!dept) {
      throw new ApiError("VALIDATION_ERROR", "Invalid department selected.", 400);
    }
  }

  if (body.hostelId) {
    const hostel = await c.env.DB.prepare(
      "SELECT id FROM hostels WHERE id = ? AND is_active = 1 LIMIT 1"
    )
      .bind(body.hostelId)
      .first<{ id: string }>();
    if (!hostel) {
      throw new ApiError("VALIDATION_ERROR", "Invalid hostel selected.", 400);
    }
  }

  await c.env.DB.prepare(
    `UPDATE users
     SET name = ?, department = ?, batch_year = ?, hostel_id = ?, whatsapp_number = ?
     WHERE id = ?`
  )
    .bind(
      body.name,
      body.department ?? null,
      body.batchYear ?? null,
      body.hostelId ?? null,
      body.whatsappNumber ?? null,
      sessionUser.id
    )
    .run();

  const updated = await c.env.DB.prepare(
    `SELECT id, college_id, email, name, avatar_url, department, batch_year, hostel_id, role, status
     FROM users WHERE id = ? LIMIT 1`
  )
    .bind(sessionUser.id)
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

  if (!updated) {
    throw new ApiError("NOT_FOUND", "User not found.", 404);
  }

  return c.json({
    user: toPublicUser({
      id: updated.id,
      collegeId: updated.college_id,
      email: updated.email,
      name: updated.name,
      avatarUrl: updated.avatar_url,
      department: updated.department,
      batchYear: updated.batch_year,
      hostelId: updated.hostel_id,
      role: updated.role,
      status: updated.status,
    }),
    needsOnboarding: !updated.hostel_id,
  });
});

/** Public reference list of departments for onboarding. */
authRoutes.get("/departments", async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT code, full_name AS name FROM dept_codes ORDER BY full_name ASC"
  ).all<{ code: string; name: string }>();
  return c.json({ departments: rows.results ?? [] });
});

/** Public reference list of active hostels for onboarding and filters. */
authRoutes.get("/hostels", async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT id, name, type, display_order AS displayOrder, needs_review AS needsReview
     FROM hostels
     WHERE is_active = 1
     ORDER BY display_order ASC`
  ).all<{
    id: string;
    name: string;
    type: "girls" | "boys" | "other";
    displayOrder: number;
    needsReview: number;
  }>();

  return c.json({
    hostels: (rows.results ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      displayOrder: row.displayOrder,
      needsReview: Boolean(row.needsReview),
    })),
  });
});
