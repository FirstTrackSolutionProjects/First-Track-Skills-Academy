import { useState } from "react";
import { toast } from "react-toastify";
import { FaCalendarPlus, FaVideo } from "react-icons/fa";
import { scheduleLiveSession } from "../../service/attendanceService";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const ScheduleLiveSessionPanel = ({ batches = [] }) => {
  const [form, setForm] = useState({ batch_id: "", session_date: today(), topic: "", start: "", end: "", meet_url: "" });
  const [saving, setSaving] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    if (!form.start || !form.end) { toast.error("Add the session start and end time"); return; }
    const startsAt = new Date(`${form.session_date}T${form.start}`);
    const endsAt = new Date(`${form.session_date}T${form.end}`);
    if (endsAt <= startsAt) { toast.error("Session end time must be after the start time"); return; }
    setSaving(true);
    try {
      await scheduleLiveSession({ batch_id: Number(form.batch_id), session_date: form.session_date, session_topic: form.topic.trim(), starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(), meet_url: form.meet_url.trim() });
      toast.success("Google Meet session scheduled for the batch");
      setForm((current) => ({ ...current, topic: "", meet_url: "" }));
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Could not schedule session"); }
    finally { setSaving(false); }
  };
  return <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm"><div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-blue-50 p-3 text-blue-600"><FaVideo /></span><div><h2 className="text-xl font-bold text-slate-900">Schedule a live class</h2><p className="text-sm text-slate-500">Share a Google Meet link with the enrolled batch and require selfie check-in and check-out.</p></div></div><form onSubmit={submit} className="grid gap-4 md:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Batch<select required value={form.batch_id} onChange={(e) => update("batch_id", e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">Choose a batch</option>{batches.filter((batch) => batch.status !== "CANCELLED" && !batch.is_deleted).map((batch) => <option key={batch.id} value={batch.id}>{batch.batch_name} · {batch.course?.title || batch.course_title || "Course"}</option>)}</select></label><label className="text-sm font-semibold text-slate-700">Class topic<input required minLength="3" maxLength="255" value={form.topic} onChange={(e) => update("topic", e.target.value)} placeholder="e.g. React state and hooks" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="text-sm font-semibold text-slate-700">Date<input required type="date" value={form.session_date} onChange={(e) => update("session_date", e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"/></label><div className="grid grid-cols-2 gap-3"><label className="text-sm font-semibold text-slate-700">Start<input required type="time" value={form.start} onChange={(e) => update("start", e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="text-sm font-semibold text-slate-700">End<input required type="time" value={form.end} onChange={(e) => update("end", e.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"/></label></div><label className="text-sm font-semibold text-slate-700 md:col-span-2">Google Meet link<input required type="url" value={form.meet_url} onChange={(e) => update("meet_url", e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"/></label><button disabled={saving || !batches.length} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-bold text-white disabled:opacity-50 md:col-span-2"><FaCalendarPlus />{saving ? "Scheduling…" : "Schedule live class"}</button></form></section>;
};

export default ScheduleLiveSessionPanel;
