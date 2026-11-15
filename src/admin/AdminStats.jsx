import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";

function Card({ label, value, sub, accent }) {
  return (
    <div className="border border-[#1B211C] bg-[#0D120F] rounded-sm px-5 py-4">
      <p className="text-[10px] uppercase tracking-widest text-[#5C6E65] mb-2">{label}</p>
      <p className={`font-display text-3xl ${accent || "text-white"}`}>{value}</p>
      {sub && <p className="text-[11px] text-[#7C8F85] mt-1">{sub}</p>}
    </div>
  );
}

export default function AdminStats({ refreshKey }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: rpcErr } = await supabase.rpc("admin_stats");

    if (rpcErr) {
      console.error("admin_stats error:", rpcErr.message);
      setError(
        /not authorized/i.test(rpcErr.message)
          ? "Stats are hidden because this browser's Supabase session is not an admin account."
          : rpcErr.message
      );
      setStats(null);
    } else {
      setError("");
      setStats(data);
    }
    setLoading(false);
  }, []);

  // Reload when the tab changes, and every 60 seconds
  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load, refreshKey]);

  const total = Number(stats?.total_accounts ?? 0);
  const active = Number(stats?.active_subscribers ?? 0);
  const rate = total > 0 ? ((active / total) * 100).toFixed(1) : "0.0";

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs uppercase tracking-widest text-[#7C8F85]">Overview</p>
        <button
          onClick={load}
          disabled={loading}
          className="text-xs text-[#7C8F85] hover:text-white disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <p className="text-sm text-yellow-300 border border-yellow-300/30 bg-yellow-300/5 rounded-sm px-3 py-2">
          {error}
        </p>
      )}

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Card label="Total accounts" value={total.toLocaleString()} sub={`+${stats.new_7d} in last 7 days`} />
          <Card
            label="Active subscribers"
            value={active.toLocaleString()}
            sub={`${rate}% of all accounts`}
            accent="text-[#1FDB77]"
          />
          <Card label="Expired" value={Number(stats.expired).toLocaleString()} sub="past subscribers" accent="text-yellow-300" />
          <Card label="Expiring in 3 days" value={Number(stats.expiring_3d).toLocaleString()} sub="renewal reminders" />
          <Card
            label="Free accounts"
            value={Math.max(total - active, 0).toLocaleString()}
            sub="no active plan"
          />
        </div>
      )}
    </div>
  );
}