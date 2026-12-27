import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/AdminsupabaseClient";
import ChatThread from "./ChatThread";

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
    const res = await supabase.from("support_messages").select("*")
      .eq("user_id", data.user.id).order("created_at", { ascending: false }).limit(100);
    if (!res.error) setMessages(res.data.reverse());
  }, []);

  useEffect(() => {
    if (!show) return;
    load();
    const channel = supabase.channel("support-user")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_messages" }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      setMessages([]);
      setUserId(null);
      setOpen(false);
    };
  }, [show, load]);

  const unread = messages.filter((m) => m.from_admin && !m.read_at).length;

  useEffect(() => {
    if (open && unread) supabase.rpc("mark_support_read", { thread: userId }).then(load);
  }, [open, unread, userId, load]);

  if (!show || !userId) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 text-white flex flex-col items-end gap-2">
      {open && (
        <div className="w-[calc(100vw-2rem)] sm:w-80 rounded-xl border border-white/10 bg-slate-900 shadow-2xl">
          <p className="px-4 py-3 font-semibold border-b border-white/10">Customer support</p>
          <ChatThread userId={userId} messages={messages} asAdmin={false} onSent={load} />
        </div>
      )}
      <button onClick={() => setOpen(!open)} className="rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold shadow-lg">
        {open ? "Close" : unread ? `Support (${unread} new)` : "Support"}
      </button>
    </div>
  );
}