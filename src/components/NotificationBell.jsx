import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/AdminsupabaseClient";
import { useAuth } from "../context/AuthContext";

export default function NotificationBell() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [lastRead, setLastRead] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const boxRef = useRef(null);

  const load = useCallback(async () => {
    const [list, read] = await Promise.all([
      supabase.from("site_notifications").select("*")
        .order("created_at", { ascending: false }).limit(20),
      supabase.from("notification_reads").select("last_read_at").maybeSingle(),
    ]);
    setError(Boolean(list.error || read.error));
    if (list.error || read.error) return;
    setItems(list.data);
    setLastRead(read.data?.last_read_at ?? null);
  }, []);

  const signedIn = Boolean(user);

  useEffect(() => {
    if (!signedIn) return;
    load();
    const channel = supabase
      .channel("site-notifications")
      .on("postgres_changes", { event: "*", schema: "public", table: "site_notifications" }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      setItems([]);
      setLastRead(null);
      setOpen(false);
    };
  }, [signedIn, load]);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.key === "Escape" || (e.type === "pointerdown" && !boxRef.current.contains(e.target)))
        setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!user) return null;

  const isNew = (n) => !lastRead || new Date(n.created_at) > new Date(lastRead);
  const unread = items.filter(isNew).length;

  // Saved on close, so new items stay highlighted while the panel is open
  async function markRead() {
    if (!items.length || !unread) return;
    const newest = items[0].created_at;
    setLastRead(newest);
    const { data } = await supabase.auth.getUser();
    if (data.user)
      await supabase.from("notification_reads")
        .upsert({ user_id: data.user.id, last_read_at: newest });
  }

  function toggle() {
    if (!open) load();
    else markRead();
    setOpen(!open);
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`Notifications, ${unread} unread`}
        className="relative p-2 rounded-full hover:bg-white/10"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 max-h-[70vh] overflow-y-auto rounded-xl border border-white/10 bg-slate-900 text-white shadow-2xl z-50">
          <p className="px-4 py-3 font-semibold border-b border-white/10">Notifications</p>
          {error && <p className="px-4 py-3 text-sm text-red-400">Couldn't load notifications. Close and open to retry.</p>}
          {!error && !items.length && <p className="px-4 py-6 text-sm text-slate-400">No notifications yet.</p>}
          {items.map((n) => {
            const content = (
              <>
                <p className="text-sm font-semibold">{n.title}</p>
                {n.body && <p className="text-sm text-slate-300">{n.body}</p>}
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(n.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </>
            );
            const cls = `block px-4 py-3 border-b border-white/5 ${isNew(n) ? "bg-white/10" : ""}`;
            return n.link ? (
              <Link key={n.id} to={n.link} className={cls} onClick={() => { markRead(); setOpen(false); }}>{content}</Link>
            ) : (
              <div key={n.id} className={cls}>{content}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}