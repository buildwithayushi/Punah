import type { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { HOSTELS, type Hostel } from "@/data/hostels.js";
import { COLLEGES, DEFAULT_COLLEGE_ID } from "@/data/colleges";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The shape the rest of the app reads. Kept close to the old mock shape so
 *  existing components keep working, plus the real profile fields we now have. */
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
  hostelId: Hostel["id"] | null;
  hostelName: string;
  status: "active" | "suspended";
  verified: boolean;
}

/** One row of public.profiles. NOTE: whatsapp_number is intentionally left out -
 *  the database never exposes it through a normal select (see the Phase 1 RLS). */
export interface ProfileRow {
  id: string;
  college_id: string;
  name: string;
  avatar_url: string | null;
  department: string | null;
  batch_year: number | null;
  hostel: string | null;
  role: "user" | "admin";
  status: "active" | "suspended";
  created_at: string;
}

export interface DepartmentOption {
  code: string;
  name: string;
}

export interface OnboardingProfile {
  name: string;
  department: string | null;
  batchYear: number | null;
  hostelName: string;
  whatsappNumber: string | null;
  avatarUrl?: string | null;
}

// The columns we are allowed to read back from profiles (whatsapp_number omitted).
const PROFILE_COLUMNS =
  "id, college_id, name, avatar_url, department, batch_year, hostel, role, status, created_at";

// Shown instead of a vague error when the database has never been provisioned.
// The schema lives in one migration file - either push it with the CLI or paste
// it into the dashboard SQL Editor (see docs/SETUP.md).
const DB_NOT_SETUP_MESSAGE =
  "Database not set up. Apply supabase/migrations/20261219000000_initial_schema.sql (or run `supabase db push`).";

// How long to wait before the single retry (the signup trigger may still be
// writing the profile row right after the first login).
const PROFILE_RETRY_MS = 500;

// Used only if the dept_codes lookup cannot be reached, so onboarding still works.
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
];

const DEPARTMENT_LABELS: Record<string, string> = Object.fromEntries(
  FALLBACK_DEPARTMENTS.map((d) => [d.code, d.name])
);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** Throws a human-readable error if the .env config is missing. */
export function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file (see .env.example)."
    );
  }
}

function client() {
  assertSupabaseConfigured();
  return supabase!;
}

/** Only @itbhu.ac.in (the seeded college domain) accounts are allowed. */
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
  // Academic year rolls over around July/August.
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

/** Maps a stored hostel (name or id) back to the canonical hostel id. */
export function hostelIdFromName(name: string | null): Hostel["id"] | null {
  if (!name) return null;
  const lower = name.trim().toLowerCase();
  const byName = HOSTELS.find((h) => h.name.toLowerCase() === lower);
  if (byName) return byName.id;
  const byId = HOSTELS.find((h) => h.id === lower);
  return byId ? byId.id : null;
}

/** Extra guard for emails the signup trigger may have already rejected. */
export function isProfileSuspended(profile: ProfileRow | null): boolean {
  return profile?.status === "suspended";
}

// ---------------------------------------------------------------------------
// Auth actions
// ---------------------------------------------------------------------------

/** Where Supabase should send the user back after Google sign-in. */
export function getOAuthRedirectUrl(): string {
  return `${window.location.origin}/auth/callback`;
}

/**
 * Starts the Google OAuth flow.
 * `hd` is a Google hint that pre-filters the account chooser to the college
 * domain. It is only a hint, so the database trigger remains the real guard.
 */
export async function signInWithGoogle(): Promise<void> {
  const sb = client();
  const domain = COLLEGES[0]?.emailDomain ?? "itbhu.ac.in";
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: getOAuthRedirectUrl(),
      queryParams: { hd: domain, prompt: "select_account" },
    },
  });
  if (error) throw error;
}

export async function signOutUser(): Promise<void> {
  const sb = client();
  const { error } = await sb.auth.signOut();
  if (error) throw error;
}

export async function getCurrentSession(): Promise<Session | null> {
  const sb = client();
  const { data, error } = await sb.auth.getSession();
  if (error) throw error;
  return data.session;
}

/** Subscribe to login/logout/token-refresh events. Returns an unsubscribe fn. */
export function onAuthStateChange(
  callback: (session: Session | null) => void
): () => void {
  const sb = client();
  const { data } = sb.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => data.subscription.unsubscribe();
}

// ---------------------------------------------------------------------------
// Profile data
// ---------------------------------------------------------------------------

/** Supabase/Postgres error codes (and message shapes) that mean the database
 *  was never provisioned: missing table (PGRST205 / 42P01) or missing function
 *  (PGRST202 / 42883). */
function isDatabaseNotSetupError(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = String(error.code ?? "");
  if (code === "PGRST205" || code === "42P01") return true; // table / relation missing
  if (code === "PGRST202" || code === "42883") return true; // function missing
  return /(relation|table|function)\s+"?[^"]*"?\s+does not exist/i.test(
    String(error.message ?? "")
  );
}

/** Logs the real Supabase error object (code + message) instead of a vague string. */
function logProfileError(context: string, error: unknown): void {
  const e = error as { code?: string; message?: string } | null;
  console.error(`[SpotDeal] ${context}`, {
    code: e?.code,
    message: e?.message,
    error,
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** Reads a single profile row. maybeSingle() returns null (not an error) when
 *  the row is missing, which is exactly what we want on first login. */
async function selectProfileRow(
  userId: string
): Promise<{ row: ProfileRow | null; error: unknown }> {
  const sb = client();
  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();
  return { row: (data as ProfileRow | null) ?? null, error };
}

/**
 * Loads the signed-in user's profile. Order of operations:
 *   1. read the row with maybeSingle() (never single(), so "not found" is not an error)
 *   2. if it is missing or errored, wait ~500ms and try ONCE more (the signup
 *      trigger may still be writing the row right after the first login)
 *   3. if it is STILL missing, ask the server to create it (ensure_profile RPC)
 *
 * Only real network/permission failures throw "Could not load your profile.".
 * A missing table or function throws a clear developer message instead.
 * A row with no hostel is NOT an error - the caller sends the user to onboarding.
 */
export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  let attempt = await selectProfileRow(userId);

  // Missing database: fail fast with the setup instructions, no retry.
  if (isDatabaseNotSetupError(attempt.error as never)) {
    logProfileError("profiles lookup failed (database not set up)", attempt.error);
    throw new Error(DB_NOT_SETUP_MESSAGE);
  }

  // One short retry only - never loop.
  if (!attempt.row) {
    await delay(PROFILE_RETRY_MS);
    attempt = await selectProfileRow(userId);
    if (isDatabaseNotSetupError(attempt.error as never)) {
      logProfileError("profiles lookup failed (database not set up)", attempt.error);
      throw new Error(DB_NOT_SETUP_MESSAGE);
    }
  }

  // A real error (network / permission) after the retry: surface it clearly.
  if (attempt.error) {
    logProfileError("could not load profile", attempt.error);
    throw new Error("Could not load your profile.");
  }

  if (attempt.row) return attempt.row;

  // No row yet -> let the server create one for this user (idempotent).
  return ensureProfile();
}

/**
 * Calls the ensure_profile() RPC, which creates the caller's profile row if it
 * is missing (the signup trigger normally does this). Idempotent on the server.
 */
export async function ensureProfile(): Promise<ProfileRow | null> {
  const sb = client();
  const { data, error } = await sb.rpc("ensure_profile");

  if (error) {
    if (isDatabaseNotSetupError(error as never)) {
      logProfileError("ensure_profile failed (database not set up)", error);
      throw new Error(DB_NOT_SETUP_MESSAGE);
    }
    logProfileError("ensure_profile failed", error);
    throw new Error("Could not load your profile.");
  }

  // The function returns jsonb: { ok, created, profile }.
  const payload = data as { ok?: boolean; profile?: ProfileRow | null } | null;
  if (!payload || payload.ok === false) return null;
  return payload.profile ?? null;
}

export async function getDepartmentOptions(): Promise<DepartmentOption[]> {
  try {
    const sb = client();
    const { data, error } = await sb
      .from("dept_codes")
      .select("code, full_name")
      .order("full_name");
    if (error) throw error;
    if (data && data.length > 0) {
      return data.map((row) => ({
        code: row.code as string,
        name: row.full_name as string,
      }));
    }
  } catch {
    // Fall through to the static list so onboarding still works offline.
  }
  return FALLBACK_DEPARTMENTS;
}

export async function saveOnboardingProfile(
  userId: string,
  patch: OnboardingProfile
): Promise<ProfileRow> {
  const sb = client();
  const { data, error } = await sb
    .from("profiles")
    .update({
      name: patch.name,
      department: patch.department,
      batch_year: patch.batchYear,
      hostel: patch.hostelName,
      whatsapp_number: patch.whatsappNumber,
      ...(patch.avatarUrl ? { avatar_url: patch.avatarUrl } : {}),
    })
    .eq("id", userId)
    .select(PROFILE_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  // maybeSingle() (not single()) so an empty result is not thrown as an error.
  if (!data) throw new Error("Could not save your profile. Please try again.");
  return data as ProfileRow;
}

// ---------------------------------------------------------------------------
// Mapping
// ---------------------------------------------------------------------------

export function mapProfileToAuthUser(
  profile: ProfileRow,
  authUser: User
): AuthUser {
  const department = profile.department ?? "";
  return {
    id: profile.id,
    name: profile.name,
    initials: computeInitials(profile.name),
    email: authUser.email ?? "",
    avatarUrl: profile.avatar_url ?? (authUser.user_metadata?.avatar_url as string) ?? null,
    role: profile.role === "admin" ? "admin" : "student",
    collegeId: profile.college_id || DEFAULT_COLLEGE_ID,
    department,
    departmentName: DEPARTMENT_LABELS[department] ?? department,
    batchYear: profile.batch_year,
    year: computeYearOfStudy(profile.batch_year),
    hostelId: hostelIdFromName(profile.hostel),
    hostelName: profile.hostel ?? "",
    status: profile.status,
    verified: true,
  };
}
