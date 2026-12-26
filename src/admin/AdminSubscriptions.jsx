import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";
import { naira, date } from "../lib/subscriptions";

const TABS = ["pending", "active", "expired", "rejected", "history"];
const BADGE = {
  pending: "bg-amber-400/10 text-amber-300",
  approved: "bg-[#173B2A] text-[#3FE08C]",
  rejected: "bg-red-400/10 text-red-400",
};
const card = "border border-[#1B211C] bg-[#0D120F] rounded-sm p-4";

export default function AdminSubscriptions() {
  const [tab, setTab] = useState("pending");
  const [data, setData] = useState({ payments: [], subs: [], users: {} });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [p, s, u] = await Promise.all([
      supabase.from("payment_submissions").select("*").order("created_at", { ascending: false }),
      supabase.from("subscriptions").select("*").order("expires_at"),
      supabase.from("profiles").select("id, full_name, email"),
    ]);
    setError(p.error?.message || s.error?.message || u.error?.message || "");
    setData({
      payments: p.data ?? [],
      subs: s.data ?? [],
      users: Object.fromEntries((u.data ?? []).map((x) => [x.id, x])),
    });
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  async function review(payment, approve) {
    let reason = null;
    if (approve) {
      if (!window.confirm(`Have you seen ${naira(payment.amount)} (ref ${payment.reference}) in your OPay account?`)) return;
    } else {
      reason = window.prompt("Reason for rejection (optional)");
      if (reason === null) return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("review_payment", { p_id: payment.id, p_approve: approve, p_reason: reason });
    setBusy(false);
    if (error) return setError(error.message);
    load();
  }

  async function viewReceipt(path) {
    const { data: signed, error } = await supabase.storage.from("receipts").createSignedUrl(path, 60);
    if (error) return setError(error.message);
    window.location.assign(signed.signedUrl);
  }

  const isLive = (s) => new Date(s.expires_at) > new Date();
  const approved = data.payments.filter((p) => p.status === "approved");
  const stats = [
    ["Active subscribers", data.subs.filter(isLive).length],
    ["Pending payments", data.payments.filter((p) => p.status === "pending").length],
    ["Expired", data.subs.filter((s) => !isLive(s)).length],
    [`Approved (${approved.length})`, naira(approved.reduce((sum, p) => sum + p.amount, 0))],
  ];

  const isSubTab = tab === "active" || tab === "expired";
  const rows = isSubTab
    ? data.subs.filter((s) => isLive(s) === (tab === "active"))
    : data.payments.filter((p) => tab === "history" || p.status === tab);

  const who = (id) => data.users[id]?.full_name || data.users[id]?.email || id;

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 text-[#D6E0DA]">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl text-white tracking-wide">SUBSCRIPTIONS</h1>
        <button onClick={load} className="border border-[#2E3A34] rounded-sm px-4 py-2 text-sm">Refresh</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {stats.map(([label, value]) => (
          <div key={label} className={card}>
            <p className="text-[11px] uppercase tracking-widest text-[#7C8F85]">{label}</p>
            <p className="font-mono text-2xl text-white mt-2">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-sm text-xs font-semibold uppercase tracking-wide ${
              tab === t ? "bg-[#1FDB77] text-[#08130D]" : "border border-[#2E3A34] text-[#93A69B]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-400 mb-4">{error}</p>}
      {rows.length === 0 && <p className={`${card} text-center text-[#7C8F85]`}>Nothing here.</p>}

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id ?? r.user_id} className={card}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-white font-medium">{who(r.user_id)}</p>
                <p className="text-xs text-[#7C8F85]">{data.users[r.user_id]?.email}</p>
              </div>
              {!isSubTab && (
                <span className={`rounded-sm px-2 py-1 text-[11px] font-semibold uppercase ${BADGE[r.status]}`}>{r.status}</span>
              )}
            </div>

            {isSubTab ? (
              <p className="text-sm mt-3">Started {date(r.starts_at)} · Expires {date(r.expires_at)}</p>
            ) : (
              <div className="text-sm mt-3 space-y-1">
                <p><span className="font-mono text-lg text-white">{naira(r.amount)}</span> · Paid {r.payment_date}</p>
                <p>Code: {r.payment_code}</p>
                <p>Bank ref: {r.reference}</p>
                {r.rejection_reason && <p className="text-red-400">{r.rejection_reason}</p>}
                {r.receipt_path && (
                  <button className="underline" onClick={() => viewReceipt(r.receipt_path)}>View receipt</button>
                )}
                {r.status === "pending" && (
                  <div className="flex gap-3 pt-3">
                    <button disabled={busy} onClick={() => review(r, true)} className="flex-1 bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm rounded-sm py-2.5 disabled:opacity-60">Approve</button>
                    <button disabled={busy} onClick={() => review(r, false)} className="flex-1 border border-red-400/40 text-red-400 font-semibold uppercase text-sm rounded-sm py-2.5 disabled:opacity-60">Reject</button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}