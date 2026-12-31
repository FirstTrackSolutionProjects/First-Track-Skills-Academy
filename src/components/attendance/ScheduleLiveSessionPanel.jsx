import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaCalendarPlus } from "react-icons/fa";
import { scheduleLiveSession } from "../../service/attendanceService";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const inputClass = "mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-100 disabled:text-slate-400";
const labelClass = "block text-sm font-medium text-slate-700";

const Section = ({ title, text, children }) => (
  <fieldset className="grid gap-4 border-b border-slate-200 p-6 lg:grid-cols-[14rem_1fr] lg:gap-8">
    <legend className="sr-only">{title}</legend>
    <div>
      <h4 className="font-semibold text-slate-900">{title}</h4>
      <p className="mt-1 text-sm text-slate-500">{text}</p>
    </div>
    <div>{children}</div>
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
    <div className="space-y-5">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Schedule a live class</h2>
        <p className="mt-1 text-sm text-slate-500">Pick a batch to notify only that batch, or notify everyone in the course.</p>
      </header>

      <form onSubmit={submit} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <Section title="Who is it for" text="Choose the course and, if needed, one batch.">
          <div className="grid gap-4 md:grid-cols-2">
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

        <Section title="When" text="Date and timing of the class.">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className={labelClass}>Date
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

        <Section title="Class details" text="Topic and the link students will join.">
          <div className="grid gap-4 md:grid-cols-2">
            <label className={labelClass}>Class topic
              <input required minLength={3} maxLength={255} value={form.topic} onChange={(event) => update("topic", event.target.value)} placeholder="e.g. React state and hooks" className={inputClass} />
            </label>
            <label className={labelClass}>Google Meet link
              <input required type="url" value={form.meet_url} onChange={(event) => update("meet_url", event.target.value)} placeholder="https://meet.google.com/abc-defg-hij" className={inputClass} />
            </label>
          </div>
        </Section>

        <div className="flex flex-wrap items-center justify-end gap-3 bg-slate-50 px-6 py-4">
          {!activeCourses.length && <p className="mr-auto text-sm text-amber-700">No active courses were returned. Refresh the admin dashboard or activate courses first.</p>}
          <button disabled={saving || !activeCourses.length} className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
            <FaCalendarPlus />{saving ? "Scheduling…" : "Schedule live class"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ScheduleLiveSessionPanel;