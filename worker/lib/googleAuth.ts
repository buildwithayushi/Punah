import { MARKETPLACE_RULES } from "../types.ts";

export interface GoogleIdTokenClaims {
  iss?: string;
  aud?: string;
  exp?: number;
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
  hd?: string;
  name?: string;
  picture?: string;
}

export type DomainCheckResult =
  | { ok: true; email: string; isTestUser?: boolean }
  | {
      ok: false;
      code: "MISSING_EMAIL" | "EMAIL_NOT_VERIFIED" | "DOMAIN_NOT_ALLOWED";
      message: string;
    };

/** Returns true ONLY for loopback hostnames used in local development. */
export function isLocalhostUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

/** Parse comma-separated exact-match test emails (trimmed, lowercased). */
export function parseAllowedTestEmails(raw?: string): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length > 0 && s.includes("@"))
  );
}

/**
 * Pure server-side Google identity policy check.
 * Enforces:
 *   1. email present
 *   2. email_verified strictly === true (ALWAYS required, even for test emails)
 *   3. email ends with "@itbhu.ac.in" AND hd === "itbhu.ac.in"
 *      (unless localhost + exact match in ALLOWED_TEST_EMAILS, OR devAllowAnyGoogle + DB allowlist)
 */
export function verifyGoogleDomainPolicy(
  claims: GoogleIdTokenClaims,
  options: {
    devAllowAnyGoogle?: boolean;
    isAllowlisted?: boolean;
    isLocalhost?: boolean;
    allowedTestEmails?: Set<string>;
    allowedDomain?: string;
  } = {}
): DomainCheckResult {
  const allowedDomain = (
    options.allowedDomain ?? MARKETPLACE_RULES.COLLEGE_EMAIL_DOMAIN
  ).toLowerCase();

  const rawEmail = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
  if (!rawEmail || !rawEmail.includes("@")) {
    return {
      ok: false,
      code: "MISSING_EMAIL",
      message: "Google did not return a valid email address.",
    };
  }

  if (claims.email_verified !== true) {
    return {
      ok: false,
      code: "EMAIL_NOT_VERIFIED",
      message: "Your Google email address must be verified.",
    };
  }

  // Localhost-only test allowlist (exact match, email_verified already verified above).
  // Does nothing on non-localhost hosts (production).
  if (options.isLocalhost && options.allowedTestEmails?.has(rawEmail)) {
    return { ok: true, email: rawEmail, isTestUser: true };
  }

  // Dev-only escape hatch: must be explicitly enabled AND email present in DB allowlist.
  if (options.devAllowAnyGoogle && options.isAllowlisted) {
    return { ok: true, email: rawEmail, isTestUser: true };
  }

  const emailDomain = rawEmail.split("@").pop() ?? "";
  const hd = typeof claims.hd === "string" ? claims.hd.trim().toLowerCase() : "";

  if (emailDomain !== allowedDomain || hd !== allowedDomain) {
    return {
      ok: false,
      code: "DOMAIN_NOT_ALLOWED",
      message: "Please use your IIT (BHU) email",
    };
  }

  return { ok: true, email: rawEmail, isTestUser: false };
}

/** Extract department code & batch year from IIT BHU student emails if present. */
export function parseStudentEmailMeta(email: string): {
  department: string | null;
  batchYear: number | null;
} {
  const match = email.toLowerCase().match(/^[a-z0-9._-]+\.([a-z]+)(\d{2})@itbhu\.ac\.in$/);
  if (!match) return { department: null, batchYear: null };
  const yy = Number.parseInt(match[2], 10);
  const batchYear = Number.isFinite(yy) ? 2000 + yy : null;
  return { department: match[1], batchYear };
}

/** Constant-time string comparison for OAuth state CSRF checks. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Base64url encode raw bytes. */
export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/** Base64url decode to Uint8Array. */
function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/").padEnd(
    str.length + ((4 - (str.length % 4)) % 4),
    "="
  );
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

/** Compute SHA-256 PKCE code_challenge from a verifier string. */
export async function computeCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64UrlEncode(new Uint8Array(digest));
}

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
}

const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);

let jwksCache: { keys: JwkKey[]; expiresAt: number } | null = null;

async function fetchGoogleJwks(forceRefresh = false): Promise<JwkKey[]> {
  if (!forceRefresh && jwksCache && jwksCache.expiresAt > Date.now()) {
    return jwksCache.keys;
  }
  const res = await fetch(GOOGLE_JWKS_URL);
  if (!res.ok) throw new Error("Failed to fetch Google JWKS.");
  const data = (await res.json()) as { keys?: JwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache = { keys, expiresAt: Date.now() + 60 * 60 * 1000 };
  return keys;
}

/**
 * Cryptographically verify a Google ID token (RS256 via Google JWKS) and validate
 * issuer, audience, and expiry before trusting any email/hd/email_verified claim.
 */
export async function verifyGoogleIdToken(
  idToken: string,
  expectedClientId: string
): Promise<GoogleIdTokenClaims> {
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Google ID token.");
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(new TextDecoder().decode(base64UrlDecode(headerB64))) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported Google ID token algorithm.");
  }

  let keys = await fetchGoogleJwks(false);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keys = await fetchGoogleJwks(true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) {
    throw new Error("Google signing key not found.");
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signedBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signatureBytes = base64UrlDecode(signatureB64);
  const validSig = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signatureBytes,
    signedBytes
  );
  if (!validSig) {
    throw new Error("Invalid Google ID token signature.");
  }

  const claims = JSON.parse(
    new TextDecoder().decode(base64UrlDecode(payloadB64))
  ) as GoogleIdTokenClaims;

  if (!claims.iss || !GOOGLE_ISSUERS.has(claims.iss)) {
    throw new Error("Invalid Google ID token issuer.");
  }
  if (claims.aud !== expectedClientId) {
    throw new Error("Invalid Google ID token audience.");
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== "number" || claims.exp <= nowSec) {
    throw new Error("Google ID token has expired.");
  }

  return claims;
}
