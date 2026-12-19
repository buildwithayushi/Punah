import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import {
  assertSupabaseConfigured,
  fetchProfile,
  getCurrentSession,
  isAllowedEmail,
  mapProfileToAuthUser,
  onAuthStateChange,
  saveOnboardingProfile,
  signInWithGoogle as apiSignInWithGoogle,
  signOutUser,
  type AuthUser,
  type OnboardingProfile,
  type ProfileRow,
} from "@/services/authService";
import { getCachedHostels, getHostels } from "@/services/hostelsService";
import { getSavedIds, saveListing, unsaveListing } from "@/services/savedService";

export type AuthStatus = "loading" | "ready";

/** Shown when the signed-in Google account is not a college account. */
const DENIED_MESSAGE =
  "SpotDeal is only for IIT BHU students. Please sign in with your @itbhu.ac.in account.";
/** Shown when an admin has suspended the account. */
const SUSPENDED_MESSAGE =
  "Your SpotDeal account has been suspended. Please contact the campus admin if you think this is a mistake.";

interface AuthContextValue {
  /** "loading" until the first session check finishes. Guards wait for "ready". */
  status: AuthStatus;
  isLoggedIn: boolean;
  user: AuthUser | null;
  role: "student" | "admin" | null;
  /** True when the profile still needs the first-login details (hostel, etc.). */
  needsOnboarding: boolean;
  /** Friendly reason to block access (wrong domain / suspended). */
  accessDenied: string | null;
  /** Set when the .env config is missing or the profile query failed. */
  configError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Alias kept so existing components that call `logout()` keep working. */
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveOnboarding: (
    patch: Omit<OnboardingProfile, "avatarUrl">
  ) => Promise<void>;
  clearAccessDenied: () => void;
  savedIds: string[];
  toggleSaved: (id: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [, setProfile] = useState<ProfileRow | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [accessDenied, setAccessDenied] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Turn a Supabase session into app state: validate the account, load the
  // profile row, and decide whether the user is allowed in and whether they
  // still need the first-login onboarding.
  const applySession = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);

    if (!nextSession?.user) {
      setUser(null);
      setProfile(null);
      setNeedsOnboarding(false);
      setStatus("ready");
      return;
    }

    const authUser = nextSession.user;

    // Defence in depth: the database trigger already rejects other domains, but
    // we also refuse here so the UI can show a friendly page instead of nothing.
    if (!isAllowedEmail(authUser.email)) {
      setAccessDenied(DENIED_MESSAGE);
      setUser(null);
      setProfile(null);
      setNeedsOnboarding(false);
      setStatus("ready");
      await signOutUser().catch(() => {});
      return;
    }

    try {
      // Make sure the hostels reference list is loaded so the profile can be
      // mapped with the seller's hostel name/type.
      const hostels = await getHostels().catch(() => []);
      const row = await fetchProfile(authUser.id);

      // No profile row means the signup was rejected or never completed.
      if (!row) {
        setAccessDenied(DENIED_MESSAGE);
        setUser(null);
        setProfile(null);
        setNeedsOnboarding(false);
        setStatus("ready");
        await signOutUser().catch(() => {});
        return;
      }

      if (row.status === "suspended") {
        setAccessDenied(SUSPENDED_MESSAGE);
        setUser(null);
        setProfile(null);
        setNeedsOnboarding(false);
        setStatus("ready");
        await signOutUser().catch(() => {});
        return;
      }

      setProfile(row);
      setUser(mapProfileToAuthUser(row, authUser, hostels));
      // hostel_id is the one field the signup trigger never fills, so its
      // absence is our signal that the student still has to complete onboarding.
      setNeedsOnboarding(!row.hostel_id);
      setAccessDenied(null);
      setStatus("ready");

      // Load the user's saved listings from the database.
      const ids = await getSavedIds().catch(() => []);
      setSavedIds(ids);
    } catch (err) {
      // Network / query error: surface it instead of silently locking out.
      setConfigError(
        err instanceof Error ? err.message : "Could not load your profile."
      );
      setStatus("ready");
    }
  }, []);

  useEffect(() => {
    try {
      assertSupabaseConfigured();
    } catch (err) {
      setConfigError(
        err instanceof Error ? err.message : "Supabase is not configured."
      );
      setStatus("ready");
      return;
    }

    let active = true;

    // Reads the existing session (survives a page refresh).
    getCurrentSession()
      .then((s) => {
        if (active) void applySession(s);
      })
      .catch((err) => {
        if (active) {
          setConfigError(
            err instanceof Error ? err.message : "Could not read your session."
          );
          setStatus("ready");
        }
      });

    // Fires on sign-in, sign-out and automatic token refresh. We defer the work
    // to a later tick so we never call auth methods inside the callback itself.
    const unsubscribe = onAuthStateChange((s) => {
      window.setTimeout(() => {
        if (active) void applySession(s);
      }, 0);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [applySession]);

  const signInWithGoogle = useCallback(async () => {
    setAccessDenied(null);
    await apiSignInWithGoogle();
  }, []);

  const signOut = useCallback(async () => {
    try {
      await signOutUser();
    } finally {
      setSession(null);
      setUser(null);
      setProfile(null);
      setNeedsOnboarding(false);
      setAccessDenied(null);
      setSavedIds([]);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    const row = await fetchProfile(session.user.id);
    if (row) {
      setProfile(row);
      setUser(mapProfileToAuthUser(row, session.user, getCachedHostels() ?? []));
      setNeedsOnboarding(!row.hostel_id);
    }
  }, [session]);

  const saveOnboarding = useCallback(
    async (patch: Omit<OnboardingProfile, "avatarUrl">) => {
      if (!session?.user) throw new Error("You must be signed in.");
      const row = await saveOnboardingProfile(session.user.id, {
        ...patch,
        avatarUrl: user?.avatarUrl ?? undefined,
      });
      setProfile(row);
      setUser(mapProfileToAuthUser(row, session.user, getCachedHostels() ?? []));
      setNeedsOnboarding(!row.hostel_id);
    },
    [session, user]
  );

  // Toggle a saved listing in the database. The UI updates immediately, then
  // the row is written; on failure we roll the optimistic change back.
  const toggleSaved = useCallback(
    (id: string) => {
      const wasSaved = savedIds.includes(id);
      setSavedIds((prev) =>
        wasSaved ? prev.filter((item) => item !== id) : [...prev, id]
      );
      const op = wasSaved ? unsaveListing(id) : saveListing(id, user?.collegeId ?? "");
      op.catch((err) => {
        console.error("[SpotDeal] could not update saved listing", err);
        setSavedIds((prev) =>
          wasSaved ? [...prev, id] : prev.filter((item) => item !== id)
        );
      });
    },
    [savedIds, user]
  );

  const clearAccessDenied = useCallback(() => setAccessDenied(null), []);

  return (
    <AuthContext.Provider
      value={{
        status,
        isLoggedIn: Boolean(user),
        user,
        role: user?.role ?? null,
        needsOnboarding,
        accessDenied,
        configError,
        signInWithGoogle,
        signOut,
        logout: signOut,
        refreshProfile,
        saveOnboarding,
        clearAccessDenied,
        savedIds,
        toggleSaved,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
