import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FaCopy, FaShareAlt, FaWallet, FaWhatsapp } from 'react-icons/fa';
import { getMyReferralSummary, requestReferralWithdrawal } from '../../service/userService';

const emptyForm = { amount: '', account_holder_name: '', bank_name: '', account_number: '', ifsc_code: '', upi_id: '' };
const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ReferralWalletPanel = () => {
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const refresh = useCallback(async () => {
    try { setSummary(await getMyReferralSummary()); }
    catch (error) { toast.error(error.response?.data?.message || error.message || 'Could not load referral details'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const copy = async (value, label) => {
    try { await navigator.clipboard.writeText(value); toast.success(`${label} copied`); }
    catch { toast.error('Clipboard access was blocked'); }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (Boolean(form.upi_id.trim()) === Boolean(form.bank_name.trim() && form.account_number.trim() && form.ifsc_code.trim())) {
      toast.error('Enter either a UPI ID or all bank details');
      return;
    }
    setSubmitting(true);
    try {
      await requestReferralWithdrawal({ ...form, amount: Number(form.amount) });
      toast.success('Withdrawal request submitted');
      setForm(emptyForm);
      await refresh();
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Withdrawal request failed'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <section className="rounded-2xl bg-white p-8 text-slate-600">Loading referral wallet…</section>;
  if (!summary) return <section className="rounded-2xl bg-white p-8 text-slate-600">Referral details are unavailable.</section>;
  const hasPending = summary.withdrawals?.some((item) => item.status === 'PENDING');
  const referralMessage = `Join First Track Skills Academy using my referral link: ${summary.referral_link} (Referral code: ${summary.referral_code})`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(referralMessage)}`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-3"><span className="rounded-xl bg-orange-100 p-3 text-orange-600"><FaShareAlt /></span><div><h2 className="text-xl font-bold text-slate-900">Refer a Friend</h2><p className="text-sm text-slate-500">Earn 10% of the course basic fee after your referral completes payment (GST excluded).</p></div></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase text-slate-500">Referral code</p><div className="mt-2 flex items-center justify-between gap-2"><strong className="break-all text-lg">{summary.referral_code}</strong><button aria-label="Copy referral code" onClick={() => copy(summary.referral_code, 'Referral code')} className="text-orange-600"><FaCopy /></button></div></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase text-slate-500">Available balance</p><strong className="mt-2 block text-2xl">{money(summary.wallet_balance)}</strong></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase text-slate-500">Referred students</p><strong className="mt-2 block text-2xl">{summary.referral_count}</strong></div>
        </div>
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row"><input readOnly value={summary.referral_link} className="min-w-0 flex-1 bg-transparent text-sm text-slate-600 outline-none"/><button onClick={() => copy(summary.referral_link, 'Referral link')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-white"><FaCopy /> Copy link</button><a href={whatsappShareUrl} target="_blank" rel="noopener noreferrer" aria-label="Share referral link on WhatsApp" className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700"><FaWhatsapp /> Share on WhatsApp</a></div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h3 className="flex items-center gap-2 text-lg font-bold"><FaWallet className="text-orange-500"/> Request a withdrawal</h3>
        <p className="mt-1 text-sm text-slate-500">Only one withdrawal can be pending at a time. If a request is rejected, its amount returns to your wallet.</p>
        <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <input required type="number" min="1" step="0.01" max={summary.wallet_balance} placeholder="Amount (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3"/>
          <input required minLength="2" placeholder="Account holder name" value={form.account_holder_name} onChange={(e) => setForm({ ...form, account_holder_name: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3"/>
          <input placeholder="UPI ID (use UPI or bank details)" value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3"/>
          <input placeholder="Bank name" value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3"/>
          <input placeholder="Account number" value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3"/>
          <input placeholder="IFSC code" value={form.ifsc_code} onChange={(e) => setForm({ ...form, ifsc_code: e.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 uppercase"/>
          <button disabled={submitting || hasPending || Number(form.amount) > Number(summary.wallet_balance) || Number(summary.wallet_balance) <= 0} className="rounded-xl bg-orange-500 px-5 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">{hasPending ? 'Withdrawal pending' : submitting ? 'Submitting…' : 'Submit withdrawal request'}</button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h3 className="text-lg font-bold">Referral rewards & withdrawal history</h3>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Activity</th><th className="p-3">Amount</th><th className="p-3">Date</th><th className="p-3">Status</th></tr></thead><tbody className="divide-y">
          {[...(summary.rewards || []).map((item) => ({ ...item, activity: item.referred_user ? `Referral: ${[item.referred_user.first_name, item.referred_user.last_name].filter(Boolean).join(' ')}` : 'Referral reward', amount: item.reward_amount, status: 'CREDITED' })), ...(summary.withdrawals || []).map((item) => ({ ...item, activity: 'Withdrawal request' }))].map((item) => <tr key={`${item.activity}-${item.id}`}><td className="p-3">{item.activity}</td><td className="p-3">{money(item.amount)}</td><td className="p-3">{item.created_at ? new Date(item.created_at).toLocaleDateString() : '—'}</td><td className="p-3 font-semibold">{item.status}{item.transaction_reference ? ` · ${item.transaction_reference}` : ''}</td></tr>)}
          {!summary.rewards?.length && !summary.withdrawals?.length && <tr><td className="p-4 text-slate-500" colSpan="4">No referral activity yet.</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  );
};

export default ReferralWalletPanel;
