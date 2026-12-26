import { createContext, useContext, useState, useEffect } from "react";
import { supabase } from "../lib/AdminsupabaseClient";

const AuthContext = createContext(null);

// The role comes from the protected profiles table, never from user_metadata (users can edit that)
async function toAdminUser(session) {
  if (!session?.user) return null;
  const { data } = await supabase.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
  return { id: session.user.id, email: session.user.email, role: data?.role || "user" };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(await toAdminUser(session));
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(async () => setUser(await toAdminUser(session)), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message || "Invalid email or password.");
    const next = await toAdminUser(data.session);
    if (next?.role !== "admin") {
      await supabase.auth.signOut();
      throw new Error("This account does not have admin access.");
    }
    setUser(next);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
