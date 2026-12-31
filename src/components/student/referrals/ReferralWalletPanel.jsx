import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FaCopy, FaWallet, FaWhatsapp, FaSpinner, FaMobileAlt, FaUniversity } from 'react-icons/fa';
import { getMyReferralSummary, requestReferralWithdrawal } from '../../../service/userService';

const emptyForm = { amount: '', account_holder_name: '', bank_name: '', account_number: '', ifsc_code: '', upi_id: '' };
const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const statusClass = {
  CREDITED: 'bg-emerald-100 text-emerald-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  PENDING: 'bg-amber-100 text-amber-800',
  REJECTED: 'bg-rose-100 text-rose-800',
};
const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-100';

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
  if (!summary) return <section className="rounded-3xl border border-slate-200 bg-white p-8 text-slate-600">Referral details are unavailable.</section>;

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
      <section className="relative overflow-hidden rounded-3xl bg-[#0d1428] p-6 text-white sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-20 h-72 w-96 rounded-full border-2 border-orange-500/40 p-5">
          <div className="h-full w-full rounded-full border-2 border-orange-500/20" />
        </div>
        <div className="relative">
          <h2 className="text-2xl font-black sm:text-3xl">Refer a friend, earn 10%</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-400">You earn 10% of the course basic fee after your referral completes payment (GST excluded).</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-500">Your referral code</h2>
            <p className="mt-1 text-4xl font-black tabular-nums text-slate-900"><span className="break-all font-mono text-2xl">{summary.referral_code}</span> <button type="button" aria-label="Copy referral code" onClick={() => copy(summary.referral_code, 'Referral code')} className="cursor-pointer text-lg text-orange-500 hover:text-orange-600"><FaCopy /></button></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(referralMessage)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-green-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-green-400"><FaWhatsapp size={16} /> Share on WhatsApp</a>
            <button type="button" onClick={() => copy(summary.referral_link, 'Referral link')} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"><FaCopy /> Copy link</button>
          </div>
        </div>
        <p className="break-all px-5 pb-4 text-xs text-slate-500">{summary.referral_link}</p>
        <dl className="grid gap-px border-t border-slate-200 bg-slate-200 sm:grid-cols-3">
          {[['Available balance', money(balance), 'bg-orange-500'], ['Registered referrals', summary.referral_count, 'bg-blue-500'], ['Paid referrals', summary.rewarded_referral_count || 0, 'bg-emerald-500']].map(([label, value, dot]) => (
            <div key={label} className="bg-white px-5 py-4">
              <dt className="flex items-center gap-2 text-sm font-semibold text-slate-500"><span className={`h-2 w-2 rounded-full ${dot}`} />{label}</dt>
              <dd className="mt-1 text-2xl font-black tabular-nums text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Referral progress */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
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
          <p className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">No students have registered with your referral code yet. Share your link to get started.</p>
        )}
      </section>

      {/* Withdrawal */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-lg text-orange-600"><FaWallet /></span>
          <div>
            <h3 className="text-lg font-black text-slate-900">Request a withdrawal</h3>
            <p className="text-sm text-slate-500">Only one request can be pending at a time. A rejected amount returns to your wallet.</p>
          </div>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-5">
          <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200 p-1">
            {[['UPI', 'UPI ID', FaMobileAlt], ['BANK', 'Bank account', FaUniversity]].map(([value, label, Icon]) => (
              <button key={value} type="button" aria-pressed={method === value} onClick={() => setMethod(value)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${method === value ? 'bg-[#0d1428] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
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
          <button disabled={submitting || hasPending || Number(form.amount) > balance || balance <= 0} className="w-full rounded-full bg-orange-500 px-8 py-3 sm:w-auto font-black text-slate-900 hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">
            {hasPending ? 'Withdrawal pending' : submitting ? 'Submitting…' : balance <= 0 ? 'No balance to withdraw yet' : 'Submit withdrawal request'}
          </button>
        </form>
      </section>

      {/* History */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-black text-slate-900">Rewards and withdrawal history</h3>
        {!activity.length ? (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-600">No referral activity yet. Share your code to get started.</p>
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
