import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Crown } from "lucide-react";
import { supabase } from "../lib/AdminsupabaseClient";

const LABELS = {
  two_odds: "Daily 2 Odds",
  five_odds: "Weekend 5 Odds",
  long_slip: "Long Slip",
  compiled: "Compiled",
};

const rate = (won, lost) => (won + lost ? Math.round((won / (won + lost)) * 100) : 0);

export default function PremiumRecordCard() {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    supabase.rpc("premium_record").then(({ data, error }) => {
      if (error) return console.error("Premium record:", error.message);
      setRows((data ?? []).filter((r) => r.won + r.lost > 0));
    });
  }, []);

  if (!rows.length) return null;

  const won = rows.reduce((sum, r) => sum + r.won, 0);
  const lost = rows.reduce((sum, r) => sum + r.lost, 0);

  return (
    <section className="max-w-3xl mx-auto px-5 py-10">
      <div className="rounded-lg border border-[#E8C15A]/40 bg-gradient-to-b from-[#1D1A0D] to-[#0D120F] p-7 text-center">
        <Crown size={32} className="mx-auto text-[#E8C15A] mb-2" />
        <p className="font-display text-2xl tracking-wide text-[#E8C15A]">PREMIUM RECORD</p>
        <p className="font-mono text-5xl text-white mt-4">{rate(won, lost)}%</p>
        <p className="text-sm text-[#C9C3AE] mt-1">{won} won · {lost} lost · all settled slips</p>

        <div className="grid grid-cols-2 gap-3 mt-6">
          {rows.map((r) => (
            <div key={r.category} className="rounded-sm border border-[#E8C15A]/20 bg-[#E8C15A]/5 p-3">
              <p className="text-[11px] uppercase tracking-widest text-[#A39D86]">{LABELS[r.category]}</p>
              <p className="font-mono text-2xl text-white">{rate(r.won, r.lost)}%</p>
              <p className="text-xs text-[#A39D86]">{r.won}W · {r.lost}L</p>
            </div>
          ))}
        </div>

        <Link to="/premium" className="mt-6 block rounded-sm bg-[#E8C15A] py-3 text-sm font-semibold uppercase text-[#171305]">
          Get Premium
        </Link>
        <p className="text-xs text-[#7C8F85] mt-4">Past results don't guarantee future wins. 18+ only.</p>
      </div>
    </section>
  );
}