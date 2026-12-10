import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const HOUR = 60 * 60 * 1000;

function isNew(createdAt, hours) {
  const t = new Date(createdAt).getTime();
  if (Number.isNaN(t)) return false;
  const age = Date.now() - t;
  return age >= 0 && age < hours * HOUR;
}

function formatPosted(createdAt) {
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return "";

  const time = d.toLocaleTimeString("en-NG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (d.toDateString() === now.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;

  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${date}, ${time}`;
}

// Shows a NEW badge for the first `hours` hours after posting, then hides it.
// The posted time always stays visible.
export default function PostedMeta({ createdAt, hours = 4 }) {
  const [, setTick] = useState(0);

  // Re-check every minute so the badge disappears without a page refresh
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  if (!createdAt) return null;

  const showNew = isNew(createdAt, hours);
  const posted = formatPosted(createdAt);

  return (
    <div className="flex items-center gap-2">
      {showNew && (
        <span className="relative inline-flex items-center gap-1 bg-[#1FDB77] text-[#08130D] text-[9px] font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-sm">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#08130D] opacity-60" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#08130D]" />
          </span>
          New
        </span>
      )}

      {posted && (
        <span className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#5C6E65] font-mono">
          <Clock size={11} />
          Posted {posted}
        </span>
      )}
    </div>
  );
}