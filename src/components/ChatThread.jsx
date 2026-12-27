import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";

export default function ChatThread({ userId, messages, asAdmin, onSent, onDelete }) {
  const [text, setText] = useState("");
  const [canReply, setCanReply] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    const row = { user_id: userId, from_admin: asAdmin, body: text.trim() };
    if (asAdmin) row.can_reply = canReply;
    const { error } = await supabase.from("support_messages").insert(row);
    setSending(false);
    if (error) return setError(`Not sent: ${error.message}`);
    setText("");
    setError("");
    onSent();
  }

  return (
    <div className="flex flex-col h-80">
      <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-2">
        {!messages.length && <p className="text-sm text-slate-400">No messages yet.</p>}
        {messages.map((m) => (
          <div key={m.id} className={m.from_admin === asAdmin ? "text-right" : "text-left"}>
            <p className={`inline-block text-left max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap break-words ${m.from_admin === asAdmin ? "bg-emerald-700" : "bg-slate-700"}`}>
              {m.body}
            </p>
            <p className="text-[11px] text-slate-500">
              {new Date(m.created_at).toLocaleString("en-NG", { dateStyle: "short", timeStyle: "short" })}
              {asAdmin && m.from_admin && m.can_reply === false && " (information only)"}
              {onDelete && (
                <button type="button" onClick={() => onDelete(m.id)} className="ml-2 text-red-400">Delete</button>
              )}
            </p>
          </div>
        ))}
      </div>
      {error && <p className="px-3 text-xs text-red-400">{error}</p>}
      {asAdmin && (
        <label className="flex items-center gap-2 px-3 pt-2 text-xs text-slate-300">
          <input type="checkbox" checked={canReply} onChange={(e) => setCanReply(e.target.checked)} />
          Allow reply from the notification
        </label>
      )}
      <form onSubmit={send} className="flex gap-2 p-3 border-t border-white/10">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Type a message"
          className="flex-1 min-w-0 rounded-md bg-slate-800 border border-white/15 px-3 py-2 text-base sm:text-sm" />
        <button disabled={sending || !text.trim()} className="rounded-md bg-emerald-600 px-4 text-sm font-semibold disabled:opacity-50">Send</button>
      </form>
    </div>
  );
}