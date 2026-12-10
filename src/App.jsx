import "./App.css";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { PredictionProvider } from "./context/PredictionContext";
import { BookingCodeProvider } from "./context/BookingCodeContext";
import { AuthProvider as AdminAuthProvider } from "./admin/AdminAuthContext.jsx";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import RequireSubscriber from "./components/RequireSubscriber";
import AgeGate from "./components/AgeGate";

import Home from "./pages/Home.jsx";
import Predictions from "./pages/Predictions";
import Premium from "./pages/Premium";
import AuthPage from "./pages/AuthPage";
import Account from "./pages/Account";
import Members from "./pages/Members";
import ResponsibleGambling from "./pages/ResponsibleGambling";

import AdminDashboard from "./admin/AdminDashboard";
import AdminLogin from "./admin/AdminLogin";
import AdminPremiumManager from "./admin/AdminPremiumManager";
import RequireAdmin from "./admin/RequireAdmin";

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

                <Routes>
                  <Route path="/" element={<Home />} />

                  <Route
                    path="/predictions"
                    element={<Predictions />}
                  />

                  <Route
                    path="/premium"
                    element={<Premium />}
                  />

                  <Route
                    path="/login"
                    element={<AuthPage mode="login" />}
                  />

                  <Route
                    path="/register"
                    element={<AuthPage mode="register" />}
                  />

                  <Route
                    path="/account"
                    element={<Account />}
                  />

                  <Route
                    path="/responsible-gambling"
                    element={<ResponsibleGambling />}
                  />

                  {/* Subscribers only: slips + notifications */}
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

                  {/* Admin: post slips and send notifications */}
                  <Route
                    path="/admin/premium"
                    element={
                      <RequireAdmin>
                        <AdminPremiumManager />
                      </RequireAdmin>
                    }
                  />

                  <Route
                    path={ADMIN_LOGIN_PATH}
                    element={<AdminLogin />}
                  />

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