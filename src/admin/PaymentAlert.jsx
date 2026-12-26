import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/AdminsupabaseClient";

export default function PaymentAlert() {
  const [count, setCount] = useState(0);
  const [permission, setPermission] = useState(window.Notification?.permission);
  const previous = useRef(0);

  useEffect(() => {
    let active = true;

    async function check() {
      const { data: { session } } = await supabase.auth.getSession();
      let total = 0;

      if (session) {
        const { data: isAdmin } = await supabase.rpc("is_admin");
        if (isAdmin) {
          const res = await supabase
            .from("payment_submissions")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending");
          if (res.error) return console.error("Payment check failed:", res.error.message);
          total = res.count ?? 0;
        }
      }

      if (!active) return;
      if (total > previous.current && window.Notification?.permission === "granted") {
        try {
          new Notification("REXODDS: new payment", { body: `${total} payment(s) awaiting approval` });
        } catch (err) {
          console.warn(err);
        }
      }
      previous.current = total;
      setCount(total);
    }

    check();
    const timer = setInterval(check, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  if (!count) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 rounded-sm border border-[#2A6B49] bg-[#173B2A] p-4 text-sm text-white shadow-xl">
      <Link to="/admin/subscriptions" className="font-semibold underline">
        {count} payment{count > 1 ? "s" : ""} awaiting approval
      </Link>
      {permission === "default" && (
        <button
          className="mt-2 block text-[#3FE08C]"
          onClick={async () => setPermission(await Notification.requestPermission())}
        >
          Turn on browser alerts
        </button>
      )}
    </div>
  );
}