import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import MySubscription from "../components/MySubscription";

export default function Account() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading, navigate]);

  if (loading || !user) return null;

  return (
    <div className="max-w-lg mx-auto px-5 py-16 space-y-5 text-[#D6E0DA]">
      <p className="font-display text-3xl text-white tracking-wide">MY ACCOUNT</p>
      <div className="border border-[#1B211C] bg-[#0D120F] rounded-sm p-6">
        <p className="text-white">{user.name}</p>
        <p className="text-sm text-[#7C8F85]">{user.email}</p>
      </div>
      <MySubscription />
    </div>
  );
}
