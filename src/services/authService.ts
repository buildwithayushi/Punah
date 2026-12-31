import { apiFetch } from "@/lib/api";
import { COLLEGES, DEFAULT_COLLEGE_ID } from "@/data/colleges";
import type { Hostel } from "@/services/hostelsService";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The shape the rest of the app reads. */
export interface AuthUser {
  id: string;
  name: string;
  initials: string;
  email: string;
  avatarUrl: string | null;
  role: "student" | "admin";
  collegeId: string;
  department: string; // department code, e.g. "met"
  departmentName: string; // full name, e.g. "Metallurgical Engineering"
  batchYear: number | null;
  year: string; // computed, e.g. "3rd year"
  hostelId: string | null;
  hostelName: string;
  status: "active" | "suspended";
  verified: boolean;
}

export interface ApiAuthUser {
  id: string;
  collegeId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  department: string | null;
  batchYear: number | null;
  hostelId: string | null;
  role: "student" | "admin";
  status: "active" | "suspended";
}

export interface DepartmentOption {
  code: string;
  name: string;
}

export interface OnboardingProfile {
  name: string;
  department: string | null;
  batchYear: number | null;
  hostelId: string | null;
  whatsappNumber: string | null;
  avatarUrl?: string | null;
}

export interface AuthMeResponse {
  user: ApiAuthUser | null;
  needsOnboarding: boolean;
  suspended: boolean;
  isAdmin?: boolean;
  adminModeActive?: boolean;
  adminModeUntil?: number | null;
}

// Used only if /api/auth/departments cannot be reached.
const FALLBACK_DEPARTMENTS: DepartmentOption[] = [
  { code: "met", name: "Metallurgical Engineering" },
  { code: "cse", name: "Computer Science and Engineering" },
  { code: "ece", name: "Electronics Engineering" },
  { code: "eee", name: "Electrical Engineering" },
  { code: "mech", name: "Mechanical Engineering" },
  { code: "civ", name: "Civil Engineering" },
  { code: "chem", name: "Chemical Engineering" },
  { code: "ceramic", name: "Ceramic Engineering" },
  { code: "mining", name: "Mining Engineering" },
  { code: "pharma", name: "Pharmaceutical Engineering & Technology" },
  { code: "bce", name: "Biochemical Engineering" },
  { code: "mst", name: "Material Science and Technology" },
  { code: "mnc", name: "Mathematics and Computing" },
];

const DEPARTMENT_LABELS: Record<string, string> = Object.fromEntries(
  FALLBACK_DEPARTMENTS.map((d) => [d.code, d.name])
);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** Client-side convenience check only; server strictly enforces email_verified + hd. */
export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const domain = COLLEGES[0]?.emailDomain ?? "itbhu.ac.in";
  return email.trim().toLowerCase().endsWith("@" + domain.toLowerCase());
}

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase() || "ST";
}

/** Turns an admission/batch year into a human label, e.g. 2024 -> "3rd year". */
export function computeYearOfStudy(batchYear: number | null): string {
  if (!batchYear) return "";
  const now = new Date();
  const academicStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const years = academicStart - batchYear + 1;
  if (years < 1 || years > 6) return "";
  const mod10 = years % 10;
  const mod100 = years % 100;
  const suffix =
    mod10 === 1 && mod100 !== 11
      ? "st"
      : mod10 === 2 && mod100 !== 12
      ? "nd"
      : mod10 === 3 && mod100 !== 13
      ? "rd"
      : "th";
  return `${years}${suffix} year`;
}

// ---------------------------------------------------------------------------
// Auth actions (Cloudflare Worker Google OAuth + httpOnly session cookies)
// ---------------------------------------------------------------------------

/** Redirects the browser to the Worker's Google OAuth start endpoint. */
export async function signInWithGoogle(): Promise<void> {
  window.location.assign("/api/auth/google");
}

export async function signOutUser(): Promise<void> {
  await apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export async function getAuthMe(): Promise<AuthMeResponse> {
  return apiFetch<AuthMeResponse>("/api/auth/me", { method: "GET" });
}

export async function getDepartmentOptions(): Promise<DepartmentOption[]> {
  try {
    const res = await apiFetch<{ departments: DepartmentOption[] }>("/api/auth/departments", {
      method: "GET",
    });
    if (Array.isArray(res.departments) && res.departments.length > 0) {
      return res.departments;
    }
  } catch {
    // Fall through to the static list so onboarding still works offline.
  }
  return FALLBACK_DEPARTMENTS;
}

export async function saveOnboardingProfile(
  patch: OnboardingProfile
): Promise<{ user: ApiAuthUser; needsOnboarding: boolean }> {
  return apiFetch<{ user: ApiAuthUser; needsOnboarding: boolean }>("/api/auth/onboarding", {
    method: "PUT",
    body: {
      name: patch.name,
      department: patch.department,
      batchYear: patch.batchYear,
      hostelId: patch.hostelId,
      whatsappNumber: patch.whatsappNumber,
    },
  });
}

// ---------------------------------------------------------------------------
// Mapping
// ---------------------------------------------------------------------------

export function mapApiUserToAuthUser(
  apiUser: ApiAuthUser,
  hostels: Hostel[] = []
): AuthUser {
  const department = apiUser.department ?? "";
  const hostel = apiUser.hostelId
    ? hostels.find((h) => h.id === apiUser.hostelId) ?? null
    : null;
  return {
    id: apiUser.id,
    name: apiUser.name,
    initials: computeInitials(apiUser.name),
    email: apiUser.email,
    avatarUrl: apiUser.avatarUrl,
    role: apiUser.role === "admin" ? "admin" : "student",
    collegeId: apiUser.collegeId || DEFAULT_COLLEGE_ID,
    department,
    departmentName: DEPARTMENT_LABELS[department] ?? department,
    batchYear: apiUser.batchYear,
    year: computeYearOfStudy(apiUser.batchYear),
    hostelId: apiUser.hostelId,
    hostelName: hostel?.name ?? "",
    status: apiUser.status,
    verified: true,
  };
}
