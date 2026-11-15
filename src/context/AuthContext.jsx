import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/AdminsupabaseClient';

const AuthContext = createContext(null);

// Always return a real Error-like object so the UI can read .message
function toError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return null;
  if (typeof err === 'object' && err.message) return err;
  return { message: String(err) || fallback };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  // 1. Restore session + listen for changes
  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data?.session ?? null);
      })
      .catch((err) => {
        console.error('getSession failed:', err?.message || err);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession ?? null);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // 2. Load the profile whenever the signed-in user changes
  const loadProfile = useCallback(async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, email, role, premium_until')
        .eq('id', userId)
        .maybeSingle();
      if (error) console.error('Profile load error:', error.message);
      setProfile(data ?? null);
    } catch (err) {
      console.error('Profile load exception:', err?.message || err);
      setProfile(null);
    } finally {
      setProfileLoaded(true);
    }
  }, []);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) {
      setProfile(null);
      setProfileLoaded(false);
      return;
    }
    setProfileLoaded(false);
    loadProfile(userId);
  }, [session?.user?.id, loadProfile]);

  // 3. Actions
  // NOTE: signature is signUp(name, email, password)
  const signUp = async (name, email, password) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: (email || '').trim(),
        password,
        options: { data: { full_name: (name || '').trim() } },
      });

      if (error) {
        console.error('signUp error:', error.message, error.status, error.code);
        return { data: null, error, needsConfirmation: false };
      }

      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          data: null,
          error: { message: 'User already registered' },
          needsConfirmation: false,
        };
      }

      const needsConfirmation = !data?.session;
      return { data, error: null, needsConfirmation };
    } catch (err) {
      console.error('signUp exception:', err);
      return { data: null, error: toError(err), needsConfirmation: false };
    } finally {
      setBusy(false);
    }
  };

  const signIn = async (email, password) => {
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: (email || '').trim(),
        password,
      });

      if (error) {
        console.error('signIn error:', error.message, error.status, error.code);
        return { data: null, error };
      }
      return { data, error: null };
    } catch (err) {
      console.error('signIn exception:', err);
      return { data: null, error: toError(err) };
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/` },
      });
      if (error) console.error('Google sign-in error:', error.message);
      return { data, error: error ?? null };
    } catch (err) {
      console.error('Google sign-in exception:', err);
      return { data: null, error: toError(err) };
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('signOut error:', err?.message || err);
    }
    setSession(null);
    setProfile(null);
    setProfileLoaded(false);
  };

  // Compatibility aliases for the old demo AuthPage
  const login = (a, b) =>
    a && typeof a === 'object' ? signIn(a.email, a.password) : signIn(a, b);

  const register = (a, b, c) => {
    if (a && typeof a === 'object') {
      return signUp(a.name || a.fullName || a.full_name || '', a.email, a.password);
    }
    if (c === undefined) return signUp('', a, b);
    return signUp(a, b, c);
  };

  const refreshProfile = () => (session?.user?.id ? loadProfile(session.user.id) : null);

  // 4. Shape the user object the Navbar expects
  const authUser = session?.user ?? null;
  const user = authUser
    ? {
        id: authUser.id,
        email: authUser.email,
        name:
          profile?.full_name ||
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0],
        role: profile?.role ?? 'user',
        premiumUntil: profile?.premium_until ?? null,
      }
    : null;

  const isActive = !!(
    profile?.premium_until && new Date(profile.premium_until) > new Date()
  );

  const value = {
    user,
    isActive,
    loading: !ready,
    profileLoaded, // <-- this was missing; RequireSubscriber needs it
    busy,
    signUp,
    signIn,
    signInWithGoogle,
    logout,
    refreshProfile,
    login,
    register,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}