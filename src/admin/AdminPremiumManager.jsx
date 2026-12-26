import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";

const CATEGORIES = [
  { id: "two_odds", label: "Daily 2 Odds" },
  { id: "five_odds", label: "Weekend 5 Odds" },
  { id: "long_slip", label: "Long Slip" },
  { id: "compiled", label: "5-Day Compiled (one per day)" },
];

const today = () => new Date().toLocaleDateString("en-CA"); // local date, YYYY-MM-DD

function parseMatches(text) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [match, pick, odds] = line.split("|").map((p) => p?.trim());
      return { match, pick: pick || "", odds: odds ? Number(odds) : null };
    });
}

const input =
  "w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]";
const label = "text-xs uppercase tracking-widest text-[#7C8F85] mb-1 block";
const btn =
  "bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-xs tracking-wide px-4 py-2.5 rounded-sm hover:bg-[#3FE68B] disabled:opacity-60";

export default function AdminPremiumManager() {
  const [slips, setSlips] = useState([]);
  const [notes, setNotes] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [slip, setSlip] = useState({
    category: "two_odds",
    title: "",
    booking_code: "",
    total_odds: "",
    slip_date: today(),
    matches: "",
    notes: "",
  });
  const [note, setNote] = useState({ title: "", message: "" });

  const load = useCallback(async () => {
    const [s, n] = await Promise.all([
      supabase.from("premium_slips").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(20),
    ]);
    if (s.error) setMsg("Slips: " + s.error.message);
    if (n.error) setMsg("Notifications: " + n.error.message);
    setSlips(s.data || []);
    setNotes(n.data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const postSlip = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");

    const matches = parseMatches(slip.matches);
    let total = slip.total_odds ? Number(slip.total_odds) : null;
    if (!total && matches.length && matches.every((m) => m.odds)) {
      total = Number(matches.reduce((acc, m) => acc * m.odds, 1).toFixed(2));
    }

    const { error } = await supabase.from("premium_slips").insert({
      category: slip.category,
      title: slip.title.trim(),
      booking_code: slip.booking_code.trim() || null,
      total_odds: total,
      slip_date: slip.slip_date,
      matches,
      notes: slip.notes.trim() || null,
    });

    setBusy(false);
    if (error) return setMsg("Error: " + error.message);

    setMsg("Slip posted.");
    setSlip({ ...slip, title: "", booking_code: "", total_odds: "", matches: "", notes: "" });
    load();
  };

  const postNote = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const { error } = await supabase
      .from("notifications")
      .insert({ title: note.title.trim(), message: note.message.trim() });
    setBusy(false);
    if (error) return setMsg("Error: " + error.message);
    setMsg("Notification sent to all subscribers.");
    setNote({ title: "", message: "" });
    load();
  };

  const setStatus = async (id, status) => {
    const { error } = await supabase.from("premium_slips").update({ status }).eq("id", id);
    if (error) return setMsg("Error: " + error.message);
    load();
  };

  const remove = async (table, id) => {
    if (!window.confirm("Delete this?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return setMsg("Error: " + error.message);
    load();
  };

  return (
    <div className="max-w-4xl mx-auto px-5 py-10 space-y-10">
      <p className="font-display text-2xl text-white tracking-wide">PREMIUM MANAGER</p>

      {msg && <p className="text-sm text-[#1FDB77] border border-[#1FDB77]/30 bg-[#1FDB77]/5 rounded-sm px-3 py-2">{msg}</p>}

      {/* Post slip */}
      <form onSubmit={postSlip} className="border border-[#1B211C] bg-[#0D120F] rounded-sm p-6 space-y-4">
        <p className="text-white font-semibold">Post a slip</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Category</label>
            <select className={input} value={slip.category} onChange={(e) => setSlip({ ...slip, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Date</label>
            <input type="date" className={input} value={slip.slip_date} onChange={(e) => setSlip({ ...slip, slip_date: e.target.value })} required />
          </div>
          <div>
            <label className={label}>Title</label>
            <input className={input} value={slip.title} onChange={(e) => setSlip({ ...slip, title: e.target.value })} placeholder="Daily 2 Odds" required />
          </div>
          <div>
            <label className={label}>Booking code</label>
            <input className={input} value={slip.booking_code} onChange={(e) => setSlip({ ...slip, booking_code: e.target.value })} placeholder="e.g. 7XK29A" />
          </div>
          <div>
            <label className={label}>Total odds (blank = auto)</label>
            <input type="number" step="0.01" className={input} value={slip.total_odds} onChange={(e) => setSlip({ ...slip, total_odds: e.target.value })} />
          </div>
        </div>
        <div>
          <label className={label}>Matches (one per line: Match | Pick | Odds)</label>
          <textarea
            rows={6}
            className={input}
            value={slip.matches}
            onChange={(e) => setSlip({ ...slip, matches: e.target.value })}
            placeholder={"Arsenal vs Chelsea | Over 1.5 | 1.35\nBarcelona vs Girona | Home Win | 1.50"}
          />
        </div>
        <div>
          <label className={label}>Notes (optional)</label>
          <input className={input} value={slip.notes} onChange={(e) => setSlip({ ...slip, notes: e.target.value })} />
        </div>
        <button className={btn} disabled={busy}>{busy ? "Posting..." : "Post slip"}</button>
      </form>

      {/* Post notification */}
      <form onSubmit={postNote} className="border border-[#1B211C] bg-[#0D120F] rounded-sm p-6 space-y-4">
        <p className="text-white font-semibold">Send notification to subscribers</p>
        <div>
          <label className={label}>Title</label>
          <input className={input} value={note.title} onChange={(e) => setNote({ ...note, title: e.target.value })} required />
        </div>
        <div>
          <label className={label}>Message</label>
          <textarea rows={4} className={input} value={note.message} onChange={(e) => setNote({ ...note, message: e.target.value })} required />
        </div>
        <button className={btn} disabled={busy}>{busy ? "Sending..." : "Send"}</button>
      </form>

      {/* Recent slips */}
      <div>
        <p className="text-white font-semibold mb-3">Recent slips</p>
        <div className="space-y-2">
          {slips.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border border-[#1B211C] rounded-sm px-4 py-3">
              <div>
                <p className="text-white text-sm">{s.title}</p>
                <p className="text-xs text-[#5C6E65]">
                  {CATEGORIES.find((c) => c.id === s.category)?.label || s.category} · {s.slip_date}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select className="bg-[#121713] border border-[#2E3A34] text-white text-xs rounded-sm px-2 py-1.5" value={s.status} onChange={(e) => setStatus(s.id, e.target.value)}>
                  <option value="pending">pending</option>
                  <option value="won">won</option>
                  <option value="lost">lost</option>
                </select>
                <button type="button" onClick={() => remove("premium_slips", s.id)} className="text-xs text-red-400 hover:underline">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent notifications */}
      <div>
        <p className="text-white font-semibold mb-3">Recent notifications</p>
        <div className="space-y-2">
          {notes.map((n) => (
            <div key={n.id} className="flex items-center justify-between gap-3 border border-[#1B211C] rounded-sm px-4 py-3">
              <div>
                <p className="text-white text-sm">{n.title}</p>
                <p className="text-xs text-[#5C6E65] line-clamp-1">{n.message}</p>
              </div>
              <button type="button" onClick={() => remove("notifications", n.id)} className="text-xs text-red-400 hover:underline">Delete</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}