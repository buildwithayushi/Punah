import test from "node:test";
import assert from "node:assert/strict";
import { getIstDayStartMs, evaluateReservationLimits } from "./reservationRules.ts";

test("getIstDayStartMs resets exactly at midnight IST (18:30 UTC)", () => {
  // 2026-12-22 18:29:59.999 UTC === 2026-12-22 23:59:59.999 IST
  const beforeMidnight = Date.UTC(2026, 11, 22, 18, 29, 59, 999);
  // 2026-12-22 18:30:00.000 UTC === 2026-12-23 00:00:00.000 IST
  const atMidnight = Date.UTC(2026, 11, 22, 18, 30, 0, 0);

  const startBefore = getIstDayStartMs(beforeMidnight);
  const startAt = getIstDayStartMs(atMidnight);

  assert.equal(startBefore, Date.UTC(2026, 11, 21, 18, 30, 0, 0));
  assert.equal(startAt, Date.UTC(2026, 11, 22, 18, 30, 0, 0));
  assert.equal(startAt - startBefore, 24 * 60 * 60 * 1000);
});

test("4th reservation request on the same IST day is rejected with exact message", () => {
  const res = evaluateReservationLimits({
    dailyCount: 3,
    itemCount: 1,
    activeCount: 0, // even after cancelling an earlier one!
    listingHasActiveHold: false,
    maxDaily: 3,
    maxPerItem: 3,
    maxActive: 3,
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.code, "DAILY_LIMIT");
    assert.equal(res.status, 429);
    assert.equal(res.message, "Daily reservation limit reached. Try again tomorrow.");
  }
});

test("same item reserved 3 times total (including cancelled/expired) is rejected", () => {
  const res = evaluateReservationLimits({
    dailyCount: 1,
    itemCount: 3,
    activeCount: 0,
    listingHasActiveHold: false,
    maxDaily: 3,
    maxPerItem: 3,
    maxActive: 3,
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.code, "ITEM_LIMIT");
    assert.equal(res.status, 409);
  }
});

test("4th concurrent active reservation across all items is rejected", () => {
  const res = evaluateReservationLimits({
    dailyCount: 2,
    itemCount: 0,
    activeCount: 3,
    listingHasActiveHold: false,
    maxDaily: 3,
    maxPerItem: 3,
    maxActive: 3,
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.code, "ACTIVE_LIMIT");
    assert.equal(res.status, 409);
  }
});

test("item with active reservation blocks second simultaneous request", () => {
  const res = evaluateReservationLimits({
    dailyCount: 0,
    itemCount: 0,
    activeCount: 0,
    listingHasActiveHold: true,
    maxDaily: 3,
    maxPerItem: 3,
    maxActive: 3,
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.code, "UNAVAILABLE");
    assert.equal(res.status, 409);
  }
});

test("allows reservation when all limits are below threshold", () => {
  const res = evaluateReservationLimits({
    dailyCount: 2,
    itemCount: 2,
    activeCount: 2,
    listingHasActiveHold: false,
    maxDaily: 3,
    maxPerItem: 3,
    maxActive: 3,
  });
  assert.deepEqual(res, { ok: true });
});
