import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  getAuthMe,
  mapApiUserToAuthUser,
  saveOnboardingProfile,
  signInWithGoogle as apiSignInWithGoogle,
  signOutUser,
  type AuthUser,
  type OnboardingProfile,
} from "@/services/authService";
import { getCachedHostels, getHostels } from "@/services/hostelsService";
import { getSavedIds, saveListing, unsaveListing } from "@/services/savedService";

export type AuthStatus = "loading" | "ready";

const DENIED_MESSAGE =
  "Only IIT (BHU) college email (@itbhu.ac.in) is allowed.";
const SUSPENDED_MESSAGE =
  "Your Punah account has been suspended. Please contact the campus admin if you think this is a mistake.";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  domain_not_allowed: DENIED_MESSAGE,
  email_not_verified:
    "Your Google email address must be verified before signing in.",
  missing_email:
    "Google did not return an email address. Please try again with your @itbhu.ac.in account.",
  account_suspended: SUSPENDED_MESSAGE,
  oauth_state_invalid:
    "Your sign-in session expired. Please try signing in again.",
  oauth_exchange_failed:
    "Could not complete Google sign-in. Please try again.",
  oauth_missing_id_token:
    "Google did not return a valid sign-in token. Please try again.",
  oauth_invalid_token:
    "Could not verify your Google sign-in token. Please try again.",
  oauth_not_configured:
    "Google sign-in is not configured on the server yet.",
};

interface AuthContextValue {
  status: AuthStatus;
  isLoggedIn: boolean;
  user: AuthUser | null;
  role: "student" | "admin" | null;
  isAdmin: boolean;
  adminModeActive: boolean;
  adminModeUntil: number | null;
  adminNotice: string | null;
  setAdminModeState: (active: boolean, until: number | null) => void;
  handleAdminModeExpired: (msg?: string) => void;
  clearAdminNotice: () => void;
  needsOnboarding: boolean;
  accessDenied: string | null;
  configError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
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
  const [user, setUser] = useState<AuthUser | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [accessDenied, setAccessDenied] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminModeActive, setAdminModeActive] = useState(false);
  const [adminModeUntil, setAdminModeUntil] = useState<number | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  const setAdminModeState = useCallback((active: boolean, until: number | null) => {
    setAdminModeActive(active);
    setAdminModeUntil(active ? until : null);
    if (active) setAdminNotice(null);
  }, []);

  const handleAdminModeExpired = useCallback((msg?: string) => {
    setAdminModeActive(false);
    setAdminModeUntil(null);
    setAdminNotice(msg ?? "Admin mode expired. Turn it back on from your menu.");
  }, []);

  const clearAdminNotice = useCallback(() => setAdminNotice(null), []);

  const loadSession = useCallback(async () => {
    try {
      // Surface OAuth rejection messages passed back by the Worker callback
      const params = new URLSearchParams(window.location.search);
      const oauthErr = params.get("error");
      if (oauthErr && OAUTH_ERROR_MESSAGES[oauthErr]) {
        setAccessDenied(OAUTH_ERROR_MESSAGES[oauthErr]);
        params.delete("error");
        const nextQuery = params.toString();
        window.history.replaceState(
          null,
          "",
          window.location.pathname + (nextQuery ? `?${nextQuery}` : "") + window.location.hash
        );
      }

      const me = await getAuthMe();

      if (me.suspended) {
        setAccessDenied(SUSPENDED_MESSAGE);
        setUser(null);
        setNeedsOnboarding(false);
        setStatus("ready");
        return;
      }

      if (!me.user) {
        setUser(null);
        setIsAdmin(false);
        setAdminModeActive(false);
        setAdminModeUntil(null);
        setNeedsOnboarding(false);
        setStatus("ready");
        return;
      }

      const hostels = await getHostels().catch(() => []);
      setUser(mapApiUserToAuthUser(me.user, hostels));
      setIsAdmin(Boolean(me.isAdmin));
      setAdminModeActive(Boolean(me.isAdmin && me.adminModeActive));
      setAdminModeUntil(me.isAdmin && me.adminModeActive ? me.adminModeUntil ?? null : null);
      setNeedsOnboarding(me.needsOnboarding);
      setConfigError(null);
      setStatus("ready");

      const ids = await getSavedIds().catch(() => []);
      setSavedIds(ids);
    } catch (err) {
      setConfigError(
        err instanceof Error ? err.message : "Could not check your session."
      );
      setStatus("ready");
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const signInWithGoogle = useCallback(async () => {
    setAccessDenied(null);
    await apiSignInWithGoogle();
  }, []);

  // Client-side countdown timer only updates display state; server strictly enforces expiry.
  useEffect(() => {
    if (!adminModeActive || !adminModeUntil) return;
    const msLeft = adminModeUntil - Date.now();
    if (msLeft <= 0) {
      handleAdminModeExpired();
      return;
    }
    const timer = window.setTimeout(() => handleAdminModeExpired(), msLeft);
    return () => window.clearTimeout(timer);
  }, [adminModeActive, adminModeUntil, handleAdminModeExpired]);

  const signOut = useCallback(async () => {
    try {
      await signOutUser();
    } finally {
      setUser(null);
      setIsAdmin(false);
      setAdminModeActive(false);
      setAdminModeUntil(null);
      setAdminNotice(null);
      setNeedsOnboarding(false);
      setAccessDenied(null);
      setSavedIds([]);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const me = await getAuthMe();
    if (me.user) {
      setUser(mapApiUserToAuthUser(me.user, getCachedHostels() ?? []));
      setIsAdmin(Boolean(me.isAdmin));
      setAdminModeActive(Boolean(me.isAdmin && me.adminModeActive));
      setAdminModeUntil(me.isAdmin && me.adminModeActive ? me.adminModeUntil ?? null : null);
      setNeedsOnboarding(me.needsOnboarding);
    } else {
      setUser(null);
      setIsAdmin(false);
      setAdminModeActive(false);
      setAdminModeUntil(null);
      setNeedsOnboarding(false);
    }
  }, []);

  const saveOnboarding = useCallback(
    async (patch: Omit<OnboardingProfile, "avatarUrl">) => {
      if (!user) throw new Error("You must be signed in.");
      const res = await saveOnboardingProfile(patch);
      setUser(mapApiUserToAuthUser(res.user, getCachedHostels() ?? []));
      setNeedsOnboarding(res.needsOnboarding);
    },
    [user]
  );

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
        isAdmin,
        adminModeActive: isAdmin && adminModeActive,
        adminModeUntil: isAdmin && adminModeActive ? adminModeUntil : null,
        adminNotice,
        setAdminModeState,
        handleAdminModeExpired,
        clearAdminNotice,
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
