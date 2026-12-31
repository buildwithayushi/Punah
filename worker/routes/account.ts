import { Hono } from "hono";
import { z } from "zod";
import type { AppVariables, Env } from "../types";
import { MARKETPLACE_RULES, REMOVAL_REASONS } from "../types";
import { newId, nowMs } from "../lib/db";
import { ApiError } from "../lib/errors";
import {
  getAdminModeMaxSessionAgeMs,
  getAdminModeTtlMs,
  getSessionUser,
  isAdminUser,
  requireActiveUser,
  requireAdminMode,
} from "../lib/session";
import { readJsonBody } from "../lib/validation";
import { hydrateListings, LISTING_SELECT_BASE, type RawListingRow } from "../lib/listingQuery";

const resolveReportSchema = z.object({
  action: z.enum(["remove", "dismiss"]),
});

const resolveNoShowSchema = z.object({
  action: z.enum(["uphold", "dismiss"]),
});

const blockUserSchema = z.object({
  blocked: z.boolean(),
});

const removeSchema = z.object({
  reason: z.enum(REMOVAL_REASONS),
  note: z.string().trim().max(200).optional(),
});

const restoreSchema = z.object({
  note: z.string().trim().max(200).optional(),
});

function formatModerationReason(reason: string, note?: string): string {
  const cleanNote = note?.trim();
  return cleanNote ? `${reason}: ${cleanNote}` : reason;
}

export const accountRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// ---------------------------------------------------------------------------
// Notifications (user-scoped)
// ---------------------------------------------------------------------------

accountRoutes.get("/notifications", async (c) => {
  const user = await getSessionUser(c);
  if (!user) return c.json({ notifications: [] });

  const limit = Math.min(100, Math.max(1, Number.parseInt(c.req.query("limit") ?? "50", 10) || 50));
  const rows = await c.env.DB.prepare(
    `SELECT id, type, title, body, link_path, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ?`
  )
    .bind(user.id, limit)
    .all<{
      id: string;
      type: string;
      title: string;
      body: string;
      link_path: string | null;
      is_read: number;
      created_at: number;
    }>();

  return c.json({
    notifications: (rows.results ?? []).map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      body: r.body,
      link: r.link_path ?? undefined,
      read: r.is_read === 1,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  });
});

accountRoutes.get("/notifications/unread-count", async (c) => {
  const user = await getSessionUser(c);
  if (!user) return c.json({ count: 0 });
  const row = await c.env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0"
  )
    .bind(user.id)
    .first<{ cnt: number }>();
  return c.json({ count: row?.cnt ?? 0 });
});

accountRoutes.patch("/notifications/:id/read", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  await c.env.DB.prepare(
    "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?"
  )
    .bind(c.req.param("id"), user.id)
    .run();
  return c.json({ ok: true });
});

accountRoutes.post("/notifications/read-all", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  await c.env.DB.prepare(
    "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0"
  )
    .bind(user.id)
    .run();
  return c.json({ ok: true });
});

accountRoutes.get("/notifications/availability-check/:listingId", async (c) => {
  const user = await getSessionUser(c);
  if (!user) return c.json({ pending: false });
  const row = await c.env.DB.prepare(
    `SELECT 1 AS ok
     FROM notifications
     WHERE user_id = ? AND type = 'listing_still_available_check' AND link_path = ? AND is_read = 0
     LIMIT 1`
  )
    .bind(user.id, `/listing/${c.req.param("listingId")}`)
    .first<{ ok: number }>();
  return c.json({ pending: row?.ok === 1 });
});

// ---------------------------------------------------------------------------
// Dashboard counts & user's reservations
// ---------------------------------------------------------------------------

accountRoutes.get("/dashboard/counts", async (c) => {
  const user = await getSessionUser(c);
  if (!user) {
    return c.json({
      activeListings: 0,
      saved: 0,
      activeReservations: 0,
      unreadNotifications: 0,
      openRequests: 0,
    });
  }
  const now = nowMs();

  const [listings, saved, reservations, unread, requests] = await Promise.all([
    c.env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM listings WHERE seller_id = ? AND status IN ('available', 'reserved')"
    )
      .bind(user.id)
      .first<{ cnt: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM saved_listings WHERE user_id = ?")
      .bind(user.id)
      .first<{ cnt: number }>(),
    c.env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM reservations WHERE status = 'active' AND expires_at > ? AND (buyer_id = ? OR seller_id = ?)"
    )
      .bind(now, user.id, user.id)
      .first<{ cnt: number }>(),
    c.env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0"
    )
      .bind(user.id)
      .first<{ cnt: number }>(),
    c.env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM requests WHERE user_id = ? AND status = 'open'"
    )
      .bind(user.id)
      .first<{ cnt: number }>(),
  ]);

  return c.json({
    activeListings: listings?.cnt ?? 0,
    saved: saved?.cnt ?? 0,
    activeReservations: reservations?.cnt ?? 0,
    unreadNotifications: unread?.cnt ?? 0,
    openRequests: requests?.cnt ?? 0,
  });
});

accountRoutes.get("/reservations/mine", async (c) => {
  const user = await getSessionUser(c);
  if (!user) return c.json({ reservations: [] });

  const rowsRes = await c.env.DB.prepare(
    `SELECT
       r.id, r.listing_id, r.buyer_id, r.seller_id, r.status,
       r.meetup_point, r.meetup_note, r.expires_at, r.created_at,
       u.name AS buyer_name, h.name AS buyer_hostel
     FROM reservations r
     INNER JOIN users u ON u.id = r.buyer_id
     LEFT JOIN hostels h ON h.id = u.hostel_id
     WHERE r.buyer_id = ? OR r.seller_id = ?
     ORDER BY r.created_at DESC
     LIMIT 60`
  )
    .bind(user.id, user.id)
    .all<{
      id: string;
      listing_id: string;
      buyer_id: string;
      seller_id: string;
      status: string;
      meetup_point: string | null;
      meetup_note: string | null;
      expires_at: number;
      created_at: number;
      buyer_name: string;
      buyer_hostel: string | null;
    }>();

  const rows = rowsRes.results ?? [];
  const listingIds = Array.from(new Set(rows.map((r) => r.listing_id)));
  const listingMap = new Map<string, Awaited<ReturnType<typeof hydrateListings>>[number]>();

  if (listingIds.length > 0) {
    const placeholders = listingIds.map(() => "?").join(", ");
    const lRes = await c.env.DB.prepare(
      `${LISTING_SELECT_BASE} WHERE l.id IN (${placeholders})`
    )
      .bind(...listingIds)
      .all<RawListingRow>();
    const hydrated = await hydrateListings(c.env, lRes.results ?? [], user.id);
    for (const l of hydrated) listingMap.set(l.id, l);
  }

  return c.json({
    reservations: rows.map((r) => ({
      id: r.id,
      listingId: r.listing_id,
      buyerId: r.buyer_id,
      status: r.status,
      role: r.buyer_id === user.id ? "buyer" : "seller",
      meetupPoint: r.meetup_point,
      meetupTimeNote: r.meetup_note,
      expiresAt: new Date(r.expires_at).toISOString(),
      createdAt: new Date(r.created_at).toISOString(),
      listing: listingMap.get(r.listing_id) ?? null,
      counterpart: {
        id: r.buyer_id,
        name: r.buyer_name,
        hostel: r.buyer_hostel,
      },
    })),
  });
});

// ---------------------------------------------------------------------------
// Admin mode (server-side session state, never controlled by client flags)
// ---------------------------------------------------------------------------

accountRoutes.post("/admin/mode/enter", async (c) => {
  const user = await getSessionUser(c);
  if (!user || user.status !== "active" || !isAdminUser(user, c.env) || !user.sessionTokenHash) {
    throw new ApiError("FORBIDDEN", "Admin access required.", 403);
  }

  const now = nowMs();
  const maxSessionAgeMs = getAdminModeMaxSessionAgeMs(c.env);
  if (user.sessionCreatedAt == null || now - user.sessionCreatedAt >= maxSessionAgeMs) {
    throw new ApiError(
      "REAUTH_REQUIRED",
      "Your session is older than 12 hours. Please sign in again to enter admin mode.",
      403
    );
  }

  const adminModeUntil = now + getAdminModeTtlMs(c.env);
  await c.env.DB.prepare("UPDATE sessions SET admin_mode_until = ? WHERE token_hash = ?")
    .bind(adminModeUntil, user.sessionTokenHash)
    .run();

  return c.json({ ok: true, adminModeActive: true, adminModeUntil });
});

accountRoutes.post("/admin/mode/exit", async (c) => {
  const user = await getSessionUser(c);
  if (!user || user.status !== "active" || !isAdminUser(user, c.env)) {
    throw new ApiError("FORBIDDEN", "Admin access required.", 403);
  }
  if (user.sessionTokenHash) {
    await c.env.DB.prepare("UPDATE sessions SET admin_mode_until = NULL WHERE token_hash = ?")
      .bind(user.sessionTokenHash)
      .run();
  }
  return c.json({ ok: true, adminModeActive: false, adminModeUntil: null });
});

// ---------------------------------------------------------------------------
// Admin listing & request soft-removal / restore + removed queue
// ---------------------------------------------------------------------------

accountRoutes.post("/admin/listings/:id/remove", async (c) => {
  const { user: admin, adminModeUntil } = await requireAdminMode(await getSessionUser(c), c.env);
  const listingId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, removeSchema);
  const fullReason = formatModerationReason(body.reason, body.note);
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, title, status, removed_at FROM listings WHERE id = ? AND deleted_at IS NULL LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; title: string; status: string; removed_at: number | null }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (listing.removed_at != null) {
    return c.json({ ok: true, id: listingId, alreadyRemoved: true, removalReason: fullReason, adminModeUntil });
  }

  const activeRes = await c.env.DB.prepare(
    "SELECT id, buyer_id FROM reservations WHERE listing_id = ? AND status = 'active'"
  )
    .bind(listingId)
    .all<{ id: string; buyer_id: string }>();

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `UPDATE listings
       SET removed_at = ?, removed_by = ?, removal_reason = ?,
           status = CASE WHEN status = 'reserved' THEN 'available' ELSE status END,
           reserved_by = NULL, reserved_until = NULL, updated_at = ?
       WHERE id = ?`
    ).bind(now, admin.id, fullReason, now, listingId),
    c.env.DB.prepare(
      `INSERT INTO moderation_actions (id, admin_id, action, target_type, target_id, reason, created_at)
       VALUES (?, ?, 'remove_listing', 'listing', ?, ?, ?)`
    ).bind(newId(), admin.id, listingId, fullReason, now),
    c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'moderation', ?, ?, ?, 0, ?)`
    ).bind(
      newId(),
      listing.seller_id,
      "Listing removed by moderator",
      `Your listing "${listing.title}" was removed. Reason: ${fullReason}. To appeal or ask questions, visit /contact.`,
      `/listing/${listingId}`,
      now
    ),
  ];

  const activeReservations = activeRes.results ?? [];
  if (activeReservations.length > 0) {
    stmts.push(
      c.env.DB.prepare(
        "UPDATE reservations SET status = 'cancelled', updated_at = ? WHERE listing_id = ? AND status = 'active'"
      ).bind(now, listingId)
    );
    for (const r of activeReservations) {
      stmts.push(
        c.env.DB.prepare(
          `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
           VALUES (?, ?, 'released', ?, ?, ?, 0, ?)`
        ).bind(
          newId(),
          r.buyer_id,
          "Reservation cancelled",
          `Your reservation for "${listing.title}" was cancelled because the listing was removed by a moderator.`,
          "/contact",
          now
        )
      );
    }
  }

  await c.env.DB.batch(stmts);
  return c.json({
    ok: true,
    id: listingId,
    removedAt: new Date(now).toISOString(),
    removalReason: fullReason,
    cancelledReservations: activeReservations.length,
    adminModeUntil,
  });
});

accountRoutes.post("/admin/listings/:id/restore", async (c) => {
  const { user: admin, adminModeUntil } = await requireAdminMode(await getSessionUser(c), c.env);
  const listingId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, restoreSchema).catch(() => ({ note: undefined }));
  const reason = body.note?.trim() || "Restored by moderator";
  const now = nowMs();

  const listing = await c.env.DB.prepare(
    "SELECT id, seller_id, title, removed_at FROM listings WHERE id = ? AND deleted_at IS NULL LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; title: string; removed_at: number | null }>();
  if (!listing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);

  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE listings SET removed_at = NULL, removed_by = NULL, removal_reason = NULL, updated_at = ? WHERE id = ?"
    ).bind(now, listingId),
    c.env.DB.prepare(
      `INSERT INTO moderation_actions (id, admin_id, action, target_type, target_id, reason, created_at)
       VALUES (?, ?, 'restore_listing', 'listing', ?, ?, ?)`
    ).bind(newId(), admin.id, listingId, reason, now),
    c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'moderation', ?, ?, ?, 0, ?)`
    ).bind(
      newId(),
      listing.seller_id,
      "Listing restored",
      `Your listing "${listing.title}" has been restored by a moderator and is visible again.`,
      `/listing/${listingId}`,
      now
    ),
  ]);

  return c.json({ ok: true, id: listingId, adminModeUntil });
});

accountRoutes.post("/admin/requests/:id/remove", async (c) => {
  const { user: admin, adminModeUntil } = await requireAdminMode(await getSessionUser(c), c.env);
  const requestId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, removeSchema);
  const fullReason = formatModerationReason(body.reason, body.note);
  const now = nowMs();

  const reqRow = await c.env.DB.prepare(
    "SELECT id, user_id, title, removed_at FROM requests WHERE id = ? LIMIT 1"
  )
    .bind(requestId)
    .first<{ id: string; user_id: string; title: string; removed_at: number | null }>();
  if (!reqRow) throw new ApiError("NOT_FOUND", "Request not found.", 404);
  if (reqRow.removed_at != null) {
    return c.json({ ok: true, id: requestId, alreadyRemoved: true, removalReason: fullReason, adminModeUntil });
  }

  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE requests SET removed_at = ?, removed_by = ?, removal_reason = ?, updated_at = ? WHERE id = ?"
    ).bind(now, admin.id, fullReason, now, requestId),
    c.env.DB.prepare(
      `INSERT INTO moderation_actions (id, admin_id, action, target_type, target_id, reason, created_at)
       VALUES (?, ?, 'remove_request', 'request', ?, ?, ?)`
    ).bind(newId(), admin.id, requestId, fullReason, now),
    c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'moderation', ?, ?, ?, 0, ?)`
    ).bind(
      newId(),
      reqRow.user_id,
      "Request removed by moderator",
      `Your request "${reqRow.title}" was removed. Reason: ${fullReason}. To appeal or ask questions, visit /contact.`,
      "/contact",
      now
    ),
  ]);

  return c.json({
    ok: true,
    id: requestId,
    removedAt: new Date(now).toISOString(),
    removalReason: fullReason,
    adminModeUntil,
  });
});

accountRoutes.post("/admin/requests/:id/restore", async (c) => {
  const { user: admin, adminModeUntil } = await requireAdminMode(await getSessionUser(c), c.env);
  const requestId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, restoreSchema).catch(() => ({ note: undefined }));
  const reason = body.note?.trim() || "Restored by moderator";
  const now = nowMs();

  const reqRow = await c.env.DB.prepare(
    "SELECT id, user_id, title FROM requests WHERE id = ? LIMIT 1"
  )
    .bind(requestId)
    .first<{ id: string; user_id: string; title: string }>();
  if (!reqRow) throw new ApiError("NOT_FOUND", "Request not found.", 404);

  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE requests SET removed_at = NULL, removed_by = NULL, removal_reason = NULL, updated_at = ? WHERE id = ?"
    ).bind(now, requestId),
    c.env.DB.prepare(
      `INSERT INTO moderation_actions (id, admin_id, action, target_type, target_id, reason, created_at)
       VALUES (?, ?, 'restore_request', 'request', ?, ?, ?)`
    ).bind(newId(), admin.id, requestId, reason, now),
    c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'moderation', ?, ?, ?, 0, ?)`
    ).bind(
      newId(),
      reqRow.user_id,
      "Request restored",
      `Your request "${reqRow.title}" has been restored by a moderator and is visible again.`,
      "/requests",
      now
    ),
  ]);

  return c.json({ ok: true, id: requestId, adminModeUntil });
});

accountRoutes.get("/admin/removed", async (c) => {
  const { adminModeUntil } = await requireAdminMode(await getSessionUser(c), c.env);

  const [listingsRes, requestsRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT l.id, l.title, l.price, l.removed_at, l.removal_reason, u.name AS owner_name, cat.name AS category_name
       FROM listings l
       LEFT JOIN users u ON u.id = l.seller_id
       LEFT JOIN categories cat ON cat.id = l.category_id
       WHERE l.removed_at IS NOT NULL AND l.deleted_at IS NULL
       ORDER BY l.removed_at DESC
       LIMIT 100`
    ).all<{
      id: string;
      title: string;
      price: number;
      removed_at: number;
      removal_reason: string | null;
      owner_name: string | null;
      category_name: string | null;
    }>(),
    c.env.DB.prepare(
      `SELECT r.id, r.title, r.max_budget, r.removed_at, r.removal_reason, u.name AS owner_name, cat.name AS category_name
       FROM requests r
       LEFT JOIN users u ON u.id = r.user_id
       LEFT JOIN categories cat ON cat.id = r.category_id
       WHERE r.removed_at IS NOT NULL
       ORDER BY r.removed_at DESC
       LIMIT 100`
    ).all<{
      id: string;
      title: string;
      max_budget: number | null;
      removed_at: number;
      removal_reason: string | null;
      owner_name: string | null;
      category_name: string | null;
    }>(),
  ]);

  return c.json({
    listings: (listingsRes.results ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      price: Number(r.price),
      category: r.category_name ?? "",
      ownerName: r.owner_name ?? "Student",
      removedAt: new Date(r.removed_at).toISOString(),
      removalReason: r.removal_reason ?? "",
    })),
    requests: (requestsRes.results ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      budget: Number(r.max_budget ?? 0),
      category: r.category_name ?? "",
      ownerName: r.owner_name ?? "Student",
      removedAt: new Date(r.removed_at).toISOString(),
      removalReason: r.removal_reason ?? "",
    })),
    adminModeUntil,
  });
});

// ---------------------------------------------------------------------------
// Admin moderation (strictly role === 'admin' AND admin mode active)
// ---------------------------------------------------------------------------

accountRoutes.get("/admin/reports", async (c) => {
  await requireAdminMode(await getSessionUser(c), c.env);
  const rows = await c.env.DB.prepare(
    `SELECT r.id, r.listing_id, r.reported_user_id, r.reporter_id,
            rep.name AS reporter_name,
            l.title AS listing_title,
            u.name AS reported_user_name,
            r.reason, r.details, r.status, r.created_at
     FROM reports r
     LEFT JOIN users rep ON rep.id = r.reporter_id
     LEFT JOIN listings l ON l.id = r.listing_id
     LEFT JOIN users u ON u.id = r.reported_user_id
     ORDER BY r.created_at DESC
     LIMIT 150`
  ).all<{
    id: string;
    listing_id: string | null;
    reported_user_id: string | null;
    reporter_id: string;
    reporter_name: string | null;
    listing_title: string | null;
    reported_user_name: string | null;
    reason: string;
    details: string | null;
    status: string;
    created_at: number;
  }>();

  return c.json({
    reports: (rows.results ?? []).map((r) => ({
      id: r.id,
      listingId: r.listing_id,
      reportedUserId: r.reported_user_id,
      reporterId: r.reporter_id,
      reporterName: r.reporter_name ?? "Student",
      listingTitle: r.listing_title,
      reportedUserName: r.reported_user_name,
      reason: r.reason,
      details: r.details,
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  });
});

accountRoutes.post("/admin/reports/:id/resolve", async (c) => {
  await requireAdminMode(await getSessionUser(c), c.env);
  const id = c.req.param("id");
  const body = await readJsonBody(c.req.raw, resolveReportSchema);
  const now = nowMs();

  const report = await c.env.DB.prepare(
    "SELECT id, reporter_id, listing_id FROM reports WHERE id = ? LIMIT 1"
  )
    .bind(id)
    .first<{ id: string; reporter_id: string; listing_id: string | null }>();
  if (!report) throw new ApiError("NOT_FOUND", "Report not found.", 404);

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      "UPDATE reports SET status = ?, updated_at = ? WHERE id = ?"
    ).bind(body.action === "remove" ? "resolved" : "dismissed", now, id),
    c.env.DB.prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, link_path, is_read, created_at)
       VALUES (?, ?, 'report_update', ?, ?, ?, 0, ?)`
    ).bind(
      newId(),
      report.reporter_id,
      "Report reviewed",
      body.action === "remove"
        ? "A listing you reported has been paused by moderators."
        : "Your report was reviewed and dismissed.",
      report.listing_id ? `/listing/${report.listing_id}` : null,
      now
    ),
  ];

  if (body.action === "remove" && report.listing_id) {
    stmts.push(
      c.env.DB.prepare("UPDATE listings SET status = 'paused', updated_at = ? WHERE id = ?").bind(
        now,
        report.listing_id
      )
    );
  }

  await c.env.DB.batch(stmts);
  return c.json({ ok: true, message: "Report updated." });
});

/** Admin: hide (pause/soft-hide) any listing. */
accountRoutes.post("/admin/listings/:id/hide", async (c) => {
  await requireAdminMode(await getSessionUser(c), c.env);
  await c.env.DB.prepare(
    "UPDATE listings SET status = 'paused', updated_at = ? WHERE id = ?"
  )
    .bind(nowMs(), c.req.param("id"))
    .run();
  return c.json({ ok: true, message: "Listing hidden." });
});

/** Admin: block (suspend) or unblock a user account. Blocking immediately revokes all sessions. */
accountRoutes.post("/admin/users/:id/block", async (c) => {
  await requireAdminMode(await getSessionUser(c), c.env);
  const userId = c.req.param("id");
  const body = await readJsonBody(c.req.raw, blockUserSchema);

  if (body.blocked) {
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").bind(userId),
      c.env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
    ]);
  } else {
    await c.env.DB.prepare("UPDATE users SET status = 'active' WHERE id = ?")
      .bind(userId)
      .run();
  }
  return c.json({ ok: true, message: body.blocked ? "User blocked and signed out." : "User unblocked." });
});

/** Admin: list pending and disputed no-show reports. */
accountRoutes.get("/admin/no-shows", async (c) => {
  await requireAdminMode(await getSessionUser(c), c.env);
  const rows = await c.env.DB.prepare(
    `SELECT n.id, n.reservation_id, n.listing_id, n.buyer_id, n.reason, n.status, n.dispute_note, n.created_at,
            u.name AS buyer_name, l.title AS listing_title
     FROM no_show_reports n
     LEFT JOIN users u ON u.id = n.buyer_id
     LEFT JOIN listings l ON l.id = n.listing_id
     WHERE n.status IN ('pending', 'disputed')
     ORDER BY n.created_at DESC
     LIMIT 100`
  ).all<{
    id: string;
    reservation_id: string;
    listing_id: string;
    buyer_id: string;
    reason: string;
    status: string;
    dispute_note: string | null;
    created_at: number;
    buyer_name: string | null;
    listing_title: string | null;
  }>();

  return c.json({
    noShows: (rows.results ?? []).map((r) => ({
      id: r.id,
      reservationId: r.reservation_id,
      listingId: r.listing_id,
      buyerId: r.buyer_id,
      buyerName: r.buyer_name ?? "Student",
      listingTitle: r.listing_title ?? "Listing",
      reason: r.reason,
      status: r.status,
      disputeNote: r.dispute_note,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  });
});

/** Admin: uphold or dismiss a no-show report. 3 upheld -> 7-day reserve block. */
accountRoutes.post("/admin/no-shows/:id/resolve", async (c) => {
  await requireAdminMode(await getSessionUser(c), c.env);
  const id = c.req.param("id");
  const body = await readJsonBody(c.req.raw, resolveNoShowSchema);
  const now = nowMs();

  const row = await c.env.DB.prepare(
    "SELECT id, buyer_id FROM no_show_reports WHERE id = ? LIMIT 1"
  )
    .bind(id)
    .first<{ id: string; buyer_id: string }>();
  if (!row) throw new ApiError("NOT_FOUND", "No-show report not found.", 404);

  const nextStatus = body.action === "uphold" ? "upheld" : "dismissed";
  await c.env.DB.prepare(
    "UPDATE no_show_reports SET status = ?, updated_at = ? WHERE id = ?"
  )
    .bind(nextStatus, now, id)
    .run();

  let blockedUntil: number | null = null;
  if (body.action === "uphold") {
    const upheldRow = await c.env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM no_show_reports WHERE buyer_id = ? AND status = 'upheld'"
    )
      .bind(row.buyer_id)
      .first<{ cnt: number }>();

    if ((upheldRow?.cnt ?? 0) >= MARKETPLACE_RULES.NO_SHOW_UPHELD_THRESHOLD) {
      blockedUntil = now + MARKETPLACE_RULES.NO_SHOW_BLOCK_DURATION_MS;
      await c.env.DB.prepare("UPDATE users SET reserve_blocked_until = ? WHERE id = ?")
        .bind(blockedUntil, row.buyer_id)
        .run();
    }
  }

  return c.json({
    ok: true,
    blockedUntil,
    message: blockedUntil
      ? "No-show upheld. Buyer is blocked from reserving for 7 days."
      : `No-show report ${nextStatus}.`,
  });
});

accountRoutes.get("/admin/counts", async (c) => {
  await requireAdminMode(await getSessionUser(c), c.env);
  const [openReports, students, categories] = await Promise.all([
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM reports WHERE status = 'open'").first<{ cnt: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM users WHERE status = 'active'").first<{ cnt: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt FROM categories").first<{ cnt: number }>(),
  ]);
  return c.json({
    openReports: openReports?.cnt ?? 0,
    students: students?.cnt ?? 0,
    categories: categories?.cnt ?? 0,
  });
});
