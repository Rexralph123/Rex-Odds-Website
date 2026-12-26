# Install (do the database and code in one sitting; the old +30 days button stops working after the SQL)

## 1. Back up, then check in the Supabase SQL editor
    select email, role, premium_until from public.profiles where role = 'admin' or premium_until is not null;
Your admin account must show role = admin. Clear anything you don't recognise; premium_until values are carried over.

## 2. Run supabase/migrations/20261225_manual_subscriptions.sql
It runs as one transaction, so an error changes nothing. Send me the error if you get one.

## 3. Copy the files in src/ over your project
Premium.jsx, Account.jsx and AdminAuthContext.jsx REPLACE yours. If your live Premium page has the
waitlist form, put it inside the `closed={...}` part of the new one.

## 4. AdminDashboard.jsx
Add the import:

    import AdminSubscriptions from "./AdminSubscriptions";

Add to TABS:

    ["payments", "Payments"],

Add beside the other tabs:

    {tab === "payments" && <AdminSubscriptions />}

Replace extendPremium and revokePremium with:

    const extendPremium = async (s, days) => {
      setSubsError("");
      const { error } = await supabase.rpc("manage_subscription", { p_user: s.id, p_action: "extend", p_days: days });
      if (error) return setSubsError(error.message);
      loadSubs();
    };

    const revokePremium = async (s) => {
      if (!window.confirm(`Revoke premium for ${s.email || s.full_name}?`)) return;
      setSubsError("");
      const { error } = await supabase.rpc("manage_subscription", { p_user: s.id, p_action: "revoke" });
      if (error) return setSubsError(error.message);
      loadSubs();
    };

## 5. context/AuthContext.jsx: so approval shows without signing in again
Add below the effect that calls loadProfile:

    useEffect(() => {
      const userId = session?.user?.id;
      if (!userId) return;
      const reload = () => loadProfile(userId);
      const timer = setInterval(reload, 60000);
      window.addEventListener('focus', reload);
      return () => { clearInterval(timer); window.removeEventListener('focus', reload); };
    }, [session?.user?.id, loadProfile]);

## 6. Remove Paystack
Delete the two functions from Supabase (`supabase functions delete paystack-webhook`, then `verify-payment`),
the folders, and the Paystack script and key if present.

## 7. Open payments when ready
    update public.subscription_plans set bank_name='YOUR BANK', account_name='YOUR NAME',
      account_number='0000000000', active=true where id='premium';

## 8. Test with a normal user and an admin in separate browsers
Submit, approve, open /members, revoke, confirm it closes.

## Optional: supabase/lock_predictions.sql
Makes non-free predictions subscriber-only. Free users will no longer receive those rows, so check
your track record and Predictions page afterwards.
