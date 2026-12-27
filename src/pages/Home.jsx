import { useNavigate } from "react-router-dom";
import { Target, Trophy, BarChart3, Clock, PieChart, Bell, Check, UserPlus, Wallet, Crown } from "lucide-react";

import BookingCodesCard from "../components/BookingCodesCard";
import { useBookingCodes } from "../context/BookingCodeContext";
import { usePredictions } from "../context/PredictionContext";

import { CONFIG } from "../config";
import { formatNaira } from "../utils/formatNaira";
import { computeSlipStats, computeAvgOdds } from "../utils/computeStats";
import PremiumRecord from "../components/PremiumRecordCard";
import FollowUs from "../components/FollowUs";

export default function Home() {
  const navigate = useNavigate();

  const { codes } = useBookingCodes();
  const { predictions } = usePredictions();

  const { winRate, slipsPosted } = computeSlipStats(codes);
  const avgOdds = computeAvgOdds(predictions);

  const stats = [
    { label: "Win Rate", value: `${winRate}%` },
    { label: "Slips Posted", value: String(slipsPosted) },
    { label: "Avg. Odds", value: avgOdds },
    { label: "Active Members", value: "1,240" }, // placeholder — no members table wired up yet
  ];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-[#1B211C] grunge-bg">
        <div className="absolute -top-10 -right-24 w-[420px] h-[420px] bg-[#1FDB77] opacity-[0.10] rotate-12 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-20 w-[320px] h-[320px] bg-[#1FDB77] opacity-[0.08] -rotate-6 blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 sm:pt-16 relative">
          <div className="flex items-center justify-center gap-6 sm:gap-10 mb-10 text-[#D6E0DA]">
            {[[BarChart3, "Stats"], [Target, "Predict"], [Trophy, "Win"]].map(([Icon, label], i) => (
              <div key={label} className="flex items-center gap-6 sm:gap-10">
                <div className="flex flex-col items-center gap-1.5">
                  <Icon size={20} className="text-[#1FDB77]" />
                  <span className="text-[10px] uppercase tracking-widest">{label}</span>
                </div>
                {i < 2 && <span className="h-8 w-px bg-[#2E3A34]" />}
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-5 sm:px-8 pb-16 sm:pb-20 grid md:grid-cols-2 gap-12 items-center relative">
          <div className="text-center md:text-left">
            <h1 className="font-display text-3xl sm:text-5xl text-white tracking-wide leading-[1.05] mb-1">
              PLAY SMART
            </h1>
            <h2 className="font-brush text-[#1FDB77] text-5xl sm:text-7xl leading-[0.9] mb-4" style={{ textShadow: "0 0 30px #1FDB7744" }}>
              STAY AHEAD
            </h2>
            <p className="text-white text-sm sm:text-base font-semibold uppercase tracking-[0.25em] mb-2">
              Analyze. Predict. Profit.
            </p>
            <p className="text-[#93A69B] text-base max-w-md mx-auto md:mx-0 mb-8 leading-relaxed">
              Carefully selected daily football predictions, posted every
              morning before 10am.
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-3">
              <button onClick={() => navigate("/predictions")} className="bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm tracking-wide px-6 py-3.5 rounded-sm hover:bg-[#3FE68B] transition-colors">
                View Today's Predictions
              </button>
              <button onClick={() => navigate("/premium")} className="border border-[#2E3A34] text-white font-medium uppercase text-sm tracking-wide px-6 py-3.5 rounded-sm hover:border-[#1FDB77] transition-colors">
                Get Premium
              </button>
            </div>
          </div>

          <div className="md:justify-self-end w-full max-w-sm mx-auto">
            <BookingCodesCard />
          </div>
        </div>

        <div className="border-t border-[#1B211C] bg-[#0A0D0B]/60">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[[Clock, "Live Odds"], [PieChart, "Detailed Stats"], [Bell, "Instant Alerts"], [BarChart3, "Win More"]].map(([Icon, label]) => (
              <div key={label} className="flex flex-col items-center gap-2 text-center">
                <Icon size={18} className="text-[#1FDB77]" />
                <span className="text-[10px] uppercase tracking-widest text-[#8FA79B]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-t border-[#1B211C] bg-[#0D120F] overflow-hidden">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 text-center">
          <p className="font-display text-3xl sm:text-4xl text-white tracking-wide mb-2">HOW IT WORKS</p>
          <p className="text-sm text-[#93A69B] mb-12">Three quick steps to the VIP Room.</p>

          <div className="relative grid sm:grid-cols-3 gap-10 sm:gap-6">
            {/* Line joining the steps on wider screens */}
            <div className="hidden sm:block absolute top-8 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-[#1FDB77] via-[#3FE68B] to-[#E8C15A] animate-pulse motion-reduce:animate-none" />
            {[
              [UserPlus, "Create your account", "Sign up in under a minute with your email or Google."],
              [Wallet, "Subscribe", "Transfer " + formatNaira(CONFIG.PREMIUM_PRICE_NGN) + " to our bank account and upload your receipt."],
              [Crown, "Enter the VIP Room", "Once approved, get 30 days of Daily 2 Odds and Weekend 5 Odds."],
            ].map(([Icon, title, text], i) => (
              <div key={title} className="group relative flex flex-col items-center">
                <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#1FDB77] bg-[#0A0D0B] text-[#1FDB77] shadow-[0_0_24px_#1FDB7744] transition duration-300 group-hover:scale-110 group-hover:bg-[#1FDB77] group-hover:text-[#08130D] motion-reduce:transform-none">
                  <Icon size={26} />
                  <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#E8C15A] text-xs font-bold text-[#171305]">
                    {i + 1}
                  </span>
                </div>
                <p className="font-display text-xl text-white tracking-wide mb-2">{title}</p>
                <p className="max-w-[260px] text-sm text-[#93A69B] leading-relaxed">{text}</p>
              </div>
            ))}
          </div>

          <button onClick={() => navigate("/premium")} className="mt-12 bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm tracking-wide px-8 py-3.5 rounded-sm hover:bg-[#3FE68B] transition-colors">
            Get Premium
          </button>
        </div>
      </section>

      {/* WHY PREMIUM */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
        <p className="font-display text-3xl text-white tracking-wide mb-10">WHY PREMIUM?</p>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
          {[
            "Daily 2 Odds", "Weekend 5 Odds", "Verified booking codes",
            "Match analysis", "Prediction history", "Simple and transparent approach",
          ].map((f) => (
            <div key={f} className="flex items-center gap-3 border border-[#1B211C] rounded-sm px-4 py-4 bg-[#0D120F]">
              <Check size={16} className="text-[#1FDB77] shrink-0" />
              <span className="text-[#D6E0DA] text-sm">{f}</span>
            </div>
          ))}
        </div>
      </section>

      {/* TRACK RECORD */}
      <section className="border-t border-[#1B211C] bg-[#0D120F]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="flex items-center justify-between mb-2">
            <p className="font-display text-3xl text-white tracking-wide">TRACK RECORD</p>
          </div>
          <p className="text-xs text-[#5C6E65] mb-10 font-mono uppercase tracking-widest">Live — updates as results are logged in the admin dashboard</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((s) => (
              <div key={s.label} className="text-center border border-[#1B211C] rounded-sm py-8 bg-[#0A0D0B]">
                <p className="font-mono text-[#1FDB77] text-3xl mb-2">{s.value}</p>
                <p className="text-[11px] uppercase tracking-widest text-[#7C8F85]">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Premium members' results */}
          <div className="mt-10">
            <PremiumRecord />
          </div>
        </div>
      </section>

      {/* PREMIUM CTA */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-20 text-center">
        <p className="font-display text-3xl sm:text-4xl text-white tracking-wide mb-3">READY FOR TODAY'S PICKS?</p>
        <p className="text-[#93A69B] mb-8">Get access to our premium football predictions for just {formatNaira(CONFIG.PREMIUM_PRICE_NGN)}/month.</p>
        <button onClick={() => navigate("/premium")} className="bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm tracking-wide px-8 py-4 rounded-sm hover:bg-[#3FE68B] transition-colors">
          Get Premium
        </button>
      </section>

      {/* FOLLOW US */}
      <FollowUs />
    </>
  );
}