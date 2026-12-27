import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/AdminsupabaseClient";

const empty = { title: "", body: "", link: "" };

export default function AdminNotifications() {
  const [audience, setAudience] = useState("everyone");
  const [form, setForm] = useState(empty);
  const [recent, setRecent] = useState([]);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const premium = audience === "premium";
  const table = premium ? "notifications" : "site_notifications";
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const field = "w-full rounded-lg border border-white/15 bg-slate-800 text-white px-3 py-2";

  const load = useCallback(async () => {
    const { data, error } = await supabase.from(table).select("*")
      .order("created_at", { ascending: false }).limit(20);
    if (error) setStatus(error.message);
    setRecent(data || []);
  }, [table]);

  useEffect(() => { load(); }, [load]);

  async function send() {
    setSending(true);
    const title = form.title.trim();
    const text = form.body.trim();
    const { error } = await supabase.from(table).insert(
      premium ? { title, message: text } : { title, body: text, link: form.link || null }
    );
    setSending(false);
    setStatus(error ? `Not sent: ${error.message}` : "Notification sent.");
    if (!error) { setForm(empty); load(); }
  }

  async function remove(id) {
    if (!window.confirm("Delete this notification?")) return;
    const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
    if (error || !data?.length) return setStatus(error?.message || "Delete was blocked by database policy.");
    load();
  }

  return (
    <section className="max-w-md space-y-3 text-white">
      <h2 className="text-lg font-semibold">Send a notification</h2>
      <select className={field} value={audience} onChange={(e) => { setAudience(e.target.value); setStatus(""); }}>
        <option value="everyone">Everyone</option>
        <option value="premium">Premium members only</option>
      </select>
      <input className={field} placeholder="Title" maxLength={80} value={form.title} onChange={set("title")} />
      <textarea className={field} placeholder="Message" maxLength={300} rows={3} value={form.body} onChange={set("body")} />
      {!premium && (
        <select className={field} value={form.link} onChange={set("link")}>
          <option value="">No link</option>
          <option value="/">Home</option>
          <option value="/predictions">Predictions</option>
          <option value="/premium">Premium</option>
        </select>
      )}
      <button type="button" onClick={send}
        disabled={sending || !form.title.trim() || (premium && !form.body.trim())}
        className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold disabled:opacity-50">
        {sending ? "Sending…" : "Send notification"}
      </button>
      {status && <p className="text-sm">{status}</p>}

      {recent.map((n) => (
        <div key={n.id} className="flex justify-between gap-3 border border-white/10 rounded-lg px-3 py-2 text-sm">
          <span>{n.title}</span>
          <button type="button" onClick={() => remove(n.id)} className="text-red-400">Delete</button>
        </div>
      ))}
    </section>
  );
}