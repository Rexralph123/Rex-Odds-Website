import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { useBookingCodes } from "../context/BookingCodeContext";
import PostedMeta from "./PostedMeta";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      console.error("Copy failed:", e);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 bg-[#173B2A] text-[#3FE08C] text-xs font-mono uppercase tracking-widest px-3 py-2 rounded-sm border border-[#2A6B49] hover:bg-[#1FDB77] hover:text-[#08130D] transition-colors shrink-0"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// "3odds" / "10 odds" / "10" -> "3 ODDS" / "10 ODDS"; anything else is shown uppercased
function typeLabel(type) {
  const raw = String(type ?? "").trim();
  const match = raw.match(/^(\d+)\s*odds?$/i) || raw.match(/^(\d+)$/);
  return match ? `${match[1]} ODDS` : raw.toUpperCase();
}

// Sort by odds count (smallest first), non-numeric types last
function oddsCount(type) {
  const m = String(type ?? "").match(/\d+/);
  return m ? parseInt(m[0], 10) : Infinity;
}

export default function BookingCodesCard() {
  const { codes, loading } = useBookingCodes();
  const activeCodes = (Array.isArray(codes) ? codes : [])
    .filter((c) => c.active)
    .sort((a, b) => oddsCount(a.type) - oddsCount(b.type));

  if (loading || activeCodes.length === 0) return null;

  return (
    <div className="border border-[#1B211C] rounded-sm bg-[#0D120F] mb-14">
      <div className="px-5 py-4 border-b border-[#1B211C]">
        <p className="font-display text-xl text-white tracking-wide">TODAY'S BOOKING CODES</p>
        <p className="text-xs text-[#7C8F85] mt-1">Paste into your bookmaker app to load the full slip.</p>
      </div>

      <div className="divide-y divide-[#1B211C]">
        {activeCodes.map((c) => (
          <div key={c.id} className="flex items-center justify-between px-5 py-4 gap-4">
            <div>
              {/* NEW badge (first 4 hours) + posting time */}
              {c.created_at && (
                <div className="mb-2">
                  <PostedMeta createdAt={c.created_at} hours={4} />
                </div>
              )}

              <div className="flex items-center gap-2 mb-1">
                <span className="bg-[#173B2A] text-[#3FE08C] text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded-sm border border-[#2A6B49]">
                  {typeLabel(c.type)}
                </span>
                <p className="text-[10px] uppercase tracking-widest text-[#5C6E65] font-mono">{c.bookmaker}</p>
              </div>
              <p className="text-white font-mono text-lg tracking-wider">{c.code}</p>
              {c.note && <p className="text-xs text-[#7C8F85] mt-1">{c.note}</p>}
            </div>
            <CopyButton text={c.code} />
          </div>
        ))}
      </div>
    </div>
  );
}