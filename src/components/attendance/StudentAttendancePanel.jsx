import { useState, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import { useMemo } from "react";
import { FaExternalLinkAlt, FaBookOpen, FaSpinner, FaChevronDown, FaChevronLeft, FaChevronRight, FaCalendarAlt } from "react-icons/fa";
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

const dayKey = (value) => {
  if (!value) return "";
  const raw = String(value).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
};

const localDayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const calendarStatus = (sessions, dateKey, todayKey) => {
  if (!sessions?.length) return "NO_CLASS";
  if (dateKey > todayKey) return "UPCOMING";
  if (sessions.some((session) => session.status === "PRESENT")) return "PRESENT";
  if (sessions.some((session) => session.status === "LATE")) return "LATE";
  if (sessions.every((session) => session.status === "EXCUSED")) return "EXCUSED";
  if (sessions.some((session) => session.status === "ABSENT")) return "ABSENT";
  return "SCHEDULED";
};

const calendarStyles = {
  PRESENT: "border-emerald-200 bg-emerald-50 text-emerald-800",
  LATE: "border-amber-200 bg-amber-50 text-amber-800",
  ABSENT: "border-rose-200 bg-rose-50 text-rose-800",
  EXCUSED: "border-blue-200 bg-blue-50 text-blue-800",
  UPCOMING: "border-slate-200 bg-slate-50 text-slate-500",
  SCHEDULED: "border-orange-200 bg-orange-50 text-orange-800",
  NO_CLASS: "border-slate-100 bg-white text-slate-500",
};

const calendarLabels = { PRESENT: "Present", LATE: "Late", ABSENT: "Absent", EXCUSED: "Excused", UPCOMING: "Upcoming", SCHEDULED: "Scheduled", NO_CLASS: "No class" };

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
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState("");

  const fetchAttendance = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    queueMicrotask(() => { void fetchAttendance(); });
  }, [fetchAttendance]);

  const overall = data?.overall || {
    total_sessions: 0,
    attended_sessions: 0,
    absent_sessions: 0,
    overall_percentage: 0,
  };
  const total = overall.total_sessions;
  const pct = overall.overall_percentage;

  const sessionDays = useMemo(() => {
    const grouped = new Map();
    for (const course of data?.courses || []) {
      for (const session of course.sessions || []) {
        const key = dayKey(session.session_date);
        if (!key) continue;
        grouped.set(key, [...(grouped.get(key) || []), { ...session, course_title: course.course_title }]);
      }
    }
    return grouped;
  }, [data]);

  const monthDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const dayCount = new Date(year, month + 1, 0).getDate();
    return [...Array(firstWeekday).fill(null), ...Array.from({ length: dayCount }, (_, index) => new Date(year, month, index + 1))];
  }, [calendarMonth]);

  const todayKey = localDayKey(new Date());
  const monthPrefix = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}`;
  const monthSessions = [...sessionDays.entries()].filter(([key]) => key.startsWith(monthPrefix)).flatMap(([, sessions]) => sessions);
  const monthAttended = monthSessions.filter((session) => ["PRESENT", "LATE"].includes(session.status)).length;
  const monthAbsent = monthSessions.filter((session) => session.status === "ABSENT").length;
  const selectedSessions = selectedDay ? sessionDays.get(selectedDay) || [] : [];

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

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-orange-100 p-3 text-orange-600"><FaCalendarAlt /></span>
            <div><h3 className="text-xl font-black text-slate-900">Attendance calendar</h3><p className="text-sm text-slate-500">Lecture attendance by date for your enrolled courses.</p></div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous month" onClick={() => setCalendarMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))} className="rounded-lg border border-slate-200 p-2.5 text-slate-700 hover:bg-slate-50"><FaChevronLeft /></button>
            <span className="min-w-36 text-center font-bold text-slate-900">{calendarMonth.toLocaleDateString([], { month: "long", year: "numeric" })}</span>
            <button type="button" aria-label="Next month" onClick={() => setCalendarMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))} className="rounded-lg border border-slate-200 p-2.5 text-slate-700 hover:bg-slate-50"><FaChevronRight /></button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold uppercase text-slate-500">Lectures this month</p><p className="mt-1 text-xl font-black text-slate-900">{monthSessions.length}</p></div>
          <div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs font-bold uppercase text-emerald-700">Attended</p><p className="mt-1 text-xl font-black text-emerald-800">{monthAttended}</p></div>
          <div className="rounded-xl bg-rose-50 p-3"><p className="text-xs font-bold uppercase text-rose-700">Missed</p><p className="mt-1 text-xl font-black text-rose-800">{monthAbsent}</p></div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="py-2 text-center text-[11px] font-black uppercase tracking-wide text-slate-500 sm:text-xs">{day}</div>)}
          {monthDays.map((date, index) => {
            if (!date) return <div key={`blank-${index}`} aria-hidden="true" />;
            const key = localDayKey(date);
            const sessions = sessionDays.get(key) || [];
            const status = calendarStatus(sessions, key, todayKey);
            const isSelected = selectedDay === key;
            return <button key={key} type="button" onClick={() => setSelectedDay(isSelected ? "" : key)} aria-pressed={isSelected} className={`min-h-[76px] rounded-xl border p-2 text-left transition hover:-translate-y-0.5 hover:shadow-sm sm:min-h-[94px] sm:p-3 ${calendarStyles[status]} ${isSelected ? "ring-2 ring-orange-500 ring-offset-1" : ""}`}>
              <span className="text-sm font-black">{date.getDate()}</span>
              <span className="mt-2 block truncate rounded-full bg-white/80 px-1.5 py-1 text-center text-[10px] font-bold sm:text-xs">{calendarLabels[status]}</span>
              {sessions.length > 1 && <span className="mt-1 block text-center text-[10px] opacity-75">{sessions.length} lectures</span>}
            </button>;
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-slate-600">
          {["PRESENT", "LATE", "ABSENT", "EXCUSED", "UPCOMING", "NO_CLASS"].map((status) => <span key={status} className="inline-flex items-center gap-1.5"><i className={`h-2.5 w-2.5 rounded-full border ${calendarStyles[status].split(" ").slice(0, 2).join(" ")}`} />{calendarLabels[status]}</span>)}
        </div>
        {selectedDay && <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4"><h4 className="font-bold text-slate-900">{new Date(`${selectedDay}T12:00:00`).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h4>{selectedSessions.length ? <div className="mt-3 space-y-2">{selectedSessions.map((session, index) => <div key={session.session_id || `${session.course_title}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-sm"><span><strong>{session.course_title}</strong><span className="text-slate-500"> · {session.session_title || "Class session"}</span></span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusBadges[session.status] || "bg-slate-100 text-slate-600"}`}>{session.status}</span></div>)}</div> : <p className="mt-2 text-sm text-slate-500">No recorded class for this date.</p>}</div>}
      </section>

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
