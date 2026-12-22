import { Hono } from "hono";
import { z } from "zod";
import type { AppVariables, Env } from "../types";
import { MARKETPLACE_RULES } from "../types";
import { newId, nowMs } from "../lib/db";
import { ApiError } from "../lib/errors";
import { getSessionUser, isAdminUser, requireActiveUser } from "../lib/session";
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

function requireAdmin(user: ReturnType<typeof requireActiveUser>, env: Env) {
  if (!isAdminUser(user, env)) {
    throw new ApiError("FORBIDDEN", "Admin access required.", 403);
  }
  return user;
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
// Admin moderation (strictly role === 'admin')
// ---------------------------------------------------------------------------

accountRoutes.get("/admin/reports", async (c) => {
  requireAdmin(requireActiveUser(await getSessionUser(c)), c.env);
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
  requireAdmin(requireActiveUser(await getSessionUser(c)), c.env);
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
  requireAdmin(requireActiveUser(await getSessionUser(c)), c.env);
  await c.env.DB.prepare(
    "UPDATE listings SET status = 'paused', updated_at = ? WHERE id = ?"
  )
    .bind(nowMs(), c.req.param("id"))
    .run();
  return c.json({ ok: true, message: "Listing hidden." });
});

/** Admin: block (suspend) or unblock a user account. Blocking immediately revokes all sessions. */
accountRoutes.post("/admin/users/:id/block", async (c) => {
  requireAdmin(requireActiveUser(await getSessionUser(c)), c.env);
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
  requireAdmin(requireActiveUser(await getSessionUser(c)), c.env);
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
  requireAdmin(requireActiveUser(await getSessionUser(c)), c.env);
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
  requireAdmin(requireActiveUser(await getSessionUser(c)), c.env);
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
