import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";

export default function AdminTweets() {
  const [link, setLink] = useState("");
  const [tweets, setTweets] = useState([]);
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("rex_tweets").select("*")
      .order("created_at", { ascending: false });
    if (error) return setStatus(error.message);
    setTweets(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e) {
    e.preventDefault();
    const m = link.trim().match(/^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w+)\/status\/(\d+)/i);
    if (!m) return setStatus("Paste a full tweet link, like https://x.com/name/status/123");
    const { error } = await supabase.from("rex_tweets")
      .insert({ url: `https://x.com/${m[1]}/status/${m[2]}` });
    if (error) return setStatus(error.code === "23505" ? "That tweet is already added." : error.message);
    setLink("");
    setStatus("Added. It now shows on Home.");
    load();
  }

  async function remove(id) {
    if (!window.confirm("Remove this tweet from Home?")) return;
    const { error } = await supabase.from("rex_tweets").delete().eq("id", id);
    setStatus(error ? error.message : "Removed.");
    load();
  }

  return (
    <div className="max-w-xl space-y-4 text-white">
      <form onSubmit={add} className="flex gap-2">
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste tweet link"
          className="flex-1 min-w-0 bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-sm" />
        <button className="bg-[#1FDB77] text-[#08130D] font-semibold text-sm px-4 rounded-sm">Add tweet</button>
      </form>
      {status && <p className="text-sm text-[#93A69B]">{status}</p>}
      {tweets.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-3 border border-[#1B211C] rounded-sm px-4 py-3">
          <a href={t.url} target="_blank" rel="noopener noreferrer" className="text-sm break-all underline">{t.url}</a>
          <button onClick={() => remove(t.id)} className="text-sm text-[#E5787C]">Remove</button>
        </div>
      ))}
    </div>
  );
}