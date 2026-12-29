import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { AdminRoute, ProtectedRoute } from "@/components/auth/RouteGuards";
import { LandingPage } from "@/pages/LandingPage";

const BrowsePage = lazy(() =>
  import("@/pages/BrowsePage").then((m) => ({ default: m.BrowsePage }))
);
const ListingDetailPage = lazy(() =>
  import("@/pages/ListingDetailPage").then((m) => ({ default: m.ListingDetailPage }))
);
const SellPage = lazy(() =>
  import("@/pages/SellPage").then((m) => ({ default: m.SellPage }))
);
const RequestsPage = lazy(() =>
  import("@/pages/RequestsPage").then((m) => ({ default: m.RequestsPage }))
);
const LoginPage = lazy(() =>
  import("@/pages/AuthPages").then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import("@/pages/AuthPages").then((m) => ({ default: m.SignupPage }))
);
const ForgotPasswordPage = lazy(() =>
  import("@/pages/AuthPages").then((m) => ({ default: m.ForgotPasswordPage }))
);
const AuthCallbackPage = lazy(() =>
  import("@/pages/AuthPages").then((m) => ({ default: m.AuthCallbackPage }))
);
const OnboardingPage = lazy(() =>
  import("@/pages/AuthPages").then((m) => ({ default: m.OnboardingPage }))
);
const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const NotificationsPage = lazy(() =>
  import("@/pages/NotificationsPage").then((m) => ({ default: m.NotificationsPage }))
);
const AdminPage = lazy(() =>
  import("@/pages/AdminPage").then((m) => ({ default: m.AdminPage }))
);
const AboutPage = lazy(() =>
  import("@/pages/StaticInfoPages").then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import("@/pages/StaticInfoPages").then((m) => ({ default: m.ContactPage }))
);
const TermsPage = lazy(() =>
  import("@/pages/StaticInfoPages").then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import("@/pages/StaticInfoPages").then((m) => ({ default: m.PrivacyPage }))
);
const SafetyTipsPage = lazy(() =>
  import("@/pages/StaticInfoPages").then((m) => ({ default: m.SafetyTipsPage }))
);
const NotFoundPage = lazy(() =>
  import("@/pages/StaticInfoPages").then((m) => ({ default: m.NotFoundPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[100svh] items-center justify-center bg-ivory text-maroon-deep">
      <div className="font-mono text-xs uppercase tracking-[0.22em] opacity-70">
        Loading Punah…
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/listing/:id" element={<ListingDetailPage />} />
            <Route path="/requests" element={<RequestsPage />} />

            {/* Protected student routes */}
            <Route
              path="/sell"
              element={
                <ProtectedRoute>
                  <SellPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin moderation */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPage />
                </AdminRoute>
              }
            />

            {/* First-login details */}
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />

            {/* Auth screens — Google-only, no passwords */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Info & legal pages */}
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/safety" element={<SafetyTipsPage />} />

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
