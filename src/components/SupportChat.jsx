import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/AdminsupabaseClient";
import ChatThread from "./ChatThread";

const KEEP_HOURS = 24; // users only see messages newer than this

export default function SupportChat() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState(null);
  const [messages, setMessages] = useState([]);
  const show = Boolean(user) && user.role !== "admin";

  const load = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    setUserId(data.user.id);
    const since = new Date(Date.now() - KEEP_HOURS * 3600000).toISOString();
    const res = await supabase.from("support_messages").select("*")
      .eq("user_id", data.user.id).gte("created_at", since)
      .order("created_at", { ascending: false }).limit(100);
    if (!res.error) setMessages(res.data.reverse());
  }, []);

  useEffect(() => {
    if (!show) return;
    load();
    const channel = supabase.channel("support-user")
      .on("postgres_changes", { event: "*", schema: "public", table: "support_messages" }, load)
      .subscribe();
    const timer = setInterval(load, 30000); // drops old and deleted messages
    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
      setMessages([]);
      setUserId(null);
      setOpen(false);
    };
  }, [show, load]);

  // Opens the chat when a support message is tapped elsewhere
  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener("open-support", openChat);
    return () => window.removeEventListener("open-support", openChat);
  }, []);

  const unread = messages.filter((m) => m.from_admin && !m.read_at).length;

  useEffect(() => {
    if (!open || !unread) return;
    supabase.rpc("mark_support_read", { thread: userId }).then(async ({ error }) => {
      if (error) return console.error("Mark read:", error.message);
      await load();
      window.dispatchEvent(new Event("support-read"));
    });
  }, [open, unread, userId, load]);

  if (!show || !userId) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 text-white flex flex-col items-end gap-2">
      {open && (
        <div className="w-[calc(100vw-2rem)] sm:w-80 rounded-xl border border-white/10 bg-slate-900 shadow-2xl">
          <div className="px-4 py-3 border-b border-white/10">
            <p className="font-semibold">Customer support</p>
            <p className="text-xs text-slate-400">Messages clear after {KEEP_HOURS} hours.</p>
          </div>
          <ChatThread userId={userId} messages={messages} asAdmin={false} onSent={load} />
        </div>
      )}
      <button onClick={() => setOpen(!open)} className="rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold shadow-lg">
        {open ? "Close" : unread ? `Support (${unread} new)` : "Support"}
      </button>
    </div>
  );
}