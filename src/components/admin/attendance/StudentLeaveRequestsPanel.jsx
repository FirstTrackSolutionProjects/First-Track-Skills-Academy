import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getStudentLeaveRequests, reviewStudentLeaveRequest } from "../../../service/leaveService";
import { Panel } from "../shared/AdminDashboardWidgets";

export const StudentLeaveRequestsPanel = () => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const load = async () => {
    setLoading(true);
    try { setItems(await getStudentLeaveRequests(status)); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not load student leave requests'); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    let active = true;
    getStudentLeaveRequests(status)
      .then((data) => { if (active) setItems(data || []); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || 'Could not load student leave requests'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status]);
  const review = async (item, decision) => {
    const review_note = window.prompt(`${decision === 'APPROVED' ? 'Approval' : 'Rejection'} note (optional):`, item.review_note || '');
    if (review_note === null) return;
    setBusyId(item.id);
    try { await reviewStudentLeaveRequest(item.id, { status: decision, review_note }); toast.success(`Request ${decision.toLowerCase()}`); await load(); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not review request'); }
    finally { setBusyId(null); }
  };
  const studentName = (student) => [student?.first_name, student?.middle_name, student?.last_name].filter(Boolean).join(' ') || 'Student';
  return <Panel>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-2xl font-black">Student leave requests</h3><p className="mt-1 text-slate-500">Review date ranges, approve or reject requests, and keep the student informed by email. Approved leave excuses existing absences for those class dates.</p></div><div className="flex gap-2"><select value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value); }} className="rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 outline-none focus:border-orange-500 font-semibold"><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="CANCELLED">Cancelled</option><option value="ALL">All requests</option></select><button onClick={load} className="rounded-full bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-700">Refresh</button></div></div>
    {loading ? <div className="p-8 text-center text-slate-500">Loading requests…</div> : !items.length ? <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">No {status.toLowerCase()} leave requests.</div> : <div className="space-y-3">{items.map((item) => <article key={item.id} className="rounded-2xl border-l-8 border-orange-500 bg-white p-4 shadow-md sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h4 className="text-lg font-extrabold text-slate-900">{studentName(item.student)}</h4><span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">{item.leave_type}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : item.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : item.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span></div><p className="mt-1 text-sm text-slate-500">{item.student?.email || 'No email'} · {item.enrollment?.course?.title || 'All courses'}</p><p className="mt-3 font-bold text-slate-800">{item.start_date} – {item.end_date}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.reason}</p>{item.review_note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><b>Review note:</b> {item.review_note}{item.reviewer_name ? ` · ${item.reviewer_name}` : ''}</p>}<p className="mt-3 text-xs text-slate-400">Submitted {item.created_at ? new Date(item.created_at).toLocaleString() : ''}</p></div>{item.status === 'PENDING' && <div className="flex shrink-0 gap-2"><button disabled={busyId === item.id} onClick={() => review(item, 'APPROVED')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Approve</button><button disabled={busyId === item.id} onClick={() => review(item, 'REJECTED')} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-60">Reject</button></div>}</div></article>)}</div>}
  </Panel>;
};

