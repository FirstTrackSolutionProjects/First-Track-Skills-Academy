import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FaBuilding, FaLayerGroup, FaPlus, FaUserGraduate, FaUsers, FaUserShield, FaUserTimes } from "react-icons/fa";
import { StatusBadge } from "../shared/AdminDashboardWidgets";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const dashboardPath = (slug) => `/admin-dashboard/${slug}`;

export const HeroPanel = ({ isSuperadmin }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <section className="relative overflow-hidden rounded-[28px] bg-[#0d1428] text-white shadow-xl shadow-slate-900/15">
      {/* Running track lanes, sidebar wala hi motif */}
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-[34rem] rounded-full border-2 border-orange-500/40 p-5">
        <div className="h-full w-full rounded-full border-2 border-orange-500/25 p-5">
          <div className="h-full w-full rounded-full border-2 border-orange-500/15" />
        </div>
      </div>
      <div className="relative flex flex-wrap items-start justify-between gap-6 p-6 sm:p-8">
        <div>
          <p className="text-sm font-semibold text-orange-400">{greeting}</p>
          <h2 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{isSuperadmin ? "Academy Control Dashboard" : "College Partner Dashboard"}</h2>
          <p className="mt-2 text-sm text-slate-400">Here’s what’s happening in your academy today.</p>
        </div>
        <div className="sm:text-right">
          <p className="text-4xl font-light tabular-nums tracking-tight">{now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p>
          <p className="mt-1 text-sm text-slate-400">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
      </div>
      <div className="relative flex flex-wrap gap-2 border-t border-white/10 bg-black/20 px-6 py-4 sm:px-8">
        {[["Add batch", "add-batch"], ["Add course", "add-course"], ["Add mentor", "add-mentor"], ["Mark attendance", "mark-attendance"]].map(([label, slug], index) => (
          <Link key={slug} to={dashboardPath(slug)} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-orange-300 ${index === 0 ? "bg-orange-500 text-slate-950 hover:bg-orange-400" : "border border-white/15 hover:bg-white/10"}`}>
            <FaPlus className="text-xs" /> {label}
          </Link>
        ))}
      </div>
    </section>
  );
};

const StatCard = ({ title, icon, total, part, partLabel, slug }) => {
  const percent = total ? Math.min(100, Math.round(((part || 0) / total) * 100)) : 0;
  return (
    <Link to={dashboardPath(slug)} className="group flex items-center justify-between gap-4 bg-white p-5 transition-colors hover:bg-orange-50/60">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-500">
          <span className="text-slate-400 group-hover:text-orange-500">{icon}</span>{title}
        </h3>
        <p className="mt-2 text-4xl font-black tabular-nums tracking-tight text-slate-900">{total ?? "—"}</p>
        <p className="mt-1 text-xs text-slate-500"><span className="font-bold text-slate-900">{part ?? "—"}</span> {partLabel}</p>
      </div>
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#f97316 ${percent}%, #eef2f7 0)` }}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-xs font-bold tabular-nums text-slate-700">{percent}%</span>
      </div>
    </Link>
  );
};

const AttentionPanel = ({ metrics, batches }) => {
  const noMentor = batches.filter((batch) => batch.status === "ACTIVE" && !batch.mentor).length;
  const notEnrolled = metrics.students != null && metrics.enrolledStudents != null ? metrics.students - metrics.enrolledStudents : 0;
  const tasks = [
    [noMentor, "Batches without mentor", "Assign mentor", "batch-data", <FaLayerGroup />, "bg-rose-50 text-rose-600"],
    [metrics.pending, "Colleges waiting", "Approve now", "pending-colleges", <FaBuilding />, "bg-amber-50 text-amber-600"],
    [notEnrolled, "Students not enrolled", "View students", "student-accounts", <FaUserGraduate />, "bg-blue-50 text-blue-600"],
    [metrics.inactiveMentors, "Inactive mentors", "Manage mentors", "mentor-data", <FaUserTimes />, "bg-slate-100 text-slate-700"],
  ].filter(([count]) => count > 0);

  if (!tasks.length) return null;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-2 shadow-sm">
      <h3 className="px-3 py-2 font-bold text-slate-900">Needs your attention</h3>
      <div className="grid gap-1 md:grid-cols-2">
        {tasks.map(([count, label, action, slug, icon, tone]) => (
          <Link key={slug} to={dashboardPath(slug)} className="flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-slate-50">
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-black tabular-nums ${tone}`}>{count}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-slate-900">{label}</span>
              <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">{icon} {action}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

const CoursesAndBatchesSection = ({ activeBatches, courses, batches, onOpenBatch, onOpenCourse }) => {
  const grouped = courses.map((course) => ({
    course,
    list: batches.filter((batch) => String(batch.course_id ?? batch.course?.id) === String(course.id)),
  }));
  const rows = grouped.flatMap(({ course, list }) => list.map((batch) => ({ course, batch })));
  const empty = grouped.filter(({ list }) => !list.length);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between px-5 py-4">
        <h3 className="font-bold text-slate-900">Courses and batches</h3>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">{activeBatches ?? "—"} active</span>
      </div>

      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-y border-slate-100 bg-slate-50/70 text-xs text-slate-500">
              <tr>
                {["Batch", "Course", "Mentor", "Students", "Starts", "Status"].map((head) => (
                  <th key={head} className="px-5 py-3 font-semibold">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ course, batch }) => (
                <tr key={batch.id} onClick={() => onOpenBatch(batch)} className="cursor-pointer hover:bg-orange-50">
                  <td className="px-5 py-4">
                    <button type="button" className="font-bold text-slate-900">{batch.batch_name || "Unnamed batch"}</button>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{course.title}</td>
                  <td className={`px-5 py-4 ${batch.mentor ? "text-slate-600" : "font-semibold text-rose-600"}`}>
                    {batch.mentor ? fullName(batch.mentor) || batch.mentor.email : "Unassigned"}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {Number(batch.student_count ?? batch.enrollment_count ?? batch.enrollments?.length ?? 0)} / {batch.max_capacity ?? 50}
                    <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-orange-500" style={{ width: `${Math.min(100, (Number(batch.student_count ?? batch.enrollment_count ?? batch.enrollments?.length ?? 0) / (batch.max_capacity || 50)) * 100)}%` }} />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {batch.start_date ? new Date(batch.start_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not set"}
                  </td>
                  <td className="px-5 py-4"><StatusBadge status={batch.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-t border-slate-100 px-4 py-4 text-sm text-slate-500">No batches created yet.</p>
      )}

      {empty.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-4">
          <span className="text-sm text-slate-500">Courses without batches:</span>
          {empty.map(({ course }) => (
            <button key={course.id} type="button" onClick={() => onOpenCourse(course.id)} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:bg-orange-50">
              {course.title}
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export const MetricSection = ({ metrics, courses, batches, onOpenBatch, onOpenCourse }) => (
  <div className="space-y-5">
    <div className="grid gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Students" icon={<FaUserGraduate />} total={metrics.students} part={metrics.enrolledStudents} partLabel="enrolled" slug="student-accounts" />
      <StatCard title="Mentors" icon={<FaUsers />} total={metrics.mentors} part={metrics.activeMentors} partLabel="active" slug="mentor-data" />
      <StatCard title="Colleges" icon={<FaBuilding />} total={metrics.total} part={metrics.approved} partLabel="approved" slug="all-colleges" />
      <StatCard title="Admins" icon={<FaUserShield />} total={metrics.admins} part={metrics.activeAdmins} partLabel="active" slug="admin-data" />
    </div>
    <AttentionPanel metrics={metrics} batches={batches} />
    <CoursesAndBatchesSection
      activeBatches={metrics.activeBatches}
      courses={courses}
      batches={batches}
      onOpenBatch={onOpenBatch}
      onOpenCourse={onOpenCourse}
    />
  </div>
);

