import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { AdminRoute, ProtectedRoute } from "@/components/auth/RouteGuards";
import { LandingPage } from "@/pages/LandingPage";
import { BrowsePage } from "@/pages/BrowsePage";
import { ListingDetailPage } from "@/pages/ListingDetailPage";
import { SellPage } from "@/pages/SellPage";
import { RequestsPage } from "@/pages/RequestsPage";
import {
  ForgotPasswordPage,
  LoginPage,
  SignupPage,
} from "@/pages/AuthPages";
import { DashboardPage } from "@/pages/DashboardPage";
import { NotificationsPage } from "@/pages/NotificationsPage";
import { AdminPage } from "@/pages/AdminPage";
import {
  AboutPage,
  ContactPage,
  NotFoundPage,
  PrivacyPage,
  SafetyTipsPage,
  TermsPage,
} from "@/pages/StaticInfoPages";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/listing/:id" element={<ListingDetailPage />} />
          <Route path="/requests" element={<RequestsPage />} />

          {/* Protected student routes (UI-only auth) */}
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

          {/* Admin moderation preview */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminPage />
              </AdminRoute>
            }
          />

          {/* Auth screens */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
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
      </BrowserRouter>
    </AuthProvider>
  );
}
