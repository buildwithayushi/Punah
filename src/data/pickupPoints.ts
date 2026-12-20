// Static pickup points. These are the only meeting spots SpotDeal suggests -
// neutral public campus locations plus the seller's own hostel gate / common
// area. We never ask for a room number.

export const NEUTRAL_PICKUP_POINTS = [
  "Main Gate",
  "Library",
  "Canteen",
  "Department building",
] as const;

/**
 * Builds the pickup-point options for a seller: their own hostel gate and
 * common area first (when we know their hostel), then the neutral spots.
 */
export function buildPickupPoints(hostelName?: string | null): string[] {
  const own = hostelName
    ? [`${hostelName} gate`, `${hostelName} common area`]
    : [];
  return [...own, ...NEUTRAL_PICKUP_POINTS];
}
