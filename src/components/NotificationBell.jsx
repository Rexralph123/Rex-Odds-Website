import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Crown, Megaphone, MessageCircle, Trash2, X, XCircle } from "lucide-react";
import { supabase } from "../lib/AdminsupabaseClient";
import { useAuth } from "../context/AuthContext";
import { paymentText, paymentTitle } from "./PaymentPopup";

const none = Promise.resolve({ data: [], error: null });

const formatDate = (d, dateStyle = "medium") =>
  new Date(d).toLocaleString("en-NG", { dateStyle, timeStyle: "short" });

// Icon, label and color for each kind of notification (taken from the item key)
const KINDS = {
  ok: { Icon: CheckCheck, label: "Payment", tone: "bg-[#1FDB77]/10 text-[#1FDB77]" },
  pay: { Icon: XCircle, label: "Payment", tone: "bg-red-400/10 text-red-400" },
  site: { Icon: Megaphone, label: "Announcement", tone: "bg-[#1FDB77]/10 text-[#1FDB77]" },
  premium: { Icon: Crown, label: "Premium", tone: "bg-[#E8C15A]/10 text-[#E8C15A]" },
  dm: { Icon: MessageCircle, label: "Support", tone: "bg-sky-400/10 text-sky-300" },
};
const kindOf = (n) => KINDS[n.key.split("-")[0]];

function KindIcon({ n }) {
  const { Icon, tone } = kindOf(n);
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}>
      <Icon size={18} />
    </span>
  );
}

// "Just now", "5m ago", "3h ago", then the date
function timeAgo(d) {
  const mins = Math.floor((Date.now() - new Date(d)) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return new Date(d).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

const focus = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1FDB77]";

// Reply box inside the message window. Replies arrive in the admin's Customer Support tab.
function ReplyBox({ item, userId, onOpenChat }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState("");

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setFailed("");
    // Say which announcement the reply is about
    const body = item.direct ? text.trim() : `Re: ${item.title}\n${text.trim()}`;
    const { error } = await supabase.from("support_messages")
      .insert({ user_id: userId, from_admin: false, body });
    setSending(false);
    if (error) return setFailed(`Not sent: ${error.message}`);
    setSent(true);
  }

  if (sent)
    return (
      <div className="border-t border-[#1B211C] px-5 py-4 text-sm">
        <p className="text-[#1FDB77]">Reply sent to customer support.</p>
        <button type="button" onClick={onOpenChat} className={`mt-1 text-[#C7D2CC] underline ${focus}`}>Open chat</button>
      </div>
    );

  return (
    <form onSubmit={send} className="border-t border-[#1B211C] px-5 py-4">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={900}
        aria-label="Your reply" placeholder="Write your reply"
        className="w-full resize-none rounded-lg border border-[#2E3A34] bg-[#121713] px-3 py-2 text-base text-white focus:border-[#1FDB77] focus:outline-none sm:text-sm" />
      {failed && <p className="mt-1 text-xs text-red-400">{failed}</p>}
      <div className="mt-2 flex justify-end">
        <button disabled={sending || !text.trim()}
          className={`rounded-lg bg-[#1FDB77] px-5 py-2 text-sm font-semibold text-[#08130D] hover:bg-[#3FE68B] disabled:opacity-50 ${focus}`}>
          {sending ? "Sending…" : "Send reply"}
        </button>
      </div>
    </form>
  );
}

export default function NotificationBell() {
  const { user, isActive } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [states, setStates] = useState({}); // item key -> deleted (true/false)
  const [lastRead, setLastRead] = useState(null);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null); // notification shown in the big window
  const [error, setError] = useState("");
  const boxRef = useRef(null);
  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    const latest = (table) =>
      supabase.from(table).select("*").order("created_at", { ascending: false }).limit(50);

    const [site, premium, direct, old, saved, rejected] = await Promise.all([
      latest("site_notifications"),
      isActive ? latest("notifications") : none,
      latest("support_messages").eq("user_id", userId).eq("from_admin", true),
      supabase.from("notification_reads").select("last_read_at").maybeSingle(),
      supabase.from("notification_states").select("item_key, deleted").eq("user_id", userId),
      supabase.from("payment_submissions").select("*")
        .eq("user_id", userId).in("status", ["approved", "rejected"])
        .order("created_at", { ascending: false }).limit(10),
    ]);

    if ([site, premium, direct, old, saved, rejected].some((r) => r.error)) {
      setError("Couldn't load notifications. Close and open to retry.");
      return;
    }

    setError("");
    setItems(
      [
        ...site.data.map((n) => ({ ...n, key: `site-${n.id}` })),
        ...premium.data.map((n) => ({ ...n, key: `premium-${n.id}`, body: n.message, link: "/members" })),
        ...direct.data.map((m) => ({ ...m, key: `dm-${m.id}`, title: "Customer support", direct: true })),
        ...rejected.data.map((p) => ({
          key: `${p.status === "approved" ? "ok" : "pay"}-${p.id}`,
          title: paymentTitle(p),
          body: paymentText(p),
          created_at: p.reviewed_at ?? p.rejected_at ?? p.created_at,
          link: p.status === "approved" ? "/members" : "/premium",
        })),
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    );
    setStates(Object.fromEntries(saved.data.map((s) => [s.item_key, s.deleted])));
    setLastRead(old.data?.last_read_at ?? null);
  }, [userId, isActive]);

  useEffect(() => {
    if (!userId) return;
    load();

    const channel = supabase.channel("bell");
    ["site_notifications", "notifications", "support_messages"].forEach((table) =>
      channel.on("postgres_changes", { event: "*", schema: "public", table }, load)
    );
    channel.subscribe();

    const timer = setInterval(load, 20000);
    window.addEventListener("support-read", load);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
      window.removeEventListener("support-read", load);
      setItems([]);
      setStates({});
      setLastRead(null);
      setOpen(false);
      setSelected(null);
    };
  }, [userId, load]);

  // Close the list on outside tap or Escape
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

  // Close the big window on Escape
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => e.key === "Escape" && setSelected(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  if (!user) return null;

  const visible = items.filter((n) => !states[n.key]);

  const isRead = (n) => {
    if (n.key in states) return true;
    if (n.direct) return Boolean(n.read_at);
    return Boolean(lastRead) && new Date(n.created_at) <= new Date(lastRead);
  };

  const unread = visible.filter((n) => !isRead(n)).length;

  async function save(key, deleted) {
    setStates((prev) => ({ ...prev, [key]: deleted }));
    const { error } = await supabase
      .from("notification_states")
      .upsert({ user_id: userId, item_key: key, deleted });
    if (error) {
      await load();
      setError("Couldn't save that change. Try again.");
    }
  }

  async function markAllRead() {
    const rows = visible.filter((n) => !isRead(n))
      .map((n) => ({ user_id: userId, item_key: n.key, deleted: false }));
    if (!rows.length) return;
    setStates((prev) => ({ ...prev, ...Object.fromEntries(rows.map((r) => [r.item_key, false])) }));
    const { error } = await supabase.from("notification_states").upsert(rows);
    if (error) {
      await load();
      setError("Couldn't mark them as read. Try again.");
    }
  }

  function openItem(n) {
    if (!isRead(n)) save(n.key, false);
    setOpen(false);
    setSelected(n);
  }

  function remove(n) {
    save(n.key, true);
    setSelected(null);
  }

  function goTo(n) {
    setSelected(null);
    navigate(n.link);
  }

  function openChat() {
    setSelected(null);
    window.dispatchEvent(new Event("open-support"));
  }

  function toggle() {
    if (!open) load();
    setOpen(!open);
  }

  return (
    <div ref={boxRef} className="relative">
      <button type="button" onClick={toggle} aria-expanded={open}
        aria-label={`Notifications, ${unread} unread`}
        className={`relative rounded-full p-2.5 transition-colors hover:bg-white/10 ${open ? "bg-white/10" : ""} ${focus}`}>
        <Bell size={21} />
        {unread > 0 && (
          <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-[#0A0D0B]">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-3 right-3 top-16 z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-[#2E3A34] bg-[#0D120F] text-white shadow-2xl shadow-black/60 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-96">
          <div className="flex items-center justify-between gap-3 border-b border-[#1B211C] px-4 py-3.5">
            <div>
              <p className="text-base font-semibold">Notifications</p>
              <p className="text-xs text-[#7C8F85]">{unread ? `${unread} unread` : "You're all caught up"}</p>
            </div>
            {unread > 0 && (
              <button type="button" onClick={markAllRead}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-[#1FDB77] hover:bg-[#1FDB77]/10 ${focus}`}>
                <CheckCheck size={14} /> Mark all as read
              </button>
            )}
          </div>

          <div className="overflow-y-auto overscroll-contain">
            {error && <p className="px-4 py-3 text-sm text-red-400">{error}</p>}
            {!error && !visible.length && (
              <div className="px-6 py-12 text-center">
                <Bell size={28} className="mx-auto mb-3 text-[#2E3A34]" />
                <p className="text-sm text-[#C7D2CC]">No notifications yet</p>
                <p className="mt-1 text-xs text-[#7C8F85]">New alerts and support replies will show here.</p>
              </div>
            )}

            {visible.map((n) => {
              const read = isRead(n);
              return (
                <div key={n.key}
                  className={`flex items-start border-b border-[#1B211C] transition-colors last:border-b-0 hover:bg-white/5 ${read ? "" : "bg-[#1FDB77]/[0.06]"}`}>
                  <button type="button" onClick={() => openItem(n)}
                    className={`flex min-w-0 flex-1 gap-3 py-3.5 pl-4 text-left ${focus}`}>
                    <KindIcon n={n} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${read ? "text-[#C7D2CC]" : "font-semibold text-white"}`}>{n.title}</span>
                      {n.body && <span className="mt-0.5 line-clamp-2 break-words text-[13px] leading-snug text-[#8B978F]">{n.body}</span>}
                      <span className="mt-1.5 flex items-center gap-2 text-[11px] text-[#5C6E65]">
                        {timeAgo(n.created_at)}
                        <span className={read ? "" : "rounded-full bg-[#1FDB77]/15 px-2 py-0.5 font-semibold text-[#1FDB77]"}>
                          {read ? "Read" : "New"}
                        </span>
                      </span>
                    </span>
                  </button>
                  <button type="button" onClick={() => remove(n)} aria-label="Delete notification"
                    className={`m-2 shrink-0 rounded-md p-2 text-[#5C6E65] hover:bg-red-400/10 hover:text-red-400 ${focus}`}>
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selected && createPortal(
        <div onClick={() => setSelected(null)}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 font-sans backdrop-blur-sm sm:items-center sm:p-4">
          <div role="dialog" aria-modal="true" aria-label={selected.title}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[#2E3A34] bg-[#0D120F] text-white shadow-2xl sm:rounded-2xl">
            <div className="flex items-start gap-3 border-b border-[#1B211C] p-5">
              <KindIcon n={selected} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#7C8F85]">{kindOf(selected).label}</p>
                <p className="break-words text-lg font-semibold leading-snug">{selected.title}</p>
                <p className="mt-1 text-xs text-[#5C6E65]">{formatDate(selected.created_at, "full")}</p>
              </div>
              <button type="button" autoFocus onClick={() => setSelected(null)} aria-label="Close"
                className={`shrink-0 rounded-full p-2 text-[#8B978F] hover:bg-white/10 hover:text-white ${focus}`}>
                <X size={18} />
              </button>
            </div>

            <p className="min-h-[96px] overflow-y-auto whitespace-pre-wrap break-words p-5 text-[15px] leading-relaxed text-[#D6E0DA]">
              {selected.body || selected.title}
            </p>

            {selected.can_reply && (
              <ReplyBox key={selected.key} item={selected} userId={userId} onOpenChat={openChat} />
            )}

            <div className="flex items-center justify-between gap-3 border-t border-[#1B211C] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={() => remove(selected)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-400/10 ${focus}`}>
                <Trash2 size={15} /> Delete
              </button>
              {selected.link && (
                <button type="button" onClick={() => goTo(selected)}
                  className={`rounded-lg bg-[#1FDB77] px-6 py-2.5 text-sm font-semibold text-[#08130D] hover:bg-[#3FE68B] ${focus}`}>
                  View
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}