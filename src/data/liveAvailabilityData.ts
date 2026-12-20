// Static marketing copy for the landing page (illustrative demo feed).

export type LiveStatus = "available" | "reserved" | "sold";

export interface DemoFeedItem {
  id: string;
  title: string;
  price: number;
  condition: string;
  seller: string;
  hostelId: string;
  hostelName: string;
  initialStatus: LiveStatus;
}

const HOSTEL_NAMES: Record<string, string> = {
  limbdi: "Limbdi",
  gsmc: "GSMC",
  "pc-ray": "P.C. Ray",
  rajputana: "Rajputana",
};

const nameOf = (id: keyof typeof HOSTEL_NAMES) => HOSTEL_NAMES[id];

/**
 * Featured product inside Card 1 (Live Availability toggle demo).
 */
export const FEATURED_DEMO_PRODUCT: DemoFeedItem = {
  id: "demo-main",
  title: "Engineering Mathematics Book",
  price: 250,
  condition: "Good condition",
  seller: "Ananya",
  hostelId: "limbdi",
  hostelName: nameOf("limbdi"),
  initialStatus: "available",
};

/**
 * Compact real-time feed beside Card 1 whose statuses randomly cycle
 * every few seconds when the section is visible on screen.
 */
export const LIVE_FEED_ITEMS: DemoFeedItem[] = [
  {
    id: "feed-1",
    title: "Casio fx-991EX",
    price: 600,
    condition: "Mint",
    seller: "Neha",
    hostelId: "gsmc",
    hostelName: nameOf("gsmc"),
    initialStatus: "available",
  },
  {
    id: "feed-2",
    title: "Hero Sprint Cycle",
    price: 2400,
    condition: "Good",
    seller: "Aman",
    hostelId: "rajputana",
    hostelName: nameOf("rajputana"),
    initialStatus: "reserved",
  },
  {
    id: "feed-3",
    title: "Prestige Kettle 1.5L",
    price: 420,
    condition: "Used 4 mo",
    seller: "Karan",
    hostelId: "pc-ray",
    hostelName: nameOf("pc-ray"),
    initialStatus: "available",
  },
];

/**
 * Sample match triggered inside Card 2 (Buyer Request Matching demo).
 */
export const MATCH_DEMO_LISTING = {
  title: "Casio fx-991EX",
  price: 600,
  condition: "Like New",
  seller: "Vikram",
  hostelId: "rajputana",
  hostelName: nameOf("rajputana"),
};

export const STATUS_COLORS: Record<LiveStatus, string> = {
  available: "#22c55e",
  reserved: "#f59e0b",
  sold: "#ef4444",
};
