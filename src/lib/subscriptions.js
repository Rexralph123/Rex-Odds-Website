import { useCallback, useEffect, useState } from 'react';
import { supabase } from './AdminsupabaseClient';

export const naira = (n) => `₦${Number(n).toLocaleString('en-NG')}`;
export const date = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '-');

export function useSubscription() {
  const [state, setState] = useState({ loading: true, user: null, plan: null, sub: null, payments: [], isPremium: false, error: '' });

  const refresh = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user ?? null;
    const plan = await supabase.from('subscription_plans').select('*').eq('id', 'premium').single();
    if (!user) return setState({ loading: false, user, plan: plan.data, sub: null, payments: [], isPremium: false, error: plan.error?.message ?? '' });
    const [sub, payments, premium] = await Promise.all([
      supabase.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('payment_submissions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.rpc('has_premium'),
    ]);
    const error = [plan, sub, payments, premium].find((r) => r.error)?.error.message ?? '';
    setState({ loading: false, user, plan: plan.data, sub: sub.data, payments: payments.data ?? [], isPremium: premium.data === true, error });
  }, []);

  useEffect(() => {
    refresh();
    const { data } = supabase.auth.onAuthStateChange(() => setTimeout(refresh, 0));
    const timer = setInterval(refresh, 60000); // picks up approval and expiry
    return () => { data.subscription.unsubscribe(); clearInterval(timer); };
  }, [refresh]);

  return { ...state, refresh };
}