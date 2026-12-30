import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getReferralWithdrawals, reviewReferralWithdrawal } from '../../service/adminService';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ReferralWithdrawalsAdminPanel = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [references, setReferences] = useState({});
  const [notes, setNotes] = useState({});
  const refresh = useCallback(async () => {
    try { setRows(await getReferralWithdrawals() || []); }
    catch (error) { toast.error(error.response?.data?.message || error.message || 'Could not load requests'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    getReferralWithdrawals()
      .then((data) => { if (active) setRows(data || []); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || error.message || 'Could not load requests'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const update = async (id, status) => {
    const transaction_reference = references[id]?.trim();
    if (status === 'PROCESSED' && !transaction_reference) return toast.error('Enter the UTR or transaction ID before marking processed');
    setBusyId(id);
    try {
      await reviewReferralWithdrawal(id, { status, transaction_reference, admin_note: notes[id]?.trim() || undefined });
      toast.success(`Request marked ${status.toLowerCase()}`);
      await refresh();
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Could not update request'); }
    finally { setBusyId(null); }
  };

  if (loading) return <div className="rounded-xl bg-white p-6 text-slate-600">Loading withdrawal requests…</div>;
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="mb-5"><h2 className="text-xl font-bold">Referral withdrawal requests</h2><p className="mt-1 text-sm text-slate-500">Review student payout details. Enter the UTR/transaction ID for completed payouts.</p></div>
    <div className="space-y-4">{rows.map((row) => { const student = row.student || {}; const name = [student.first_name, student.last_name].filter(Boolean).join(' ') || student.email || `Student #${row.student_id}`; return <article key={row.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{name}</h3><p className="text-sm text-slate-500">{student.email} · Referral code {student.referral_code || '—'}</p></div><div className="text-right"><p className="text-xl font-bold">{money(row.amount)}</p><p className="text-xs font-bold uppercase text-orange-600">{row.status}</p></div></div><div className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2"><p><b>Payee:</b> {row.account_holder_name}</p><p><b>UPI:</b> {row.upi_id || '—'}</p><p><b>Bank:</b> {row.bank_name || '—'}</p><p><b>Account:</b> {row.account_number || '—'}</p><p><b>IFSC:</b> {row.ifsc_code || '—'}</p><p><b>Requested:</b> {new Date(row.created_at).toLocaleString()}</p></div>{row.status === 'PENDING' && <div className="mt-4 grid gap-3 md:grid-cols-2"><input placeholder="UTR / transaction ID (required to process)" value={references[row.id] || ''} onChange={(e) => setReferences({ ...references, [row.id]: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm"/><input placeholder="Admin note (optional)" value={notes[row.id] || ''} onChange={(e) => setNotes({ ...notes, [row.id]: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm"/><div className="flex gap-2 md:col-span-2"><button disabled={busyId === row.id} onClick={() => update(row.id, 'PROCESSED')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Mark processed</button><button disabled={busyId === row.id} onClick={() => update(row.id, 'REJECTED')} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Reject & return balance</button></div></div>}{row.status !== 'PENDING' && <p className="mt-3 text-sm text-slate-600">{row.transaction_reference ? `Transaction ID: ${row.transaction_reference}` : ''}{row.admin_note ? ` · Note: ${row.admin_note}` : ''}</p>}</article>; })}{!rows.length && <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">No referral withdrawal requests yet.</p>}</div>
  </section>;
};

export default ReferralWithdrawalsAdminPanel;
