import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "../lib/AdminsupabaseClient";
import { naira } from "../lib/subscriptions";
import { useAuth } from "../context/AuthContext";

// Shared with the notification bell so both show the same message
export const paymentTitle = (p) => (p.status === "approved" ? "Payment approved" : "Payment rejected");

export const paymentText = (p) =>
  p.status === "approved"
    ? `Your payment of ${naira(p.amount)} (ref ${p.reference}) was approved. Your premium access is now active.`
    : [
        `Your payment of ${naira(p.amount)} (ref ${p.reference}) was rejected.`,
        p.rejection_reason ? `Reason: ${p.rejection_reason}` : "",
        "Check your payment details and submit again, or message customer support.",
      ].filter(Boolean).join("\n");

export default function PaymentPopup() {
  const { user } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();
  const [payment, setPayment] = useState(null);

  const load = useCallback(async () => {
    if (!userId) return setPayment(null);

    // Only the newest submission can pop up
    const { data, error } = await supabase.from("payment_submissions").select("*")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) return console.error("Payment check:", error.message);
    if (!data || !["approved", "rejected"].includes(data.status)) return setPayment(null);

    const key = `popup-pay-${data.id}-${data.status}`;
    if (localStorage.getItem(key)) return setPayment(null);
    const seen = await supabase.from("notification_states").select("item_key")
      .eq("user_id", userId).eq("item_key", key).maybeSingle();
    if (seen.error) console.error("Seen check:", seen.error.message);
    setPayment(seen.data ? null : data);
  }, [userId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);

  if (!userId || !payment) return null;

  const approved = payment.status === "approved";
  const Icon = approved ? CheckCircle2 : XCircle;

  // Remember that this pop-up was seen. The message stays in the bell.
  async function close(then) {
    const key = `popup-pay-${payment.id}-${payment.status}`;
    localStorage.setItem(key, "1");
    setPayment(null);
    then?.();
    const { error } = await supabase.from("notification_states")
      .upsert({ user_id: userId, item_key: key, deleted: false });
    if (error) console.error("Close pop-up:", error.message);
  }

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 font-sans">
      <div role="alertdialog" aria-modal="true" aria-labelledby="payment-title"
        className={`w-full max-w-sm rounded-2xl border bg-[#0D120F] p-6 text-center text-white shadow-2xl ${approved ? "border-[#1FDB77]/40" : "border-red-400/30"}`}>
        <Icon size={44} className={`mx-auto mb-3 ${approved ? "text-[#1FDB77]" : "text-red-400"}`} />
        <p id="payment-title" className="text-xl font-semibold">{paymentTitle(payment)}</p>
        <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-[#C7D2CC]">{paymentText(payment)}</p>
        <button type="button" autoFocus
          onClick={() => close(() => (approved ? window.location.assign("/members") : navigate("/premium")))}
          className="mt-5 w-full rounded-lg bg-[#1FDB77] py-3 text-sm font-semibold text-[#08130D]">
          {approved ? "View my picks" : "Try again"}
        </button>
        {!approved && (
          <button type="button" onClick={() => close(() => window.dispatchEvent(new Event("open-support")))}
            className="mt-2 w-full rounded-lg border border-[#2E3A34] py-3 text-sm">
            Contact support
          </button>
        )}
        <button type="button" onClick={() => close()} className="mt-3 text-sm text-[#7C8F85]">Close</button>
      </div>
    </div>,
    document.body
  );
}