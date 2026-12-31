import { useEffect, useMemo, useState } from "react";
import { FaCalendarAlt, FaSpinner, FaTimes } from "react-icons/fa";
import { toast } from "react-toastify";
import { getCourses } from "../../../service/courseService";
import { createStudentEmiPlanByAdmin, getStudentEmiPlansByAdmin } from "../../../service/userService";
import { formatCoursePrice } from "../../../utils/coursePricing";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const formatDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString() : "—";

export default function StudentEmiPlanModal({ student, onClose }) {
  const [courses, setCourses] = useState([]);
  const [plans, setPlans] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [installmentCount, setInstallmentCount] = useState("3");
  const [firstDueDate, setFirstDueDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    const [courseData, planData] = await Promise.all([getCourses(), getStudentEmiPlansByAdmin(student.id)]);
    setCourses(Array.isArray(courseData) ? courseData : []);
    setPlans(Array.isArray(planData) ? planData : []);
  };

  useEffect(() => {
    let active = true;
    Promise.all([getCourses(), getStudentEmiPlansByAdmin(student.id)])
      .then(([courseData, planData]) => {
        if (!active) return;
        const safeCourses = Array.isArray(courseData) ? courseData : [];
        setCourses(safeCourses);
        setPlans(Array.isArray(planData) ? planData : []);
        setCourseId(String(safeCourses[0]?.id || ""));
      })
      .catch((error) => toast.error(error.response?.data?.message || "Could not load EMI plan details"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [student.id]);

  const blockedCourseIds = useMemo(() => new Set(plans.filter((plan) => ["OFFERED", "ACTIVE"].includes(plan.status)).map((plan) => String(plan.course_id))), [plans]);

  const createPlan = async (event) => {
    event.preventDefault();
    if (!courseId || blockedCourseIds.has(courseId)) return;
    try {
      setSaving(true);
      await createStudentEmiPlanByAdmin(student.id, {
        course_id: Number(courseId),
        installment_count: Number(installmentCount),
        first_due_date: firstDueDate,
      });
      toast.success("EMI offer created. Student has been emailed.");
      await refresh();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not create EMI offer");
    } finally {
      setSaving(false);
    }
  };

  const availableCourses = courses.filter((course) => !blockedCourseIds.has(String(course.id)));
  const selectedCourse = courses.find((course) => String(course.id) === courseId);
  const estimated = Number(selectedCourse?.total_price ?? selectedCourse?.effective_price ?? selectedCourse?.price) || 0;

  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }} className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-3 sm:p-6">
      <section role="dialog" aria-modal="true" aria-labelledby="student-emi-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
        <header className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-black uppercase tracking-[.16em] text-orange-600">Owner finance controls</p><h2 id="student-emi-title" className="mt-1 text-2xl font-black text-slate-900">EMI offer</h2><p className="mt-1 text-sm text-slate-500">{[student.first_name, student.middle_name, student.last_name].filter(Boolean).join(" ") || student.email}</p></div>
          <button type="button" onClick={onClose} aria-label="Close EMI manager" className="rounded-full bg-slate-100 p-2.5 text-slate-600"><FaTimes /></button>
        </header>

        {loading ? <div className="flex min-h-40 items-center justify-center gap-2 text-slate-600"><FaSpinner className="animate-spin" /> Loading plans…</div> : <>
          <form onSubmit={createPlan} className="mt-6 grid gap-4 rounded-2xl border border-orange-100 bg-orange-50/60 p-4 sm:grid-cols-2">
            <label className="text-sm font-bold text-slate-700 sm:col-span-2">Course<select required value={courseId} onChange={(event) => setCourseId(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal"><option value="">Choose course</option>{availableCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
            <label className="text-sm font-bold text-slate-700">Monthly installments<select value={installmentCount} onChange={(event) => setInstallmentCount(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal">{Array.from({ length: 11 }, (_, index) => index + 2).map((count) => <option key={count} value={count}>{count} installments</option>)}</select></label>
            <label className="text-sm font-bold text-slate-700">First installment due<input type="date" required min={today()} value={firstDueDate} onChange={(event) => setFirstDueDate(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal" /></label>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 sm:col-span-2"><span>{estimated ? `Approx. course total ₹${formatCoursePrice(estimated)} before student-specific owner discount. No EMI interest; applicable discounts and GST are included in the server-calculated schedule.` : "No EMI interest. Total is calculated securely by the server, including applicable discounts and GST."}</span><button type="submit" disabled={saving || !courseId || blockedCourseIds.has(courseId)} className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 font-black text-slate-950 disabled:opacity-50">{saving ? <FaSpinner className="animate-spin" /> : <FaCalendarAlt />}{saving ? "Creating offer…" : "Offer EMI"}</button></div>
            {availableCourses.length === 0 && <p className="text-xs font-semibold text-amber-800 sm:col-span-2">Every active course already has an offered or active EMI plan for this student.</p>}
          </form>

          <div className="mt-6 space-y-3">
            <h3 className="font-black text-slate-900">Plan history</h3>
            {plans.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No EMI plans assigned yet.</p> : plans.map((plan) => (
              <article key={plan.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="font-black text-slate-900">{plan.course?.title || "Course"}</h4><p className="text-xs text-slate-500">{plan.installment_count} monthly installments · Total ₹{formatCoursePrice(plan.total_amount)}</p></div><span className={`rounded-full px-3 py-1 text-xs font-black ${plan.status === "COMPLETED" ? "bg-emerald-100 text-emerald-800" : plan.status === "CANCELLED" ? "bg-rose-100 text-rose-800" : "bg-orange-100 text-orange-800"}`}>{plan.status}</span></div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">{(plan.installments || []).map((installment) => <div key={installment.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"><span>#{installment.sequence_number} · {formatDate(installment.due_date)}</span><span className="font-bold">₹{formatCoursePrice(installment.amount)} · {installment.status}</span></div>)}</div>
              </article>
            ))}
          </div>
        </>}
      </section>
    </div>
  );
}
