import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";
import { MessageCircle, ArrowUpRight } from "lucide-react";

const SOCIALS = [
  { name: "WhatsApp channel", handle: "Get our updates on WhatsApp", url: "https://whatsapp.com/channel/0029VbDw5GzKQuJHeg95OM3J" },
  { name: "X (Twitter)", handle: "@rubbishanalysis", url: "https://x.com/rubbishanalysis" },
  { name: "Instagram", handle: "@the_oddrex", url: "https://www.instagram.com/the_oddrex/" },
];

function Tweet({ url }) {
  const tweetRef = useRef(null);

  useEffect(() => {
    const box = tweetRef.current;
    const id = url.match(/status\/(\d+)/)?.[1];
    if (!id) return;
    let cancelled = false;
    const holder = document.createElement("div");
    holder.style.width = "100%";

    const render = async () => {
      if (cancelled || !window.twttr?.widgets) return;
      box.appendChild(holder);
      const tweet = await window.twttr.widgets.createTweet(id, holder, { theme: "dark", align: "center", dnt: true });
      // Hide the fallback link once the tweet has loaded
      if (tweet && !cancelled) box.firstElementChild.hidden = true;
    };

    let script = document.getElementById("x-widgets");
    if (!script) {
      script = document.createElement("script");
      script.id = "x-widgets";
      script.src = "https://platform.twitter.com/widgets.js";
      script.async = true;
      document.body.appendChild(script);
    }
    if (window.twttr?.widgets) render();
    else script.addEventListener("load", render);

    return () => {
      cancelled = true;
      script.removeEventListener("load", render);
      holder.remove();
      box.firstElementChild.hidden = false;
    };
  }, [url]);

  return (
    <div ref={tweetRef} className="min-w-0 flex flex-col items-center">
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-[#1FDB77] underline">
        View our post on X
      </a>
    </div>
  );
}

export default function FollowUs() {
  const [tweets, setTweets] = useState([]);

  useEffect(() => {
    supabase.from("rex_tweets").select("url")
      .order("created_at", { ascending: false }).limit(3)
      .then(({ data, error }) => {
        if (error) return console.error("Tweets:", error.message);
        setTweets(data.map((t) => t.url));
      });
  }, []);

  return (
    <section className="border-t border-[#1B211C] bg-[#0D120F]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 space-y-8">
        <div>
          <p className="font-display text-3xl text-white tracking-wide mb-2">FOLLOW US</p>
          <p className="text-sm text-[#93A69B] mb-6">Catch our latest posts and updates.</p>
          <div className="grid sm:grid-cols-3 gap-3">
            {SOCIALS.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-sm border border-[#1B211C] bg-[#0A0D0B] px-5 py-4 hover:border-[#1FDB77] transition-colors">
                <span className="flex items-center gap-3">
                  <MessageCircle size={18} className="text-[#1FDB77] shrink-0" />
                  <span>
                    <span className="block text-sm font-semibold text-white">{s.name}</span>
                    <span className="block text-xs text-[#7C8F85]">{s.handle}</span>
                  </span>
                </span>
                <ArrowUpRight size={18} className="text-[#7C8F85] group-hover:text-[#1FDB77]" />
              </a>
            ))}
          </div>
        </div>

        {/* Three newest tweets: side by side on wide screens, stacked on smaller ones */}
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          {tweets.map((url) => (
            <Tweet key={url} url={url} />
          ))}
        </div>
      </div>
    </section>
  );
}