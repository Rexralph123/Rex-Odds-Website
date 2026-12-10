import { useEffect, useState } from "react";
import { Bell, Check, Loader2 } from "lucide-react";
import { supabase } from "../lib/AdminsupabaseClient";
import { useAuth } from "../context/AuthContext";

const STORAGE_KEY = "rexodds_waitlist_joined";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 08012345678 / 8012345678 / 2348012345678 / +234 801 234 5678 -> +2348012345678
function normalizePhone(input) {
  const digits = String(input || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("234") && digits.length === 13) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `+234${digits.slice(1)}`;
  if (digits.length === 10) return `+234${digits}`;
  return null; // invalid
}

export default function GetNotifiedForm({ source = "predictions" }) {
  const { user } = useAuth();

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [message, setMessage] = useState("");

  // Prefill email for logged-in users
  useEffect(() => {
    if (user?.email && !email) setEmail(user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  // Remember if this browser already joined
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY)) setStatus("success");
    } catch {
      /* storage blocked — ignore */
    }
  }, []);

  const handleSubmit = async () => {
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizePhone(phone);

    if (!cleanEmail && !cleanPhone) {
      setStatus("error");
      setMessage("Enter your email or WhatsApp number.");
      return;
    }
    if (cleanEmail && !EMAIL_RE.test(cleanEmail)) {
      setStatus("error");
      setMessage("That email doesn't look right.");
      return;
    }
    if (cleanPhone === null) {
      setStatus("error");
      setMessage("Enter a valid Nigerian number, e.g. 08012345678.");
      return;
    }

    setStatus("loading");

    const { error } = await supabase.from("waitlist").insert({
      email: cleanEmail || null,
      phone: cleanPhone || null,
      source,
      user_id: user?.id ?? null,
    });

    // 23505 = already on the list — treat as success
    if (error && error.code !== "23505") {
      console.error("Waitlist signup failed:", error.message);
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }

    setStatus("success");
    setMessage(error ? "You're already on the list!" : "");
  };

  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-2">
        <span className="flex items-center gap-2 bg-[#173B2A] text-[#3FE08C] text-xs font-mono uppercase tracking-widest px-4 py-2.5 rounded-sm border border-[#2A6B49]">
          <Check size={14} />
          {message || "You're on the list"}
        </span>
        <p className="text-xs text-[#7C8F85]">
          We'll let you know the moment Premium goes live.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          inputMode="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          className="flex-1 bg-[#08130D] border border-[#1B211C] rounded-sm px-3.5 py-3 text-sm text-white placeholder-[#5C6E65] focus:outline-none focus:border-[#1FDB77]"
        />
        <input
          type="tel"
          inputMode="tel"
          placeholder="WhatsApp no. (optional)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          className="flex-1 bg-[#08130D] border border-[#1B211C] rounded-sm px-3.5 py-3 text-sm text-white placeholder-[#5C6E65] focus:outline-none focus:border-[#1FDB77]"
        />
      </div>

      <button
        onClick={handleSubmit}
        disabled={status === "loading"}
        className="w-full mt-3 flex items-center justify-center gap-2 bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm tracking-wide px-7 py-3.5 rounded-sm hover:bg-[#3FE68B] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {status === "loading" ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Bell size={16} />
        )}
        {status === "loading" ? "Joining..." : "Get Notified"}
      </button>

      {status === "error" && message && (
        <p className="text-xs text-red-400 mt-2 text-center">{message}</p>
      )}
    </div>
  );
}