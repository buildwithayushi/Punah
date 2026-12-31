import { Hono } from "hono";
import { z } from "zod";
import type { AppVariables, Env } from "../types";
import { MARKETPLACE_RULES } from "../types";
import { newId, nowMs } from "../lib/db";
import { ApiError } from "../lib/errors";
import { getSessionUser, requireActiveUser } from "../lib/session";
import { readJsonBody } from "../lib/validation";
import {
  evaluateReservationLimits,
  getIstDayStartMs,
} from "../lib/reservationRules";
import { sendAdminReportAlertEmail } from "../lib/email";

const DEFAULT_COLLEGE_ID = "00000000-0000-0000-0000-000000000001";
const DAY_MS = 86_400_000;
const MAX_MESSAGES_PER_THREAD = 30;

const createRequestSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1500).default(""),
  category: z.string().trim().min(1).max(60),
  budget: z.number().int().min(0).max(1_000_000),
  daysTotal: z.number().int().min(1).max(60).optional().default(14),
});

const reserveSchema = z.object({
  meetupPoint: z.string().trim().max(140).nullable().optional(),
  meetupNote: z.string().trim().max(300).nullable().optional(),
});

const messageSchema = z.object({
  body: z.string().trim().min(1).max(300),
});

const reportSchema = z.object({
  reason: z.string().trim().min(2).max(120),
  details: z.string().trim().max(1000).nullable().optional(),
});

const noShowSchema = z.object({
  reason: z.string().trim().min(2).max(200).optional().default("Buyer did not show up"),
});

const disputeSchema = z.object({
  note: z.string().trim().min(2).max(400),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().max(1000).default(""),
});

const offerSchema = z.object({
  listingId: z.string().trim().min(1),
});

const soldSchema = z.object({
  buyerId: z.string().trim().nullable().optional(),
});

const availCheckSchema = z.object({
  stillAvailable: z.boolean(),
});

async function resolveCategoryId(db: D1Database, categoryName: string): Promise<string | null> {
  const row = await db
    .prepare("SELECT id FROM categories WHERE name = ? LIMIT 1")
    .bind(categoryName)
    .first<{ id: string }>();
  return row?.id ?? null;
}

export const marketplaceRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// ---------------------------------------------------------------------------
// Requests ("Wanted board")
// ---------------------------------------------------------------------------

marketplaceRoutes.get("/requests", async (c) => {
  const viewer = await getSessionUser(c);
  const q = c.req.query();
  const where: string[] = ["r.removed_at IS NULL"];
  const params: unknown[] = [];

  if (q.onlyMine === "1" || q.onlyMine === "true") {
    if (!viewer) return c.json({ requests: [] });
    where.push("r.user_id = ?");
    params.push(viewer.id);
  }
  if (q.category && q.category !== "All") {
    where.push("cat.name = ?");
    params.push(q.category);
  }
  if (q.status && q.status !== "all") {
    where.push("r.status = ?");
    params.push(q.status);
  }
  if (q.maxBudget !== undefined && q.maxBudget !== "") {
    const n = Number(q.maxBudget);
    if (Number.isFinite(n)) {
      where.push("r.max_budget <= ?");
      params.push(Math.max(0, Math.floor(n)));
    }
  }

  let orderBy = "r.created_at DESC";
  if (q.sort === "budget_desc") orderBy = "r.max_budget DESC, r.created_at DESC";
  else if (q.sort === "expiring") orderBy = "r.created_at ASC";

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const rows = await c.env.DB.prepare(
    `SELECT
       r.id, r.college_id, r.user_id AS requester_id, r.title, r.description,
       cat.name AS category_name, r.max_budget AS budget, r.status, r.created_at,
       u.name AS requester_name, u.hostel_id AS requester_hostel_id, h.name AS requester_hostel
     FROM requests r
     INNER JOIN users u ON u.id = r.user_id
     LEFT JOIN categories cat ON cat.id = r.category_id
     LEFT JOIN hostels h ON h.id = u.hostel_id
     ${whereSql}
     ORDER BY ${orderBy}
     LIMIT 80`
  )
    .bind(...params)
    .all<{
      id: string;
      college_id: string;
      requester_id: string;
      title: string;
      description: string;
      category_name: string | null;
      budget: number | null;
      status: string;
      created_at: number;
      requester_name: string;
      requester_hostel_id: string | null;
      requester_hostel: string | null;
    }>();

  const requests = (rows.results ?? []).map((row) => {
    const expiresAtMs = row.created_at + 14 * DAY_MS;
    return {
      id: row.id,
      collegeId: row.college_id,
      title: row.title,
      description: row.description ?? "",
      category: row.category_name ?? "",
      budget: Number(row.budget ?? 0),
      requesterId: row.requester_id,
      requesterName: row.requester_name,
      hostelId: row.requester_hostel_id,
      hostelName: row.requester_hostel ?? "",
      status: row.status,
      expiresAt: new Date(expiresAtMs).toISOString(),
      createdAt: new Date(row.created_at).toISOString(),
      isMine: viewer ? row.requester_id === viewer.id : false,
    };
  });

  return c.json({ requests });
});

marketplaceRoutes.post("/requests", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const body = await readJsonBody(c.req.raw, createRequestSchema);
  const categoryId = await resolveCategoryId(c.env.DB, body.category);
  const id = newId();
  const now = nowMs();

  await c.env.DB.prepare(
    `INSERT INTO requests (id, college_id, user_id, title, description, category_id, max_budget, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`
  )
    .bind(id, user.collegeId || DEFAULT_COLLEGE_ID, user.id, body.title, body.description, categoryId, body.budget, now, now)
    .run();

  const uRow = await c.env.DB.prepare(
    "SELECT u.name, u.hostel_id, h.name AS hostel_name FROM users u LEFT JOIN hostels h ON h.id = u.hostel_id WHERE u.id = ? LIMIT 1"
  )
    .bind(user.id)
    .first<{ name: string; hostel_id: string | null; hostel_name: string | null }>();

  const expiresAtMs = now + body.daysTotal * DAY_MS;
  return c.json(
    {
      request: {
        id,
        collegeId: user.collegeId || DEFAULT_COLLEGE_ID,
        title: body.title,
        description: body.description,
        category: body.category,
        budget: body.budget,
        requesterId: user.id,
        requesterName: uRow?.name ?? user.name,
        hostelId: uRow?.hostel_id ?? null,
        hostelName: uRow?.hostel_name ?? "",
        status: "open",
        expiresAt: new Date(expiresAtMs).toISOString(),
        createdAt: new Date(now).toISOString(),
        isMine: true,
      },
    },
    201
  );
});

marketplaceRoutes.patch("/requests/:id/close", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");
  const existing = await c.env.DB.prepare(
    "SELECT id, user_id FROM requests WHERE id = ? LIMIT 1"
  )
    .bind(id)
    .first<{ id: string; user_id: string }>();
  if (!existing) throw new ApiError("NOT_FOUND", "Request not found.", 404);
  if (existing.user_id !== user.id && user.role !== "admin") {
    throw new ApiError("FORBIDDEN", "Only the requester can close this request.", 403);
  }
  await c.env.DB.prepare(
    "UPDATE requests SET status = 'closed', updated_at = ? WHERE id = ?"
  )
    .bind(nowMs(), id)
    .run();
  return c.json({ ok: true });
});

marketplaceRoutes.post("/requests/:id/offer", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const requestId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, offerSchema);

  const reqRow = await c.env.DB.prepare(
    "SELECT id, user_id, title FROM requests WHERE id = ? AND status = 'open' LIMIT 1"
  )
    .bind(requestId)
    .first<{ id: string; user_id: string; title: string }>();
  if (!reqRow) return c.json({ ok: false, message: "Request not found or already closed." });
  if (reqRow.user_id === user.id) {
    return c.json({ ok: false, message: "You cannot offer an item on your own request." });
  }

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, title FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(body.listingId)
    .first<{ id: string; seller_id: string; title: string }>();
  if (!listing || listing.seller_id !== user.id) {
    throw new ApiError("FORBIDDEN", "You can only offer your own listing.", 403);
  }

  await c.env.DB.prepare(
    `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
     VALUES (?, ?, 'request_match', ?, ?, ?, 0, ?)`
  )
    .bind(
      newId(),
      reqRow.user_id,
      "Someone has what you need!",
      `${user.name} offered "${listing.title}" for your request "${reqRow.title}".`,
      `/listing/${listing.id}`,
      nowMs()
    )
    .run();

  return c.json({ ok: true, message: "Offer sent to the requester." });
});

// ---------------------------------------------------------------------------
// Atomic Reservations (no read-then-write race conditions)
// ---------------------------------------------------------------------------

marketplaceRoutes.post("/listings/:id/reserve", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, reserveSchema);
  const now = nowMs();
  const istDayStart = getIstDayStartMs(now);

  // Rule: block buyer from reserving for 7 days after 3 upheld no-show reports
  const buyerRow = await c.env.DB.prepare(
    "SELECT reserve_blocked_until FROM users WHERE id = ? LIMIT 1"
  )
    .bind(user.id)
    .first<{ reserve_blocked_until: number | null }>();
  if (buyerRow?.reserve_blocked_until && buyerRow.reserve_blocked_until > now) {
    return c.json(
      {
        ok: false,
        code: "RESERVE_BLOCKED",
        message: "Reserving is temporarily blocked due to repeated upheld no-show reports.",
      },
      403
    );
  }

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, title, status, reserved_until, removed_at FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{
      id: string;
      seller_id: string;
      title: string;
      status: string;
      reserved_until: number | null;
      removed_at: number | null;
    }>();

  if (!listing || listing.removed_at != null) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.seller_id === user.id) {
    return c.json(
      { ok: false, code: "SELF_RESERVE", message: "You cannot reserve your own listing" },
      403
    );
  }
  if (listing.status === "sold" || listing.status === "paused") {
    return c.json(
      { ok: false, code: "UNAVAILABLE", message: "Sorry, this listing is no longer available." },
      409
    );
  }

  // Lazy-expire any stale active reservation on this listing so counts & locks stay accurate
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE reservations SET status = 'expired', updated_at = ? WHERE status = 'active' AND expires_at <= ?"
    ).bind(now, now),
    c.env.DB.prepare(
      "UPDATE listings SET status = 'available', reserved_by = NULL, reserved_until = NULL, updated_at = ? WHERE status = 'reserved' AND reserved_until IS NOT NULL AND reserved_until <= ?"
    ).bind(now, now),
  ]);

  const reservationId = newId();
  const expiresAt = now + MARKETPLACE_RULES.PENDING_RESERVATION_TTL_MS;

  // Atomic parallel-proof INSERT enforcing ALL 4 rules inside SQLite's write lock:
  //   1. Buyer daily limit (IST calendar day, all statuses count) < 3
  //   2. Buyer per-item total limit (all statuses count) < 3
  //   3. Buyer active reservations across all items < 3
  //   4. At most ONE active reservation per item
  const ins = await c.env.DB.prepare(
    `INSERT INTO reservations
       (id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_note, expires_at, created_at, updated_at)
     SELECT ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?
     WHERE (SELECT COUNT(*) FROM reservations WHERE buyer_id = ? AND created_at >= ?) < ?
       AND (SELECT COUNT(*) FROM reservations WHERE buyer_id = ? AND listing_id = ?) < ?
       AND (SELECT COUNT(*) FROM reservations WHERE buyer_id = ? AND status = 'active' AND expires_at > ?) < ?
       AND NOT EXISTS (SELECT 1 FROM reservations WHERE listing_id = ? AND status = 'active' AND expires_at > ?)`
  )
    .bind(
      reservationId,
      listingId,
      user.id,
      listing.seller_id,
      body.meetupPoint ?? null,
      body.meetupNote ?? null,
      expiresAt,
      now,
      now,
      user.id,
      istDayStart,
      MARKETPLACE_RULES.MAX_RESERVATIONS_PER_BUYER_PER_DAY_IST,
      user.id,
      listingId,
      MARKETPLACE_RULES.MAX_RESERVATIONS_PER_BUYER_PER_ITEM,
      user.id,
      now,
      MARKETPLACE_RULES.MAX_ACTIVE_RESERVATIONS_PER_BUYER,
      listingId,
      now
    )
    .run();

  if ((ins.meta.changes ?? 0) !== 1) {
    // Determine exact reason to return the clearest user-facing message
    const [dailyRow, itemRow, activeRow, holdRow] = await Promise.all([
      c.env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM reservations WHERE buyer_id = ? AND created_at >= ?"
      )
        .bind(user.id, istDayStart)
        .first<{ cnt: number }>(),
      c.env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM reservations WHERE buyer_id = ? AND listing_id = ?"
      )
        .bind(user.id, listingId)
        .first<{ cnt: number }>(),
      c.env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM reservations WHERE buyer_id = ? AND status = 'active' AND expires_at > ?"
      )
        .bind(user.id, now)
        .first<{ cnt: number }>(),
      c.env.DB.prepare(
        "SELECT 1 AS ok FROM reservations WHERE listing_id = ? AND status = 'active' AND expires_at > ? LIMIT 1"
      )
        .bind(listingId, now)
        .first<{ ok: number }>(),
    ]);

    const check = evaluateReservationLimits({
      dailyCount: dailyRow?.cnt ?? 0,
      itemCount: itemRow?.cnt ?? 0,
      activeCount: activeRow?.cnt ?? 0,
      listingHasActiveHold: holdRow?.ok === 1,
      maxDaily: MARKETPLACE_RULES.MAX_RESERVATIONS_PER_BUYER_PER_DAY_IST,
      maxPerItem: MARKETPLACE_RULES.MAX_RESERVATIONS_PER_BUYER_PER_ITEM,
      maxActive: MARKETPLACE_RULES.MAX_ACTIVE_RESERVATIONS_PER_BUYER,
    });

    if (!check.ok) {
      return c.json(
        { ok: false, code: check.code, message: check.message },
        check.status
      );
    }
    return c.json(
      { ok: false, code: "UNAVAILABLE", message: "Sorry, this item is already reserved." },
      409
    );
  }

  // Conditionally mark the listing reserved; roll back reservation row if listing changed concurrently
  const upd = await c.env.DB.prepare(
    `UPDATE listings
     SET status = 'reserved', reserved_by = ?, reserved_until = ?, updated_at = ?
     WHERE id = ?
       AND seller_id != ?
       AND (status = 'available' OR (status = 'reserved' AND (reserved_until IS NULL OR reserved_until <= ?)))`
  )
    .bind(user.id, expiresAt, now, listingId, user.id, now)
    .run();

  if ((upd.meta.changes ?? 0) !== 1) {
    await c.env.DB.prepare("DELETE FROM reservations WHERE id = ?")
      .bind(reservationId)
      .run();
    return c.json(
      { ok: false, code: "UNAVAILABLE", message: "Sorry, this listing is no longer available." },
      409
    );
  }

  await c.env.DB.prepare(
    `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
     VALUES (?, ?, 'reserved', ?, ?, ?, 0, ?)`
  )
    .bind(
      newId(),
      listing.seller_id,
      "Item reserved!",
      `${user.name} reserved "${listing.title}" for 24 hours.`,
      `/listing/${listingId}`,
      now
    )
    .run();

  return c.json({ ok: true, reservation_id: reservationId, message: "Reserved for 24 hours." });
});

/** Seller accepts a pending reservation -> extends expiry to 48 hours from acceptance. */
marketplaceRoutes.post("/listings/:id/accept", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, reserved_by, title, status FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; reserved_by: string | null; title: string; status: string }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.seller_id !== user.id && user.role !== "admin") {
    throw new ApiError("FORBIDDEN", "Only the seller can accept this reservation.", 403);
  }
  if (listing.status !== "reserved") {
    return c.json({ ok: false, message: "No active reservation to accept." }, 409);
  }

  const nextExpiry = now + MARKETPLACE_RULES.ACCEPTED_RESERVATION_TTL_MS;
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE listings SET reserved_until = ?, updated_at = ? WHERE id = ?"
    ).bind(nextExpiry, now, listingId),
    c.env.DB.prepare(
      "UPDATE reservations SET accepted_at = ?, expires_at = ?, updated_at = ? WHERE listing_id = ? AND status = 'active'"
    ).bind(now, nextExpiry, now, listingId),
  ]);

  if (listing.reserved_by) {
    await c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'reserved', ?, ?, ?, 0, ?)`
    )
      .bind(newId(), listing.reserved_by, "Reservation accepted!", `Seller accepted your hold on "${listing.title}" (valid for 48 hours).`, `/listing/${listingId}`, now)
      .run();
  }

  return c.json({ ok: true, message: "Reservation accepted for 48 hours." });
});

marketplaceRoutes.post("/listings/:id/release", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, reserved_by, title FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; reserved_by: string | null; title: string }>();

  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (
    listing.seller_id !== user.id &&
    listing.reserved_by !== user.id &&
    user.role !== "admin"
  ) {
    throw new ApiError("FORBIDDEN", "Not allowed to release this reservation.", 403);
  }

  const isSellerCancel = listing.seller_id === user.id;
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE listings SET status = 'available', reserved_by = NULL, reserved_until = NULL, updated_at = ? WHERE id = ? AND status = 'reserved'"
    ).bind(now, listingId),
    c.env.DB.prepare(
      isSellerCancel
        ? "UPDATE reservations SET status = 'cancelled', rejected_at = COALESCE(rejected_at, ?), updated_at = ? WHERE listing_id = ? AND status = 'active'"
        : "UPDATE reservations SET status = 'cancelled', updated_at = ? WHERE listing_id = ? AND status = 'active'"
    ).bind(...(isSellerCancel ? [now, now, listingId] : [now, listingId])),
  ]);

  const notifyId = listing.seller_id === user.id ? listing.reserved_by : listing.seller_id;
  if (notifyId) {
    await c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'released', ?, ?, ?, 0, ?)`
    )
      .bind(newId(), notifyId, "Reservation released", `"${listing.title}" is back to Available.`, `/listing/${listingId}`, now)
      .run();
  }

  return c.json({ ok: true, message: "Reservation released." });
});

marketplaceRoutes.post("/listings/:id/extend", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, status FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; status: string }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.seller_id !== user.id && user.role !== "admin") {
    throw new ApiError("FORBIDDEN", "Only the seller can extend a reservation.", 403);
  }
  if (listing.status !== "reserved") {
    return c.json({ ok: false, message: "Only reserved listings can be extended." });
  }

  const nextExpiry = now + MARKETPLACE_RULES.RESERVATION_TTL_MS;
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE listings SET reserved_until = ?, updated_at = ? WHERE id = ?"
    ).bind(nextExpiry, now, listingId),
    c.env.DB.prepare(
      "UPDATE reservations SET expires_at = ?, updated_at = ? WHERE listing_id = ? AND status = 'active'"
    ).bind(nextExpiry, now, listingId),
  ]);

  return c.json({ ok: true, message: "Hold extended by 24 hours." });
});

marketplaceRoutes.post("/listings/:id/sold", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, soldSchema);
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, reserved_by, title FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; reserved_by: string | null; title: string }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.seller_id !== user.id && user.role !== "admin") {
    throw new ApiError("FORBIDDEN", "Only the seller can mark this listing sold.", 403);
  }

  // Rule: mark sold ONLY to a buyer with an ACCEPTED reservation, OR sold outside SpotDeal (buyerId null -> no reviews)
  let verifiedBuyerId: string | null = null;
  if (body.buyerId) {
    const accepted = await c.env.DB.prepare(
      `SELECT buyer_id FROM reservations
       WHERE listing_id = ? AND buyer_id = ? AND status = 'active' AND accepted_at IS NOT NULL
       LIMIT 1`
    )
      .bind(listingId, body.buyerId)
      .first<{ buyer_id: string }>();
    if (!accepted) {
      return c.json(
        {
          ok: false,
          code: "NO_ACCEPTED_RESERVATION",
          message: "You can only mark sold to a buyer with an accepted reservation, or sell outside Punah.",
        },
        409
      );
    }
    verifiedBuyerId = accepted.buyer_id;
  }

  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE listings SET status = 'sold', sold_to = ?, reserved_by = NULL, reserved_until = NULL, updated_at = ? WHERE id = ?"
    ).bind(verifiedBuyerId, now, listingId),
    c.env.DB.prepare(
      "UPDATE reservations SET status = ?, updated_at = ? WHERE listing_id = ? AND status = 'active'"
    ).bind(verifiedBuyerId ? "completed" : "cancelled", now, listingId),
  ]);

  if (verifiedBuyerId) {
    await c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'sold', ?, ?, ?, 0, ?)`
    )
      .bind(newId(), verifiedBuyerId, "Deal completed!", `"${listing.title}" was marked sold to you. Confirm receipt to leave a review!`, `/listing/${listingId}`, now)
      .run();
  }

  return c.json({
    ok: true,
    soldOutside: verifiedBuyerId === null,
    message: verifiedBuyerId ? "Marked as sold." : "Marked as sold outside Punah.",
  });
});

marketplaceRoutes.post("/listings/:id/confirm-received", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const now = nowMs();
  const listing = await c.env.DB.prepare(
    "SELECT id, sold_to, status FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; sold_to: string | null; status: string }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.status !== "sold") {
    throw new ApiError("CONFLICT", "Seller must mark this item sold first.", 409);
  }
  if (listing.sold_to !== user.id) {
    throw new ApiError("FORBIDDEN", "Only the buyer can confirm receipt.", 403);
  }
  await c.env.DB.prepare(
    "UPDATE listings SET buyer_confirmed_at = COALESCE(buyer_confirmed_at, ?), updated_at = ? WHERE id = ?"
  )
    .bind(now, now, listingId)
    .run();
  return c.json({ ok: true, message: "Receipt confirmed. You can now leave a review." });
});

marketplaceRoutes.post("/listings/:id/availability-check", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, availCheckSchema);
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.seller_id !== user.id) {
    throw new ApiError("FORBIDDEN", "Only the seller can update availability.", 403);
  }

  await c.env.DB.prepare(
    body.stillAvailable
      ? "UPDATE listings SET last_confirmed_at = ?, updated_at = ? WHERE id = ?"
      : "UPDATE listings SET status = 'paused', updated_at = ? WHERE id = ?"
  )
    .bind(...(body.stillAvailable ? [now, now, listingId] : [now, listingId]))
    .run();

  return c.json({ ok: true });
});

marketplaceRoutes.get("/listings/:id/contact", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, reserved_by, sold_to FROM listings WHERE id = ? AND deleted_at IS NULL LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; reserved_by: string | null; sold_to: string | null }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);

  // Rule: contact details are shared ONLY after the seller ACCEPTS the reservation.
  const acceptedRes = await c.env.DB.prepare(
    `SELECT id, buyer_id, seller_id, accepted_at
     FROM reservations
     WHERE listing_id = ? AND status IN ('active', 'completed') AND accepted_at IS NOT NULL
     ORDER BY created_at DESC LIMIT 1`
  )
    .bind(listingId)
    .first<{ id: string; buyer_id: string; seller_id: string; accepted_at: number | null }>();

  if (!acceptedRes) {
    return c.json({
      ok: false,
      message: "Contact details unlock only after the seller accepts the reservation.",
    });
  }

  const isSeller = listing.seller_id === user.id;
  const isBuyer = acceptedRes.buyer_id === user.id;

  if (!isSeller && !isBuyer) {
    return c.json({
      ok: false,
      message: "Contact details are only visible to the buyer and seller.",
    });
  }

  const counterpartId = isSeller ? acceptedRes.buyer_id : listing.seller_id;
  if (counterpartId === user.id) {
    throw new ApiError("FORBIDDEN", "You cannot contact yourself about your own listing", 403);
  }

  const cp = await c.env.DB.prepare(
    "SELECT name, whatsapp_number FROM users WHERE id = ? LIMIT 1"
  )
    .bind(counterpartId)
    .first<{ name: string; whatsapp_number: string | null }>();

  return c.json({
    ok: true,
    party: isSeller ? "buyer" : "seller",
    name: cp?.name ?? "Punah user",
    whatsapp_number: cp?.whatsapp_number ?? null,
    reservation_id: acceptedRes.id,
  });
});

marketplaceRoutes.get("/listings/:id/stats", async (c) => {
  const listingId = c.req.param("id");
  const saved = await c.env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM saved_listings WHERE listing_id = ?"
  )
    .bind(listingId)
    .first<{ cnt: number }>();
  const enquiries = await c.env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM reservations WHERE listing_id = ?"
  )
    .bind(listingId)
    .first<{ cnt: number }>();
  return c.json({
    savedCount: saved?.cnt ?? 0,
    enquiriesCount: enquiries?.cnt ?? 0,
  });
});

marketplaceRoutes.get("/listings/:id/reservation", async (c) => {
  const user = await getSessionUser(c);
  if (!user) return c.json({ reservation: null });
  const listingId = c.req.param("id");

  const row = await c.env.DB.prepare(
    `SELECT id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_note, expires_at, created_at
     FROM reservations
     WHERE listing_id = ? AND status = 'active' AND (buyer_id = ? OR seller_id = ?)
     ORDER BY created_at DESC LIMIT 1`
  )
    .bind(listingId, user.id, user.id)
    .first<{
      id: string;
      listing_id: string;
      buyer_id: string;
      seller_id: string;
      status: string;
      meetup_point: string | null;
      meetup_note: string | null;
      expires_at: number;
      created_at: number;
    }>();

  if (!row) return c.json({ reservation: null });
  return c.json({
    reservation: {
      id: row.id,
      listingId: row.listing_id,
      buyerId: row.buyer_id,
      sellerId: row.seller_id,
      status: row.status,
      meetupPoint: row.meetup_point,
      meetupTimeNote: row.meetup_note,
      expiresAt: new Date(row.expires_at).toISOString(),
      createdAt: new Date(row.created_at).toISOString(),
    },
  });
});

marketplaceRoutes.get("/reservations/:id", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");
  const row = await c.env.DB.prepare(
    `SELECT id, listing_id, buyer_id, seller_id, status, meetup_point, meetup_note, expires_at, created_at
     FROM reservations WHERE id = ? LIMIT 1`
  )
    .bind(id)
    .first<{
      id: string;
      listing_id: string;
      buyer_id: string;
      seller_id: string;
      status: string;
      meetup_point: string | null;
      meetup_note: string | null;
      expires_at: number;
      created_at: number;
    }>();
  if (!row) return c.json({ reservation: null });
  if (row.buyer_id !== user.id && row.seller_id !== user.id && user.role !== "admin") {
    throw new ApiError("FORBIDDEN", "Not allowed to view this reservation.", 403);
  }
  return c.json({
    reservation: {
      id: row.id,
      listingId: row.listing_id,
      buyerId: row.buyer_id,
      sellerId: row.seller_id,
      status: row.status,
      meetupPoint: row.meetup_point,
      meetupTimeNote: row.meetup_note,
      expiresAt: new Date(row.expires_at).toISOString(),
      createdAt: new Date(row.created_at).toISOString(),
    },
  });
});

marketplaceRoutes.get("/reservations/:id/messages", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");
  const resRow = await c.env.DB.prepare(
    "SELECT buyer_id, seller_id FROM reservations WHERE id = ? LIMIT 1"
  )
    .bind(id)
    .first<{ buyer_id: string; seller_id: string }>();
  if (!resRow) throw new ApiError("NOT_FOUND", "Reservation not found.", 404);
  if (resRow.buyer_id !== user.id && resRow.seller_id !== user.id && user.role !== "admin") {
    throw new ApiError("FORBIDDEN", "Not allowed to read these messages.", 403);
  }

  const msgs = await c.env.DB.prepare(
    "SELECT id, sender_id, body, created_at FROM reservation_messages WHERE reservation_id = ? ORDER BY created_at ASC LIMIT ?"
  )
    .bind(id, MAX_MESSAGES_PER_THREAD)
    .all<{ id: string; sender_id: string; body: string; created_at: number }>();

  return c.json({
    messages: (msgs.results ?? []).map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      body: m.body,
      createdAt: new Date(m.created_at).toISOString(),
    })),
  });
});

marketplaceRoutes.post("/reservations/:id/messages", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");
  const body = await readJsonBody(c.req.raw, messageSchema);

  const resRow = await c.env.DB.prepare(
    "SELECT buyer_id, seller_id FROM reservations WHERE id = ? LIMIT 1"
  )
    .bind(id)
    .first<{ buyer_id: string; seller_id: string }>();
  if (!resRow) throw new ApiError("NOT_FOUND", "Reservation not found.", 404);
  if (resRow.buyer_id !== user.id && resRow.seller_id !== user.id) {
    throw new ApiError("FORBIDDEN", "Only buyer and seller can message in this thread.", 403);
  }

  const countRow = await c.env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM reservation_messages WHERE reservation_id = ?"
  )
    .bind(id)
    .first<{ cnt: number }>();
  if ((countRow?.cnt ?? 0) >= MAX_MESSAGES_PER_THREAD) {
    throw new ApiError("RATE_LIMITED", "This chat thread has reached the 30-message limit.", 429);
  }

  await c.env.DB.prepare(
    "INSERT INTO reservation_messages (id, reservation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(newId(), id, user.id, body.body, nowMs())
    .run();

  return c.json({ ok: true }, 201);
});

// ---------------------------------------------------------------------------
// Reports & Reviews
// ---------------------------------------------------------------------------

marketplaceRoutes.post("/listings/:id/report", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, reportSchema);
  const now = nowMs();
  const istDayStart = getIstDayStartMs(now);

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, title FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; title: string }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.seller_id === user.id) {
    throw new ApiError("FORBIDDEN", "You cannot report your own listing", 403);
  }

  // Enforce 5 reports/day (IST) per user
  const todayCount = await c.env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM reports WHERE reporter_id = ? AND created_at >= ?"
  )
    .bind(user.id, istDayStart)
    .first<{ cnt: number }>();
  if ((todayCount?.cnt ?? 0) >= MARKETPLACE_RULES.MAX_REPORTS_PER_USER_PER_DAY_IST) {
    throw new ApiError(
      "RATE_LIMITED",
      `Daily report limit reached (max ${MARKETPLACE_RULES.MAX_REPORTS_PER_USER_PER_DAY_IST} per day). Try again tomorrow.`,
      429
    );
  }

  // Enforce single open report per reporter + listing (backed by D1 partial UNIQUE index)
  try {
    await c.env.DB.prepare(
      `INSERT INTO reports (id, college_id, reporter_id, listing_id, reported_user_id, reason, details, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`
    )
      .bind(newId(), user.collegeId || DEFAULT_COLLEGE_ID, user.id, listingId, listing.seller_id, body.reason, body.details ?? null, now, now)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (/UNIQUE constraint failed/i.test(msg)) {
      throw new ApiError("CONFLICT", "You have already reported this.", 409);
    }
    throw err;
  }

  // Best-effort admin alert email (never blocks or fails saving the report)
  const adminUrl = `${new URL(c.req.url).origin}/admin`;
  const emailPromise = sendAdminReportAlertEmail(c.env, {
    reportType: "listing",
    targetLabel: listing.title,
    reason: body.reason,
    details: body.details,
    adminUrl,
  });
  try {
    c.executionCtx.waitUntil(emailPromise);
  } catch {
    await emailPromise;
  }

  return c.json({ ok: true, message: "Thanks. Our moderators will review this." });
});

marketplaceRoutes.post("/listings/:id/review", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, reviewSchema);
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, status, sold_to, buyer_confirmed_at FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(listingId)
    .first<{
      id: string;
      seller_id: string;
      status: string;
      sold_to: string | null;
      buyer_confirmed_at: number | null;
    }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.seller_id === user.id) {
    throw new ApiError("FORBIDDEN", "You cannot review your own listing", 403);
  }
  if (listing.status !== "sold" || listing.sold_to !== user.id || !listing.buyer_confirmed_at) {
    throw new ApiError(
      "FORBIDDEN",
      "Reviews unlock only after the seller marks it sold and you confirm \"I received it\".",
      403
    );
  }

  const resRow = await c.env.DB.prepare(
    "SELECT id FROM reservations WHERE listing_id = ? AND buyer_id = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 1"
  )
    .bind(listingId, user.id)
    .first<{ id: string }>();
  if (!resRow) {
    throw new ApiError("FORBIDDEN", "No completed deal found for this listing.", 403);
  }

  // Only 1 rating per buyer-seller pair counts within 30 days
  const pairWindowStart = now - MARKETPLACE_RULES.REVIEW_PAIR_COOLDOWN_MS;
  const recentPair = await c.env.DB.prepare(
    "SELECT 1 AS ok FROM reviews WHERE reviewer_id = ? AND reviewee_id = ? AND counts_for_rating = 1 AND created_at >= ? LIMIT 1"
  )
    .bind(user.id, listing.seller_id, pairWindowStart)
    .first<{ ok: number }>();
  const countsForRating = recentPair?.ok === 1 ? 0 : 1;

  const ins = await c.env.DB.prepare(
    `INSERT OR IGNORE INTO reviews
       (id, reservation_id, listing_id, reviewer_id, reviewee_id, rating, comment, counts_for_rating, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(newId(), resRow.id, listingId, user.id, listing.seller_id, body.rating, body.body, countsForRating, now)
    .run();

  if ((ins.meta.changes ?? 0) === 0) {
    throw new ApiError("CONFLICT", "You have already reviewed this deal.", 409);
  }

  return c.json({
    ok: true,
    countsForRating: countsForRating === 1,
    message:
      countsForRating === 1
        ? "Review submitted."
        : "Review saved (only one rating per seller counts within 30 days).",
  });
});

/** Seller reports a buyer no-show on their reservation. */
marketplaceRoutes.post("/reservations/:id/no-show", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const reservationId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, noShowSchema);
  const now = nowMs();

  const resRow = await c.env.DB.prepare(
    "SELECT id, listing_id, buyer_id, seller_id FROM reservations WHERE id = ? LIMIT 1"
  )
    .bind(reservationId)
    .first<{ id: string; listing_id: string; buyer_id: string; seller_id: string }>();
  if (!resRow) throw new ApiError("NOT_FOUND", "Reservation not found.", 404);
  if (resRow.seller_id !== user.id) {
    throw new ApiError("FORBIDDEN", "Only the seller can report a no-show.", 403);
  }

  const id = newId();
  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT OR IGNORE INTO no_show_reports
         (id, reservation_id, listing_id, reporter_id, buyer_id, reason, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
    ).bind(id, resRow.id, resRow.listing_id, user.id, resRow.buyer_id, body.reason, now, now),
    c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'report_update', ?, ?, ?, 0, ?)`
    ).bind(
      newId(),
      resRow.buyer_id,
      "No-show reported",
      "A seller reported a no-show on your reservation. You can dispute it from your dashboard.",
      `/listing/${resRow.listing_id}`,
      now
    ),
  ]);

  return c.json({ ok: true, id, message: "No-show report submitted for admin review." }, 201);
});

/** Buyer disputes a no-show report filed against them. */
marketplaceRoutes.post("/no-shows/:id/dispute", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");
  const body = await readJsonBody(c.req.raw, disputeSchema);
  const now = nowMs();

  const row = await c.env.DB.prepare(
    "SELECT id, buyer_id, status FROM no_show_reports WHERE id = ? LIMIT 1"
  )
    .bind(id)
    .first<{ id: string; buyer_id: string; status: string }>();
  if (!row) throw new ApiError("NOT_FOUND", "No-show report not found.", 404);
  if (row.buyer_id !== user.id) {
    throw new ApiError("FORBIDDEN", "Only the reported buyer can dispute this.", 403);
  }
  if (row.status === "upheld" || row.status === "dismissed") {
    throw new ApiError("CONFLICT", "This report has already been resolved.", 409);
  }

  await c.env.DB.prepare(
    "UPDATE no_show_reports SET status = 'disputed', dispute_note = ?, updated_at = ? WHERE id = ?"
  )
    .bind(body.note, now, id)
    .run();

  return c.json({ ok: true, message: "Dispute submitted to moderators." });
});

/** Report a user account for moderation (max 1 open per reporter+user, 5/day IST). */
marketplaceRoutes.post("/users/:id/report", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const targetUserId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, reportSchema);
  const now = nowMs();
  const istDayStart = getIstDayStartMs(now);

  if (targetUserId === user.id) {
    throw new ApiError("FORBIDDEN", "You cannot report your own account.", 403);
  }

  const target = await c.env.DB.prepare("SELECT id, name FROM users WHERE id = ? LIMIT 1")
    .bind(targetUserId)
    .first<{ id: string; name: string }>();
  if (!target) throw new ApiError("NOT_FOUND", "User not found.", 404);

  const todayCount = await c.env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM reports WHERE reporter_id = ? AND created_at >= ?"
  )
    .bind(user.id, istDayStart)
    .first<{ cnt: number }>();
  if ((todayCount?.cnt ?? 0) >= MARKETPLACE_RULES.MAX_REPORTS_PER_USER_PER_DAY_IST) {
    throw new ApiError(
      "RATE_LIMITED",
      `Daily report limit reached (max ${MARKETPLACE_RULES.MAX_REPORTS_PER_USER_PER_DAY_IST} per day). Try again tomorrow.`,
      429
    );
  }

  try {
    await c.env.DB.prepare(
      `INSERT INTO reports (id, college_id, reporter_id, listing_id, reported_user_id, reason, details, status, created_at, updated_at)
       VALUES (?, ?, ?, NULL, ?, ?, ?, 'open', ?, ?)`
    )
      .bind(newId(), user.collegeId || DEFAULT_COLLEGE_ID, user.id, targetUserId, body.reason, body.details ?? null, now, now)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (/UNIQUE constraint failed/i.test(msg)) {
      throw new ApiError("CONFLICT", "You have already reported this.", 409);
    }
    throw err;
  }

  const adminUrl = `${new URL(c.req.url).origin}/admin`;
  const emailPromise = sendAdminReportAlertEmail(c.env, {
    reportType: "user",
    targetLabel: target.name,
    reason: body.reason,
    details: body.details,
    adminUrl,
  });
  try {
    c.executionCtx.waitUntil(emailPromise);
  } catch {
    await emailPromise;
  }

  return c.json({ ok: true, message: "Thanks. Our moderators will review this user report." });
});

// ---------------------------------------------------------------------------
// Public Stats, Profile Summary & Lazy Maintenance
// ---------------------------------------------------------------------------

marketplaceRoutes.get("/stats/public", async (c) => {
  const [active, students, matched, sold] = await Promise.all([
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM listings WHERE status = 'available' AND removed_at IS NULL AND deleted_at IS NULL").first<{ cnt: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM users WHERE status = 'active'").first<{ cnt: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM requests WHERE status = 'fulfilled' AND removed_at IS NULL").first<{ cnt: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM listings WHERE status = 'sold' AND removed_at IS NULL AND deleted_at IS NULL").first<{ cnt: number }>(),
  ]);
  return c.json({
    activeListings: active?.cnt ?? 0,
    students: students?.cnt ?? 0,
    matchedRequests: matched?.cnt ?? 0,
    itemsSold: sold?.cnt ?? 0,
  });
});

marketplaceRoutes.get("/profiles/:id/summary", async (c) => {
  const row = await c.env.DB.prepare(
    `SELECT u.id, u.name, u.avatar_url, h.name AS hostel_name
     FROM users u
     LEFT JOIN hostels h ON h.id = u.hostel_id
     WHERE u.id = ? LIMIT 1`
  )
    .bind(c.req.param("id"))
    .first<{ id: string; name: string; avatar_url: string | null; hostel_name: string | null }>();
  if (!row) return c.json({ profile: null });
  return c.json({
    profile: {
      id: row.id,
      name: row.name,
      avatarUrl: row.avatar_url,
      hostelName: row.hostel_name,
    },
  });
});

marketplaceRoutes.post("/maintenance/run", async (c) => {
  const now = nowMs();
  const expiredRes = await c.env.DB.prepare(
    "UPDATE listings SET status = 'available', reserved_by = NULL, reserved_until = NULL, updated_at = ? WHERE status = 'reserved' AND reserved_until IS NOT NULL AND reserved_until <= ?"
  )
    .bind(now, now)
    .run();
  await c.env.DB.prepare(
    "UPDATE reservations SET status = 'expired', updated_at = ? WHERE status = 'active' AND expires_at <= ?"
  )
    .bind(now, now)
    .run();
  return c.json({
    expiredReservations: expiredRes.meta.changes ?? 0,
    expiredRequests: 0,
    staleNotified: 0,
  });
});
