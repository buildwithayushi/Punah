import { Hono } from "hono";
import type { AppVariables, Env } from "./types";
import { checkD1Health } from "./lib/db";
import { ApiError, jsonError } from "./lib/errors";
import { verifySameOrigin } from "./lib/session";
import { checkRateLimit } from "./lib/rateLimit";
import { authRoutes } from "./routes/auth";
import { listingRoutes } from "./routes/listings";
import { marketplaceRoutes } from "./routes/marketplace";
import { accountRoutes } from "./routes/account";

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// Basic security headers for every API response
app.use("/api/*", async (c, next) => {
  const requestId = crypto.randomUUID();
  c.set("requestId", requestId);
  c.set("user", null);

  await next();

  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  c.header("X-Request-Id", requestId);
});

// Minimal structured request logging with zero personal data (no email, phone, IP, query strings)
app.use("/api/*", async (c, next) => {
  const started = Date.now();
  await next();
  const durationMs = Date.now() - started;
  console.log(
    JSON.stringify({
      requestId: c.get("requestId"),
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      ms: durationMs,
    })
  );
});

// Same-origin CSRF check & per-IP/session rate limits on write APIs and login
app.use("/api/*", async (c, next) => {
  verifySameOrigin(c);

  const method = c.req.method.toUpperCase();
  const isWrite = method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
  const isLogin = c.req.path.startsWith("/api/auth/google");

  if (isWrite || isLogin) {
    const ip = c.req.header("CF-Connecting-IP") || c.req.header("X-Forwarded-For") || "local";
    const limit = isLogin ? 15 : 40;
    const rl = checkRateLimit(`${isLogin ? "login" : "write"}:ip:${ip}`, limit, 60_000);
    if (!rl.allowed) {
      c.header("Retry-After", String(rl.retryAfterSec));
      return jsonError(c, "RATE_LIMITED", "Too many requests. Please slow down and try again.", 429);
    }
  }

  await next();
});

// Health endpoint: returns ok + D1 connectivity probe
app.get("/api/health", async (c) => {
  const dbOk = await checkD1Health(c.env.DB);
  return c.json(
    {
      ok: dbOk,
      db: dbOk ? "ok" : "error",
      timestamp: Date.now(),
    },
    dbOk ? 200 : 503
  );
});

// Google OAuth & session routes
app.route("/api/auth", authRoutes);

// Convenience alias: GET /api/me returns the same server-computed payload as /api/auth/me
app.get("/api/me", (c) => authRoutes.fetch(new Request(new URL("/me", c.req.url), c.req.raw), c.env, c.executionCtx));

// Categories, listings CRUD, R2 images, and saved bookmarks
app.route("/api", listingRoutes);

// Notifications, dashboard counts, user reservations, admin moderation
// Mount before marketplaceRoutes so static /reservations/mine matches before /reservations/:id.
app.route("/api", accountRoutes);

// Requests, atomic reservations, messages, reports, reviews, stats
app.route("/api", marketplaceRoutes);

// Unknown /api/* routes return JSON 404 instead of SPA index.html
app.notFound((c) => {
  if (c.req.path.startsWith("/api/")) {
    return jsonError(c, "NOT_FOUND", "API endpoint not found.", 404);
  }
  return c.text("Not Found", 404);
});

// Global error handler returning stable { error: { code, message } }
app.onError((err, c) => {
  if (err instanceof ApiError) {
    return jsonError(c, err.code, err.message, err.status);
  }

  console.error(
    JSON.stringify({
      requestId: c.get("requestId"),
      code: "INTERNAL_ERROR",
      name: err instanceof Error ? err.name : "UnknownError",
    })
  );

  return jsonError(c, "INTERNAL_ERROR", "Something went wrong.", 500);
});

export default app;
