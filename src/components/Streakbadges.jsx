export default function StreakBadges({ streak }) {
  if (!streak?.length) return null;

  return (
    <div className="flex items-center gap-1.5">
      {streak.map((r, i) => (
        <span
          key={i}
          className={`w-6 h-6 flex items-center justify-center rounded-sm text-[11px] font-mono font-bold border ${
            r === "W"
              ? "bg-[#173B2A] text-[#3FE08C] border-[#2A6B49]"
              : "bg-[#3B1717] text-[#E5787C] border-[#6B2A2A]"
          }`}
        >
          {r}
        </span>
      ))}
    </div>
  );
}