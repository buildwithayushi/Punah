import { HOSTEL_BY_ID, type Hostel } from "./hostels.js";

export type LiveStatus = "available" | "reserved" | "sold";

export interface DemoFeedItem {
  id: string;
  title: string;
  price: number;
  condition: string;
  seller: string;
  hostelId: Hostel["id"];
  hostelName: string;
  initialStatus: LiveStatus;
}

const nameOf = (id: Hostel["id"]) => HOSTEL_BY_ID[id].name;

/**
 * Featured product inside Card 1 (Live Availability toggle demo).
 * Girls hostel (Limbdi Hostel) -> female student name (Ananya).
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
 * Boys hostel (Rajputana Hostel) -> male student name (Vikram).
 */
export const MATCH_DEMO_LISTING = {
  title: "Casio fx-991EX",
  price: 600,
  condition: "Like New",
  seller: "Vikram",
  hostelId: "rajputana" as Hostel["id"],
  hostelName: nameOf("rajputana"),
};

export const STATUS_COLORS: Record<LiveStatus, string> = {
  available: "#22c55e",
  reserved: "#f59e0b",
  sold: "#ef4444",
};
