import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaBookOpen, FaCheckCircle, FaReceipt, FaSearch, FaBuilding, FaArrowRight } from "react-icons/fa";
import TaxInvoiceModal from "../payments/TaxInvoiceModal";
import { formatCourseDuration } from "../../utils/courseDuration";

const statusStyles = {
  BATCH_ACTIVE: { label: "Batch Active", badge: "bg-emerald-100 text-emerald-800", bar: "bg-emerald-500" },
  ENROLLED: { label: "Batch Pending", badge: "bg-amber-100 text-amber-800", bar: "bg-amber-500" },
  APPLIED: { label: "Applied", badge: "bg-purple-100 text-purple-800", bar: "bg-purple-500" },
  COMPLETED: { label: "Completed", badge: "bg-blue-100 text-blue-800", bar: "bg-blue-500" },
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
    ["Active batches", activeBatches, "bg-emerald-400"],
    ["Pending allocation", courses.length - activeBatches, "bg-amber-400"],
    ["Weeks of training", totalWeeks, "bg-orange-500"],
  ];

  return (
    <div className="space-y-6">
      {/* Summary hero */}
      <section className="rounded-3xl bg-slate-900 p-6 text-white shadow-xl sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-300">Total courses enrolled</h2>
            <p className="mt-1 text-4xl font-black sm:text-6xl">{courses.length}</p>
          </div>
          <Link to="/courses" className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-bold text-slate-900 hover:bg-orange-400">
            <FaBookOpen /> Browse new courses
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-3 gap-3">
          {stats.map(([label, value, bar]) => (
            <div key={label} className="rounded-2xl bg-white/10 p-4">
              <div className={`mb-3 h-1.5 w-8 rounded-full ${bar}`} />
              <p className="text-3xl font-black">{value}</p>
              <p className="text-xs font-bold text-slate-300">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Search and filter */}
      <div className="flex flex-col gap-3">
        <label className="relative block w-full max-w-md">
          <FaSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search enrolled courses"
            placeholder="Search by title, mentor or college"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full bg-white py-3 pl-12 pr-4 text-sm shadow-md outline-none focus:ring-2 focus:ring-orange-500"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {filters.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={statusFilter === value}
              onClick={() => setStatusFilter(value)}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                statusFilter === value ? "bg-slate-900 text-white" : "bg-white text-slate-700 shadow-sm hover:bg-orange-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!filteredCourses.length ? (
        <div className="rounded-3xl border-2 border-dashed border-orange-300 bg-orange-50 p-10 text-center">
          <FaBookOpen className="mx-auto mb-3 text-4xl text-orange-500" />
          <h3 className="font-bold text-slate-900">No courses in history</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {search || statusFilter !== "ALL"
              ? "No enrolled courses match your search or filter."
              : "You have not enrolled in any programs yet. Start learning with our industry-led modules."}
          </p>
          <Link to="/courses" className="mt-6 inline-block rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-slate-900 hover:bg-orange-400">
            Explore programs
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredCourses.map((course) => {
            const { label, badge, bar } = statusStyles[getStatus(course)];
            const isCohort =
              course.enrollment_type === "COLLEGE_COHORT" ||
              (course.college_name && course.college_name !== "Individual");
            const details = [
              ["Batch timing", course.batch_timing ? `${course.batch_timing} BATCH` : "Standard Batch"],
              ["Admission type", isCohort ? `College: ${course.college_name}` : "Individual"],
              ["Instructor", course.mentor_name || "Allocation in progress"],
              ["Batch", course.batch_name || "Pending assignment"],
            ];

            return (
              <li key={course.enrollment_id || course.id} className="flex overflow-hidden rounded-3xl bg-white shadow-lg">
                <div aria-hidden="true" className={`w-2 shrink-0 ${bar}`} />
                <div className="min-w-0 flex-1 p-5 sm:p-6">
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
                    <span className={`rounded-full px-4 py-1.5 text-xs font-bold ${badge}`}>{label}</span>
                  </div>

                  <dl className="mt-4 grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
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
                          <button type="button" onClick={() => setSelectedReceipt(course.payment)} className="inline-flex items-center gap-1.5 text-orange-600 underline">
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
                      className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
                    >
                      Enter classroom <FaArrowRight size={11} />
                    </button>
                  </div>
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