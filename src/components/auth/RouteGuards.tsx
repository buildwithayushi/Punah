import { Navigate, useLocation } from "react-router-dom";
import { CampusLoader } from "@/components/loading/CampusLoader";
import { useAuth } from "@/context/AuthContext";

/**
 * Shown while the first session check is still running. Without this, a hard
 * refresh would briefly look "logged out" and bounce the user to /login.
 */
function AuthLoading() {
  return <CampusLoader fullScreen label="Loading your account..." />;
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { status, isLoggedIn, accessDenied, needsOnboarding } = useAuth();
  const location = useLocation();

  // 1. Wait for the session to settle before deciding anything.
  if (status === "loading") return <AuthLoading />;

  // 2. A rejected (wrong domain) or suspended account is signed out, so it is
  //    not logged in either. Send them to /login, which shows the notice.
  if (accessDenied) {
    return <Navigate to="/login" replace />;
  }

  // 3. Plain "not signed in": back to the landing page, where the Login and
  //    Get Started buttons begin the Google flow.
  if (!isLoggedIn) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  // 4. Signed in but the profile is still incomplete (no hostel yet): send them
  //    to finish onboarding instead of rendering a page that cannot work.
  if (needsOnboarding && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { status, isLoggedIn, accessDenied, role } = useAuth();

  if (status === "loading") return <AuthLoading />;

  if (accessDenied) return <Navigate to="/login" replace />;
  if (!isLoggedIn) return <Navigate to="/" replace />;

  // Signed in but not an admin: send them somewhere useful instead of a 403.
  if (role !== "admin") return <Navigate to="/browse" replace />;

  return <>{children}</>;
}
