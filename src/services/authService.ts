import { HOSTEL_BY_ID, type Hostel } from "@/data/hostels.js";
import { DEFAULT_COLLEGE_ID } from "@/data/colleges";

export interface AuthUser {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: "student" | "admin";
  collegeId: string;
  department: string;
  year: string;
  hostelId: Hostel["id"];
  hostelName: string;
  verified: boolean;
}

const delay = (ms = 450) => new Promise((resolve) => window.setTimeout(resolve, ms));

export const MOCK_AUTH_USER: AuthUser = {
  id: "u-me",
  name: "Riya Deshmukh",
  initials: "RD",
  email: "riya.deshmukh@itbhu.ac.in",
  role: "student",
  collegeId: DEFAULT_COLLEGE_ID,
  department: "Chemical",
  year: "2nd year",
  hostelId: "limbdi",
  hostelName: HOSTEL_BY_ID.limbdi.name,
  verified: true,
};

/**
 * UI-only placeholder auth functions.
 * Replace these with real Firebase Auth / backend calls later.
 */
export async function logIn(email: string, _password: string): Promise<AuthUser> {
  await delay(500);
  if (!email.includes("@")) {
    throw new Error("Please enter a valid college email address.");
  }
  const isAdmin = email.toLowerCase().startsWith("admin@");
  return {
    ...MOCK_AUTH_USER,
    email,
    role: isAdmin ? "admin" : "student",
  };
}

export async function signUp(payload: {
  name: string;
  email: string;
  department: string;
  year: string;
  hostelId: Hostel["id"];
  collegeId: string;
}): Promise<AuthUser> {
  await delay(650);
  const initials = payload.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return {
    id: `u-${Date.now()}`,
    name: payload.name,
    initials: initials || "ST",
    email: payload.email,
    role: "student",
    collegeId: payload.collegeId,
    department: payload.department,
    year: payload.year,
    hostelId: payload.hostelId,
    hostelName: HOSTEL_BY_ID[payload.hostelId].name,
    verified: false,
  };
}

export async function logOut(): Promise<void> {
  await delay(200);
}

export async function sendPasswordReset(_email: string): Promise<void> {
  await delay(500);
}

export async function resendVerification(_email: string): Promise<void> {
  await delay(400);
}
