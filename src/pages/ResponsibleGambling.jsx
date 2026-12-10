import { Link } from "react-router-dom";
import { ShieldAlert, AlertTriangle, CheckCircle2, LifeBuoy, ExternalLink } from "lucide-react";

const WARNING_SIGNS = [
  "Betting more than you planned, or more than you can afford to lose",
  "Chasing losses — placing bigger bets to win back what you lost",
  "Borrowing money, or using rent, school fees or bill money to bet",
  "Feeling anxious, irritable or low when you're not betting",
  "Hiding your betting from family or friends",
  "Betting is affecting your work, studies, sleep or relationships",
];

const TIPS = [
  "Set a weekly budget before you bet, and stop when it's gone",
  "Only bet money you'd be fine losing, like money for entertainment",
  "Never chase losses — a losing day is part of betting",
  "Use your bookmaker's deposit limits, time-outs and self-exclusion tools",
  "Take regular breaks, and don't bet when stressed, angry or drunk",
  "Treat every prediction, including ours, as an opinion, not a sure thing",
];

const RESOURCES = [
  {
    name: "Gambling Therapy",
    url: "https://www.gamblingtherapy.org",
    desc: "Free, confidential online support and live chat, available worldwide.",
  },
  {
    name: "Gamblers Anonymous",
    url: "https://www.gamblersanonymous.org",
    desc: "Peer support groups and meetings for people who want to stop gambling.",
  },
  {
    name: "BeGambleAware",
    url: "https://www.begambleaware.org",
    desc: "Self-assessment tools and practical advice on safer gambling.",
  },
];

export default function ResponsibleGambling() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      {/* HEADER */}
      <div className="mb-12 pb-10 border-b border-[#1B211C]">
        <div className="flex items-center gap-3 mb-4">
          <span className="inline-flex items-center justify-center h-10 w-10 rounded-full border-2 border-[#E5484D] text-[#E5484D] font-mono font-bold text-sm">
            18+
          </span>
          <ShieldAlert size={20} className="text-[#3FE08C]" />
        </div>

        <p className="font-display text-3xl sm:text-4xl text-white tracking-wide mb-3">
          RESPONSIBLE GAMBLING
        </p>
        <p className="text-[#93A69B]">
          Rex Odds shares football predictions to help you make more informed
          decisions — not to promise wins. Betting should be entertainment, never
          a way to make money you need. If it stops being fun, stop.
        </p>
      </div>

      {/* DISCLAIMER */}
      <div className="border border-[#2A6B49] bg-[#0D120F] rounded-sm p-5 mb-12">
        <p className="text-sm text-[#93A69B] leading-relaxed">
          <span className="text-white font-semibold">Our disclaimer: </span>
          All predictions and booking codes on Rex Odds are opinions based on our
          analysis. No prediction is guaranteed, and past results do not guarantee
          future outcomes. Rex Odds is not a bookmaker and does not accept bets.
          You are responsible for any bets you place. Rex Odds is only for people
          aged 18 and over.
        </p>
      </div>

      {/* WARNING SIGNS */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-5">
          <AlertTriangle size={18} className="text-[#E5A84D]" />
          <p className="font-display text-2xl text-white tracking-wide">WARNING SIGNS</p>
        </div>
        <ul className="space-y-3">
          {WARNING_SIGNS.map((s) => (
            <li key={s} className="flex gap-3 text-[#93A69B] text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#E5A84D] shrink-0" />
              {s}
            </li>
          ))}
        </ul>
      </section>

      {/* TIPS */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-5">
          <CheckCircle2 size={18} className="text-[#1FDB77]" />
          <p className="font-display text-2xl text-white tracking-wide">STAY IN CONTROL</p>
        </div>
        <ul className="space-y-3">
          {TIPS.map((t) => (
            <li key={t} className="flex gap-3 text-[#93A69B] text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1FDB77] shrink-0" />
              {t}
            </li>
          ))}
        </ul>
      </section>

      {/* HELP */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-5">
          <LifeBuoy size={18} className="text-[#1FDB77]" />
          <p className="font-display text-2xl text-white tracking-wide">GET HELP</p>
        </div>
        <p className="text-sm text-[#93A69B] mb-5">
          If betting is causing problems for you or someone close to you, talking
          to someone helps. These services are free and confidential:
        </p>
        <div className="space-y-3">
          {RESOURCES.map((r) => (
            <a
              key={r.name}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start justify-between gap-4 border border-[#1B211C] rounded-sm bg-[#0D120F] px-5 py-4 hover:border-[#2A6B49] transition-colors"
            >
              <div>
                <p className="text-white text-sm font-medium">{r.name}</p>
                <p className="text-xs text-[#7C8F85] mt-1">{r.desc}</p>
              </div>
              <ExternalLink size={15} className="text-[#3FE08C] shrink-0 mt-0.5" />
            </a>
          ))}
        </div>
        <p className="text-xs text-[#5C6E65] mt-5">
          You can also ask your bookmaker to set deposit limits or self-exclude
          your account. Most Nigerian bookmakers offer this in account settings.
        </p>
      </section>

      <div className="text-center">
        <Link
          to="/"
          className="inline-block text-xs font-mono uppercase tracking-widest text-[#7C8F85] hover:text-[#3FE08C] transition-colors"
        >
          ← Back to Rex Odds
        </Link>
      </div>
    </div>
  );
}