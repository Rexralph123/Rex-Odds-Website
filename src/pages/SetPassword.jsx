import { useState } from "react";
import { supabase } from "../lib/AdminsupabaseClient";
import { useAuth } from "../context/AuthContext";

export default function SetPassword() {
  const { user, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  if (loading) return null;
  if (!user) return <p className="text-center text-[#93A69B] py-20">Sign in with Google first.</p>;

  const handleSave = async () => {
    setMessage("");
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    setMessage(error ? error.message : "Password saved. You can now log in with your email and this password.");
    if (!error) setPassword("");
  };

  return (
    <div className="max-w-sm mx-auto px-5 py-20">
      <h1 className="font-display text-2xl text-white mb-2">SET A PASSWORD</h1>
      <p className="text-sm text-[#93A69B] mb-6">{user.email}</p>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="New password (8+ characters)"
        autoComplete="new-password"
        className="w-full bg-transparent border border-[#1B211C] rounded-sm px-3 py-3 text-white mb-4"
      />
      <button
        onClick={handleSave}
        disabled={saving || password.length < 8}
        className="w-full bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm py-3.5 rounded-sm disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save password"}
      </button>
      {message && <p className="text-sm text-[#D6E0DA] mt-4">{message}</p>}
    </div>
  );
}