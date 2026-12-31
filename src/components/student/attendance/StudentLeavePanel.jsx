import { useCallback, useEffect, useMemo, useState } from 'react';
import { FaCalendarAlt, FaCheckCircle, FaClock, FaPaperPlane, FaTimesCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { cancelLeaveRequest, createLeaveRequest, getMyLeaveRequests } from '../../../service/leaveService';

const types = [['SICK', 'Sick leave'], ['PERSONAL', 'Personal'], ['FAMILY', 'Family'], ['OTHER', 'Other']];
const badgeClass = { PENDING: 'bg-amber-100 text-amber-800', APPROVED: 'bg-emerald-100 text-emerald-800', REJECTED: 'bg-rose-100 text-rose-800', CANCELLED: 'bg-slate-100 text-slate-600' };
const niceDate = (date) => date ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };

export default function StudentLeavePanel({ courses = [] }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ leave_type: 'SICK', start_date: '', end_date: '', enrollment_id: '', reason: '' });
  const load = useCallback(async () => {
    try { setItems(await getMyLeaveRequests()); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not load leave requests'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  const counts = useMemo(() => ({ pending: items.filter((item) => item.status === 'PENDING').length, approved: items.filter((item) => item.status === 'APPROVED').length }), [items]);
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await createLeaveRequest({ ...form, enrollment_id: form.enrollment_id || null });
      toast.success('Leave request sent to the academy for review');
      setForm({ leave_type: 'SICK', start_date: '', end_date: '', enrollment_id: '', reason: '' });
      await load();
    } catch (error) { toast.error(error.response?.data?.message || 'Could not send leave request'); }
    finally { setSaving(false); }
  };
  const cancel = async (item) => {
    if (!window.confirm('Cancel this pending leave request?')) return;
    try { await cancelLeaveRequest(item.id); toast.success('Leave request cancelled'); await load(); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not cancel leave request'); }
  };

  return <section className="space-y-6">
    <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-orange-950 p-6 text-white shadow-lg sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-5"><div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-200"><FaCalendarAlt /> Student support</span><h2 className="mt-3 text-2xl font-black sm:text-3xl">Request time away from class</h2><p className="mt-2 text-sm leading-6 text-slate-300">Submit dates and a short reason. The academy team will review it, and approved leave marks existing absences as excused for the selected course.</p></div><div className="flex gap-3"><div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-xs text-slate-300">Pending</div><strong className="text-2xl">{counts.pending}</strong></div><div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-xs text-slate-300">Approved</div><strong className="text-2xl">{counts.approved}</strong></div></div></div>
    </div>
    <form onSubmit={submit} className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5"><h3 className="text-xl font-extrabold text-slate-900">New leave request</h3><p className="mt-1 text-sm text-slate-500">Requests can be submitted for today or a future date.</p></div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm font-bold text-slate-700">Leave type<select value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-medium">{types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="text-sm font-bold text-slate-700">Course (optional)<select value={form.enrollment_id} onChange={(e) => setForm({ ...form, enrollment_id: e.target.value })} className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 font-medium"><option value="">All my classes</option>{courses.filter((course) => course.enrollment_id).map((course) => <option key={course.enrollment_id} value={course.enrollment_id}>{course.title || course.course_title || course.course?.title || 'Enrolled course'}</option>)}</select></label>
        <label className="text-sm font-bold text-slate-700">First day<input required type="date" min={today()} value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value, end_date: form.end_date && form.end_date < e.target.value ? '' : form.end_date })} className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-3 font-medium" /></label>
        <label className="text-sm font-bold text-slate-700">Last day<input required type="date" min={form.start_date || today()} value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-3 font-medium" /></label>
        <label className="text-sm font-bold text-slate-700 md:col-span-2">Reason<textarea required maxLength={1000} rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Share enough detail for the team to review your request." className="mt-1.5 block w-full resize-y rounded-xl border border-slate-300 px-3 py-3 font-medium" /><span className="mt-1 block text-right text-xs font-normal text-slate-400">{form.reason.length}/1000</span></label>
      </div>
      <button disabled={saving} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-extrabold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"><FaPaperPlane />{saving ? 'Sending…' : 'Send for review'}</button>
    </form>
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="text-xl font-extrabold text-slate-900">Request history</h3><p className="text-sm text-slate-500">Track decisions and admin notes here.</p></div><button onClick={load} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700">Refresh</button></div>
      {loading ? <p className="py-8 text-center text-slate-500">Loading your requests…</p> : !items.length ? <div className="rounded-xl bg-slate-50 p-8 text-center text-slate-500"><FaCalendarAlt className="mx-auto mb-2 text-2xl text-slate-400" />No leave requests yet.</div> : <div className="space-y-3">{items.map((item) => <article key={item.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h4 className="font-extrabold text-slate-900">{types.find(([value]) => value === item.leave_type)?.[1] || item.leave_type}</h4><span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${badgeClass[item.status]}`}>{item.status}</span></div><p className="mt-1 text-sm text-slate-600">{niceDate(item.start_date)} – {niceDate(item.end_date)}</p><p className="mt-2 text-sm text-slate-600">{item.reason}</p>{item.review_note && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm"><b>Admin note:</b> {item.review_note}</p>}</div>{item.status === 'PENDING' && <button onClick={() => cancel(item)} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-bold text-rose-700">Cancel request</button>}</div><div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400"><FaClock /> Submitted {item.created_at ? new Date(item.created_at).toLocaleString() : ''}{item.status === 'APPROVED' && <FaCheckCircle className="ml-2 text-emerald-600" />}{item.status === 'REJECTED' && <FaTimesCircle className="ml-2 text-rose-600" />}</div></article>)}</div>}
    </div>
  </section>;
}

