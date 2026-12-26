import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Crown } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import VerdictSlip from "../components/VerdictSlip";
import SubscribePanel from "../components/SubscribePanel";
import { CONFIG } from "../config";
import { formatNaira } from "../utils/formatNaira";

const FEATURES = ["2 odds daily", "5 odds every weekend"];

const FAQS = [
  ["What do I get with Premium?", "A 2 odds selection every day and a 5 odds selection every weekend."],
  ["How often are predictions posted?", "2 odds are posted daily and 5 odds every weekend."],
  ["Is there a guaranteed win?", "No. No prediction service can guarantee results, and we never claim a 'sure win'."],
];

export default function Premium() {
  const { user, isActive } = useAuth();
  const [openFaq, setOpenFaq] = useState(null);

  const expiryText = user?.premiumUntil
    ? new Date(user.premiumUntil).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })
    : "";

  // ---------- Premium members ----------
  if (isActive) {
    const daysLeft = Math.ceil((new Date(user.premiumUntil) - new Date()) / 86400000);

    return (
      <div className="max-w-md mx-auto px-5 py-14 sm:py-20">
        <div className="rounded-lg border border-[#E8C15A]/40 bg-gradient-to-b from-[#1D1A0D] to-[#0D120F] p-7 text-center">
          <Crown size={40} className="mx-auto text-[#E8C15A] mb-3" />
          <p className="font-display text-3xl tracking-wide text-[#E8C15A]">PREMIUM MEMBER</p>

          <p className="font-mono text-5xl text-white mt-6">{daysLeft}</p>
          <p className="text-[11px] uppercase tracking-widest text-[#A39D86]">{daysLeft === 1 ? "day left" : "days left"}</p>
          <p className="text-sm text-[#C9C3AE] mt-3 mb-6">Active until {expiryText}</p>

          <ul className="space-y-2 mb-6">
            {FEATURES.map((f) => (
              <li key={f} className="rounded-sm border border-[#E8C15A]/20 bg-[#E8C15A]/5 px-4 py-3 text-sm text-white">
                {f}
              </li>
            ))}
          </ul>

          <Link to="/members" className="block rounded-sm bg-[#E8C15A] py-3.5 text-sm font-semibold uppercase text-[#171305] mb-4">
            View my picks
          </Link>

          {/* Renewal */}
          <SubscribePanel />
        </div>

        <p className="text-center text-xs text-[#5C6E65] mt-5">No prediction is guaranteed. 18+ only.</p>
      </div>
    );
  }

  // ---------- Everyone else ----------
  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      <div className="text-center mb-14">
        <p className="font-display text-3xl sm:text-4xl text-white tracking-wide mb-3">UNLOCK PREMIUM PREDICTIONS</p>
        <p className="text-[#93A69B]">Get access to our daily and weekend football selections.</p>
      </div>

      <div className="max-w-sm mx-auto mb-16">
        <VerdictSlip glow>
          <p className="text-center font-display text-xl text-[#1FDB77] tracking-widest mb-4">PREMIUM</p>

          <div className="text-center mb-6">
            <span className="font-mono text-5xl text-white">{formatNaira(CONFIG.PREMIUM_PRICE_NGN)}</span>
            <p className="text-[11px] uppercase tracking-widest text-[#7C8F85] mt-1">/ 30 Days</p>
          </div>

          <ul className="space-y-3 mb-7">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-[#D6E0DA]">
                <Check size={15} className="text-[#1FDB77] shrink-0" /> {f}
              </li>
            ))}
          </ul>

          <SubscribePanel
            closed={<p className="text-center text-sm text-[#93A69B]">Premium payments are not open yet.</p>}
          />

          <p className="text-center text-[11px] text-[#5C6E65] mt-4">No prediction service can guarantee results. 18+ only.</p>
        </VerdictSlip>
      </div>

      <div className="border-t border-[#1B211C] pt-12">
        {FAQS.map(([q, a], i) => (
          <div key={q} className="border-b border-[#1B211C] py-5">
            <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between text-left">
              <span className="text-white font-medium">{q}</span>
              <ChevronDown size={18} className={`text-[#7C8F85] transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
            </button>
            {openFaq === i && <p className="text-sm text-[#93A69B] mt-3 leading-relaxed max-w-2xl">{a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}