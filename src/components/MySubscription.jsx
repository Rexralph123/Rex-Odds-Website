import { useSubscription, naira, date } from '../lib/subscriptions';

export default function MySubscription() {
  const { loading, user, sub, payments, isPremium, error } = useSubscription();
  if (loading || !user) return null;
  const status = isPremium ? `Premium is active until ${date(sub.expires_at)}`
    : sub?.status === 'suspended' ? 'Your subscription is suspended'
    : sub?.status === 'revoked' ? 'Your subscription was revoked'
    : sub ? `Premium expired on ${date(sub.expires_at)}` : 'You do not have Premium yet';
  const latest = payments[0];
  return (
    <section className="space-y-3 border border-[#1B211C] bg-[#0D120F] rounded-sm p-5">
      <h2 className="text-lg font-bold">{status}</h2>
      {sub && <p>Started {date(sub.started_at)}</p>}
      {latest?.status === 'pending' && <p role="status">Your latest payment is pending approval.</p>}
      {latest?.status === 'approved' && isPremium && <p role="status">Your payment was approved.</p>}
      {latest?.status === 'rejected' && <p role="status">Your latest payment was rejected. {latest.admin_note}</p>}
      {!isPremium && <a className="underline" href="/premium">Subscribe or renew</a>}
      {isPremium && <p><a className="underline" href="/members">Open the VIP room</a> or <a className="underline" href="/premium">renew early</a></p>}
      <ul>
        {payments.map((p) => <li key={p.id}>{date(p.created_at)}: {naira(p.amount)}, ref {p.reference}, {p.status}</li>)}
      </ul>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
