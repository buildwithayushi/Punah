import { HOSTEL_BY_ID, type Hostel } from "./hostels.js";
import { DEFAULT_COLLEGE_ID } from "./colleges";

export type ListingStatus = "available" | "reserved" | "sold";
export type ItemCondition = "New" | "Like New" | "Good" | "Fair";

export const CATEGORIES = [
  "Books",
  "Calculators",
  "Cycles",
  "Hostel Gear",
  "Electronics",
  "Stationery",
  "Clothes",
  "Furniture",
  "Others",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface ListingSeller {
  id: string;
  name: string;
  initials: string;
  department: string;
  year: string;
  hostelId: Hostel["id"];
  hostelName: string;
  rating: number;
  itemsSold: number;
  verified: boolean;
  collegeId: string;
}

export interface Listing {
  id: string;
  collegeId: string;
  title: string;
  category: Category;
  subcategory?: string;
  description: string;
  price: number;
  originalPrice?: number;
  condition: ItemCondition;
  status: ListingStatus;
  reservedUntil?: string;
  pickupPoint: string;
  hostelId: Hostel["id"];
  hostelName: string;
  images: string[];
  postedAt: string;
  postedLabel: string;
  enquiriesCount: number;
  seller: ListingSeller;
}

const h = (id: Hostel["id"]) => HOSTEL_BY_ID[id].name;

export const MOCK_SELLERS: Record<string, ListingSeller> = {
  ananya: {
    id: "u-ananya",
    name: "Ananya Verma",
    initials: "AV",
    department: "Mechanical",
    year: "2nd year",
    hostelId: "limbdi",
    hostelName: h("limbdi"),
    rating: 4.8,
    itemsSold: 42,
    verified: true,
    collegeId: DEFAULT_COLLEGE_ID,
  },
  neha: {
    id: "u-neha",
    name: "Neha Singh",
    initials: "NS",
    department: "ECE",
    year: "3rd year",
    hostelId: "gsmc",
    hostelName: h("gsmc"),
    rating: 4.9,
    itemsSold: 19,
    verified: true,
    collegeId: DEFAULT_COLLEGE_ID,
  },
  priya: {
    id: "u-priya",
    name: "Priya Sharma",
    initials: "PS",
    department: "CSE",
    year: "4th year",
    hostelId: "gsmc",
    hostelName: h("gsmc"),
    rating: 4.7,
    itemsSold: 27,
    verified: true,
    collegeId: DEFAULT_COLLEGE_ID,
  },
  aman: {
    id: "u-aman",
    name: "Aman Gupta",
    initials: "AG",
    department: "Civil",
    year: "3rd year",
    hostelId: "rajputana",
    hostelName: h("rajputana"),
    rating: 4.6,
    itemsSold: 15,
    verified: true,
    collegeId: DEFAULT_COLLEGE_ID,
  },
  karan: {
    id: "u-karan",
    name: "Karan Mehta",
    initials: "KM",
    department: "Electrical",
    year: "2nd year",
    hostelId: "pc-ray",
    hostelName: h("pc-ray"),
    rating: 4.8,
    itemsSold: 11,
    verified: true,
    collegeId: DEFAULT_COLLEGE_ID,
  },
  rohan: {
    id: "u-rohan",
    name: "Rohan Sinha",
    initials: "RS",
    department: "Metallurgy",
    year: "4th year",
    hostelId: "pc-ray",
    hostelName: h("pc-ray"),
    rating: 4.5,
    itemsSold: 23,
    verified: true,
    collegeId: DEFAULT_COLLEGE_ID,
  },
};

const now = Date.now();
const hrsAgo = (hrs: number) => new Date(now - hrs * 3600 * 1000).toISOString();

export const INITIAL_LISTINGS: Listing[] = [
  {
    id: "lst-1",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "BS Grewal Higher Engineering Mathematics",
    category: "Books",
    subcategory: "Textbooks",
    description:
      "44th edition in clean condition with minimal pencil markings on chapters 2 and 3. Great for 1st and 2nd semester exams.",
    price: 250,
    originalPrice: 895,
    condition: "Good",
    status: "available",
    pickupPoint: `${h("limbdi")} Gate`,
    hostelId: "limbdi",
    hostelName: h("limbdi"),
    images: [],
    postedAt: hrsAgo(2),
    postedLabel: "2h ago",
    enquiriesCount: 6,
    seller: MOCK_SELLERS.ananya,
  },
  {
    id: "lst-2",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "Casio fx-991EX ClassWiz Scientific Calculator",
    category: "Calculators",
    subcategory: "Scientific",
    description:
      "Original Casio fx-991EX bought last semester. All buttons crisp, solar + battery working perfectly. Slide cover included.",
    price: 600,
    originalPrice: 1450,
    condition: "Like New",
    status: "available",
    pickupPoint: "Library Steps",
    hostelId: "gsmc",
    hostelName: h("gsmc"),
    images: [],
    postedAt: hrsAgo(5),
    postedLabel: "5h ago",
    enquiriesCount: 9,
    seller: MOCK_SELLERS.neha,
  },
  {
    id: "lst-3",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "Hero Sprint 26T Cycle with Lock",
    category: "Cycles",
    subcategory: "Geared / Single Speed",
    description:
      "Single-speed campus cycle with freshly replaced rear tyre and working number lock. Smooth ride from hostel to lecture halls.",
    price: 2400,
    originalPrice: 7800,
    condition: "Good",
    status: "available",
    pickupPoint: `${h("rajputana")} Cycle Stand`,
    hostelId: "rajputana",
    hostelName: h("rajputana"),
    images: [],
    postedAt: hrsAgo(9),
    postedLabel: "9h ago",
    enquiriesCount: 12,
    seller: MOCK_SELLERS.aman,
  },
  {
    id: "lst-4",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "Prestige 1.5L Electric Kettle",
    category: "Hostel Gear",
    subcategory: "Appliances",
    description:
      "Stainless steel body, boils water in under 3 minutes. Used lightly for one semester, cleaned and packed in original box.",
    price: 420,
    originalPrice: 1199,
    condition: "Like New",
    status: "reserved",
    reservedUntil: new Date(now + 18 * 3600 * 1000).toISOString(),
    pickupPoint: `${h("pc-ray")} Common Area`,
    hostelId: "pc-ray",
    hostelName: h("pc-ray"),
    images: [],
    postedAt: hrsAgo(14),
    postedLabel: "14h ago",
    enquiriesCount: 7,
    seller: MOCK_SELLERS.karan,
  },
  {
    id: "lst-5",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "Omega Mini Drafter with Sheet Tube",
    category: "Stationery",
    subcategory: "Engineering Drawing",
    description:
      "Complete ED kit essentials: sturdy clamp mini drafter, plastic sheet holder tube, and two set squares.",
    price: 350,
    originalPrice: 950,
    condition: "Good",
    status: "available",
    pickupPoint: "Canteen",
    hostelId: "gsmc",
    hostelName: h("gsmc"),
    images: [],
    postedAt: hrsAgo(20),
    postedLabel: "20h ago",
    enquiriesCount: 4,
    seller: MOCK_SELLERS.priya,
  },
  {
    id: "lst-6",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "LED Rechargeable Study Lamp",
    category: "Electronics",
    subcategory: "Lighting",
    description:
      "3 brightness modes (warm, neutral, cool). USB-C charging cable included, holds charge for 5+ hours of late-night studying.",
    price: 290,
    originalPrice: 899,
    condition: "New",
    status: "available",
    pickupPoint: `${h("pc-ray")} Gate`,
    hostelId: "pc-ray",
    hostelName: h("pc-ray"),
    images: [],
    postedAt: hrsAgo(26),
    postedLabel: "1d ago",
    enquiriesCount: 5,
    seller: MOCK_SELLERS.rohan,
  },
  {
    id: "lst-7",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "White Cotton Lab Coat (Size M)",
    category: "Clothes",
    subcategory: "Lab Gear",
    description:
      "Clean, freshly washed white cotton apron/lab coat suitable for Chemistry and Bio labs. No stains or torn buttons.",
    price: 180,
    originalPrice: 450,
    condition: "Like New",
    status: "available",
    pickupPoint: "Main Gate",
    hostelId: "limbdi",
    hostelName: h("limbdi"),
    images: [],
    postedAt: hrsAgo(34),
    postedLabel: "1d ago",
    enquiriesCount: 3,
    seller: MOCK_SELLERS.ananya,
  },
  {
    id: "lst-8",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "Foldable Wooden Study Table",
    category: "Furniture",
    subcategory: "Tables",
    description:
      "Bedside foldable laptop table with cup holder and tablet slot. Zero wobble, lightweight to carry.",
    price: 380,
    originalPrice: 999,
    condition: "Good",
    status: "available",
    pickupPoint: `${h("rajputana")} Gate`,
    hostelId: "rajputana",
    hostelName: h("rajputana"),
    images: [],
    postedAt: hrsAgo(48),
    postedLabel: "2d ago",
    enquiriesCount: 8,
    seller: MOCK_SELLERS.aman,
  },
  {
    id: "lst-9",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "JBL Go 3 Portable Bluetooth Speaker",
    category: "Electronics",
    subcategory: "Audio",
    description:
      "Punchy bass, IP67 dust/waterproof. Barely used, selling because I upgraded to headphones.",
    price: 1350,
    originalPrice: 2999,
    condition: "Fair",
    status: "sold",
    pickupPoint: "Canteen",
    hostelId: "pc-ray",
    hostelName: h("pc-ray"),
    images: [],
    postedAt: hrsAgo(72),
    postedLabel: "3d ago",
    enquiriesCount: 14,
    seller: MOCK_SELLERS.karan,
  },
  {
    id: "lst-10",
    collegeId: DEFAULT_COLLEGE_ID,
    title: "Room Extension Board (4 Sockets + Surge Guard)",
    category: "Others",
    subcategory: "Utilities",
    description:
      "Heavy-duty 3-meter cable extension board with individual switches and overload indicator.",
    price: 220,
    originalPrice: 549,
    condition: "Good",
    status: "available",
    pickupPoint: `${h("gsmc")} Gate`,
    hostelId: "gsmc",
    hostelName: h("gsmc"),
    images: [],
    postedAt: hrsAgo(52),
    postedLabel: "2d ago",
    enquiriesCount: 2,
    seller: MOCK_SELLERS.neha,
  },
];
