import { HOSTEL_BY_ID, type Hostel } from "./hostels.js";

const nameOf = (id: Hostel["id"]) => HOSTEL_BY_ID[id].name;

export interface RatingBreakdownRow {
  stars: number;
  count: number;
  percent: number;
}

export interface SellerProfile {
  name: string;
  initials: string;
  department: string;
  hostelId: Hostel["id"];
  hostelName: string;
  rating: number;
  totalReviews: number;
  itemsSold: number;
  responseTime: string;
  memberSince: string;
  badges: string[];
  breakdown: RatingBreakdownRow[];
}

export interface TrustStepItem {
  id: string;
  title: string;
  description: string;
}

export interface ReviewItem {
  id: string;
  reviewer: string;
  hostelId: Hostel["id"];
  hostelName: string;
  rating: number;
  item: string;
  text: string;
}

/**
 * Featured Seller Profile (Limbdi Hostel is a girls hostel -> female student name).
 */
export const SELLER_PROFILE: SellerProfile = {
  name: "Ananya Verma",
  initials: "AV",
  department: "Mechanical, 2nd year",
  hostelId: "limbdi",
  hostelName: nameOf("limbdi"),
  rating: 4.8,
  totalReviews: 38,
  itemsSold: 42,
  responseTime: "Replies in under 1 hour",
  memberSince: "Aug 2024",
  badges: ["College email verified", "Fast responder", "Top seller"],
  breakdown: [
    { stars: 5, count: 31, percent: 82 },
    { stars: 4, count: 5, percent: 13 },
    { stars: 3, count: 2, percent: 5 },
    { stars: 2, count: 0, percent: 0 },
    { stars: 1, count: 0, percent: 0 },
  ],
};

/**
 * Vertical 4-step Trust explanation list.
 */
export const TRUST_STEPS: TrustStepItem[] = [
  {
    id: "step-1",
    title: "College email verification",
    description: "Only real students can join.",
  },
  {
    id: "step-2",
    title: "Live status",
    description: "No more asking if it is still available.",
  },
  {
    id: "step-3",
    title: "Reviews unlock only after a deal",
    description:
      "The seller marks the item sold to you, then you can rate.",
  },
  {
    id: "step-4",
    title: "Report and moderation",
    description:
      "Suspicious listings and users get flagged and reviewed by admins.",
  },
];

/**
 * Row 1 & Row 2 reviews for the opposite-direction marquee.
 * Hostel types match names strictly:
 *  - Limbdi Hostel, GSMC Hostel (girls) -> female names
 *  - P.C. Ray Hostel, Rajputana Hostel (boys) -> male names
 * Pickup spots are neutral public campus locations.
 */
export const REVIEWS_ROW_1: ReviewItem[] = [
  {
    id: "r1",
    reviewer: "Priya Sharma",
    hostelId: "gsmc",
    hostelName: nameOf("gsmc"),
    rating: 5,
    item: "BS Grewal Engg Maths",
    text: "Smooth handover at the main gate, book was exactly as described.",
  },
  {
    id: "r2",
    reviewer: "Arjun Nair",
    hostelId: "pc-ray",
    hostelName: nameOf("pc-ray"),
    rating: 5,
    item: "Casio fx-991EX",
    text: "Met near the Library steps. Tested every button on the spot, fair price!",
  },
  {
    id: "r3",
    reviewer: "Meera Joshi",
    hostelId: "limbdi",
    hostelName: nameOf("limbdi"),
    rating: 4,
    item: "LED Study Lamp",
    text: "Quick reply and super polite. Handover at the Canteen took 2 minutes.",
  },
  {
    id: "r4",
    reviewer: "Vikram Patel",
    hostelId: "rajputana",
    hostelName: nameOf("rajputana"),
    rating: 5,
    item: "Hero Sprint Cycle",
    text: "No ghosting like WhatsApp groups. Brakes and tyres were just like the photos.",
  },
  {
    id: "r5",
    reviewer: "Ishita Gupta",
    hostelId: "gsmc",
    hostelName: nameOf("gsmc"),
    rating: 5,
    item: "Omega Mini Drafter",
    text: "Saved me right before my 8 AM ED lab. Clean clamp, zero hassle.",
  },
];

export const REVIEWS_ROW_2: ReviewItem[] = [
  {
    id: "r6",
    reviewer: "Karan Mehta",
    hostelId: "pc-ray",
    hostelName: nameOf("pc-ray"),
    rating: 5,
    item: "Prestige Kettle 1.5L",
    text: "Spotless kettle, met at the hostel gate during evening tea break.",
  },
  {
    id: "r7",
    reviewer: "Riya Deshmukh",
    hostelId: "limbdi",
    hostelName: nameOf("limbdi"),
    rating: 5,
    item: "White Lab Coat (M)",
    text: "Wanted board pinged me in 10 minutes. Picked it up right near the Library.",
  },
  {
    id: "r8",
    reviewer: "Devansh Rao",
    hostelId: "rajputana",
    hostelName: nameOf("rajputana"),
    rating: 4,
    item: "Extension Board",
    text: "Worked straight away. Glad reviews only unlock after actual deals.",
  },
  {
    id: "r9",
    reviewer: "Tanvi Kulkarni",
    hostelId: "gsmc",
    hostelName: nameOf("gsmc"),
    rating: 5,
    item: "DSA Notes Bundle",
    text: "Neat handwritten notes, smooth UPI handover at the Canteen.",
  },
  {
    id: "r10",
    reviewer: "Rohan Sinha",
    hostelId: "pc-ray",
    hostelName: nameOf("pc-ray"),
    rating: 5,
    item: "Study Chair",
    text: "Reserved status kept my spot safe while I walked over to the Main Gate.",
  },
];

/**
 * Sample listing used inside the Report Safety demo popover.
 * Rajputana Hostel is a boys hostel -> male student name (Aman).
 */
export const REPORT_DEMO_LISTING = {
  title: "Bluetooth Speaker (Used)",
  price: "₹450",
  seller: "Aman",
  hostelId: "rajputana" as Hostel["id"],
  hostelName: nameOf("rajputana"),
};

export const REPORT_REASONS = [
  "Misleading listing",
  "Suspicious user",
  "Prohibited item",
  "Other",
] as const;
