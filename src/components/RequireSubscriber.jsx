import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RequireSubscriber({ children }) {
  const { user, loading, profileLoaded } = useAuth();
  const location = useLocation();
  const [, tick] = useState(0);

  // Re-check the moment the subscription runs out, even if the page stays open
  useEffect(() => {
    if (!user?.premiumUntil) return;
    const ms = new Date(user.premiumUntil).getTime() - Date.now();
    if (ms <= 0 || ms > 2147483647) return;
    const t = setTimeout(() => tick((x) => x + 1), ms + 500);
    return () => clearTimeout(t);
  }, [user?.premiumUntil]);

  if (loading || (user && !profileLoaded)) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-[#7C8F85] text-sm">
        Checking your subscription...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const active = !!user.premiumUntil && new Date(user.premiumUntil) > new Date();
  if (!active) {
    return <Navigate to="/premium" replace />;
  }

  return children;
}