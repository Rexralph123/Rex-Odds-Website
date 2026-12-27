import { useCallback, useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";
import { supabase } from "../lib/AdminsupabaseClient";
import { useAuth } from "../context/AuthContext";

export default function AnnouncementBanner() {
  const { user, isActive } = useAuth();
  const userId = user?.id;
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    if (!userId) return;
    const latest = (table) =>
      supabase.from(table).select("*").order("created_at", { ascending: false }).limit(10);

    const [site, premium, saved] = await Promise.all([
      latest("site_notifications"),
      isActive ? latest("notifications") : Promise.resolve({ data: [], error: null }),
      supabase.from("notification_states").select("item_key, deleted").eq("user_id", userId),
    ]);
    const failed = site.error || premium.error || saved.error;
    if (failed) return console.error("Announcements:", failed.message);

    const hidden = new Set(saved.data.filter((s) => s.deleted).map((s) => s.item_key));

    setItems(
      [
        ...site.data.map((n) => ({ ...n, key: `site-${n.id}` })),
        ...premium.data.map((n) => ({ ...n, key: `premium-${n.id}`, body: n.message })),
      ]
        // Hide ones closed here, or deleted from the bell
        .filter((n) => !hidden.has(n.key) && !hidden.has(`banner-${n.key}`))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 3)
    );
  }, [userId, isActive]);

  useEffect(() => {
    load();
    const channel = supabase.channel("announcement-banner");
    ["site_notifications", "notifications"].forEach((table) =>
      channel.on("postgres_changes", { event: "*", schema: "public", table }, load)
    );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  // Closing hides the banner for this user only. It stays in the bell.
  async function close(key) {
    setItems((prev) => prev.filter((n) => n.key !== key));
    const { error } = await supabase
      .from("notification_states")
      .upsert({ user_id: userId, item_key: `banner-${key}`, deleted: true });
    if (error) {
      console.error("Close announcement:", error.message);
      load();
    }
  }

  if (!userId || user.role === "admin" || !items.length) return null;

  return (
    <div className="max-w-3xl mx-auto px-5 pt-4 space-y-3">
      {items.map((n) => (
        <div key={n.key} className="flex items-start gap-3 rounded-lg border border-[#E8C15A]/40 bg-[#1D1A0D] p-4">
          <Megaphone size={18} className="mt-0.5 shrink-0 text-[#E8C15A]" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white break-words">{n.title}</p>
            {n.body && <p className="mt-1 text-sm text-[#C9C3AE] whitespace-pre-line break-words">{n.body}</p>}
          </div>
          <button type="button" onClick={() => close(n.key)} aria-label="Close announcement"
            className="-m-1 shrink-0 rounded-full p-1.5 text-[#A39D86] hover:bg-white/10 hover:text-white">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}