import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Check, Copy, CalendarDays, Crown, Layers, Zap, Target } from "lucide-react";

import { supabase } from "../lib/AdminsupabaseClient";
import { useAuth } from "../context/AuthContext";

const TABS = [
  { id: "two_odds", label: "Daily 2 Odds", icon: Target },
  { id: "five_odds", label: "Weekend 5 Odds", icon: Zap },
  { id: "long_slip", label: "Long Slip", icon: Layers },
  { id: "compiled", label: "5-Day Compiled", icon: CalendarDays },
  { id: "notifications", label: "Notifications", icon: Bell },
];

const STATUS_STYLE = {
  pending: "text-yellow-300 border-yellow-300/30 bg-yellow-300/5",
  won: "text-[#1FDB77] border-[#1FDB77]/30 bg-[#1FDB77]/5",
  lost: "text-red-400 border-red-400/30 bg-red-400/5",
};

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const fmtDateTime = (d) =>
  new Date(d).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function SlipCard({ slip }) {
  const [copied, setCopied] = useState(false);
  const matches = Array.isArray(slip.matches) ? slip.matches : [];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(slip.booking_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert("Could not copy. Long-press the code to copy it.");
    }
  };

  return (
    <div className="border border-[#1B211C] bg-[#0D120F] rounded-sm p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="text-white font-semibold">{slip.title}</p>
          <p className="text-xs text-[#5C6E65] mt-0.5">{fmtDate(slip.slip_date)}</p>
        </div>
        <span
          className={`text-[10px] uppercase tracking-widest border rounded-sm px-2 py-1 ${
            STATUS_STYLE[slip.status] || STATUS_STYLE.pending
          }`}
        >
          {slip.status}
        </span>
      </div>

      {matches.length > 0 && (
        <ul className="divide-y divide-[#1B211C] border-y border-[#1B211C] mb-3">
          {matches.map((m, i) => (
            <li key={i} className="py-2 flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="text-white">{m.match}</p>
                {m.pick && <p className="text-xs text-[#7C8F85]">{m.pick}</p>}
              </div>
              {m.odds ? <span className="text-[#1FDB77] font-medium">{Number(m.odds).toFixed(2)}</span> : null}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-[#5C6E65]">Total odds</p>
          <p className="text-xl text-white font-display">
            {slip.total_odds ? Number(slip.total_odds).toFixed(2) : "-"}
          </p>
        </div>

        {slip.booking_code && (
          <button
            type="button"
            onClick={copy}
            className="flex items-center gap-2 border border-[#2E3A34] rounded-sm px-3 py-2 text-sm text-white hover:border-[#1FDB77] transition-colors"
          >
            <span className="font-mono tracking-wider">{slip.booking_code}</span>
            {copied ? <Check size={14} className="text-[#1FDB77]" /> : <Copy size={14} className="text-[#7C8F85]" />}
          </button>
        )}
      </div>

      {slip.notes && <p className="text-xs text-[#7C8F85] mt-3">{slip.notes}</p>}
    </div>
  );
}

export default function Members() {
  const { user } = useAuth();
  const [tab, setTab] = useState("two_odds");
  const [slips, setSlips] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [lastSeen, setLastSeen] = useState(new Date(0));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [s, n, st] = await Promise.all([
        supabase
          .from("premium_slips")
          .select("*")
          .order("slip_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(200),
        supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(50),
        supabase.from("user_notification_state").select("last_seen").eq("user_id", user.id).maybeSingle(),
      ]);

      if (s.error) throw s.error;
      if (n.error) throw n.error;

      setSlips(s.data || []);
      setNotifications(n.data || []);
      setLastSeen(st.data?.last_seen ? new Date(st.data.last_seen) : new Date(0));
      setError("");
    } catch (err) {
      console.error("Members load error:", err?.message || err);
      setError("Could not load your content. Check your connection and refresh.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  // Live updates when admin posts something
  useEffect(() => {
    const channel = supabase
      .channel("members-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "premium_slips" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => load())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const unread = useMemo(
    () => notifications.filter((n) => new Date(n.created_at) > lastSeen).length,
    [notifications, lastSeen]
  );

  // Opening the notifications tab marks everything as read
  useEffect(() => {
    if (tab !== "notifications" || unread === 0 || !user?.id) return;
    const now = new Date();
    supabase
      .from("user_notification_state")
      .upsert({ user_id: user.id, last_seen: now.toISOString() })
      .then(({ error: upErr }) => {
        if (upErr) console.error("Mark read error:", upErr.message);
        else setLastSeen(now);
      });
  }, [tab, unread, user?.id]);

  const twoOdds = slips.filter((s) => s.category === "two_odds");
  const fiveOdds = slips.filter((s) => s.category === "five_odds");
  const longSlips = slips.filter((s) => s.category === "long_slip");

  // Last 5 distinct days of compiled slips
  const compiledByDay = useMemo(() => {
    const map = new Map();
    slips
      .filter((s) => s.category === "compiled")
      .forEach((s) => {
        if (!map.has(s.slip_date)) map.set(s.slip_date, []);
        map.get(s.slip_date).push(s);
      });
    return Array.from(map.entries()).slice(0, 5);
  }, [slips]);

  const expiry = user?.premiumUntil ? new Date(user.premiumUntil) : null;
  const daysLeft = expiry ? Math.max(0, Math.ceil((expiry - new Date()) / 86400000)) : 0;

  const Empty = ({ text }) => (
    <div className="border border-dashed border-[#2E3A34] rounded-sm p-10 text-center text-sm text-[#5C6E65]">
      {text}
    </div>
  );

  const renderSlips = (list, emptyText) =>
    list.length ? list.map((s) => <SlipCard key={s.id} slip={s} />) : <Empty text={emptyText} />;

  return (
    <div className="max-w-3xl mx-auto px-5 py-10 sm:py-14">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <Crown className="text-[#1FDB77]" size={26} />
          <div>
            <p className="font-display text-2xl text-white tracking-wide">VIP ROOM</p>
            <p className="text-xs text-[#7C8F85]">Welcome, {user?.name}</p>
          </div>
        </div>
        {expiry && (
          <div className="border border-[#1FDB77]/30 bg-[#1FDB77]/5 rounded-sm px-4 py-2 text-right">
            <p className="text-sm text-[#1FDB77] font-semibold">
              {daysLeft} day{daysLeft === 1 ? "" : "s"} left
            </p>
            <p className="text-[11px] text-[#7C8F85]">Ends {fmtDate(expiry)}</p>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`relative flex items-center gap-2 whitespace-nowrap border rounded-sm px-4 py-2 text-xs uppercase tracking-widest transition-colors ${
              tab === id
                ? "bg-[#1FDB77] text-[#08130D] border-[#1FDB77] font-semibold"
                : "border-[#2E3A34] text-[#7C8F85] hover:text-white"
            }`}
          >
            <Icon size={14} />
            {label}
            {id === "notifications" && unread > 0 && (
              <span className="ml-1 bg-red-500 text-white text-[10px] rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                {unread}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-400 border border-red-400/30 bg-red-400/5 rounded-sm px-3 py-2 mb-4">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-[#7C8F85]">Loading...</p>
      ) : (
        <div className="space-y-4">
          {tab === "two_odds" && renderSlips(twoOdds, "No 2 odds slip yet. Check back soon.")}
          {tab === "five_odds" && renderSlips(fiveOdds, "No 5 odds slip yet. Check back soon.")}
          {tab === "long_slip" && renderSlips(longSlips, "No long slip yet. Check back soon.")}

          {tab === "compiled" &&
            (compiledByDay.length ? (
              compiledByDay.map(([day, list]) => (
                <div key={day}>
                  <p className="text-xs uppercase tracking-widest text-[#7C8F85] mb-2">{fmtDate(day)}</p>
                  <div className="space-y-4">
                    {list.map((s) => (
                      <SlipCard key={s.id} slip={s} />
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <Empty text="No compiled slips yet. Check back soon." />
            ))}

          {tab === "notifications" &&
            (notifications.length ? (
              notifications.map((n) => (
                <div key={n.id} className="border border-[#1B211C] bg-[#0D120F] rounded-sm p-5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-white font-semibold">{n.title}</p>
                    <span className="text-[11px] text-[#5C6E65] whitespace-nowrap">{fmtDateTime(n.created_at)}</span>
                  </div>
                  <p className="text-sm text-[#7C8F85] mt-2 whitespace-pre-line">{n.message}</p>
                </div>
              ))
            ) : (
              <Empty text="No notifications yet." />
            ))}
        </div>
      )}
    </div>
  );
}