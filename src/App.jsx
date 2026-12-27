import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { PredictionProvider } from "./context/PredictionContext";
import { BookingCodeProvider } from "./context/BookingCodeContext";
import { AuthProvider as AdminAuthProvider } from "./admin/AdminAuthContext.jsx";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import RequireSubscriber from "./components/RequireSubscriber";
import AgeGate from "./components/AgeGate";
import PremiumWelcome from "./components/PremiumWelcome";
import PaymentPopup from "./components/PaymentPopup";
import SupportChat from "./components/SupportChat";
import AnnouncementBanner from "./components/AnnouncementBanner";

import Home from "./pages/Home.jsx";
import Predictions from "./pages/Predictions";
import Premium from "./pages/Premium";
import AuthPage from "./pages/AuthPage";
import Account from "./pages/Account";
import SetPassword from "./pages/SetPassword";
import Members from "./pages/Members";
import ResponsibleGambling from "./pages/ResponsibleGambling";

import AdminDashboard from "./admin/AdminDashboard";
import AdminLogin from "./admin/AdminLogin";
import AdminPremiumManager from "./admin/AdminPremiumManager";
import AdminSubscriptions from "./admin/AdminSubscriptions";
import RequireAdmin from "./admin/RequireAdmin";
import PaymentAlert from "./admin/PaymentAlert";

const ADMIN_LOGIN_PATH = "/admin/login";

export default function App() {
  return (
    <AuthProvider>
      <PredictionProvider>
        <BookingCodeProvider>
          <AdminAuthProvider>
            <BrowserRouter>
              <div className="min-h-screen bg-[#0A0D0B] text-[#E9F0EC] font-sans">
                {/* 18+ confirmation — shows once per browser */}
                <AgeGate />

                <Navbar />

                {/* Shows only to admins when payments are pending */}
                <PaymentAlert />

                {/* One-time welcome after a subscription is approved */}
                <PremiumWelcome />

                {/* Tells a user their payment was approved or rejected */}
                <PaymentPopup />

                {/* Floating customer support chat for logged-in users */}
                <SupportChat />

                {/* Admin announcements at the top of every page */}
                <AnnouncementBanner />

                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/predictions" element={<Predictions />} />
                  <Route path="/premium" element={<Premium />} />
                  <Route path="/login" element={<AuthPage mode="login" />} />
                  <Route path="/register" element={<AuthPage mode="register" />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/set-password" element={<SetPassword />} />
                  <Route path="/responsible-gambling" element={<ResponsibleGambling />} />

                  {/* Subscribers only: slips */}
                  <Route
                    path="/members"
                    element={
                      <RequireSubscriber>
                        <Members />
                      </RequireSubscriber>
                    }
                  />

                  <Route
                    path="/admin"
                    element={
                      <RequireAdmin>
                        <AdminDashboard />
                      </RequireAdmin>
                    }
                  />

                  {/* Admin: post slips */}
                  <Route
                    path="/admin/premium"
                    element={
                      <RequireAdmin>
                        <AdminPremiumManager />
                      </RequireAdmin>
                    }
                  />

                  {/* Admin: approve or reject payments */}
                  <Route
                    path="/admin/subscriptions"
                    element={
                      <RequireAdmin>
                        <AdminSubscriptions />
                      </RequireAdmin>
                    }
                  />

                  <Route path={ADMIN_LOGIN_PATH} element={<AdminLogin />} />

                  {/* Unknown URLs go home */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>

                <Footer />
              </div>
            </BrowserRouter>
          </AdminAuthProvider>
        </BookingCodeProvider>
      </PredictionProvider>
    </AuthProvider>
  );
}