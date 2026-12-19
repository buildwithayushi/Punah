import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, MailCheck } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { COLLEGES, DEFAULT_COLLEGE_ID } from "@/data/colleges";
import { HOSTELS, type Hostel } from "@/data/hostels.js";
import { resendVerification, sendPasswordReset } from "@/services/authService";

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
    <div className="grid min-h-screen bg-[#0a0a0f] text-[#f5f5f7] lg:grid-cols-2">
      {/* Left Branded Panel (desktop only) */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-[#12121a] p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-[#7c3aed]/30 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-[#ff7a18]/25 blur-[120px]"
        />
        <Link to="/" className="relative z-10 w-fit">
          <Wordmark size="lg" />
        </Link>
        <div className="relative z-10 max-w-md space-y-4">
          <h2 className="font-display text-4xl font-bold leading-tight">
            Your campus. <span className="text-gradient">Zero buried chats.</span>
          </h2>
          <p className="text-sm leading-relaxed text-[#a1a1aa]">
            Verified students only. Buy, sell, and request second-hand gear with
            live availability across your hostels.
          </p>
        </div>
        <p className="relative z-10 text-xs text-[#71717a]">
          Made at IIT (BHU), Varanasi · UI-only auth preview
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link to="/">
              <Wordmark size="md" />
            </Link>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">{title}</h1>
          <p className="mt-1.5 text-sm text-[#a1a1aa]">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/browse";

  const [email, setEmail] = useState("riya.deshmukh@itbhu.ac.in");
  const [password, setPassword] = useState("••••••••");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in with your verified college email."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p role="alert" className="rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/10 px-3 py-2 text-xs text-[#fca5a5]">
            {error}
          </p>
        )}
        <div>
          <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
            College email
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@itbhu.ac.in"
            className="h-11 w-full rounded-xl border border-white/12 bg-[#12121a] px-3.5 text-sm text-[#f5f5f7]"
          />
        </div>
        <div>
          <div className="mb-1 flex justify-between">
            <label htmlFor="login-pass" className="text-xs font-medium text-[#d4d4d8]">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-[#c4b5fd] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 w-full rounded-xl border border-white/12 bg-[#12121a] px-3.5 text-sm text-[#f5f5f7]"
          />
        </div>
        <Button type="submit" variant="gradient" size="lg" className="w-full" disabled={loading}>
          {loading ? "Signing in..." : "Log in"}
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-[#a1a1aa]">
        New to SpotDeal?{" "}
        <Link to="/signup" className="text-[#ff9b54] font-medium hover:underline">
          Create student account
        </Link>
      </p>
    </AuthShell>
  );
}

export function SignupPage() {
  const { signup } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hostelId, setHostelId] = useState<Hostel["id"]>("limbdi");
  const [department, setDepartment] = useState("Mechanical");
  const [year, setYear] = useState("2nd year");
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [resent, setResent] = useState(false);

  const isDomainValid = !email || email.endsWith("@itbhu.ac.in");
  const strength = password.length >= 10 ? 3 : password.length >= 6 ? 2 : password.length > 0 ? 1 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.endsWith("@itbhu.ac.in")) {
      setError("Please use your @itbhu.ac.in college email.");
      return;
    }
    if (!agreed) {
      setError("Please accept the terms to continue.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await signup({
        name,
        email,
        department,
        year,
        hostelId,
        collegeId: DEFAULT_COLLEGE_ID,
      });
      setDone(true);
    } catch {
      setError("Could not create account.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthShell
        title="Verify your email"
        subtitle={`We sent a verification link to ${email}`}
      >
        <div className="rounded-2xl border border-[#22c55e]/35 bg-[#22c55e]/10 p-6 text-center space-y-4">
          <MailCheck className="mx-auto h-10 w-10 text-[#4ade80]" />
          <p className="text-sm text-[#dcfce7]">
            Preview mode: your mock account is ready to explore.
          </p>
          <div className="flex flex-col gap-2">
            <Link to="/browse">
              <Button variant="gradient" className="w-full">
                Go to Browse
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await resendVerification(email);
                setResent(true);
              }}
            >
              {resent ? "Verification resent!" : "Resend email"}
            </Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Join SpotDeal"
      subtitle="Student-only access with your institute email."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <p role="alert" className="rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/10 px-3 py-2 text-xs text-[#fca5a5]">
            {error}
          </p>
        )}
        <div>
          <label htmlFor="su-name" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
            Full name
          </label>
          <input
            id="su-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ananya Verma"
            className="h-10 w-full rounded-xl border border-white/12 bg-[#12121a] px-3 text-sm text-[#f5f5f7]"
          />
        </div>
        <div>
          <label htmlFor="su-email" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
            College email
          </label>
          <input
            id="su-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@itbhu.ac.in"
            className="h-10 w-full rounded-xl border border-white/12 bg-[#12121a] px-3 text-sm text-[#f5f5f7]"
          />
          {!isDomainValid && (
            <p className="mt-1 text-[11px] text-[#f87171]">
              Must end with @itbhu.ac.in
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="su-college" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
              College
            </label>
            <select
              id="su-college"
              className="h-10 w-full rounded-xl border border-white/12 bg-[#12121a] px-2.5 text-xs text-[#f5f5f7]"
            >
              {COLLEGES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="su-hostel" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
              Hostel
            </label>
            <select
              id="su-hostel"
              value={hostelId}
              onChange={(e) => setHostelId(e.target.value as Hostel["id"])}
              className="h-10 w-full rounded-xl border border-white/12 bg-[#12121a] px-2.5 text-xs text-[#f5f5f7]"
            >
              {HOSTELS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            aria-label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Department"
            className="h-10 w-full rounded-xl border border-white/12 bg-[#12121a] px-3 text-xs text-[#f5f5f7]"
          />
          <input
            aria-label="Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Year"
            className="h-10 w-full rounded-xl border border-white/12 bg-[#12121a] px-3 text-xs text-[#f5f5f7]"
          />
        </div>
        <div>
          <label htmlFor="su-pass" className="mb-1 block text-xs font-medium text-[#d4d4d8]">
            Password
          </label>
          <input
            id="su-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/12 bg-[#12121a] px-3 text-sm text-[#f5f5f7]"
          />
          <div className="mt-1.5 flex gap-1">
            {[1, 2, 3].map((lvl) => (
              <div
                key={lvl}
                className={`h-1 flex-1 rounded-full ${
                  strength >= lvl
                    ? lvl === 1
                      ? "bg-[#ef4444]"
                      : lvl === 2
                      ? "bg-[#f59e0b]"
                      : "bg-[#22c55e]"
                    : "bg-white/10"
                }`}
              />
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-[#a1a1aa]">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="accent-[#7c3aed]"
          />
          I agree to the campus Terms &amp; Safety guidelines
        </label>
        <Button type="submit" variant="gradient" size="lg" className="w-full" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>
      <p className="mt-5 text-center text-xs text-[#a1a1aa]">
        Already have an account?{" "}
        <Link to="/login" className="text-[#ff9b54] font-medium hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendPasswordReset(email);
    setSent(true);
  };

  return (
    <AuthShell
      title="Reset password"
      subtitle="Enter your college email to receive a reset link."
    >
      {sent ? (
        <div className="rounded-2xl border border-[#22c55e]/35 bg-[#22c55e]/10 p-5 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#4ade80]" />
          <p className="text-sm text-[#dcfce7]">
            Reset link sent to {email} (UI demo).
          </p>
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Back to login
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@itbhu.ac.in"
            className="h-11 w-full rounded-xl border border-white/12 bg-[#12121a] px-3.5 text-sm text-[#f5f5f7]"
          />
          <Button type="submit" variant="gradient" className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
