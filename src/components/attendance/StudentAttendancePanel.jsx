import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { FaExternalLinkAlt, FaBookOpen, FaSpinner, FaChevronDown } from "react-icons/fa";
import { getMyAttendance } from "../../service/attendanceService";
import StudentLiveSessionsPanel from "./StudentLiveSessionsPanel";

const statusBadges = {
  PRESENT: "bg-emerald-100 text-emerald-800",
  ABSENT: "bg-rose-100 text-rose-800",
  LATE: "bg-amber-100 text-amber-800",
  EXCUSED: "bg-blue-100 text-blue-800",
};

const tone = (pct, total) =>
  !total ? "text-slate-400" : pct >= 75 ? "text-emerald-500" : pct >= 50 ? "text-amber-500" : "text-rose-500";

const Ring = ({ pct, total, size, textClass }) => (
  <div className={`relative shrink-0 ${size}`}>
    <svg viewBox="0 0 36 36" className={`h-full w-full -rotate-90 ${tone(pct, total)}`} aria-hidden="true">
      <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeWidth="3.5" opacity="0.2" />
      <circle
        cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeWidth="3.5" pathLength="100"
        strokeDasharray={`${Math.min(pct, 100)} 100`}
      />
    </svg>
    <span className={`absolute inset-0 flex items-center justify-center font-black ${textClass}`}>{pct}%</span>
  </div>
);

const StudentAttendancePanel = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedCourseId, setExpandedCourseId] = useState(null);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const res = await getMyAttendance();
      setData(res);
      if (res?.courses?.length) setExpandedCourseId(res.courses[0].course_id);
    } catch (error) {
      toast.error(error.message || "Failed to load your attendance record");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const overall = data?.overall || {
    total_sessions: 0,
    attended_sessions: 0,
    absent_sessions: 0,
    overall_percentage: 0,
  };
  const total = overall.total_sessions;
  const pct = overall.overall_percentage;

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center gap-3 font-semibold text-slate-700">
        <FaSpinner className="animate-spin text-xl text-orange-500" />
        Loading your attendance records...
      </div>
    );
  }

  const stats = [
    ["Total lectures", overall.total_sessions, "bg-orange-500"],
    ["Attended", overall.attended_sessions, "bg-emerald-400"],
    ["Missed", overall.absent_sessions, "bg-rose-400"],
  ];

  return (
    <div className="space-y-6">
      {/* Summary hero */}
      <section className="rounded-3xl bg-slate-900 p-6 text-white shadow-xl sm:p-10">
        <div className="flex flex-col items-center gap-8 md:flex-row">
          <Ring pct={pct} total={total} size="h-44 w-44" textClass="text-4xl" />
          <div className="w-full flex-1">
            <h2 className="text-2xl font-black sm:text-3xl">
              {!total ? "No lectures recorded yet" : pct >= 75 ? "You are in good standing" : "Your attendance is below 75%"}
            </h2>
            <p className="mt-2 text-slate-300">
              Keep at least 75% attendance in each course to be eligible for certification, placement opportunities and hackathons.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {stats.map(([label, value, bar]) => (
                <div key={label} className="rounded-2xl bg-white/10 p-4">
                  <div className={`mb-3 h-1.5 w-8 rounded-full ${bar}`} />
                  <p className="text-3xl font-black">{value}</p>
                  <p className="text-xs font-bold text-slate-300">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <StudentLiveSessionsPanel />

      {/* Course wise breakdown */}
      <div className="space-y-4">
        <h3 className="text-xl font-black text-slate-900">Your courses and lecture logs</h3>

        {!data?.courses?.length ? (
          <div className="rounded-3xl border-2 border-dashed border-orange-300 bg-orange-50 p-10 text-center">
            <FaBookOpen className="mx-auto mb-3 text-4xl text-orange-500" />
            <p className="font-bold text-slate-900">No course enrollments found</p>
            <p className="mt-1 text-sm text-slate-600">
              Enroll in a course from the Courses tab to start tracking your attendance.
            </p>
          </div>
        ) : (
          data.courses.map((course) => {
            const isExpanded = expandedCourseId === course.course_id;

            return (
              <div key={course.course_id} className="overflow-hidden rounded-3xl bg-white shadow-lg">
                <div className="flex flex-col gap-4 p-5 sm:p-6 md:flex-row md:items-center">
                  <Ring pct={course.attendance_percentage || 0} total={course.total_sessions} size="h-20 w-20" textClass="text-base" />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-lg font-black text-slate-900">{course.course_title}</h4>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      {course.course_category && <span className="font-bold text-orange-600">{course.course_category}</span>}
                      {course.batch_name && <span>Batch: {course.batch_name} ({course.batch_timing})</span>}
                      {course.mentor_name && <span>Instructor: {course.mentor_name}</span>}
                      <span>{course.attended_sessions} of {course.total_sessions} lectures attended</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {course.google_classroom_link && (
                      <a
                        href={course.google_classroom_link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-orange-400"
                      >
                        Classroom <FaExternalLinkAlt size={11} />
                      </a>
                    )}
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedCourseId(isExpanded ? null : course.course_id)}
                      className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
                    >
                      {isExpanded ? "Hide logs" : "View logs"}
                      <FaChevronDown size={11} className={isExpanded ? "rotate-180" : ""} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 p-4 sm:p-6">
                    {!course.sessions?.length ? (
                      <p className="py-4 text-center text-sm text-slate-500">
                        No class sessions recorded yet for this batch.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-orange-50 text-xs font-bold text-slate-600">
                            <tr>
                              {["Session", "Date", "Topic", "Status", "Remarks"].map((h) => (
                                <th key={h} className="px-3 py-3">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {course.sessions.map((sess, idx) => (
                              <tr key={sess.session_id || idx} className="hover:bg-slate-50">
                                <td className="px-3 py-3 font-bold text-slate-500">#{idx + 1}</td>
                                <td className="whitespace-nowrap px-3 py-3 font-semibold text-slate-800">
                                  {sess.session_date ? new Date(sess.session_date).toLocaleDateString() : "N/A"}
                                </td>
                                <td className="max-w-[200px] truncate px-3 py-3 text-slate-700">
                                  {sess.session_title || "Standard Lecture"}
                                </td>
                                <td className="px-3 py-3">
                                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadges[sess.status] || "bg-slate-100 text-slate-600"}`}>
                                    {sess.status}
                                  </span>
                                </td>
                                <td className="px-3 py-3 text-slate-500">{sess.remarks || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default StudentAttendancePanel;