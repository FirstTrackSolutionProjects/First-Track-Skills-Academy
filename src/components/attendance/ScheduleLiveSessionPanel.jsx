import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaCalendarPlus, FaVideo } from "react-icons/fa";
import { scheduleLiveSession } from "../../service/attendanceService";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const ScheduleLiveSessionPanel = ({ batches = [], courses = [] }) => {
  const activeCourses = useMemo(() => {
    const available = courses.filter((course) => course.is_active !== false && !course.is_deleted);
    if (available.length) return available;
    return [...new Map(batches.map((batch) => [batch.course_id, {
      id: batch.course_id,
      title: batch.course?.title || batch.course_title || "Course",
    }])).values()];
  }, [batches, courses]);
  const [form, setForm] = useState({ course_id: "", batch_id: "", session_date: today(), topic: "", start: "", end: "", meet_url: "" });
  const [saving, setSaving] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const courseBatches = batches.filter((batch) => String(batch.course_id) === form.course_id && batch.status !== "CANCELLED" && !batch.is_deleted);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.course_id) { toast.error("Choose a course"); return; }
    if (!form.start || !form.end) { toast.error("Add the session start and end time"); return; }
    const startsAt = new Date(`${form.session_date}T${form.start}`);
    const endsAt = new Date(`${form.session_date}T${form.end}`);
    if (endsAt <= startsAt) { toast.error("Session end time must be after the start time"); return; }
    setSaving(true);
    try {
      await scheduleLiveSession({
        course_id: Number(form.course_id),
        batch_id: form.batch_id ? Number(form.batch_id) : null,
        session_date: form.session_date,
        session_topic: form.topic.trim(),
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        meet_url: form.meet_url.trim(),
      });
      toast.success(form.batch_id ? "Live class scheduled for the selected batch" : "Live class scheduled for all enrolled students in the course");
      setForm((current) => ({ ...current, topic: "", meet_url: "" }));
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not schedule session");
    } finally { setSaving(false); }
  };

  return <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
    <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-blue-50 p-3 text-blue-600"><FaVideo /></span><div><h2 className="text-xl font-bold text-slate-900">Schedule a live class</h2><p className="text-sm text-slate-500">Choose any active course. Select a batch to target that batch, or leave it unselected to notify all enrolled students in the course.</p></div></div>
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <label className="text-sm font-semibold text-slate-700">Course<select required value={form.course_id} onChange={(event) => setForm((current) => ({ ...current, course_id: event.target.value, batch_id: "" }))} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">Choose a course</option>{activeCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
      <label className="text-sm font-semibold text-slate-700">Batch (optional)<select value={form.batch_id} onChange={(event) => update("batch_id", event.target.value)} disabled={!form.course_id || !courseBatches.length} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">All enrolled students in course</option>{courseBatches.map((batch) => <option key={batch.id} value={batch.id}>{batch.batch_name}</option>)}</select></label>
      <label className="text-sm font-semibold text-slate-700">Class topic<input required minLength={3} maxLength={255} value={form.topic} onChange={(event) => update("topic", event.target.value)} placeholder="e.g. React state and hooks" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      <label className="text-sm font-semibold text-slate-700">Date<input required type="date" value={form.session_date} onChange={(event) => update("session_date", event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      <div className="grid grid-cols-2 gap-3"><label className="text-sm font-semibold text-slate-700">Start<input required type="time" value={form.start} onChange={(event) => update("start", event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label><label className="text-sm font-semibold text-slate-700">End<input required type="time" value={form.end} onChange={(event) => update("end", event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label></div>
      <label className="text-sm font-semibold text-slate-700 md:col-span-2">Google Meet link<input required type="url" value={form.meet_url} onChange={(event) => update("meet_url", event.target.value)} placeholder="https://meet.google.com/abc-defg-hij" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
      <button disabled={saving || !activeCourses.length} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-bold text-white disabled:opacity-50 md:col-span-2"><FaCalendarPlus />{saving ? "Scheduling…" : "Schedule live class"}</button>
      {!activeCourses.length && <p className="text-sm text-amber-700 md:col-span-2">No active courses were returned. Refresh the admin dashboard or activate courses first.</p>}
    </form>
  </section>;
};

export default ScheduleLiveSessionPanel;
