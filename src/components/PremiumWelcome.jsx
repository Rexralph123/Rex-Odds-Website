import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Crown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSubscription, date } from "../lib/subscriptions";

export default function PremiumWelcome() {
  const { user, sub } = useSubscription();
  const { refreshProfile } = useAuth();
  const [open, setOpen] = useState(false);

  const active = sub?.status === "active" && new Date(sub.expires_at) > new Date();
  const key = active && user ? `rex-welcome-${user.id}-${sub.expires_at}` : null;

  useEffect(() => {
    if (!key) return setOpen(false);
    refreshProfile();
    try {
      if (!localStorage.getItem(key)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, [key]);

  if (!open || !key) return null;

  const close = () => {
    try {
      localStorage.setItem(key, "seen");
    } catch {
      /* storage blocked */
    }
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5">
      <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-lg border border-[#E8C15A]/50 bg-[#12110B] p-7 text-center shadow-2xl">
        <Crown size={44} className="mx-auto text-[#E8C15A] mb-4" />
        <p className="font-display text-2xl tracking-wide text-white mb-2">WELCOME TO PREMIUM</p>
        <p className="text-sm text-[#C9C3AE] mb-6">Your subscription is active until {date(sub.expires_at)}.</p>
        <Link to="/members" onClick={close} className="block rounded-sm bg-[#E8C15A] py-3 text-sm font-semibold uppercase text-[#171305]">
          View my picks
        </Link>
        <button onClick={close} className="mt-3 text-sm text-[#93A69B]">Close</button>
      </div>
    </div>
  );
}