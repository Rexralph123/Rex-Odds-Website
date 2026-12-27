import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";

import { useAuth } from "../admin/AdminAuthContext.jsx";
import { usePredictions } from "../context/PredictionContext";
import { useBookingCodes } from "../context/BookingCodeContext";
import { supabase } from "../lib/AdminsupabaseClient";
import AdminPremiumManager from "./AdminPremiumManager";
import AdminStats from "./AdminStats";
import AdminSupport from "./AdminSupport";
import AdminTweets from "./AdminTweets";
import AdminNotifications from "./Admin Components/AdminNotifications";

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

function subStatus(premiumUntil) {
  if (!premiumUntil) return "none";
  return new Date(premiumUntil) > new Date() ? "active" : "expired";
}

// "7odds" -> "7"
function oddsFromType(type) {
  const m = String(type ?? "").match(/\d+/);
  return m ? m[0] : "";
}

// "7odds" -> "7 Odds"; non-numeric types are shown as-is
function codeTypeLabel(type) {
  const n = oddsFromType(type);
  return n ? `${n} Odds` : String(type ?? "");
}

const QUICK_PICKS = [2, 3, 5, 10];

// Bookmakers the admin can choose from. Add or remove names here.
const BOOKMAKERS = [
  "Bet9ja",
  "SportyBet",
  "1xBet",
  "BetKing",
  "Betway",
  "NairaBet",
  "MSport",
  "Bangbet",
  "BetLion",
  "Betwinner",
  "Melbet",
  "22Bet",
  "Paripesa",
  "Surebet247",
  "LivescoreBet",
  "Wazobet",
  "Accessbet",
  "Parimatch",
  "Merrybet",
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { predictions, loading, addPrediction, updatePrediction, removePrediction } = usePredictions();
  const { codes, addCode, updateCode, removeCode } = useBookingCodes();

  const [tab, setTab] = useState("predictions");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const [codeForm, setCodeForm] = useState(null);
  const [savingCode, setSavingCode] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [showAllCodes, setShowAllCodes] = useState(false);

  // Subscribers (real data from Supabase profiles)
  const [subs, setSubs] = useState([]);
  const [subsLoading, setSubsLoading] = useState(false);
  const [subsError, setSubsError] = useState("");
  const [subSearch, setSubSearch] = useState("");
  const [diag, setDiag] = useState(null);

  const isAdmin = !!user && user.role === "admin";

  const loadSubs = useCallback(async () => {
    setSubsLoading(true);
    setSubsError("");

    try {
      // 1. Which Supabase account is this browser actually using?
      const { data: sess } = await supabase.auth.getSession();
      const sbUser = sess?.session?.user || null;

      let myRole = null;
      let myEmail = sbUser?.email || null;

      if (sbUser) {
        const { data: me, error: meErr } = await supabase
          .from("profiles")
          .select("email, role")
          .eq("id", sbUser.id)
          .maybeSingle();
        if (meErr) console.error("Own profile error:", meErr.message);
        myRole = me?.role ?? null;
        myEmail = me?.email || sbUser.email;
      }

      // 2. Load every profile (RLS only allows this for admin accounts)
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, premium_until, created_at")
        .order("created_at", { ascending: false })
        .limit(500);

      console.log("SB session:", myEmail || "NONE", "| role:", myRole, "| rows:", data?.length ?? 0, error?.message || "");

      setDiag({
        hasSession: !!sbUser,
        email: myEmail,
        role: myRole,
        rows: data?.length ?? 0,
      });

      if (error) {
        setSubsError(error.message);
      } else {
        setSubs(data || []);
      }
    } catch (err) {
      console.error("Subscribers load exception:", err);
      setSubsError(err?.message || "Could not load users. Check your connection.");
    } finally {
      setSubsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "subscribers" && isAdmin) loadSubs();
  }, [tab, isAdmin, loadSubs]);

  const filteredSubs = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return subs;
    return subs.filter(
      (s) => (s.email || "").toLowerCase().includes(q) || (s.full_name || "").toLowerCase().includes(q)
    );
  }, [subs, subSearch]);

  const activeCount = useMemo(() => subs.filter((s) => subStatus(s.premium_until) === "active").length, [subs]);

  // Plain-English explanation of what the diagnostic found
  const diagProblem = useMemo(() => {
    if (!diag) return "";
    if (!diag.hasSession) {
      return "This browser is not logged in to Supabase, so every query runs as anonymous and returns nothing. Your admin login must be a real Supabase account.";
    }
    if (diag.role !== "admin") {
      return `This browser's Supabase session (${diag.email}) is not an admin, so it can only see its own row. If you are also logged in as a subscriber in this browser, that session replaced the admin one. Test the subscriber in an incognito window, or run the SQL that sets this account's role to admin.`;
    }
    if (diag.rows <= 1) {
      return "You are an admin but only your own row came back. Run the admin read policy SQL (admin read all profiles) in Supabase.";
    }
    return "";
  }, [diag]);

  // Extend from the current expiry if still active, otherwise from now
  const extendPremium = async (s, days) => {
    setSubsError("");
    const base = s.premium_until && new Date(s.premium_until) > new Date() ? new Date(s.premium_until) : new Date();
    const next = new Date(base.getTime() + days * 86400000).toISOString();

    const { data, error } = await supabase.from("profiles").update({ premium_until: next }).eq("id", s.id).select("id");
    if (error) return setSubsError(error.message);
    if (!data?.length) return setSubsError("Update was blocked. Run the admin profiles policy SQL and make sure your account has role = 'admin'.");
    loadSubs();
  };

  const revokePremium = async (s) => {
    if (!window.confirm(`Revoke premium for ${s.email || s.full_name}?`)) return;
    setSubsError("");
    const { data, error } = await supabase.from("profiles").update({ premium_until: null }).eq("id", s.id).select("id");
    if (error) return setSubsError(error.message);
    if (!data?.length) return setSubsError("Update was blocked. Run the admin profiles policy SQL and make sure your account has role = 'admin'.");
    loadSubs();
  };

  // Permanently deletes the account (auth + profile) via the admin_delete_user SQL function
  const deleteUser = async (s) => {
    const who = s.email || s.full_name || "this user";
    if (!window.confirm(`Permanently delete ${who}?\n\nThis removes their account and cannot be undone.`)) return;

    setSubsError("");
    const { error } = await supabase.rpc("admin_delete_user", { target_id: s.id });
    if (error) return setSubsError(error.message);

    setSubs((prev) => prev.filter((x) => x.id !== s.id));
    loadSubs();
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-5 py-24 text-center">
        <p className="font-display text-2xl text-white mb-3">RESTRICTED</p>
        <p className="text-[#93A69B] mb-6 text-sm">This area is for administrators only. Log in with an admin account to continue.</p>
        <button onClick={() => navigate("/admin/login")} className="bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm tracking-wide px-6 py-3 rounded-sm">Admin Log In</button>
      </div>
    );
  }

  // ---------- Predictions ----------
  const blank = { id: "", type: "2odds", match: "", league: "", kickoff: "", prediction: "", odds: "", analysis: "", result: "PENDING", published: true };

  const savePrediction = async (e) => {
    e.preventDefault();
    setSaving(true);
    const { id, ...rest } = form;
    if (id) {
      await updatePrediction(id, rest);
    } else {
      await addPrediction(rest);
    }
    setSaving(false);
    setForm(null);
  };

  const toggleResult = (id, result) => updatePrediction(id, { result });
  const togglePublish = (p) => updatePrediction(p.id, { published: !p.published });

  // ---------- Booking Codes ----------
  // `odds` is a form-only field (number of odds). It is saved as type = "<n>odds".
  const blankCode = { id: "", odds: "2", bookmaker: "", code: "", note: "", active: true, result: "PENDING" };

  const openNewCode = () => {
    setCodeError("");
    setCodeForm(blankCode);
  };

  const openEditCode = (c) => {
    setCodeError("");
    setCodeForm({ ...c, odds: oddsFromType(c.type) || "2" });
  };

  const closeCodeForm = () => {
    setCodeError("");
    setCodeForm(null);
  };

  const saveCode = async (e) => {
    e.preventDefault();

    const n = parseInt(codeForm.odds, 10);
    if (!n || n < 1) {
      setCodeError("Enter a valid number of odds (1 or more).");
      return;
    }

    if (!codeForm.bookmaker) {
      setCodeError("Select a bookmaker.");
      return;
    }

    setSavingCode(true);
    setCodeError("");

    const { id, odds, ...rest } = codeForm;
    const payload = { ...rest, type: `${n}odds` };

    const { error } = id ? await updateCode(id, payload) : await addCode(payload);

    setSavingCode(false);

    if (error) {
      setCodeError(error.message || "Failed to save booking code.");
      return; // keep the form open so nothing is lost
    }
    setCodeForm(null);
  };

  const toggleCodeActive = async (c) => {
    const { error } = await updateCode(c.id, { active: !c.active });
    if (error) setCodeError(error.message || "Failed to update booking code.");
  };

  const toggleCodeResult = async (id, result) => {
    const { error } = await updateCode(id, { result });
    if (error) setCodeError(error.message || "Failed to update booking code.");
  };

  const deleteCode = async (id) => {
    if (!window.confirm("Delete this booking code?")) return;
    const { error } = await removeCode(id);
    if (error) setCodeError(error.message || "Failed to delete booking code.");
  };

  // Dropdown options: the fixed list, plus an old code's existing bookmaker
  // if it isn't in the list (so editing old codes never loses the name).
  const bookmakerOptions =
    codeForm?.bookmaker && !BOOKMAKERS.includes(codeForm.bookmaker)
      ? [...BOOKMAKERS, codeForm.bookmaker]
      : BOOKMAKERS;

  const TABS = [
    ["predictions", "Predictions"],
    ["codes", "Booking Codes"],
    ["vip", "VIP Content"],
    ["subscribers", "Subscribers"],
    ["alerts", "Announcements"],
    ["support", "Customer Support"],
    ["tweets", "Tweets"],
  ];

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12">
      <p className="font-display text-3xl text-white tracking-wide mb-1">ADMIN DASHBOARD</p>
      <p className="text-sm text-[#7C8F85] mb-8 font-mono">Live: writes go straight to Supabase and sync to the site instantly.</p>

      {/* Total accounts + active subscribers overview */}
      <AdminStats refreshKey={tab} />

      <div className="flex gap-2 mb-8 border-b border-[#1B211C] overflow-x-auto">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-2.5 text-sm uppercase tracking-wide border-b-2 whitespace-nowrap ${tab === id ? "border-[#1FDB77] text-white" : "border-transparent text-[#7C8F85]"}`}>
            {label}
          </button>
        ))}
        <Link
          to="/admin/subscriptions"
          className="px-4 py-2.5 text-sm uppercase tracking-wide border-b-2 border-transparent text-[#7C8F85] hover:text-white whitespace-nowrap"
        >
          Subscriptions →
        </Link>
      </div>

      {/* ---------- PREDICTIONS TAB ---------- */}
      {tab === "predictions" && (
        <>
          <div className="flex justify-end mb-4">
            <button onClick={() => setForm(blank)} className="flex items-center gap-1.5 bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-xs tracking-wide px-4 py-2.5 rounded-sm hover:bg-[#3FE68B]">
              <Plus size={14} /> Add Prediction
            </button>
          </div>

          {form && (
            <form onSubmit={savePrediction} className="border border-[#22C55E44] rounded-sm p-6 bg-[#0D120F] mb-8 grid sm:grid-cols-2 gap-4">
              {[
                ["match", "Match", "text"], ["league", "League", "text"], ["kickoff", "Kickoff Time", "text"],
                ["prediction", "Prediction", "text"], ["odds", "Odds", "text"],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">{label}</label>
                  <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required
                    className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]" />
                </div>
              ))}
              <div>
                <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">Category</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]">
                  <option value="free">Free</option>
                  <option value="2odds">2 Odds</option>
                  <option value="5odds">5 Odds</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">Analysis</label>
                <textarea value={form.analysis} onChange={(e) => setForm({ ...form, analysis: e.target.value })} rows={2}
                  className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]" />
              </div>
              <div className="sm:col-span-2 flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-xs tracking-wide px-5 py-2.5 rounded-sm disabled:opacity-50">
                  {saving ? "Saving..." : "Save"}
                </button>
                <button type="button" onClick={() => setForm(null)} className="border border-[#2E3A34] text-white text-xs uppercase tracking-wide px-5 py-2.5 rounded-sm">Cancel</button>
              </div>
            </form>
          )}

          <div className="border border-[#1B211C] rounded-sm divide-y divide-[#1B211C] bg-[#0D120F]">
            {loading && (
              <div className="px-5 py-10 text-center text-sm text-[#7C8F85]">Loading predictions…</div>
            )}

            {!loading && predictions.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-[#7C8F85]">No predictions yet. Add one above.</div>
            )}

            {predictions.map((p) => (
              <div key={p.id} className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between px-5 py-4">
                <div>
                  <p className="text-white text-sm font-medium">{p.match} <span className="text-[#5C6E65] font-mono text-xs">({p.type})</span></p>
                  <p className="text-xs text-[#7C8F85]">{p.league} · {p.prediction} @ {p.odds}</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <select value={p.result} onChange={(e) => toggleResult(p.id, e.target.value)}
                    className="bg-[#121713] border border-[#2E3A34] rounded-sm px-2 py-1.5 text-xs text-white focus:outline-none">
                    <option>PENDING</option><option>WON</option><option>LOST</option><option>VOID</option>
                  </select>
                  <button onClick={() => togglePublish(p)} className="text-xs px-2.5 py-1.5 rounded-sm border border-[#2E3A34] text-[#C7D2CC] hover:border-[#1FDB77]">
                    {p.published ? "Unpublish" : "Publish"}
                  </button>
                  <button onClick={() => setForm(p)} className="text-[#7C8F85] hover:text-white"><Pencil size={15} /></button>
                  <button onClick={() => removePrediction(p.id)} className="text-[#7C8F85] hover:text-[#E5787C]"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ---------- BOOKING CODES TAB ---------- */}
      {tab === "codes" && (
        <>
          <div className="flex justify-end mb-4">
            <button onClick={openNewCode} className="flex items-center gap-1.5 bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-xs tracking-wide px-4 py-2.5 rounded-sm hover:bg-[#3FE68B]">
              <Plus size={14} /> Add Booking Code
            </button>
          </div>

          {codeError && (
            <p className="text-sm text-red-400 border border-red-400/30 bg-red-400/5 rounded-sm px-3 py-2 mb-4">{codeError}</p>
          )}

          {codeForm && (
            <form onSubmit={saveCode} className="border border-[#22C55E44] rounded-sm p-6 bg-[#0D120F] mb-8 grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">Category (number of odds)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={codeForm.odds}
                  onChange={(e) => setCodeForm({ ...codeForm, odds: e.target.value })}
                  placeholder="e.g. 7"
                  className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]"
                />
                <div className="flex gap-2 mt-2">
                  {QUICK_PICKS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCodeForm({ ...codeForm, odds: String(n) })}
                      className={`text-xs font-mono px-3 py-1 rounded-sm border ${
                        String(codeForm.odds) === String(n)
                          ? "text-[#3FE08C] border-[#2A6B49] bg-[#173B2A]"
                          : "text-[#7C8F85] border-[#2E3A34] hover:text-white"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">Bookmaker</label>
                <select
                  value={codeForm.bookmaker}
                  onChange={(e) => setCodeForm({ ...codeForm, bookmaker: e.target.value })}
                  required
                  className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]"
                >
                  <option value="" disabled>Select bookmaker</option>
                  {bookmakerOptions.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">Code</label>
                <input value={codeForm.code} onChange={(e) => setCodeForm({ ...codeForm, code: e.target.value })} required
                  className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-[#1FDB77]" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">Result</label>
                <select value={codeForm.result} onChange={(e) => setCodeForm({ ...codeForm, result: e.target.value })}
                  className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]">
                  <option>PENDING</option><option>WON</option><option>LOST</option><option>VOID</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-widest text-[#7C8F85] mb-1.5 block">Note (optional)</label>
                <input value={codeForm.note || ""} onChange={(e) => setCodeForm({ ...codeForm, note: e.target.value })}
                  placeholder="e.g. Valid until 11:59 PM"
                  className="w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]" />
              </div>
              <div className="sm:col-span-2 flex gap-3 pt-2">
                <button type="submit" disabled={savingCode} className="bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-xs tracking-wide px-5 py-2.5 rounded-sm disabled:opacity-50">
                  {savingCode ? "Saving..." : "Save"}
                </button>
                <button type="button" onClick={closeCodeForm} className="border border-[#2E3A34] text-white text-xs uppercase tracking-wide px-5 py-2.5 rounded-sm">Cancel</button>
              </div>
            </form>
          )}

          <div className="border border-[#1B211C] rounded-sm divide-y divide-[#1B211C] bg-[#0D120F]">
            {codes.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-[#7C8F85]">No booking codes yet. Add one above.</div>
            )}

            {(showAllCodes ? codes : codes.slice(0, 10)).map((c) => (
              <div key={c.id} className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between px-5 py-4">
                <div>
                  <p className="text-white text-sm font-medium">
                    {c.bookmaker} <span className="text-[#5C6E65] font-mono text-xs">({codeTypeLabel(c.type)}) {c.code}</span>
                  </p>
                  {c.note && <p className="text-xs text-[#7C8F85]">{c.note}</p>}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <select value={c.result} onChange={(e) => toggleCodeResult(c.id, e.target.value)}
                    className="bg-[#121713] border border-[#2E3A34] rounded-sm px-2 py-1.5 text-xs text-white focus:outline-none">
                    <option>PENDING</option><option>WON</option><option>LOST</option><option>VOID</option>
                  </select>
                  <span className={`text-[10px] font-mono uppercase tracking-widest px-2 py-1 rounded-sm border ${
                    c.active
                      ? "text-[#3FE08C] border-[#2A6B49] bg-[#173B2A]"
                      : "text-[#7C8F85] border-[#2E3A34]"
                  }`}>
                    {c.active ? "Active" : "Inactive"}
                  </span>
                  <button onClick={() => toggleCodeActive(c)} className="text-xs px-2.5 py-1.5 rounded-sm border border-[#2E3A34] text-[#C7D2CC] hover:border-[#1FDB77]">
                    {c.active ? "Deactivate" : "Activate"}
                  </button>
                  <button onClick={() => openEditCode(c)} className="text-[#7C8F85] hover:text-white"><Pencil size={15} /></button>
                  <button onClick={() => deleteCode(c.id)} className="text-[#7C8F85] hover:text-[#E5787C]"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>

          {codes.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAllCodes(!showAllCodes)}
              className="mt-3 w-full border border-[#2E3A34] rounded-sm py-2.5 text-xs uppercase tracking-wide text-[#C7D2CC] hover:border-[#1FDB77]"
            >
              {showAllCodes ? "See less" : `See more (${codes.length - 10})`}
            </button>
          )}
        </>
      )}

      {/* ---------- VIP CONTENT TAB (slips + notifications) ---------- */}
      {tab === "vip" && <AdminPremiumManager />}

      {/* ---------- BELL ALERTS TAB ---------- */}
      {tab === "alerts" && <AdminNotifications />}

      {tab === "support" && <AdminSupport />}

      {tab === "tweets" && <AdminTweets />}

      {/* ---------- SUBSCRIBERS TAB ---------- */}
      {tab === "subscribers" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-sm text-[#7C8F85]">
              <span className="text-[#3FE08C] font-semibold">{activeCount}</span> active of {subs.length} users
            </p>
            <div className="flex gap-2">
              <input
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Search name or email"
                className="bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white text-sm focus:outline-none focus:border-[#1FDB77]"
              />
              <button onClick={loadSubs} className="border border-[#2E3A34] text-white text-xs uppercase tracking-wide px-4 py-2 rounded-sm hover:border-[#1FDB77]">
                Refresh
              </button>
            </div>
          </div>

          {/* Diagnostic: shows which Supabase account this browser is using */}
          {diag && (
            <div className="border border-[#2E3A34] bg-[#0D120F] rounded-sm px-4 py-3 mb-4 text-xs font-mono text-[#7C8F85]">
              <p>
                Supabase session:{" "}
                <span className="text-white">{diag.hasSession ? diag.email : "NONE"}</span>
                {" · "}role: <span className={diag.role === "admin" ? "text-[#3FE08C]" : "text-yellow-300"}>{diag.role || "none"}</span>
                {" · "}rows visible: <span className="text-white">{diag.rows}</span>
              </p>
              {diagProblem && <p className="text-yellow-300 mt-2 font-sans text-sm">{diagProblem}</p>}
            </div>
          )}

          {subsError && (
            <p className="text-sm text-red-400 border border-red-400/30 bg-red-400/5 rounded-sm px-3 py-2 mb-4">{subsError}</p>
          )}

          <div className="border border-[#1B211C] rounded-sm divide-y divide-[#1B211C] bg-[#0D120F]">
            {subsLoading && <div className="px-5 py-10 text-center text-sm text-[#7C8F85]">Loading users…</div>}

            {!subsLoading && filteredSubs.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-[#7C8F85]">No users found.</div>
            )}

            {filteredSubs.map((s) => {
              const status = subStatus(s.premium_until);
              return (
                <div key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between px-5 py-4">
                  <div>
                    <p className="text-white text-sm font-medium">
                      {s.full_name || "No name"}
                      {s.role === "admin" && <span className="ml-2 text-[10px] font-mono uppercase text-[#1FDB77]">admin</span>}
                    </p>
                    <p className="text-xs text-[#7C8F85]">{s.email}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="text-right">
                      <span className={`text-xs font-mono uppercase tracking-widest ${
                        status === "active" ? "text-[#3FE08C]" : status === "expired" ? "text-yellow-300" : "text-[#8B978F]"
                      }`}>
                        {status}
                      </span>
                      {s.premium_until && (
                        <p className="text-[11px] text-[#5C6E65]">
                          {status === "active" ? "ends" : "ended"} {fmtDate(s.premium_until)}
                        </p>
                      )}
                    </div>
                    <button onClick={() => extendPremium(s, 30)} className="text-xs px-2.5 py-1.5 rounded-sm border border-[#2E3A34] text-[#C7D2CC] hover:border-[#1FDB77]">
                      +30 days
                    </button>
                    {status !== "none" && (
                      <button onClick={() => revokePremium(s)} className="text-xs px-2.5 py-1.5 rounded-sm border border-[#2E3A34] text-[#E5787C] hover:border-[#E5787C]">
                        Revoke
                      </button>
                    )}
                    {s.role !== "admin" && (
                      <button
                        onClick={() => deleteUser(s)}
                        className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-sm border border-[#2E3A34] text-[#E5787C] hover:border-[#E5787C]"
                        title="Delete user"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}