import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { supabase } from "../lib/AdminsupabaseClient";
import { useAuth } from "../context/AuthContext";

export default function MemberAlert() {
  const { user, isActive } = useAuth();
  const [note, setNote] = useState(null);
  const [permission, setPermission] = useState(window.Notification?.permission);
  const alerted = useRef(null);

  useEffect(() => {
    if (!user?.id || !isActive) return setNote(null);
    let live = true;

    async function check() {
      const [latest, state] = await Promise.all([
        supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("user_notification_state").select("last_seen").eq("user_id", user.id).maybeSingle(),
      ]);
      if (!live || latest.error || state.error) return;

      const n = latest.data;
      const unread = n && new Date(n.created_at) > new Date(state.data?.last_seen ?? 0);
      setNote(unread ? n : null);

      if (unread && alerted.current !== n.id && window.Notification?.permission === "granted") {
        alerted.current = n.id;
        try {
          new Notification(n.title, { body: n.message });
        } catch (err) {
          console.warn(err);
        }
      }
    }

    check();
    const timer = setInterval(check, 20000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [user?.id, isActive]);

  if (!note) return null;

  const dismiss = async () => {
    setNote(null);
    const { error } = await supabase
      .from("user_notification_state")
      .upsert({ user_id: user.id, last_seen: note.created_at });
    if (error) console.error("Mark read:", error.message);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-xs z-40 rounded-lg border border-[#E8C15A]/50 bg-[#1D1A0D] p-4 text-sm shadow-xl">
      <p className="flex items-center gap-2 font-semibold text-[#E8C15A]">
        <Bell size={16} /> {note.title}
      </p>
      <p className="text-[#C9C3AE] mt-1">{note.message}</p>
      <div className="flex items-center gap-4 mt-3">
        <Link to="/members" onClick={dismiss} className="font-semibold text-white underline">View</Link>
        <button onClick={dismiss} className="text-[#93A69B]">Dismiss</button>
        {permission === "default" && (
          <button className="text-[#E8C15A]" onClick={async () => setPermission(await Notification.requestPermission())}>
            Turn on alerts
          </button>
        )}
      </div>
    </div>
  );
}