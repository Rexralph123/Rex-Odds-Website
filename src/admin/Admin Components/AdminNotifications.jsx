import { useState } from "react";
import { supabase } from "../../lib/AdminsupabaseClient";

const empty = { title: "", body: "", link: "" };

export default function AdminNotifications() {
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const field = "w-full rounded-lg border border-white/15 bg-slate-800 text-white px-3 py-2";

  async function send() {
    setSending(true);
    const { error } = await supabase.from("site_notifications").insert({
      title: form.title.trim(),
      body: form.body.trim(),
      link: form.link || null,
    });
    setSending(false);
    setStatus(error ? `Not sent: ${error.message}` : "Notification sent.");
    if (!error) setForm(empty);
  }

  return (
    <section className="max-w-md space-y-3">
      <h2 className="text-lg font-semibold">Send a notification</h2>
      <input className={field} placeholder="Title" maxLength={80} value={form.title} onChange={set("title")} />
      <textarea className={field} placeholder="Message" maxLength={300} rows={3} value={form.body} onChange={set("body")} />
      <select className={field} value={form.link} onChange={set("link")}>
        <option value="">No link</option>
        <option value="/">Home</option>
        <option value="/predictions">Predictions</option>
        <option value="/premium">Premium</option>
      </select>
      <button type="button" onClick={send} disabled={sending || !form.title.trim()}
        className="rounded-lg bg-emerald-600 text-white px-4 py-2 font-semibold disabled:opacity-50">
        {sending ? "Sending…" : "Send notification"}
      </button>
      {status && <p className="text-sm">{status}</p>}
    </section>
  );
}