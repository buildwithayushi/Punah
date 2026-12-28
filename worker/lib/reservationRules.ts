const DAY_MS = 24 * 60 * 60 * 1000;
/** India Standard Time is fixed at UTC+05:30 (no DST). */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns the Unix epoch ms for 00:00:00.000 IST of the calendar day containing `nowMs`.
 * Guarantees daily reservation counters reset cleanly at midnight IST.
 */
export function getIstDayStartMs(nowMs: number): number {
  const shifted = nowMs + IST_OFFSET_MS;
  const dayStartShifted = Math.floor(shifted / DAY_MS) * DAY_MS;
  return dayStartShifted - IST_OFFSET_MS;
}

export interface ReservationLimitCheckInput {
  dailyCount: number;
  itemCount: number;
  activeCount: number;
  listingHasActiveHold: boolean;
  maxDaily: number;
  maxPerItem: number;
  maxActive: number;
}

export type ReservationLimitResult =
  | { ok: true }
  | {
      ok: false;
      code: "DAILY_LIMIT" | "ITEM_LIMIT" | "ACTIVE_LIMIT" | "UNAVAILABLE";
      status: 409 | 429;
      message: string;
    };

/** Single canonical limit check + user-facing error message mapper. */
export function evaluateReservationLimits(
  input: ReservationLimitCheckInput
): ReservationLimitResult {
  if (input.listingHasActiveHold) {
    return {
      ok: false,
      code: "UNAVAILABLE",
      status: 409,
      message: "Sorry, this item already has an active reservation.",
    };
  }
  if (input.dailyCount >= input.maxDaily) {
    return {
      ok: false,
      code: "DAILY_LIMIT",
      status: 429,
      message: "Daily reservation limit reached. Try again tomorrow.",
    };
  }
  if (input.itemCount >= input.maxPerItem) {
    return {
      ok: false,
      code: "ITEM_LIMIT",
      status: 409,
      message: `You can reserve the same item at most ${input.maxPerItem} times.`,
    };
  }
  if (input.activeCount >= input.maxActive) {
    return {
      ok: false,
      code: "ACTIVE_LIMIT",
      status: 409,
      message: `You can have at most ${input.maxActive} active reservations at a time.`,
    };
  }
  return { ok: true };
}
