import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";
import { HostelSelect } from "@/components/ui/HostelSelect";
import { useAuth } from "@/context/AuthContext";
import { COLLEGES } from "@/data/colleges";
import { getHostels, type Hostel } from "@/services/hostelsService";
import {
  computeYearOfStudy,
  getDepartmentOptions,
  type DepartmentOption,
} from "@/services/authService";

// ---------------------------------------------------------------------------
// Shared chrome
// ---------------------------------------------------------------------------

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[100dvh] bg-ivory text-charcoal lg:grid-cols-2">
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-brass/30 bg-[#1D0A11] p-12 text-ivory">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-brass/20 blur-[120px]" />
        <Link to="/" className="relative z-10 w-fit">
          <Wordmark size="lg" tone="light" showSubtitle />
        </Link>
        <div className="relative z-10 max-w-md space-y-4">
          <p className="font-devanagari text-lg text-brass-pale">पुनः — वस्तूनां पुनः उपयोगः</p>
          <h2 className="font-editorial text-5xl font-medium leading-[1.02]">
            Used once. <span className="italic text-brass-pale">Useful again.</span>
          </h2>
          <p className="text-sm leading-relaxed text-ivory/75">
            Verified IIT (BHU) students only. Buy, sell, and request second-hand gear with live availability across your hostels.
          </p>
        </div>
        <p className="relative z-10 font-mono text-[10.5px] uppercase tracking-[0.2em] text-ivory/50">
          Made at IIT (BHU), Varanasi. · Students only
        </p>
      </div>

      <div className="sandstone-surface min-w-0 flex flex-col items-center justify-center px-4 py-8 sm:px-8 sm:py-12">
        <div className="w-full min-w-0 max-w-md rounded-2xl border border-sandstone bg-ivory-pure p-5 sm:p-8 shadow-heritage">
          <div className="mb-8 lg:hidden">
            <Link to="/">
              <Wordmark size="md" tone="dark" showSubtitle />
            </Link>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-maroon-deep">{title}</h1>
          <p className="mt-1.5 text-sm text-charcoal-muted">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

function FullPageSpinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-charcoal-muted">
      <Loader2 className="h-6 w-6 animate-spin text-maroon" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

/** Google's "G" mark, drawn inline so no extra asset or network call is needed. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.87c2.27-2.09 3.55-5.17 3.55-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.27a12 12 0 0 0 0 10.76l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Shared sign-in screen (used by /login and /signup)
// ---------------------------------------------------------------------------

const RETURN_TO_KEY = "spotdeal_return_to";

function safeReturnPath(path: string | null | undefined): string | null {
  if (!path) return null;
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path === "/login" || path === "/signup" || path === "/auth/callback") {
    return null;
  }
  return path;
}

function readReturnTo(): string | null {
  try {
    return safeReturnPath(window.sessionStorage.getItem(RETURN_TO_KEY));
  } catch {
    return null;
  }
}

function saveReturnTo(path: string | null | undefined) {
  const safe = safeReturnPath(path);
  try {
    if (safe) {
      window.sessionStorage.setItem(RETURN_TO_KEY, safe);
    }
  } catch {
    // ignore storage errors
  }
}

function consumeReturnTo(fallback = "/browse"): string {
  const stored = readReturnTo();
  try {
    window.sessionStorage.removeItem(RETURN_TO_KEY);
  } catch {
    // ignore storage errors
  }
  return stored ?? fallback;
}

function GoogleAuthScreen({
  heading,
  subheading,
}: {
  heading: string;
  subheading: string;
}) {
  const {
    status,
    isLoggedIn,
    needsOnboarding,
    accessDenied,
    configError,
    signInWithGoogle,
    clearAccessDenied,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const stateFrom = safeReturnPath(
    (location.state as { from?: string } | null)?.from
  );
  const from = stateFrom ?? readReturnTo() ?? "/browse";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const domain = COLLEGES[0]?.emailDomain ?? "itbhu.ac.in";

  // Persist return path across Google OAuth full-page redirect.
  useEffect(() => {
    if (stateFrom) {
      saveReturnTo(stateFrom);
    }
  }, [stateFrom]);

  // If a session already exists, skip the sign-in screen entirely.
  useEffect(() => {
    if (status !== "ready") return;
    if (isLoggedIn) {
      if (needsOnboarding) {
        navigate("/onboarding", { replace: true });
      } else {
        navigate(consumeReturnTo(from), { replace: true });
      }
    }
  }, [status, isLoggedIn, needsOnboarding, from, navigate]);

  // Map OAuth errors passed back via ?error= without clobbering domain_not_allowed
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const oauthError = params.get("error");
    if (!oauthError) return;
    const message =
      oauthError === "domain_not_allowed"
        ? "Only IIT (BHU) college email (@itbhu.ac.in) is allowed."
        : oauthError === "email_not_verified"
        ? "Your Google email address must be verified before signing in."
        : oauthError === "access_denied"
        ? "Google sign-in was cancelled. You can try again whenever you're ready."
        : params.get("error_description") ||
          "Google sign-in could not be completed. Please try again.";
    setError(message);
    params.delete("error");
    params.delete("error_description");
    const rest = params.toString();
    navigate(
      { pathname: location.pathname, search: rest ? `?${rest}` : "" },
      { replace: true }
    );
  }, [location.search, location.pathname, navigate]);

  const handleGoogle = async () => {
    setError(null);
    clearAccessDenied();
    setLoading(true);
    try {
      await signInWithGoogle();
      // The browser is redirected to Google's consent screen. We deliberately
      // keep the spinner on so nothing flashes before the redirect happens.
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach Google. Check your connection and try again."
      );
      setLoading(false);
    }
  };

  if (status === "loading") {
    return (
      <AuthShell title="One moment" subtitle="Checking your session...">
        <FullPageSpinner label="Checking your session..." />
      </AuthShell>
    );
  }

  // Friendly block for a wrong-domain account or a suspended profile.
  if (accessDenied) {
    return (
      <AuthShell title="Access restricted" subtitle="This account can't use Punah.">
        <div className="rounded-2xl border border-maroon/40 bg-maroon/10 p-6 text-center space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-maroon" />
          <p className="text-sm leading-relaxed text-maroon-deep">{accessDenied}</p>
          <Button
            variant="gradient"
            className="w-full"
            onClick={handleGoogle}
            disabled={loading}
          >
            {loading ? "Opening Google..." : "Try again"}
          </Button>
        </div>
        <p className="mt-6 text-center text-xs text-charcoal-muted">
          <Link to="/" className="text-maroon hover:underline">
            Back to home
          </Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={heading} subtitle={subheading}>
      {(configError || error) && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-maroon/40 bg-maroon/10 px-3 py-2 text-xs text-maroon-deep"
        >
          {error ?? configError}
        </p>
      )}

      <Button
        variant="default"
        size="lg"
        className="h-auto min-h-[48px] w-full whitespace-normal rounded-full px-5 py-3 text-center leading-snug"
        onClick={handleGoogle}
        disabled={loading || Boolean(configError)}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <GoogleMark />
        )}
        <span>Continue with your IIT BHU Google account</span>
      </Button>

      <p className="mt-4 text-center text-xs leading-relaxed text-charcoal-muted">
        Use the Google account linked to your <strong>@{domain}</strong> email.
        Only IIT (BHU) students can join, so other accounts are not accepted.
      </p>
    </AuthShell>
  );
}

export function LoginPage() {
  return (
    <GoogleAuthScreen
      heading="Welcome back"
      subheading="Log in with your IIT BHU Google account in one tap."
    />
  );
}

export function SignupPage() {
  return (
    <GoogleAuthScreen
      heading="Join Punah"
      subheading="Student-only access with your institute Google account."
    />
  );
}

/** Password screens no longer exist: send anyone who lands here to sign-in. */
export function ForgotPasswordPage() {
  return <Navigate to="/login" replace />;
}

// ---------------------------------------------------------------------------
// OAuth callback
// ---------------------------------------------------------------------------

/**
 * OAuth callback landing route. The Worker callback has already set the
 * session cookie by the time this renders, so we wait for AuthProvider to settle.
 */
export function AuthCallbackPage() {
  const { status, isLoggedIn, needsOnboarding, accessDenied } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (status !== "ready") return;
    if (isLoggedIn) {
      if (needsOnboarding) {
        navigate("/onboarding", { replace: true });
      } else {
        navigate(consumeReturnTo("/browse"), { replace: true });
      }
    } else {
      // Either the sign-in failed or was rejected by our checks; /login shows
      // the right message (including the friendly student-only notice).
      navigate("/login", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, isLoggedIn, needsOnboarding, accessDenied]);

  return (
    <AuthShell title="Signing you in" subtitle="Just a moment while we verify your account.">
      <FullPageSpinner label="Verifying your IIT BHU account..." />
    </AuthShell>
  );
}

// ---------------------------------------------------------------------------
// First-login onboarding
// ---------------------------------------------------------------------------

export function OnboardingPage() {
  const {
    status,
    isLoggedIn,
    user,
    needsOnboarding,
    saveOnboarding,
  } = useAuth();
  const navigate = useNavigate();

  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [batchYear, setBatchYear] = useState("");
  const [hostelId, setHostelId] = useState<string>("");
  const [whatsapp, setWhatsapp] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load the department + hostel lists once (hostels come from the database).
  useEffect(() => {
    getDepartmentOptions().then(setDepartments).catch(() => setDepartments([]));
    getHostels().then(setHostels).catch(() => setHostels([]));
  }, []);

  // Pre-fill every field from the profile the signup trigger already created.
  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setDepartment(user.department || "");
    setBatchYear(user.batchYear ? String(user.batchYear) : "");
    setHostelId(user.hostelId ?? "");
  }, [user]);

  // Guard: must be signed in; anyone already onboarded can leave.
  useEffect(() => {
    if (status !== "ready") return;
    if (!isLoggedIn) navigate("/login", { replace: true });
  }, [status, isLoggedIn, navigate]);

  // Batch years: this academic year and the previous few, newest first.
  const now = new Date();
  const academicYear =
    now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const batchYears = Array.from({ length: 7 }, (_, i) => academicYear + 1 - i);
  const yearOfStudy = computeYearOfStudy(Number(batchYear) || null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!hostelId) {
      setError("Please choose your hostel so buyers know where to meet you.");
      return;
    }
    setSaving(true);
    try {
      await saveOnboarding({
        name: name.trim() || user?.name || "Student",
        department: department || null,
        batchYear: Number(batchYear) || null,
        hostelId: hostelId || null,
        whatsappNumber: whatsapp.trim() || null,
      });
      navigate(consumeReturnTo("/browse"), { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your details."
      );
      setSaving(false);
    }
  };

  if (status === "loading") {
    return (
      <AuthShell title="One moment" subtitle="Loading your profile...">
        <FullPageSpinner label="Loading your profile..." />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Almost there"
      subtitle="Confirm a few details so campus can trust your listings."
    >
      <form onSubmit={handleSave} className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-maroon/40 bg-maroon/10 px-3 py-2 text-xs text-maroon-deep"
          >
            {error}
          </p>
        )}

        <div>
          <label htmlFor="ob-name" className="mb-1 block text-xs font-semibold text-charcoal-soft">
            Full name
          </label>
          <input
            id="ob-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3.5 text-sm text-charcoal focus:border-maroon focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="ob-dept" className="mb-1 block text-xs font-semibold text-charcoal-soft">
              Department
            </label>
            <select
              id="ob-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-2.5 text-xs text-charcoal focus:border-maroon focus:outline-none"
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ob-batch" className="mb-1 block text-xs font-semibold text-charcoal-soft">
              Batch year (admission)
            </label>
            <select
              id="ob-batch"
              value={batchYear}
              onChange={(e) => setBatchYear(e.target.value)}
              className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-2.5 text-xs text-charcoal focus:border-maroon focus:outline-none"
            >
              <option value="">Select year</option>
              {batchYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {yearOfStudy && (
          <p className="-mt-2 text-[11px] text-charcoal-muted">
            That makes you a <span className="font-semibold text-maroon-deep">{yearOfStudy}</span> student.
          </p>
        )}

        <div>
          <label htmlFor="ob-hostel" className="mb-1 block text-xs font-semibold text-charcoal-soft">
            Hostel
          </label>
          <HostelSelect
            hostels={hostels}
            value={hostelId}
            onChange={setHostelId}
            inputId="ob-hostel"
          />
        </div>

        <div>
          <label htmlFor="ob-whatsapp" className="mb-1 block text-xs font-semibold text-charcoal-soft">
            WhatsApp number <span className="font-normal text-charcoal-light">(optional)</span>
          </label>
          <input
            id="ob-whatsapp"
            type="tel"
            inputMode="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="+91 ..."
            className="h-11 w-full rounded-xl border border-sandstone bg-ivory px-3.5 text-sm text-charcoal placeholder:text-charcoal-light focus:border-maroon focus:outline-none"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-charcoal-muted">
            Shared only with the person you reserve or sell to. It is never shown
            publicly on your listings.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <Button
            type="submit"
            variant="gradient"
            size="lg"
            className="w-full rounded-full"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save and continue"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full rounded-full"
            onClick={() => navigate(consumeReturnTo("/browse"), { replace: true })}
            disabled={saving}
          >
            Skip for now
          </Button>
        </div>
      </form>
      {needsOnboarding && (
        <p className="mt-4 text-center text-[11px] text-charcoal-muted">
          You can add or change these later from your dashboard.
        </p>
      )}
    </AuthShell>
  );
}
