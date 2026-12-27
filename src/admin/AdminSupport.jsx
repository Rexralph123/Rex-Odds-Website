import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";
import ChatThread from "../components/ChatThread";

const date = (d) => (d ? new Date(d).toLocaleDateString("en-NG", { dateStyle: "medium" }) : "None");

export default function AdminSupport() {
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const load = useCallback(async () => {
    const [u, m] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email, premium_until, created_at")
        .neq("role", "admin").order("created_at", { ascending: false }).limit(500),
      supabase.from("support_messages").select("*").order("created_at", { ascending: false }).limit(1000),
    ]);
    setError(u.error?.message || m.error?.message || "");
    if (u.data) setUsers(u.data);
    if (m.data) setMessages(m.data.reverse());
  }, []);

  useEffect(() => {
    load();
    const channel = supabase.channel("support-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "support_messages" }, load)
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [load]);

  // column is "id" for one message, or "user_id" for a whole chat
  async function remove(column, value, question) {
    if (!window.confirm(question)) return;
    const { data, error } = await supabase.from("support_messages").delete().eq(column, value).select("id");
    setDeleteError(error?.message || (data?.length ? "" : "Delete was blocked. Run the admin delete policy SQL."));
    load();
  }

  const thread = messages.filter((m) => m.user_id === selected?.id);
  const unreadFor = (id) => messages.filter((m) => m.user_id === id && !m.from_admin && !m.read_at).length;
  const lastAt = (id) => messages.findLast((m) => m.user_id === id)?.created_at || "";
  const unread = selected ? unreadFor(selected.id) : 0;

  useEffect(() => {
    if (unread) supabase.rpc("mark_support_read", { thread: selected.id }).then(load);
  }, [unread, selected, load]);

  const q = search.trim().toLowerCase();
  const list = users
    .filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(q))
    .sort((a, b) => lastAt(b.id).localeCompare(lastAt(a.id)));

  return (
    <div className="grid md:grid-cols-[280px_1fr] gap-4 text-white">
      {(error || deleteError) && <p className="md:col-span-2 text-sm text-red-400">{error || deleteError}</p>}
      <div className="border border-white/10 rounded-md">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users"
          className="w-full bg-slate-800 px-3 py-2 text-sm" />
        <div className="max-h-96 overflow-y-auto">
          {list.map((u) => (
            <button key={u.id} onClick={() => { setSelected(u); setDeleteError(""); }}
              className={`w-full text-left px-3 py-2 border-b border-white/5 ${selected?.id === u.id ? "bg-white/10" : ""}`}>
              <span className="block text-sm">
                {u.full_name || "No name"}
                {unreadFor(u.id) > 0 && <span className="ml-2 rounded-full bg-red-600 px-2 text-xs">{unreadFor(u.id)}</span>}
              </span>
              <span className="block text-xs text-slate-400 truncate">{u.email}</span>
            </button>
          ))}
        </div>
      </div>
      {selected ? (
        <div className="border border-white/10 rounded-md min-w-0">
          <div className="p-3 border-b border-white/10 text-sm">
            <p className="font-semibold">{selected.full_name || "No name"}</p>
            <p className="text-slate-400 break-all">{selected.email}</p>
            <p className="text-slate-400">Joined: {date(selected.created_at)}</p>
            <p className="text-slate-400">
              Premium: {new Date(selected.premium_until) > new Date() ? `active until ${date(selected.premium_until)}` : "not active"}
            </p>
            {thread.length > 0 && (
              <button type="button" className="mt-2 text-red-400"
                onClick={() => remove("user_id", selected.id, "Delete this whole chat? This cannot be undone.")}>
                Delete whole chat
              </button>
            )}
          </div>
          <ChatThread key={selected.id} userId={selected.id} messages={thread} asAdmin onSent={load}
            onDelete={(id) => remove("id", id, "Delete this message?")} />
        </div>
      ) : (
        <p className="text-sm text-slate-400">Choose a user to see their profile and messages.</p>
      )}
    </div>
  );
}