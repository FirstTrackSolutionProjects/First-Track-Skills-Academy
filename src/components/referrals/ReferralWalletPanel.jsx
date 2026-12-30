import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FaCopy, FaWallet, FaWhatsapp, FaSpinner, FaMobileAlt, FaUniversity } from 'react-icons/fa';
import { getMyReferralSummary, requestReferralWithdrawal } from '../../service/userService';

const emptyForm = { amount: '', account_holder_name: '', bank_name: '', account_number: '', ifsc_code: '', upi_id: '' };
const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const statusClass = {
  CREDITED: 'bg-emerald-100 text-emerald-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  PENDING: 'bg-amber-100 text-amber-800',
  REJECTED: 'bg-rose-100 text-rose-800',
};
const inputClass = 'mt-2 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100';

const ReferralWalletPanel = () => {
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const refresh = useCallback(async () => {
    try { setSummary(await getMyReferralSummary()); }
    catch (error) { toast.error(error.response?.data?.message || error.message || 'Could not load referral details'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let active = true;
    getMyReferralSummary()
      .then((data) => { if (active) setSummary(data); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || error.message || 'Could not load referral details'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const copy = async (value, label) => {
    try { await navigator.clipboard.writeText(value); toast.success(`${label} copied`); }
    catch { toast.error('Clipboard access was blocked'); }
  };

  const submit = async (event) => {
    event.preventDefault();
    // Sirf chune hue tareeke ki details bhejte hain
    const payload = method === 'UPI'
      ? { ...form, bank_name: '', account_number: '', ifsc_code: '' }
      : { ...form, upi_id: '' };
    const complete = method === 'UPI'
      ? payload.upi_id.trim()
      : payload.bank_name.trim() && payload.account_number.trim() && payload.ifsc_code.trim();
    if (!complete) {
      toast.error(method === 'UPI' ? 'Enter your UPI ID' : 'Enter all bank details');
      return;
    }
    setSubmitting(true);
    try {
      await requestReferralWithdrawal({ ...payload, amount: Number(form.amount) });
      toast.success('Withdrawal request submitted');
      setForm(emptyForm);
      await refresh();
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Withdrawal request failed'); }
    finally { setSubmitting(false); }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-3 font-semibold text-slate-700">
        <FaSpinner className="animate-spin text-orange-500" /> Loading referral wallet…
      </div>
    );
  }
  if (!summary) return <section className="rounded-3xl bg-white p-8 text-slate-600 shadow-lg">Referral details are unavailable.</section>;

  const hasPending = summary.withdrawals?.some((item) => item.status === 'PENDING');
  const balance = Number(summary.wallet_balance);
  const referralMessage = `Join First Track Skills Academy using my referral link: ${summary.referral_link} (Referral code: ${summary.referral_code})`;
  const activity = [
    ...(summary.rewards || []).map((item) => ({
      ...item,
      key: `reward-${item.id}`,
      activity: item.referred_user ? `Referral: ${[item.referred_user.first_name, item.referred_user.last_name].filter(Boolean).join(' ')}` : 'Referral reward',
      amount: item.reward_amount,
      status: 'CREDITED',
    })),
    ...(summary.withdrawals || []).map((item) => ({ ...item, key: `withdrawal-${item.id}`, activity: 'Withdrawal request' })),
  ];
  const field = (key, label, props = {}) => (
    <label className="block text-sm font-bold text-slate-700">
      {label}
      <input required className={inputClass} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </label>
  );

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-xl sm:p-10">
        <div aria-hidden="true" className="absolute -right-20 -top-24 h-72 w-72 rounded-full border-[26px] border-orange-500/70" />
        <div className="relative">
          <h2 className="text-3xl font-black sm:text-4xl">Refer a friend, earn 10%</h2>
          <p className="mt-2 max-w-xl text-slate-300">You earn 10% of the course basic fee after your referral completes payment (GST excluded).</p>
          <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-2xl border-2 border-dashed border-orange-500 px-5 py-3">
            <span className="text-xs font-bold text-slate-300">Your code</span>
            <strong className="break-all font-mono text-xl">{summary.referral_code}</strong>
            <button type="button" aria-label="Copy referral code" onClick={() => copy(summary.referral_code, 'Referral code')} className="text-orange-400 hover:text-orange-300"><FaCopy /></button>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(referralMessage)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-green-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-green-400"><FaWhatsapp size={18} /> Share on WhatsApp</a>
            <button type="button" onClick={() => copy(summary.referral_link, 'Referral link')} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-orange-400"><FaCopy /> Copy link</button>
          </div>
          <p className="mt-4 break-all text-xs text-slate-400">{summary.referral_link}</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[['Available balance', money(balance)], ['Registered referrals', summary.referral_count], ['Paid referrals', summary.rewarded_referral_count || 0]].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white/10 p-5">
                <p className="text-sm font-bold text-slate-300">{label}</p>
                <p className="mt-1 text-3xl font-black">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Referral progress */}
      <section className="rounded-3xl bg-white p-5 shadow-lg sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-slate-900">Your referral progress</h3>
            <p className="mt-1 text-sm text-slate-500">A reward is credited after each referred student completes their first successful course payment.</p>
          </div>
          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">10% of course fee before GST</span>
        </div>
        {summary.referrals?.length ? (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-100">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Reward</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.referrals.map((referral) => (
                  <tr key={referral.id}>
                    <td className="px-4 py-3 font-semibold text-slate-800">{referral.name || 'Student'}</td>
                    <td className="px-4 py-3 text-slate-500">{referral.registered_at ? new Date(referral.registered_at).toLocaleDateString('en-IN') : '—'}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${referral.status === 'REWARDED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{referral.status === 'REWARDED' ? 'Payment complete' : 'Registered'}</span></td>
                    <td className="px-4 py-3 text-right font-bold text-slate-800">{referral.reward_amount ? money(referral.reward_amount) : 'Pending'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-5 rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50 p-6 text-center text-sm text-slate-600">No students have registered with your referral code yet. Share your link to get started.</p>
        )}
      </section>

      {/* Withdrawal */}
      <section className="rounded-3xl bg-white p-5 shadow-lg sm:p-8">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-lg text-slate-900"><FaWallet /></span>
          <div>
            <h3 className="text-lg font-black text-slate-900">Request a withdrawal</h3>
            <p className="text-sm text-slate-500">Only one request can be pending at a time. A rejected amount returns to your wallet.</p>
          </div>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-5">
          <div className="flex flex-wrap gap-3">
            {[['UPI', 'UPI ID', FaMobileAlt], ['BANK', 'Bank account', FaUniversity]].map(([value, label, Icon]) => (
              <button key={value} type="button" aria-pressed={method === value} onClick={() => setMethod(value)} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold ${method === value ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-orange-50'}`}>
                <Icon /> {label}
              </button>
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {field('amount', 'Amount (₹)', { type: 'number', min: '1', step: '0.01', max: summary.wallet_balance })}
            {field('account_holder_name', 'Account holder name', { minLength: 2 })}
            {method === 'UPI' ? field('upi_id', 'UPI ID', { placeholder: 'name@bank' }) : (
              <>
                {field('bank_name', 'Bank name')}
                {field('account_number', 'Account number', { inputMode: 'numeric' })}
                {field('ifsc_code', 'IFSC code', { className: `${inputClass} uppercase` })}
              </>
            )}
          </div>
          <button disabled={submitting || hasPending || Number(form.amount) > balance || balance <= 0} className="w-full rounded-full bg-orange-500 py-4 font-black text-slate-900 hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">
            {hasPending ? 'Withdrawal pending' : submitting ? 'Submitting…' : balance <= 0 ? 'No balance to withdraw yet' : 'Submit withdrawal request'}
          </button>
        </form>
      </section>

      {/* History */}
      <section className="rounded-3xl bg-white p-5 shadow-lg sm:p-8">
        <h3 className="text-lg font-black text-slate-900">Rewards and withdrawal history</h3>
        {!activity.length ? (
          <p className="mt-4 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50 p-8 text-center text-sm text-slate-600">No referral activity yet. Share your code to get started.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {activity.map((item) => (
              <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-bold text-slate-900">{item.activity}</p>
                  <p className="text-xs text-slate-500">
                    {item.created_at ? new Date(item.created_at).toLocaleDateString('en-IN') : '—'}
                    {item.transaction_reference ? ` · ${item.transaction_reference}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass[item.status] || 'bg-slate-100 text-slate-700'}`}>{item.status}</span>
                  <strong className="text-lg text-slate-900">{money(item.amount)}</strong>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default ReferralWalletPanel;
