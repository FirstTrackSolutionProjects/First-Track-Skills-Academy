import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaCalendarCheck, FaClock, FaSpinner, FaTrashAlt } from "react-icons/fa";
import { addMentorUnavailability, getMentorUnavailability, removeMentorUnavailability } from "../../service/mentorService";
import { Panel } from "./MentorUI";

const localDate = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};
const displayDate = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString() : "—";

const MentorLeaveRequestsPanel = ({ mentorId }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ start_date: localDate(), end_date: localDate(), reason: "" });

  const load = useCallback(async () => {
    if (!mentorId) return;
    try { setLoading(true); setRequests(await getMentorUnavailability(mentorId)); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not load leave requests"); }
    finally { setLoading(false); }
  }, [mentorId]);
  useEffect(() => {
    if (!mentorId) return undefined;
    let active = true;
    getMentorUnavailability(mentorId)
      .then((data) => { if (active) setRequests(data || []); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || error.message || "Could not load leave requests"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mentorId]);

  const submit = async (event) => {
    event.preventDefault();
    if (form.end_date < form.start_date) return toast.error("End date must be on or after start date");
    try {
      setSaving(true);
      await addMentorUnavailability(mentorId, form);
      toast.success("Leave dates submitted. New class scheduling will avoid these dates.");
      setForm({ start_date: localDate(), end_date: localDate(), reason: "" });
      await load();
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Could not submit leave dates"); }
    finally { setSaving(false); }
  };

  const cancel = async (item) => {
    if (!window.confirm("Remove this leave request?")) return;
    try { await removeMentorUnavailability(mentorId, item.id); toast.success("Leave dates removed"); await load(); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not remove leave dates"); }
  };

  return <Panel icon={<FaCalendarCheck />} title="Mentor Leave Requests">
    <form onSubmit={submit} className="mb-6 grid gap-4 rounded-2xl border border-orange-100 bg-orange-50/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="text-sm font-bold text-slate-700">From<input required type="date" min={localDate()} value={form.start_date} onChange={(event) => setForm((current) => ({ ...current, start_date: event.target.value, end_date: current.end_date < event.target.value ? event.target.value : current.end_date }))} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal" /></label>
      <label className="text-sm font-bold text-slate-700">Through<input required type="date" min={form.start_date} value={form.end_date} onChange={(event) => setForm((current) => ({ ...current, end_date: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal" /></label>
      <label className="text-sm font-bold text-slate-700 lg:col-span-2">Reason<input maxLength={500} value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} placeholder="Optional note" className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal" /></label>
      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 sm:col-span-2 lg:col-span-4"><span>Leave dates immediately mark you unavailable for new class scheduling.</span><button type="submit" disabled={saving} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 font-extrabold text-slate-950 disabled:opacity-60">{saving && <FaSpinner className="animate-spin" />}Submit leave</button></div>
    </form>
    {loading ? <div className="flex justify-center py-10 text-orange-600"><FaSpinner className="animate-spin text-xl" /></div> : !requests.length ? <div className="rounded-xl bg-slate-50 p-8 text-center text-slate-500"><FaCalendarCheck className="mx-auto mb-2 text-2xl text-slate-400" />No leave requests yet.</div> : <div className="space-y-3">{requests.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"><div><h3 className="font-extrabold text-slate-900">{displayDate(item.start_date)} – {displayDate(item.end_date)}</h3><p className="mt-1 text-sm text-slate-600">{item.reason || "No reason added"}</p><p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400"><FaClock /> Submitted {item.created_at ? new Date(item.created_at).toLocaleString() : ""}</p></div><button type="button" onClick={() => cancel(item)} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-sm font-bold text-rose-700"><FaTrashAlt />Remove request</button></article>)}</div>}
  </Panel>;
};

export default MentorLeaveRequestsPanel;
