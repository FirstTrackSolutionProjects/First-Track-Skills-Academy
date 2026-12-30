import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaBookOpen, FaCheckCircle, FaReceipt, FaSearch, FaBuilding, FaArrowRight } from "react-icons/fa";
import TaxInvoiceModal from "../payments/TaxInvoiceModal";
import { formatCourseDuration } from "../../utils/courseDuration";

const statusStyles = {
  BATCH_ACTIVE: { label: "Batch Active", badge: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  ENROLLED: { label: "Batch Pending", badge: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  APPLIED: { label: "Applied", badge: "bg-purple-50 text-purple-700", dot: "bg-purple-500" },
  COMPLETED: { label: "Completed", badge: "bg-blue-50 text-blue-700", dot: "bg-blue-500" },
};

const filters = [
  ["ALL", "All"], ["BATCH_ACTIVE", "Active"], ["ENROLLED", "Awaiting batch"], ["APPLIED", "Applied"], ["COMPLETED", "Completed"],
];

const getStatus = (course) =>
  course.enrollment_status === "COMPLETED" ? "COMPLETED"
    : course.is_allocated ? "BATCH_ACTIVE"
    : course.enrollment_status === "APPLIED" ? "APPLIED"
    : "ENROLLED";

const UserCourseHistoryPanel = ({ courses = [], currentUser = null, onSelectCourse = null }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const filteredCourses = useMemo(() => {
    const term = search.toLowerCase().trim();
    return courses.filter((course) => {
      if (statusFilter !== "ALL" && getStatus(course) !== statusFilter) return false;
      if (!term) return true;
      return [course.title, course.category, course.mentor_name, course.college_name, course.batch_name]
        .some((text) => text?.toLowerCase().includes(term));
    });
  }, [courses, statusFilter, search]);

  const activeBatches = courses.filter((c) => c.is_allocated).length;
  const totalWeeks = courses.reduce((sum, c) => sum + (Number(c.duration_weeks) || 0), 0);
  const stats = [
    ["Courses enrolled", courses.length, "bg-orange-500"],
    ["Active batches", activeBatches, "bg-emerald-500"],
    ["Pending allocation", courses.length - activeBatches, "bg-amber-500"],
    ["Weeks of training", totalWeeks, "bg-blue-500"],
  ];

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div>
            <h2 className="text-lg font-black text-slate-900">Your learning record</h2>
            <p className="text-sm text-slate-500">Batches, fees and invoices for every course.</p>
          </div>
          <Link to="/courses" className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400">
            <FaBookOpen /> Browse new courses
          </Link>
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-slate-200 bg-slate-200 lg:grid-cols-4">
          {stats.map(([label, value, dot]) => (
            <div key={label} className="bg-white p-5">
              <dt className="flex items-center gap-2 text-sm font-semibold text-slate-500">
                <span className={`h-2 w-2 rounded-full ${dot}`} />{label}
              </dt>
              <dd className="mt-1 text-3xl font-black tabular-nums text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1">
          {filters.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              onClick={() => setStatusFilter(value)}
              className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold focus-visible:ring-2 focus-visible:ring-orange-400 ${statusFilter === value ? "bg-[#0d1428] text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:w-80">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search enrolled courses"
            placeholder="Search by title, mentor or college"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          />
        </label>
      </div>

      {!filteredCourses.length ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-2xl text-orange-500"><FaBookOpen /></span>
          <h3 className="mt-3 font-bold text-slate-900">No courses in history</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {search || statusFilter !== "ALL"
              ? "No enrolled courses match your search or filter."
              : "You have not enrolled in any programs yet. Start learning with our industry-led modules."}
          </p>
          <Link to="/courses" className="mt-5 inline-block rounded-full bg-orange-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400">
            Explore programs
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredCourses.map((course) => {
            const { label, badge, dot } = statusStyles[getStatus(course)];
            const isCohort =
              course.enrollment_type === "COLLEGE_COHORT" ||
              (course.college_name && course.college_name !== "Individual");
            const details = [
              ["Batch timing", course.batch_timing || "Standard Batch"],
              ["Admission type", isCohort ? `College: ${course.college_name}` : "Individual"],
              ["Instructor", course.mentor_name || "Allocation in progress"],
              ["Batch", course.batch_name || "Pending assignment"],
            ];

            return (
              <li key={course.enrollment_id || course.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm hover:border-orange-300 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-orange-600">
                      {course.category || "TECHNOLOGY"}
                      {course.duration_weeks ? ` • ${formatCourseDuration(course.duration_weeks)}` : ""}
                      {course.enrollment_id ? ` • #ENR-${course.enrollment_id}` : ""}
                    </p>
                    <h3 className="mt-1 text-xl font-black text-slate-900">{course.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Enrolled:{" "}
                      {course.joined_at
                        ? new Date(course.joined_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                        : "N/A"}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold ${badge}`}>
                    <span className={`h-2 w-2 rounded-full ${dot}`} />{label}
                  </span>
                </div>

                <dl className="mt-4 grid gap-4 border-y border-slate-100 py-4 sm:grid-cols-2 lg:grid-cols-4">
                  {details.map(([term, value]) => (
                    <div key={term}>
                      <dt className="text-xs text-slate-500">{term}</dt>
                      <dd className="text-sm font-bold text-slate-800">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-sm font-bold">
                    {course.payment ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <FaCheckCircle /> Fee paid: ₹{Number(course.payment.amount || 0).toLocaleString("en-IN")}
                        </span>
                        <button type="button" onClick={() => setSelectedReceipt(course.payment)} className="inline-flex cursor-pointer items-center gap-1.5 text-orange-600 hover:underline">
                          <FaReceipt /> View invoice
                        </button>
                      </>
                    ) : isCohort ? (
                      <span className="inline-flex items-center gap-1.5 text-blue-700">
                        <FaBuilding /> Institution sponsored admission
                      </span>
                    ) : (
                      <span className="text-slate-500">Admission active</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const id = course.course_id || course.id;
                      if (onSelectCourse) onSelectCourse(id);
                      else navigate(`/course/${id}/classes`);
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0d1428] px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
                  >
                    Enter classroom <FaArrowRight size={11} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selectedReceipt && (
        <TaxInvoiceModal receipt={selectedReceipt} currentUser={currentUser} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
};

export default UserCourseHistoryPanel;