import { useMemo, useState } from "react";
import { CourseTable } from "./CourseManagementComponents";
import { EmptyState, StatusBadge } from "../shared/AdminDashboardWidgets";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const shortDate = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "N/A";

export const CourseDataPanel = ({ courses, onOpenCourse, isSuperadmin, onEditPricing, onEditDuration, onToggleCourse, onRemoveCourse }) => (
  <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h3 className="text-2xl font-semibold tracking-tight text-slate-900">Courses</h3>
        <p className="mt-1 text-sm text-slate-500">Fees, duration and details of every course.</p>
      </div>
      <p className="text-sm text-slate-500">
        <span className="font-semibold text-slate-900">{courses.length}</span> total,{" "}
        <span className="font-semibold text-emerald-600">{courses.filter((course) => course.is_active !== false).length}</span> active
      </p>
    </header>
    <CourseTable courses={courses} onOpenCourse={onOpenCourse} isSuperadmin={isSuperadmin} onEditPricing={onEditPricing} onEditDuration={onEditDuration} onToggleCourse={onToggleCourse} onRemoveCourse={onRemoveCourse} />
  </div>
);

export const BatchDataPanel = ({
  batches,
  courses,
  initialFilterCourse = "",
  initialSearchTerm = "",
  onManageMentors,
  onViewRoster,
  onOpenBatch,
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [filterCourse, setFilterCourse] = useState(initialFilterCourse);

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      const matchesCourse = !filterCourse || String(b.course_id ?? b.course?.id) === filterCourse;
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        !term ||
        (b.batch_name || "").toLowerCase().includes(term) ||
        (b.course?.title || "").toLowerCase().includes(term) ||
        (b.mentor ? fullName(b.mentor) : "").toLowerCase().includes(term);
      return matchesCourse && matchesSearch;
    });
  }, [batches, filterCourse, searchTerm]);

  const control = "h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100";

  return (
    <div className="space-y-5">
      <header>
        <h3 className="text-xl font-bold text-slate-900">Batches</h3>
        <p className="mt-1 text-sm text-slate-500">Manage mentors, substitute cover and student rosters.</p>
      </header>
      <div className="flex flex-wrap justify-end gap-3">
        <select aria-label="Filter by course" value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)} className={control}>
          <option value="">All courses</option>
          {courses?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <input type="search" aria-label="Search batches" placeholder="Search batch, course or mentor" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${control} w-full sm:w-80`} />
      </div>
      <BatchTable batches={withCourse(filteredBatches, courses)} onManageMentors={onManageMentors} onViewRoster={onViewRoster} onOpenBatch={onOpenBatch} />
    </div>
  );
};

// Shared helper: other files may import it from here.
// eslint-disable-next-line react-refresh/only-export-components
export const withCourse = (batches, courses = []) =>
  batches.map((batch) => ({
    ...batch,
    course: batch.course || courses.find((course) => String(course.id) === String(batch.course_id)),
  }));

export const BatchTable = ({ batches, onManageMentors, onViewRoster, onOpenBatch }) =>
  batches.length ? (
    <ul className="grid gap-4 xl:grid-cols-2">
      {batches.map((batch) => {
        const sub = (batch.substitutes || []).find((s) => s.status === "ACTIVE");
        const students = Number(batch.student_count ?? batch.enrollment_count ?? batch.enrollments?.length ?? 0);
        const seats = batch.max_capacity || 50;
        const action = "rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:border-orange-500 hover:bg-orange-50";
        return (
          <li key={batch.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 transition hover:border-orange-400 hover:shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-xl font-extrabold text-slate-900">{batch.batch_name}</h4>
                <p className="text-sm text-slate-500">{batch.course?.title || "No course"}</p>
              </div>
              <StatusBadge status={batch.status} />
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-slate-500">Timing</dt><dd className="font-bold capitalize text-slate-900">{String(batch.batch_timing || "Not set").toLowerCase()}</dd></div>
              <div><dt className="text-slate-500">Starts</dt><dd className="font-bold text-slate-900">{shortDate(batch.start_date)}</dd></div>
              <div className="min-w-0">
                <dt className="text-slate-500">Mentor</dt>
                <dd className={`break-words font-bold ${batch.mentor ? "text-slate-900" : "text-rose-600"}`}>{batch.mentor ? fullName(batch.mentor) || batch.mentor.email : "Not assigned"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Students</dt>
                <dd className="font-bold text-slate-900">{students} of {seats} seats</dd>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-orange-500" style={{ width: `${Math.min(100, (students / seats) * 100)}%` }} /></div>
              </div>
            </dl>

            {sub && (
              <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                Substitute: {fullName(sub.substitute_mentor) || sub.substitute_mentor?.email || "Assigned"}, {shortDate(sub.start_date)} to {shortDate(sub.end_date)}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              {onManageMentors && (
                <button type="button" onClick={() => onManageMentors(batch)} className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-black text-slate-900 hover:bg-orange-400">
                  {batch.mentor ? "Manage mentors" : "Assign mentor"}
                </button>
              )}
              {onViewRoster && <button type="button" onClick={() => onViewRoster(batch)} className={action}>Student roster</button>}
              {onOpenBatch && <button type="button" onClick={() => onOpenBatch(batch)} className={`${action} ml-auto`}>View details</button>}
            </div>
          </li>
        );
      })}
    </ul>
  ) : (
    <EmptyState text="No batches found." />
  );