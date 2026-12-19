/**
 * Single source of truth for campus hostels.
 * - Girls hostels: Limbdi Hostel, GSMC Hostel
 * - Boys hostels: P.C. Ray Hostel, Rajputana Hostel
 */
export const HOSTELS = [
  { id: "limbdi", name: "Limbdi Hostel", type: "girls" },
  { id: "gsmc", name: "GSMC Hostel", type: "girls" },
  { id: "pc-ray", name: "P.C. Ray Hostel", type: "boys" },
  { id: "rajputana", name: "Rajputana Hostel", type: "boys" },
];

export const HOSTEL_BY_ID = Object.fromEntries(
  HOSTELS.map((hostel) => [hostel.id, hostel])
);
