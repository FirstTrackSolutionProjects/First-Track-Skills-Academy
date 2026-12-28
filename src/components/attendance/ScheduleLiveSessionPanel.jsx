import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaCalendarPlus, FaVideo } from "react-icons/fa";
import { scheduleLiveSession } from "../../service/attendanceService";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const inputClass = "mt-1.5 block h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100 disabled:bg-slate-100 disabled:text-slate-400";
const labelClass = "block text-sm font-semibold text-slate-700";

const Section = ({ color, title, children }) => (
  <fieldset className="rounded-2xl border border-slate-200 bg-white p-5">
    <legend className="sr-only">{title}</legend>
    <h4 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
      <span aria-hidden="true" className={`h-5 w-1.5 rounded-full ${color}`} />
      {title}
    </h4>
    {children}
  </fieldset>
);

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

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-400 px-6 py-5 text-slate-900">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xl text-orange-400"><FaVideo /></span>
        <div>
          <h2 className="text-2xl font-black">Schedule a live class</h2>
          <p className="text-sm font-medium">Pick a batch to notify only that batch, or notify everyone in the course.</p>
        </div>
      </header>

      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 xl:grid-cols-2">
          <Section color="bg-orange-500" title="Who is it for">
            <div className="space-y-4">
              <label className={labelClass}>Course
                <select required value={form.course_id} onChange={(event) => setForm((current) => ({ ...current, course_id: event.target.value, batch_id: "" }))} className={inputClass}>
                  <option value="">Choose a course</option>
                  {activeCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
                </select>
              </label>
              <label className={labelClass}>Batch (optional)
                <select value={form.batch_id} onChange={(event) => update("batch_id", event.target.value)} disabled={!form.course_id || !courseBatches.length} className={inputClass}>
                  <option value="">All enrolled students in course</option>
                  {courseBatches.map((batch) => <option key={batch.id} value={batch.id}>{batch.batch_name}</option>)}
                </select>
              </label>
            </div>
          </Section>

          <Section color="bg-indigo-600" title="When">
            <div className="grid grid-cols-2 gap-4">
              <label className={`${labelClass} col-span-2`}>Date
                <input required type="date" value={form.session_date} onChange={(event) => update("session_date", event.target.value)} className={inputClass} />
              </label>
              <label className={labelClass}>Start time
                <input required type="time" value={form.start} onChange={(event) => update("start", event.target.value)} className={inputClass} />
              </label>
              <label className={labelClass}>End time
                <input required type="time" value={form.end} onChange={(event) => update("end", event.target.value)} className={inputClass} />
              </label>
            </div>
          </Section>
        </div>

        <Section color="bg-emerald-600" title="Class details">
          <div className="grid gap-4 md:grid-cols-2">
            <label className={labelClass}>Class topic
              <input required minLength={3} maxLength={255} value={form.topic} onChange={(event) => update("topic", event.target.value)} placeholder="e.g. React state and hooks" className={inputClass} />
            </label>
            <label className={labelClass}>Google Meet link
              <input required type="url" value={form.meet_url} onChange={(event) => update("meet_url", event.target.value)} placeholder="https://meet.google.com/abc-defg-hij" className={inputClass} />
            </label>
          </div>
          <div className="mt-5 flex justify-end">
            <button disabled={saving || !activeCourses.length} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-white hover:bg-orange-600 disabled:opacity-50">
              <FaCalendarPlus />{saving ? "Scheduling…" : "Schedule live class"}
            </button>
          </div>
        </Section>

        {!activeCourses.length && <p className="text-sm text-amber-700">No active courses were returned. Refresh the admin dashboard or activate courses first.</p>}
      </form>
    </div>
  );
};

export default ScheduleLiveSessionPanel;