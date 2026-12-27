import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flame, TrendingUp, Sparkles, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";

import { usePredictions } from "../context/PredictionContext";
import { useBookingCodes } from "../context/BookingCodeContext";
import { supabase } from "../lib/AdminsupabaseClient";

import Badge from "../components/Badge";
import PredictionCard from "../components/PredictionCard";
import BookingCodesCard from "../components/BookingCodesCard";
import H2HDailyRecord from "../components/H2HDailyRecord";
import StreakBadges from "../components/Streakbadges";
import GetNotifiedForm from "../components/GetNotifiedForm";

import { CONFIG } from "../config";
import { formatNaira } from "../utils/formatNaira";
import { computeStreak } from "../utils/Computestreak";

// How many items show first, and how many more each "Show more" click adds
const SETTLED_INITIAL = 6;
const SETTLED_STEP = 6;
const RESULTS_INITIAL = 5;
const RESULTS_STEP = 10;

// Reads the result from whichever field your prediction uses and
// normalises it to WON / LOST / VOID, or "" if still pending.
function getResult(p) {
  const raw = String(p?.result ?? p?.status ?? p?.outcome ?? "")
    .trim()
    .toUpperCase();

  if (["WON", "WIN", "W"].includes(raw)) return "WON";
  if (["LOST", "LOSS", "LOSE", "L"].includes(raw)) return "LOST";
  if (["VOID", "VOIDED", "CANCELLED", "CANCELED"].includes(raw)) return "VOID";
  return "";
}

// Monday 00:00 of the current week
function startOfWeek() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// True if the pick was posted this week. Picks with no date stay visible.
function isThisWeek(p) {
  const posted = p?.created_at ?? p?.createdAt ?? p?.posted_at;
  return !posted || new Date(posted) >= startOfWeek();
}

// "16odds" / "5 odds" / "2" -> "16 Odds" / "5 Odds" / "2 Odds"; anything else shown as-is
function typeLabel(type) {
  const raw = String(type ?? "").trim();
  const match = raw.match(/^(\d+)\s*odds?$/i) || raw.match(/^(\d+)$/);
  return match ? `${match[1]} Odds` : raw;
}

// Show more / Show less controls used under each collapsible list
function ShowMoreControls({ total, visible, initial, step, onMore, onLess }) {
  if (total <= initial) return null;

  const remaining = total - visible;

  return (
    <div className="flex items-center justify-center gap-3 mt-5">
      {remaining > 0 && (
        <button
          onClick={onMore}
          className="flex items-center gap-1.5 bg-[#173B2A] text-[#3FE08C] text-xs font-mono uppercase tracking-widest px-4 py-2.5 rounded-sm border border-[#2A6B49] hover:bg-[#1FDB77] hover:text-[#08130D] transition-colors"
        >
          <ChevronDown size={14} />
          Show more ({Math.min(step, remaining)} of {remaining} left)
        </button>
      )}

      {visible > initial && (
        <button
          onClick={onLess}
          className="flex items-center gap-1.5 text-[#7C8F85] text-xs font-mono uppercase tracking-widest px-4 py-2.5 rounded-sm border border-[#1B211C] hover:text-white hover:border-[#2A6B49] transition-colors"
        >
          <ChevronUp size={14} />
          Show less
        </button>
      )}
    </div>
  );
}

export default function Predictions() {
  const navigate = useNavigate();
  const { predictions: contextPredictions } = usePredictions();
  const { codes: contextCodes } = useBookingCodes();

  const predictions = Array.isArray(contextPredictions) ? contextPredictions : [];
  const codes = Array.isArray(contextCodes) ? contextCodes : [];

  // Split single-game picks: still pending vs settled this week
  const pendingPicks = predictions.filter((p) => getResult(p) === "");
  const settledPicks = predictions.filter((p) => getResult(p) !== "" && isThisWeek(p));

  // Stats + results now come from booking codes, since that's the table
  // actually being kept up to date via the admin dashboard.
  const results = codes.filter(
    (c) => c.result === "WON" || c.result === "LOST" || c.result === "VOID"
  );

  // Collapsible list state
  const [settledVisible, setSettledVisible] = useState(SETTLED_INITIAL);
  const [resultsVisible, setResultsVisible] = useState(RESULTS_INITIAL);

  const shownSettled = settledPicks.slice(0, settledVisible);
  const shownResults = results.slice(0, resultsVisible);

  const today = new Date();
  const dayName = today
    .toLocaleDateString("en-GB", { weekday: "long" })
    .toUpperCase();
  const dateStr = today
    .toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })
    .toUpperCase();

  const wins = results.filter((r) => r.result === "WON").length;
  const decided = results.filter((r) => r.result === "WON" || r.result === "LOST").length;
  const winRate = decided ? Math.round((wins / decided) * 100) : 0;

  // Recent form (W/L streak) — pulled from results_log so it survives
  // codes/predictions being deleted from the admin dashboard.
  const [streak, setStreak] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const fetchStreak = async () => {
      const { data, error } = await supabase
        .from("results_log")
        .select("result, created_at")
        .order("created_at", { ascending: false })
        .limit(8);

      if (!error && data && !cancelled) {
        setStreak(computeStreak(data));
      }
    };

    fetchStreak();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-8 mb-8 pb-10 border-b border-[#1B211C]">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1FDB77] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1FDB77]" />
            </span>
            <span className="text-[10px] uppercase tracking-widest text-[#3FE08C] font-mono">
              Live for {dayName} · {dateStr}
            </span>
          </div>

          <p className="font-display text-3xl sm:text-4xl text-white tracking-wide mb-2">
            TODAY'S FOOTBALL PREDICTIONS
          </p>

          <p className="text-[#93A69B] max-w-md">
            Hand-picked selections across today's fixtures, with analysis behind
            every slip. New picks are posted daily before 10am.
          </p>

          {streak.length > 0 && (
            <div className="flex items-center gap-3 mt-4">
              <span className="text-[10px] uppercase tracking-widest text-[#7C8F85]">
                Recent Form
              </span>
              <StreakBadges streak={streak} />
            </div>
          )}
        </div>

        <div className="flex gap-6 sm:gap-8 shrink-0">
          <div>
            <p className="font-mono text-[#1FDB77] text-2xl">{winRate}%</p>
            <p className="text-[10px] uppercase tracking-widest text-[#7C8F85] mt-1">
              Win Rate
            </p>
          </div>

          <div>
            <p className="font-mono text-[#1FDB77] text-2xl">{codes.length}</p>
            <p className="text-[10px] uppercase tracking-widest text-[#7C8F85] mt-1">
              Codes Posted
            </p>
          </div>

          <div>
            <p className="font-mono text-[#1FDB77] text-2xl">{results.length}</p>
            <p className="text-[10px] uppercase tracking-widest text-[#7C8F85] mt-1">
              Tracked Results
            </p>
          </div>
        </div>
      </div>

      {/* BOOKING CODES */}
      <BookingCodesCard />

      {/* H2H WEEKLY RECORD */}
      <H2HDailyRecord />

      {/* FREE BANNER */}
      <div className="flex flex-wrap items-center gap-3 mb-10">
        <span className="flex items-center gap-1.5 bg-[#173B2A] text-[#3FE08C] text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-sm border border-[#2A6B49]">
          <Sparkles size={11} />
          Free Access — Launch Period
        </span>

        <p className="text-sm text-[#7C8F85]">
          Every pick below is free to view during our launch period — no
          subscription required.
        </p>
      </div>

      {/* PENDING PICKS */}
      <div className="flex items-center gap-2 mb-6">
        <Flame size={18} className="text-[#1FDB77]" />
        <p className="font-display text-2xl text-white tracking-wide">
          TODAY'S PICKS
        </p>
        {pendingPicks.length > 0 && (
          <span className="ml-1 text-[10px] font-mono uppercase tracking-widest text-[#7C8F85]">
            {pendingPicks.length} pending
          </span>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
        {pendingPicks.map((p) => (
          <PredictionCard key={p.id} p={p} locked={false} />
        ))}

        {pendingPicks.length === 0 && (
          <div className="col-span-full text-center border border-dashed border-[#1B211C] rounded-sm py-14">
            <p className="text-[#7C8F85] text-sm">
              {settledPicks.length > 0
                ? "All of today's picks have been settled — see them below."
                : "No picks yet — check back before 10am."}
            </p>
          </div>
        )}
      </div>

      {/* SETTLED PICKS (this week only) */}
      {settledPicks.length > 0 && (
        <div className="mb-16">
          <div className="flex items-center gap-2 mb-6">
            <CheckCircle2 size={18} className="text-[#1FDB77]" />
            <p className="font-display text-2xl text-white tracking-wide">
              SETTLED THIS WEEK
            </p>
            <span className="ml-1 text-[10px] font-mono uppercase tracking-widest text-[#7C8F85]">
              {settledPicks.length} settled
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {shownSettled.map((p) => (
              <div key={p.id} className="flex flex-col gap-2">
                <div className="flex justify-end">
                  <Badge result={getResult(p)} />
                </div>
                <PredictionCard p={p} locked={false} />
              </div>
            ))}
          </div>

          <ShowMoreControls
            total={settledPicks.length}
            visible={shownSettled.length}
            initial={SETTLED_INITIAL}
            step={SETTLED_STEP}
            onMore={() => setSettledVisible((v) => v + SETTLED_STEP)}
            onLess={() => setSettledVisible(SETTLED_INITIAL)}
          />
        </div>
      )}

      {/* RESULTS */}
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp size={18} className="text-[#1FDB77]" />
        <p className="font-display text-2xl text-white tracking-wide">
          PREVIOUS RESULTS
        </p>
        {results.length > 0 && (
          <span className="ml-1 text-[10px] font-mono uppercase tracking-widest text-[#7C8F85]">
            {results.length} total
          </span>
        )}
      </div>

      <div className="mb-16">
        <div className="border border-[#1B211C] rounded-sm divide-y divide-[#1B211C] bg-[#0D120F]">
          {shownResults.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-white text-sm font-medium">
                  {r.bookmaker}{" "}
                  <span className="text-[#5C6E65] font-mono text-xs">
                    ({typeLabel(r.type)})
                  </span>
                </p>
                <p className="text-xs text-[#5C6E65] font-mono">{r.code}</p>
              </div>
              <Badge result={r.result} />
            </div>
          ))}

          {results.length === 0 && (
            <div className="px-5 py-10 text-center text-sm text-[#7C8F85]">
              Results will appear here once codes are settled.
            </div>
          )}
        </div>

        <ShowMoreControls
          total={results.length}
          visible={shownResults.length}
          initial={RESULTS_INITIAL}
          step={RESULTS_STEP}
          onMore={() => setResultsVisible((v) => v + RESULTS_STEP)}
          onLess={() => setResultsVisible(RESULTS_INITIAL)}
        />
      </div>

      {/* PREMIUM TEASER */}
      <div className="text-center border border-[#1B211C] rounded-sm py-10 px-6 bg-[#0D120F]">
        <p className="font-display text-2xl text-white tracking-wide mb-2">
          PREMIUM IS ON ITS WAY
        </p>

        <p className="text-[#93A69B] mb-6 max-w-md mx-auto">
          Premium launches soon at {formatNaira(CONFIG.PREMIUM_PRICE_NGN)}/month.
          Drop your email or WhatsApp number and we'll tell you the moment it's live.
        </p>

        <GetNotifiedForm source="predictions" />

        <button
          onClick={() => navigate("/premium")}
          className="mt-5 text-xs font-mono uppercase tracking-widest text-[#7C8F85] hover:text-[#3FE08C] transition-colors"
        >
          See what Premium includes →
        </button>
      </div>
    </div>
  );
}