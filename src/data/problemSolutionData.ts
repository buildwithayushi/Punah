import { HOSTEL_BY_ID, type Hostel } from "./hostels.js";

export type ListingStatus = "available" | "reserved" | "sold";

export interface MockChatMessage {
  id: string;
  sender: string;
  hostelId: Hostel["id"];
  senderColor: string;
  time: string;
  text: string;
  variant?: "normal" | "listing" | "sold-reply" | "spam-alert";
  priceTag?: string;
}

export interface MockProduct {
  id: string;
  title: string;
  price: string;
  condition: string;
  sellerName: string;
  hostelId: Hostel["id"];
  /** Full formatted pickup string derived strictly from hostels.js */
  hostel: string;
  category: string;
  initialStatus: ListingStatus;
  /** Which card cycles live: Available → Reserved → Sold during Scene 3 */
  isFeaturedCycle?: boolean;
}

const nameOf = (id: Hostel["id"]) => HOSTEL_BY_ID[id].name;

/**
 * Every sender strictly matches their hostel type:
 * - Girls hostels (Limbdi Hostel, GSMC Hostel) -> female student names
 * - Boys hostels (P.C. Ray Hostel, Rajputana Hostel) -> male student names
 */
export const CHAOTIC_CHAT_MESSAGES: MockChatMessage[] = [
  {
    id: "c1",
    sender: `Ananya · ${nameOf("limbdi")}`,
    hostelId: "limbdi",
    senderColor: "#F472B6",
    time: "10:12 PM",
    text: `Selling Engg Maths book 200rs. Pickup: ${nameOf("limbdi")}, main gate.`,
    variant: "listing",
    priceTag: "₹200",
  },
  {
    id: "c2",
    sender: `Aman · ${nameOf("rajputana")}`,
    hostelId: "rajputana",
    senderColor: "#A78BFA",
    time: "10:14 PM",
    text: `Anyone in ${nameOf("rajputana")} has a cycle for 2 days?`,
  },
  {
    id: "c3",
    sender: `Priya · ${nameOf("gsmc")}`,
    hostelId: "gsmc",
    senderColor: "#FB923C",
    time: "10:15 PM",
    text: `Anyone in ${nameOf("gsmc")} has a cooler? Urgent pls 🙏`,
  },
  {
    id: "c4",
    sender: `Siddharth · ${nameOf("pc-ray")}`,
    hostelId: "pc-ray",
    senderColor: "#FBBF24",
    time: "10:18 PM",
    text: "Is this still available??",
    variant: "spam-alert",
  },
  {
    id: "c5",
    sender: `Meera · ${nameOf("limbdi")}`,
    hostelId: "limbdi",
    senderColor: "#34D399",
    time: "10:19 PM",
    text: `Price? Can pick up from ${nameOf("limbdi")} reception right now`,
  },
  {
    id: "c6",
    sender: `Ananya · ${nameOf("limbdi")}`,
    hostelId: "limbdi",
    senderColor: "#F472B6",
    time: "10:21 PM",
    text: "Sold!! sorry guys",
    variant: "sold-reply",
  },
  {
    id: "c7",
    sender: `Neha · ${nameOf("gsmc")}`,
    hostelId: "gsmc",
    senderColor: "#38BDF8",
    time: "10:24 PM",
    text: `Selling Casio fx-991EX barely used ₹650 · Pickup: ${nameOf("gsmc")}`,
    variant: "listing",
    priceTag: "₹650",
  },
  {
    id: "c8",
    sender: `Dev · ${nameOf("rajputana")}`,
    hostelId: "rajputana",
    senderColor: "#60A5FA",
    time: "10:26 PM",
    text: "Is this still available??",
    variant: "spam-alert",
  },
  {
    id: "c9",
    sender: `Arjun · ${nameOf("pc-ray")}`,
    hostelId: "pc-ray",
    senderColor: "#F59E0B",
    time: "10:29 PM",
    text: `Lost my ID card near ${nameOf("pc-ray")} mess, blue lanyard`,
  },
  {
    id: "c10",
    sender: `Riya · ${nameOf("limbdi")}`,
    hostelId: "limbdi",
    senderColor: "#C084FC",
    time: "10:31 PM",
    text: `Anyone in ${nameOf("limbdi")} selling an electric kettle?`,
  },
  {
    id: "c11",
    sender: `Vikram · ${nameOf("rajputana")}`,
    hostelId: "rajputana",
    senderColor: "#4ADE80",
    time: "10:33 PM",
    text: "Is this still available??",
    variant: "spam-alert",
  },
  {
    id: "c12",
    sender: `Tanvi · ${nameOf("gsmc")}`,
    hostelId: "gsmc",
    senderColor: "#FB7185",
    time: "10:35 PM",
    text: "Guys scroll up, already sold 15 mins ago 🤦",
  },
];

export const SOLUTION_PRODUCTS: MockProduct[] = [
  {
    id: "p1",
    title: "Engg Maths (BS Grewal)",
    price: "₹200",
    condition: "Like New",
    sellerName: "Ananya",
    hostelId: "limbdi",
    hostel: `Pickup: ${nameOf("limbdi")}, Main gate`,
    category: "Books",
    initialStatus: "available",
  },
  {
    id: "p2",
    title: "Casio fx-991EX",
    price: "₹650",
    condition: "Mint",
    sellerName: "Neha",
    hostelId: "gsmc",
    hostel: `Pickup: ${nameOf("gsmc")}, Main lobby`,
    category: "Calculators",
    initialStatus: "available",
    isFeaturedCycle: true,
  },
  {
    id: "p3",
    title: "Hero Sprint Cycle",
    price: "₹2,400",
    condition: "Good",
    sellerName: "Aman",
    hostelId: "rajputana",
    hostel: `Pickup: ${nameOf("rajputana")}, Cycle stand`,
    category: "Cycles",
    initialStatus: "available",
  },
  {
    id: "p4",
    title: "Prestige Kettle 1.5L",
    price: "₹420",
    condition: "Used 4 mo",
    sellerName: "Karan",
    hostelId: "pc-ray",
    hostel: `Pickup: ${nameOf("pc-ray")}, Ground floor`,
    category: "Hostel Gear",
    initialStatus: "reserved",
  },
  {
    id: "p5",
    title: "Omega Mini Drafter",
    price: "₹350",
    condition: "Good",
    sellerName: "Ishita",
    hostelId: "gsmc",
    hostel: `Pickup: ${nameOf("gsmc")}, East wing`,
    category: "ED Kit",
    initialStatus: "available",
  },
  {
    id: "p6",
    title: "LED Study Lamp",
    price: "₹290",
    condition: "Like New",
    sellerName: "Rohan",
    hostelId: "pc-ray",
    hostel: `Pickup: ${nameOf("pc-ray")}, Block A`,
    category: "Essentials",
    initialStatus: "available",
  },
];

export const SOLUTION_CHIPS = [
  "Search and filters",
  "Live status",
  "Buyer requests",
];
