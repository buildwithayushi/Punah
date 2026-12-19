import { HOSTEL_BY_ID, type Hostel } from "./hostels.js";
import { DEFAULT_COLLEGE_ID } from "./colleges";
import type { Category } from "./listings";

export type RequestStatus = "open" | "matched" | "expired";

export interface BuyerRequest {
  id: string;
  collegeId: string;
  item: string;
  description: string;
  category: Category;
  budget: number;
  requesterName: string;
  requesterId: string;
  hostelId: Hostel["id"];
  hostelName: string;
  status: RequestStatus;
  daysTotal: 7 | 14 | 30;
  daysLeft: number;
  createdAt: string;
  isMine?: boolean;
}

const h = (id: Hostel["id"]) => HOSTEL_BY_ID[id].name;

export const INITIAL_REQUESTS: BuyerRequest[] = [
  {
    id: "req-1",
    collegeId: DEFAULT_COLLEGE_ID,
    item: "Scientific calculator Casio fx-991EX",
    description: "Need before mid-sem exams next week. Must have working solar panel.",
    category: "Calculators",
    budget: 700,
    requesterName: "Riya Deshmukh",
    requesterId: "u-me",
    hostelId: "limbdi",
    hostelName: h("limbdi"),
    status: "matched",
    daysTotal: 14,
    daysLeft: 10,
    createdAt: "2h ago",
    isMine: true,
  },
  {
    id: "req-2",
    collegeId: DEFAULT_COLLEGE_ID,
    item: "Single speed campus cycle",
    description: "Decent tyres and working brakes preferred. Pickup near Main Gate or Rajputana.",
    category: "Cycles",
    budget: 2600,
    requesterName: "Vikram Patel",
    requesterId: "u-vikram",
    hostelId: "rajputana",
    hostelName: h("rajputana"),
    status: "open",
    daysTotal: 30,
    daysLeft: 21,
    createdAt: "6h ago",
  },
  {
    id: "req-3",
    collegeId: DEFAULT_COLLEGE_ID,
    item: "Electric kettle 1.5L",
    description: "For late-night maggi and chai. Should be clean inside.",
    category: "Hostel Gear",
    budget: 500,
    requesterName: "Tanvi Kulkarni",
    requesterId: "u-tanvi",
    hostelId: "gsmc",
    hostelName: h("gsmc"),
    status: "open",
    daysTotal: 7,
    daysLeft: 4,
    createdAt: "1d ago",
  },
  {
    id: "req-4",
    collegeId: DEFAULT_COLLEGE_ID,
    item: "Higher Engineering Maths book",
    description: "BS Grewal preferred, any recent edition works.",
    category: "Books",
    budget: 300,
    requesterName: "Devansh Rao",
    requesterId: "u-devansh",
    hostelId: "pc-ray",
    hostelName: h("pc-ray"),
    status: "matched",
    daysTotal: 14,
    daysLeft: 9,
    createdAt: "2d ago",
  },
  {
    id: "req-5",
    collegeId: DEFAULT_COLLEGE_ID,
    item: "White lab coat size M",
    description: "Urgent for Chemistry lab this Friday.",
    category: "Clothes",
    budget: 220,
    requesterName: "Riya Deshmukh",
    requesterId: "u-me",
    hostelId: "limbdi",
    hostelName: h("limbdi"),
    status: "open",
    daysTotal: 7,
    daysLeft: 2,
    createdAt: "3d ago",
    isMine: true,
  },
];
