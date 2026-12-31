import { Hono } from "hono";
import { z } from "zod";
import type { AppVariables, Env } from "../types";
import { MARKETPLACE_RULES } from "../types";
import { newId, nowMs } from "../lib/db";
import { ApiError } from "../lib/errors";
import { getSessionUser, isAdminUser, requireActiveUser } from "../lib/session";
import { getIstDayStartMs } from "../lib/reservationRules";
import { stripJpegMetadata } from "../lib/imageSanitize";
import { readJsonBody } from "../lib/validation";
import {
  buildImageUrl,
  buildSafeFtsQuery,
  fetchListingById,
  hydrateListings,
  LISTING_SELECT_BASE,
  type RawListingRow,
} from "../lib/listingQuery";

const DEFAULT_COLLEGE_ID = "00000000-0000-0000-0000-000000000001";
const MAX_IMAGE_BYTES = MARKETPLACE_RULES.MAX_IMAGE_BYTES; // 1 MB
const ALLOWED_IMAGE_TYPES = new Set(["image/webp", "image/jpeg", "image/png"]);

/** Verify real file magic bytes so spoofed MIME types are rejected server-side. */
function detectImageType(buf: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

const conditionEnum = z.enum(["New", "Like New", "Good", "Fair"]);

const createListingSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(1).max(60),
  description: z.string().trim().max(2000).default(""),
  price: z.number().int().min(1).max(MARKETPLACE_RULES.MAX_LISTING_PRICE),
  originalPrice: z.number().int().min(1).max(MARKETPLACE_RULES.MAX_LISTING_PRICE).nullable().optional(),
  condition: conditionEnum,
  pickupPoint: z.string().trim().min(1).max(120),
});

const updateListingSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(2000).optional(),
  condition: conditionEnum.optional(),
  price: z.number().int().min(1).max(MARKETPLACE_RULES.MAX_LISTING_PRICE).optional(),
  originalPrice: z.number().int().min(1).max(MARKETPLACE_RULES.MAX_LISTING_PRICE).nullable().optional(),
  pickupPoint: z.string().trim().min(1).max(120).optional(),
});

const pauseListingSchema = z.object({
  paused: z.boolean(),
});

async function resolveCategoryId(db: D1Database, categoryName: string): Promise<string | null> {
  const row = await db
    .prepare("SELECT id FROM categories WHERE name = ? LIMIT 1")
    .bind(categoryName)
    .first<{ id: string }>();
  return row?.id ?? null;
}

export const listingRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

/** Public reference list of categories. */
listingRoutes.get("/categories", async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT id, name, slug, position FROM categories ORDER BY position ASC"
  ).all<{ id: string; name: string; slug: string; position: number }>();
  return c.json({ categories: rows.results ?? [] });
});

/** Browse / search / filter listings with lazy expiry and batched images. */
listingRoutes.get("/listings", async (c) => {
  const viewer = await getSessionUser(c);
  const query = c.req.query();

  const isAdmin = viewer ? isAdminUser(viewer, c.env) : false;
  const viewingOwn = Boolean(viewer && query.sellerId && query.sellerId === viewer.id);
  const where: string[] = ["l.deleted_at IS NULL", "l.removed_at IS NULL"];
  if (!isAdmin && !viewingOwn) {
    where.push("u.status = 'active'");
  }
  const params: unknown[] = [];

  if (query.sellerId) {
    where.push("l.seller_id = ?");
    params.push(query.sellerId);
  }

  if (query.ids !== undefined) {
    const idList = query.ids
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 100);
    if (idList.length === 0) {
      return c.json({ listings: [] });
    }
    where.push(`l.id IN (${idList.map(() => "?").join(", ")})`);
    params.push(...idList);
  }

  if (query.query && query.query.trim()) {
    const ftsExpr = buildSafeFtsQuery(query.query);
    if (ftsExpr) {
      where.push(
        "l.rowid IN (SELECT rowid FROM listings_fts WHERE listings_fts MATCH ?)"
      );
      params.push(ftsExpr);
    }
  }

  if (query.category && query.category !== "All") {
    where.push("c.name = ?");
    params.push(query.category);
  }

  if (query.conditions) {
    const conds = query.conditions
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (conds.length > 0) {
      where.push(`l.condition IN (${conds.map(() => "?").join(", ")})`);
      params.push(...conds);
    }
  }

  if (query.statuses) {
    const stats = query.statuses
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (stats.length > 0) {
      where.push(`l.status IN (${stats.map(() => "?").join(", ")})`);
      params.push(...stats);
    }
  } else if (query.showSold !== "1" && query.showSold !== "true") {
    where.push("l.status NOT IN ('sold', 'paused')");
  }

  if (query.hostelId && query.hostelId !== "all") {
    where.push("u.hostel_id = ?");
    params.push(query.hostelId);
  }

  if (query.minPrice !== undefined && query.minPrice !== "") {
    const n = Number(query.minPrice);
    if (!Number.isFinite(n) || n < 0 || n > MARKETPLACE_RULES.MAX_LISTING_PRICE) {
      throw new ApiError("VALIDATION_ERROR", "Invalid minimum price.", 400);
    }
    where.push("l.price >= ?");
    params.push(Math.floor(n));
  }

  if (query.maxPrice !== undefined && query.maxPrice !== "") {
    const n = Number(query.maxPrice);
    if (!Number.isFinite(n) || n < 0 || n > MARKETPLACE_RULES.MAX_LISTING_PRICE) {
      throw new ApiError("VALIDATION_ERROR", "Invalid maximum price.", 400);
    }
    where.push("l.price <= ?");
    params.push(Math.floor(n));
  }

  let orderBy = "l.created_at DESC";
  if (query.sort === "price_asc") orderBy = "l.price ASC, l.created_at DESC";
  else if (query.sort === "price_desc") orderBy = "l.price DESC, l.created_at DESC";

  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit ?? "60", 10) || 60));
  const offset = Math.max(0, Number.parseInt(query.offset ?? "0", 10) || 0);

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const sql = `${LISTING_SELECT_BASE} ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`;

  const result = await c.env.DB.prepare(sql)
    .bind(...params, limit, offset)
    .all<RawListingRow>();

  const listings = await hydrateListings(c.env, result.results ?? [], viewer?.id ?? null, isAdmin);
  return c.json({ listings });
});

/** Single listing detail (404 for hidden/deleted/removed/suspended-seller listings to others). */
listingRoutes.get("/listings/:id", async (c) => {
  const viewer = await getSessionUser(c);
  const canSeeRemoved = Boolean(
    viewer && isAdminUser(viewer, c.env) && viewer.adminModeUntil && viewer.adminModeUntil > nowMs()
  );
  const listing = await fetchListingById(
    c.env,
    c.req.param("id"),
    viewer?.id ?? null,
    canSeeRemoved
  );
  if (!listing) {
    throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  }
  return c.json({ listing });
});

/** Create listing for signed-in active user (never trusts client seller_id). */
listingRoutes.post("/listings", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const body = await readJsonBody(c.req.raw, createListingSchema);
  const categoryId = await resolveCategoryId(c.env.DB, body.category);

  const now = nowMs();
  const istDayStart = getIstDayStartMs(now);

  // Rule: max 5 new listings per user per calendar day (IST)
  const todayRow = await c.env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM listings WHERE seller_id = ? AND created_at >= ?"
  )
    .bind(user.id, istDayStart)
    .first<{ cnt: number }>();
  if ((todayRow?.cnt ?? 0) >= MARKETPLACE_RULES.MAX_LISTINGS_PER_USER_PER_DAY_IST) {
    throw new ApiError(
      "RATE_LIMITED",
      `Daily listing limit reached (max ${MARKETPLACE_RULES.MAX_LISTINGS_PER_USER_PER_DAY_IST} per day). Try again tomorrow.`,
      429
    );
  }

  const id = newId();

  await c.env.DB.prepare(
    `INSERT INTO listings
       (id, college_id, seller_id, title, description, category_id, condition, price, original_price, pickup_point, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?)`
  )
    .bind(
      id,
      user.collegeId || DEFAULT_COLLEGE_ID,
      user.id,
      body.title,
      body.description,
      categoryId,
      body.condition,
      body.price,
      body.originalPrice ?? null,
      body.pickupPoint,
      now,
      now
    )
    .run();

  const listing = await fetchListingById(c.env, id, user.id);
  return c.json({ listing }, 201);
});

/** Update listing (owner or admin only). */
listingRoutes.patch("/listings/:id", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");
  const existing = await c.env.DB.prepare(
    "SELECT id, seller_id, status, reserved_until, price FROM listings WHERE id = ? AND deleted_at IS NULL LIMIT 1"
  )
    .bind(id)
    .first<{
      id: string;
      seller_id: string;
      status: string;
      reserved_until: number | null;
      price: number;
    }>();

  if (!existing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (existing.seller_id !== user.id && !isAdminUser(user, c.env)) {
    throw new ApiError("FORBIDDEN", "Only the seller can edit this listing.", 403);
  }

  const body = await readJsonBody(c.req.raw, updateListingSchema);
  const hasActiveHold =
    existing.status === "reserved" &&
    (existing.reserved_until == null || existing.reserved_until > nowMs());
  const openReport = await c.env.DB.prepare(
    "SELECT 1 AS ok FROM reports WHERE listing_id = ? AND status = 'open' LIMIT 1"
  )
    .bind(id)
    .first<{ ok: number }>();
  const locked = hasActiveHold || openReport?.ok === 1;

  if (hasActiveHold && body.price !== undefined && body.price !== existing.price) {
    throw new ApiError(
      "CONFLICT",
      "Price cannot be changed while a reservation is active.",
      409
    );
  }
  if (locked && (body.title !== undefined || body.category !== undefined)) {
    throw new ApiError(
      "CONFLICT",
      "Title and category are locked while this listing has an active reservation or open report.",
      409
    );
  }
  const sets: string[] = [];
  const vals: unknown[] = [];

  if (body.title !== undefined) {
    sets.push("title = ?");
    vals.push(body.title);
  }
  if (body.description !== undefined) {
    sets.push("description = ?");
    vals.push(body.description);
  }
  if (body.condition !== undefined) {
    sets.push("condition = ?");
    vals.push(body.condition);
  }
  if (body.price !== undefined) {
    sets.push("price = ?");
    vals.push(body.price);
  }
  if (body.originalPrice !== undefined) {
    sets.push("original_price = ?");
    vals.push(body.originalPrice);
  }
  if (body.pickupPoint !== undefined) {
    sets.push("pickup_point = ?");
    vals.push(body.pickupPoint);
  }
  if (body.category !== undefined) {
    sets.push("category_id = ?");
    vals.push(await resolveCategoryId(c.env.DB, body.category));
  }

  if (sets.length > 0) {
    sets.push("updated_at = ?");
    vals.push(nowMs(), id);
    await c.env.DB.prepare(`UPDATE listings SET ${sets.join(", ")} WHERE id = ?`)
      .bind(...vals)
      .run();
  }

  const listing = await fetchListingById(c.env, id, user.id);
  return c.json({ listing });
});

/** Pause / resume a listing (available <-> paused, owner only). */
listingRoutes.patch("/listings/:id/pause", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");
  const body = await readJsonBody(c.req.raw, pauseListingSchema);

  const existing = await c.env.DB.prepare(
    "SELECT id, seller_id, status FROM listings WHERE id = ? LIMIT 1"
  )
    .bind(id)
    .first<{ id: string; seller_id: string; status: string }>();

  if (!existing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (existing.seller_id !== user.id && user.role !== "admin") {
    throw new ApiError("FORBIDDEN", "Only the seller can update this listing.", 403);
  }
  if (existing.status === "sold") {
    throw new ApiError("CONFLICT", "Sold listings cannot be paused or resumed.", 409);
  }

  const nextStatus = body.paused ? "paused" : "available";
  await c.env.DB.prepare(
    "UPDATE listings SET status = ?, updated_at = ? WHERE id = ?"
  )
    .bind(nextStatus, nowMs(), id)
    .run();

  const listing = await fetchListingById(c.env, id, user.id);
  return c.json({ listing });
});

/** Soft-delete a listing (owner or admin only); preserves reservations, reports, and reviews. */
listingRoutes.delete("/listings/:id", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const id = c.req.param("id");

  const existing = await c.env.DB.prepare(
    "SELECT id, seller_id FROM listings WHERE id = ? AND deleted_at IS NULL LIMIT 1"
  )
    .bind(id)
    .first<{ id: string; seller_id: string }>();

  if (!existing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (existing.seller_id !== user.id && !isAdminUser(user, c.env)) {
    throw new ApiError("FORBIDDEN", "Only the seller can delete this listing.", 403);
  }

  const now = nowMs();
  const imgRows = await c.env.DB.prepare(
    "SELECT object_key, thumb_key FROM listing_images WHERE listing_id = ?"
  )
    .bind(id)
    .all<{ object_key: string; thumb_key: string | null }>();

  await c.env.DB.prepare(
    "UPDATE listings SET deleted_at = ?, status = 'paused', updated_at = ? WHERE id = ?"
  )
    .bind(now, now, id)
    .run();

  const keys = new Set<string>();
  for (const row of imgRows.results ?? []) {
    if (row.object_key) keys.add(row.object_key);
    if (row.thumb_key) keys.add(row.thumb_key);
  }
  if (keys.size > 0) {
    await Promise.allSettled(
      Array.from(keys).map((key) => c.env.IMAGES.delete(key))
    );
  }

  return c.json({ ok: true });
});

/** Upload listing image pair to Workers KV (JPG/PNG/WebP up to 1 MB, magic-byte verified). */
listingRoutes.post("/listings/:id/images", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("id");

  const existing = await c.env.DB.prepare(
    "SELECT id, seller_id, status, reserved_until FROM listings WHERE id = ? AND deleted_at IS NULL LIMIT 1"
  )
    .bind(listingId)
    .first<{ id: string; seller_id: string; status: string; reserved_until: number | null }>();

  if (!existing) throw new ApiError("NOT_FOUND", "Listing not found.", 404);
  if (existing.seller_id !== user.id && !isAdminUser(user, c.env)) {
    throw new ApiError("FORBIDDEN", "Only the seller can upload images.", 403);
  }

  const form = await c.req.formData();
  const fullFile = form.get("full");
  const thumbFile = form.get("thumb");
  const positionRaw = Number.parseInt(String(form.get("position") ?? "0"), 10);
  const position = Number.isFinite(positionRaw) && positionRaw >= 0 ? positionRaw : 0;

  // Lock main photo (position 0) while a reservation is active
  const hasActiveHold =
    existing.status === "reserved" &&
    (existing.reserved_until == null || existing.reserved_until > nowMs());
  if (hasActiveHold && position === 0) {
    throw new ApiError(
      "CONFLICT",
      "Main photo cannot be changed while a reservation is active.",
      409
    );
  }

  if (!(fullFile instanceof File)) {
    throw new ApiError("VALIDATION_ERROR", "Missing full image file.", 400);
  }
  if (!ALLOWED_IMAGE_TYPES.has(fullFile.type)) {
    throw new ApiError("VALIDATION_ERROR", "Only JPG, PNG, or WebP images are allowed.", 400);
  }
  if (fullFile.size > MAX_IMAGE_BYTES) {
    throw new ApiError("VALIDATION_ERROR", "Image exceeds 1 MB limit.", 400);
  }

  const rawFullBytes = new Uint8Array(await fullFile.arrayBuffer());
  const detectedFull = detectImageType(rawFullBytes);
  if (!detectedFull) {
    throw new ApiError("VALIDATION_ERROR", "Invalid image content. Upload a real JPG, PNG, or WebP file.", 400);
  }
  // Strip EXIF/GPS/IPTC metadata segments from JPEG uploads on the server
  const fullBytes = detectedFull === "image/jpeg" ? stripJpegMetadata(rawFullBytes) : rawFullBytes;
  if (fullBytes.byteLength > MAX_IMAGE_BYTES) {
    throw new ApiError("VALIDATION_ERROR", "Image exceeds 1 MB limit.", 400);
  }

  const imageId = newId();
  const ext = detectedFull === "image/png" ? "png" : detectedFull === "image/jpeg" ? "jpg" : "webp";
  const fullKey = `${user.id}/${listingId}/${imageId}-full.${ext}`;
  await c.env.IMAGES.put(fullKey, fullBytes.slice().buffer, {
    metadata: { contentType: detectedFull },
  });

  let thumbKey = fullKey;
  if (thumbFile instanceof File && ALLOWED_IMAGE_TYPES.has(thumbFile.type)) {
    if (thumbFile.size > MAX_IMAGE_BYTES) {
      await c.env.IMAGES.delete(fullKey).catch(() => {});
      throw new ApiError("VALIDATION_ERROR", "Thumbnail image exceeds 1 MB limit.", 400);
    }
    const rawThumbBytes = new Uint8Array(await thumbFile.arrayBuffer());
    const detectedThumb = detectImageType(rawThumbBytes);
    if (detectedThumb) {
      const thumbBytes = detectedThumb === "image/jpeg" ? stripJpegMetadata(rawThumbBytes) : rawThumbBytes;
      if (thumbBytes.byteLength > MAX_IMAGE_BYTES) {
        await c.env.IMAGES.delete(fullKey).catch(() => {});
        throw new ApiError("VALIDATION_ERROR", "Thumbnail image exceeds 1 MB limit.", 400);
      }
      const tExt = detectedThumb === "image/png" ? "png" : detectedThumb === "image/jpeg" ? "jpg" : "webp";
      thumbKey = `${user.id}/${listingId}/${imageId}-thumb.${tExt}`;
      await c.env.IMAGES.put(thumbKey, thumbBytes.slice().buffer, {
        metadata: { contentType: detectedThumb },
      });
    }
  }

  await c.env.DB.prepare(
    `INSERT INTO listing_images (id, listing_id, object_key, thumb_key, position, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(imageId, listingId, fullKey, thumbKey, position, nowMs())
    .run();

  return c.json(
    {
      id: imageId,
      fullKey,
      thumbKey,
      fullUrl: buildImageUrl(c.env, fullKey),
      thumbUrl: buildImageUrl(c.env, thumbKey),
    },
    201
  );
});

/** Workers KV object serving route; returns 404 for hidden/deleted/suspended-seller images. */
listingRoutes.get("/images/*", async (c) => {
  const key = c.req.path.replace(/^\/api\/images\//, "");
  if (!key || key.includes("..")) {
    throw new ApiError("BAD_REQUEST", "Invalid image path.", 400);
  }

  const viewer = await getSessionUser(c);
  const ownerRow = await c.env.DB.prepare(
    `SELECT l.seller_id, l.status, l.deleted_at, u.status AS seller_status
     FROM listing_images li
     INNER JOIN listings l ON l.id = li.listing_id
     INNER JOIN users u ON u.id = l.seller_id
     WHERE li.object_key = ? OR li.thumb_key = ?
     LIMIT 1`
  )
    .bind(key, key)
    .first<{
      seller_id: string;
      status: string;
      deleted_at: number | null;
      seller_status: string;
    }>();

  if (ownerRow) {
    const isOwner = viewer != null && ownerRow.seller_id === viewer.id;
    const isAdmin = viewer != null && isAdminUser(viewer, c.env);
    if (ownerRow.deleted_at != null) {
      throw new ApiError("NOT_FOUND", "Image not found.", 404);
    }
    if (!isOwner && !isAdmin && (ownerRow.status === "paused" || ownerRow.seller_status !== "active")) {
      throw new ApiError("NOT_FOUND", "Image not found.", 404);
    }
  }

  const { value, metadata } = await c.env.IMAGES.getWithMetadata<{
    contentType?: string;
  }>(key, "arrayBuffer");
  if (!value) {
    throw new ApiError("NOT_FOUND", "Image not found.", 404);
  }
  const headers = new Headers();
  headers.set("Content-Type", metadata?.contentType || "image/webp");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(value, { status: 200, headers });
});

/** Saved listings (bookmarks). */
listingRoutes.get("/saved/ids", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const res = await c.env.DB.prepare(
    "SELECT listing_id FROM saved_listings WHERE user_id = ? ORDER BY created_at DESC"
  )
    .bind(user.id)
    .all<{ listing_id: string }>();
  return c.json({ ids: (res.results ?? []).map((r) => r.listing_id) });
});

listingRoutes.get("/saved", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const res = await c.env.DB.prepare(
    `SELECT
       l.id, l.college_id, l.seller_id, l.title, l.description,
       cat.name AS category_name, l.condition, l.price, l.original_price,
       l.pickup_point, l.status, l.reserved_until, l.sold_to, l.created_at,
       u.name AS seller_name, u.avatar_url AS seller_avatar_url,
       u.department AS seller_department, u.batch_year AS seller_batch_year,
       u.hostel_id AS seller_hostel_id, h.name AS seller_hostel_name, h.type AS seller_hostel_type,
       (SELECT AVG(r.rating) FROM reviews r WHERE r.reviewee_id = l.seller_id) AS seller_rating_avg,
       (SELECT COUNT(*) FROM reviews r WHERE r.reviewee_id = l.seller_id) AS seller_rating_count
     FROM saved_listings s
     INNER JOIN listings l ON l.id = s.listing_id
     INNER JOIN users u ON u.id = l.seller_id
     LEFT JOIN categories cat ON cat.id = l.category_id
     LEFT JOIN hostels h ON h.id = u.hostel_id
     WHERE s.user_id = ? AND l.deleted_at IS NULL AND l.removed_at IS NULL
     ORDER BY s.created_at DESC`
  )
    .bind(user.id)
    .all<RawListingRow>();
  const listings = await hydrateListings(c.env, res.results ?? [], user.id);
  return c.json({ listings });
});

listingRoutes.post("/saved/:listingId", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("listingId");
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO saved_listings (user_id, listing_id, created_at) VALUES (?, ?, ?)"
  )
    .bind(user.id, listingId, nowMs())
    .run();
  return c.json({ ok: true });
});

listingRoutes.delete("/saved/:listingId", async (c) => {
  const user = requireActiveUser(await getSessionUser(c));
  const listingId = c.req.param("listingId");
  await c.env.DB.prepare(
    "DELETE FROM saved_listings WHERE user_id = ? AND listing_id = ?"
  )
    .bind(user.id, listingId)
    .run();
  return c.json({ ok: true });
});
