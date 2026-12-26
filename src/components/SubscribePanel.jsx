import { useState } from 'react';
import { supabase } from '../lib/AdminsupabaseClient';
import { useSubscription, naira, date } from '../lib/subscriptions';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
const field = 'mt-1 w-full bg-[#121713] border border-[#2E3A34] rounded-sm px-3 py-2 text-white';
const button = 'w-full bg-[#1FDB77] text-[#08130D] font-semibold uppercase text-sm rounded-sm py-3 disabled:opacity-60';
const newCode = () => `RX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

export default function SubscribePanel({ closed = null }) {
  const { loading, user, plan, sub, payments, refresh } = useSubscription();
  const [step, setStep] = useState('start');
  const [code, setCode] = useState('');
  const [form, setForm] = useState({ amount: '', paidOn: '' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (loading) return null;
  if (!plan?.active) return closed;
  if (!user) return <a href="/login" className={`${button} block text-center`}>Sign in to subscribe</a>;

  const latest = payments[0];
  if (latest?.status === 'pending') {
    return <p role="status" className="text-center text-sm text-amber-300">Your payment ({latest.payment_code}) is awaiting verification.</p>;
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (file && !TYPES[file.type]) return setMessage('Choose a JPG, PNG, WEBP or PDF receipt.');
    if (file && file.size > 5 * 1024 * 1024) return setMessage('The receipt must be 5 MB or smaller.');
    setBusy(true);
    setMessage('');
    let path = null;
    let error = null;
    if (file) {
      path = `${user.id}/${crypto.randomUUID()}.${TYPES[file.type]}`;
      ({ error } = await supabase.storage.from('receipts').upload(path, file, { contentType: file.type }));
    }
    if (!error) {
      ({ error } = await supabase.rpc('submit_payment', {
        p_code: code,
        p_amount: Number(form.amount),
        p_reference: code,
        p_date: form.paidOn,
        p_receipt_path: path,
      }));
    }
    setBusy(false);
    if (error) return setMessage(error.message);
    setStep('start');
    refresh();
  }

  return (
    <div className="space-y-4 text-sm text-[#D6E0DA]">
      {latest?.status === 'rejected' && (
        <p className="text-red-400">Payment rejected. {latest.rejection_reason}</p>
      )}
      {sub?.expires_at && new Date(sub.expires_at) <= new Date() && (
        <p className="text-amber-300">Your subscription expired on {date(sub.expires_at)}.</p>
      )}

      {step === 'start' && (
        <button className={button} onClick={() => { setCode(newCode()); setStep('bank'); }}>
          {sub ? 'Renew Premium' : 'Subscribe Now'}
        </button>
      )}

      {step !== 'start' && (
        <dl className="border border-[#2E3A34] rounded-sm p-3 space-y-1">
          <div>Amount: <strong>{naira(plan.price)}</strong></div>
          <div>Bank: <strong>{plan.bank_name}</strong></div>
          <div>Account name: <strong>{plan.account_name}</strong></div>
          <div>Account number: <strong className="select-all">{plan.account_number}</strong></div>
          <div>Use as narration: <strong className="select-all">{code}</strong></div>
        </dl>
      )}

      {step === 'bank' && <button className={button} onClick={() => setStep('form')}>I have made payment</button>}

      {step === 'form' && (
        <form onSubmit={submit} className="space-y-3">
          <label className="block">Amount paid (₦)<input className={field} type="number" required value={form.amount} onChange={set('amount')} /></label>
          <label className="block">Payment date<input className={field} type="date" required value={form.paidOn} onChange={set('paidOn')} /></label>
          <label className="block">Receipt (optional, max 5 MB)<input className={field} type="file" accept={Object.keys(TYPES).join()} onChange={(e) => setFile(e.target.files[0] ?? null)} /></label>
          <button disabled={busy} className={button}>{busy ? 'Submitting…' : 'Submit payment'}</button>
        </form>
      )}

      {message && <p role="status" className="text-red-400">{message}</p>}
    </div>
  );
}