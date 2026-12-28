import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FaBookOpen, FaBuilding, FaCalendarCheck, FaCheck, FaChevronDown, FaClipboardList, FaCreditCard, FaExchangeAlt, FaExclamationTriangle, FaExternalLinkAlt, FaEye, FaEyeSlash, FaGraduationCap, FaHistory, FaLayerGroup, FaPaperPlane, FaPlus, FaSearch, FaSpinner, FaSyncAlt, FaTag, FaTimes, FaTrashAlt, FaUserCheck, FaUserGraduate, FaUserShield, FaUserTie, FaUserTimes, FaUsers, FaBan, FaCheckCircle } from "react-icons/fa";
import { getOperationsOverview, getAdminAuditLogs, getDeletedRecords, retryFailedNotifications } from "../../service/adminService";
import { getStudentLeaveRequests, reviewStudentLeaveRequest } from "../../service/leaveService";
import { getMentorUnavailability, addMentorUnavailability, removeMentorUnavailability } from "../../service/mentorService";
import { formatCoursePrice, getCoursePricing } from "../../utils/coursePricing";
import { formatCourseDuration } from "../../utils/courseDuration";
import { MiniMetric, MetricCard, CollegeList, ActionButtons, CollegeDetails, UserTable, Pagination, TextInput, SelectInput, SearchBox, StatusBadge, InfoBox, EmptyState, Panel } from "./AdminDashboardWidgets";
import { StudentMiniTable } from "./AdminDashboardWidgets";
import { FormHeader, FormField, SelectField, TextAreaField, SubmitButton } from "./AdminDashboardFormFields";
import { CourseTable } from "./AdminDashboardCourseComponents";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const isActiveMentor = (mentor) => mentor?.is_active !== false && mentor?.user?.is_active !== false;
export const HeroPanel = ({ isSuperadmin }) => (
  <section className="relative overflow-hidden rounded-3xl bg-slate-900 p-7 text-white shadow-xl sm:p-10">
    <div aria-hidden="true" className="absolute -right-20 -top-24 h-80 w-80 rounded-full border-[28px] border-orange-500/70" />
    <div className="relative">
      <span className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-2 text-xs font-black text-slate-900">
        <FaUserShield /> LIVE {isSuperadmin ? "SUPERADMIN" : "ADMIN"} OPERATIONS
      </span>
      <h2 className="mt-6 max-w-2xl text-3xl font-black sm:text-5xl">
        {isSuperadmin ? "Academy Control Dashboard" : "College Partner Dashboard"}
      </h2>
      <p className="mt-3 max-w-2xl text-lg text-slate-300">
        {isSuperadmin
          ? "Monitor administrators, colleges, mentors, and student enrollment across the academy."
          : "Monitor academy-wide college onboarding, mentors, and student enrollment."}
      </p>
    </div>
  </section>
);

const MetricGroup = ({ title, description, icon, metrics }) => (
  <section>
    <div className="mb-4 flex items-center gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-lg text-orange-400">{icon}</div>
      <div>
        <h3 className="text-2xl font-black text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {metrics.map((metric) => (
        <MetricCard key={metric.label} {...metric} />
      ))}
    </div>
  </section>
);

const CoursesAndBatchesSection = ({ activeBatches, courses, batches, onOpenBatch, onOpenCourse }) => (
  <Panel>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-xl text-slate-900">
          <FaLayerGroup />
        </div>
        <div>
          <h3 className="text-xl font-black">Courses and Batches</h3>
          <p className="text-sm text-slate-500">Batches grouped by course, with student counts and mentor details.</p>
        </div>
      </div>
      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm">
        <span className="font-semibold text-blue-700">Active Batches</span>
        <span className="ml-3 text-xl font-black text-blue-900">{activeBatches ?? "—"}</span>
      </div>
    </div>

    {courses.length ? (
      <div className="space-y-6">
        {courses.map((course) => {
          const courseBatches = batches.filter((batch) =>
            String(batch.course_id ?? batch.course?.id) === String(course.id)
          );
          return (
            <section key={course.id} className="border-t border-slate-100 pt-5 first:border-0 first:pt-0">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-lg font-bold text-slate-900">{course.title}</h4>
                  <p className="text-xs text-slate-500">
                    {course.category || "Course"} | {courseBatches.length} batches
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCourse(course.id)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                >
                  View course batches
                </button>
              </div>
              {courseBatches.length ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {courseBatches.map((batch) => (
                    <button
                      key={batch.id}
                      type="button"
                      onClick={() => onOpenBatch(batch)}
                      className="rounded-2xl border-t-4 border-orange-500 bg-white p-5 text-left shadow-lg transition hover:-translate-y-1 hover:shadow-2xl focus:outline-hidden focus:ring-2 focus:ring-orange-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h5 className="font-bold text-slate-900">{batch.batch_name || "Unnamed batch"}</h5>
                          <p className="mt-1 text-xs text-slate-500">{batch.batch_timing || "Timing not set"}</p>
                        </div>
                        <StatusBadge status={batch.status} />
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                        <div>
                          <p className="text-slate-400">Students</p>
                          <p className="mt-0.5 font-bold text-slate-800">
                            {Number(batch.student_count ?? batch.enrollment_count ?? batch.enrollments?.length ?? 0)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Mentor</p>
                          <p
                            className="mt-0.5 truncate font-bold text-slate-800"
                            title={batch.mentor ? fullName(batch.mentor) || batch.mentor.email : undefined}
                          >
                            {batch.mentor ? fullName(batch.mentor) || batch.mentor.email : "Unassigned"}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Start date</p>
                          <p className="mt-0.5 font-semibold text-slate-700">
                            {batch.start_date ? new Date(batch.start_date).toLocaleDateString() : "Not set"}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Capacity</p>
                          <p className="mt-0.5 font-semibold text-slate-700">{batch.max_capacity ?? 50} seats</p>
                        </div>
                      </div>
                      <p className="mt-3 text-right text-xs font-bold text-orange-700">View batch details</p>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState text="No batches created for this course yet." />
              )}
            </section>
          );
        })}
      </div>
    ) : (
      <EmptyState text="No courses found." />
    )}
  </Panel>
);

export const MetricSection = ({ metrics, courses, batches, onOpenBatch, onOpenCourse }) => (
  <div className="space-y-10">
    <MetricGroup
      title="Admins"
      description="Administrator accounts across the academy."
      icon={<FaUserShield />}
      metrics={[
        { label: "Total Admins", value: metrics.admins, icon: <FaUserShield />, tone: "blue" },
        { label: "Active Admins", value: metrics.activeAdmins, icon: <FaUserCheck />, tone: "green" },
        { label: "Inactive Admins", value: metrics.inactiveAdmins, icon: <FaUserTimes />, tone: "rose" },
      ]}
    />
    <MetricGroup
      title="Colleges"
      description="Active colleges have at least one enrolled or in-progress cohort student; individual enrollments are excluded."
      icon={<FaBuilding />}
      metrics={[
        { label: "Total Colleges", value: metrics.total, icon: <FaBuilding />, tone: "blue" },
        { label: "Active Colleges", value: metrics.activeColleges, icon: <FaCheckCircle />, tone: "green" },
        { label: "Pending Colleges", value: metrics.pending, icon: <FaClipboardList />, tone: "amber" },
        { label: "Approved Colleges", value: metrics.approved, icon: <FaCheck />, tone: "green" },
        { label: "Rejected Colleges", value: metrics.rejected, icon: <FaUserTimes />, tone: "rose" },
      ]}
    />
    <MetricGroup
      title="Mentors"
      description="Mentor account activity across the academy."
      icon={<FaUsers />}
      metrics={[
        { label: "Total Mentors", value: metrics.mentors, icon: <FaUsers />, tone: "blue" },
        { label: "Active Mentors", value: metrics.activeMentors, icon: <FaUserCheck />, tone: "green" },
        { label: "Inactive Mentors", value: metrics.inactiveMentors, icon: <FaUserTimes />, tone: "rose" },
      ]}
    />
    <MetricGroup
      title="Students"
      description="Student accounts and active learning participation."
      icon={<FaUserGraduate />}
      metrics={[
        { label: "Student Accounts", value: metrics.students, icon: <FaUserGraduate />, tone: "rose" },
        { label: "Enrolled Students", value: metrics.enrolledStudents, icon: <FaGraduationCap />, tone: "green" },
      ]}
    />
    <CoursesAndBatchesSection
      activeBatches={metrics.activeBatches}
      courses={courses}
      batches={batches}
      onOpenBatch={onOpenBatch}
      onOpenCourse={onOpenCourse}
    />
  </div>
);

export const AdminDataPanel = ({ admins, onOpenAdmin }) => (
  <Panel>
    <div className="mb-6 flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-xl text-slate-900">
        <FaUserShield />
      </div>
      <div>
        <h3 className="text-2xl font-black">Admin Data</h3>
        <p className="text-slate-500">Admins and superadmins currently in the system.</p>
      </div>
    </div>
    <UserTable users={admins} onOpenUser={onOpenAdmin} />
  </Panel>
);

export const MentorDataPanel = ({ mentors, onOpenMentor, onSyncRoster }) => (
  <Panel>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-xl text-slate-900">
        <FaUsers />
      </div>
      <div>
        <h3 className="text-2xl font-black">Mentor Data</h3>
        <p className="text-slate-500">Manage mentor profiles, contact details, expertise, account status and batch assignments.</p>
      </div>
      </div>
      <button
        type="button"
        onClick={async (event) => {
          const button = event.currentTarget;
          button.disabled = true;
          try {
            await onSyncRoster();
            toast.success("Academy mentor profiles are ready. Review their status and assign active mentors to batches.");
          } catch (error) {
            toast.error(error.message || "Could not prepare the mentor roster");
          } finally {
            button.disabled = false;
          }
        }}
        className="rounded-xl bg-orange-500 px-5 py-3 font-bold text-slate-950 transition hover:bg-orange-400 disabled:opacity-60"
      >
        Add / Sync Academy Mentor Roster
      </button>
    </div>
    <p className="mb-4 rounded-xl bg-orange-50 px-4 py-3 text-sm text-slate-700">Roster includes Aditya Kumar, Souparna Paul, N. Sovna Nayak, Pratibha Chaurasiya, Sheetal Moharana, Pravesh Yadav, Swaraj Basu and Aniket Kumar. New profiles start inactive until the owner enables them.</p>
    <UserTable users={mentors} emptyText="No mentors found." onOpenUser={onOpenMentor} />
  </Panel>
);

const mentorUserId = (mentor) => mentor?.user?.id || mentor?.user_id || mentor?.id;
const mentorDisplayName = (mentor) => fullName(mentor?.user || mentor) || mentor?.user?.email || mentor?.email || "Mentor";

export const MentorAvailabilityPanel = ({ mentors = [] }) => {
  const availableMentors = mentors.filter((mentor) => mentorUserId(mentor));
  const [mentorId, setMentorId] = useState("");
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ start_date: "", end_date: "", reason: "" });
  const [loading, setLoading] = useState(false);
  const selectedMentor = availableMentors.find((mentor) => String(mentorUserId(mentor)) === String(mentorId));

  useEffect(() => {
    if (!mentorId && availableMentors.length) setMentorId(String(mentorUserId(availableMentors[0])));
  }, [mentorId, availableMentors]);

  const load = async () => {
    if (!mentorId) { setItems([]); return; }
    setLoading(true);
    try { setItems(await getMentorUnavailability(mentorId)); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not load mentor leave dates"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [mentorId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.start_date || !form.end_date) return toast.error("Select a leave date range");
    setLoading(true);
    try {
      await addMentorUnavailability(mentorId, form);
      toast.success("Mentor leave dates saved. Conflicting live classes are blocked.");
      setForm({ start_date: "", end_date: "", reason: "" });
      await load();
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Could not save mentor leave dates"); }
    finally { setLoading(false); }
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove leave dates ${item.start_date} to ${item.end_date}?`)) return;
    try { await removeMentorUnavailability(mentorId, item.id); toast.success("Leave record removed"); await load(); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not remove leave record"); }
  };

  return <Panel>
    <div className="mb-6"><h3 className="text-2xl font-black">Mentor availability &amp; leave</h3><p className="mt-1 text-slate-500">Record planned leave. The scheduler blocks classes that overlap leave or another scheduled class.</p></div>
    {!availableMentors.length ? <p className="rounded-xl bg-amber-50 p-4 text-amber-800">No mentor profiles are available yet.</p> : <>
      <label className="mb-5 block max-w-xl text-sm font-semibold text-slate-700">Mentor<select value={mentorId} onChange={(event) => setMentorId(event.target.value)} className="mt-1 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 outline-none focus:border-orange-500">{availableMentors.map((mentor) => <option key={mentorUserId(mentor)} value={mentorUserId(mentor)}>{mentorDisplayName(mentor)}</option>)}</select></label>
      <form onSubmit={submit} className="mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">Leave starts<input required type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} className="mt-1 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 outline-none focus:border-orange-500" /></label>
        <label className="text-sm font-semibold text-slate-700">Leave ends<input required type="date" min={form.start_date || undefined} value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} className="mt-1 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 outline-none focus:border-orange-500" /></label>
        <label className="text-sm font-semibold text-slate-700 md:col-span-2">Reason (optional)<input maxLength={500} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} className="mt-1 block w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 outline-none focus:border-orange-500" placeholder="Planned leave or unavailable dates" /></label>
        <button disabled={loading} className="rounded-full bg-orange-500 px-5 py-3 font-black text-slate-900 disabled:opacity-60 md:col-span-2">{loading ? "Saving…" : "Save unavailable dates"}</button>
      </form>
      <h4 className="mb-3 font-bold">Recorded leave dates</h4>
      {loading && !items.length ? <p className="text-slate-500">Loading…</p> : items.length ? <div className="space-y-2">{items.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"><div><strong>{item.start_date} – {item.end_date}</strong><p className="text-sm text-slate-500">{item.reason || "No reason provided"}</p></div><button type="button" onClick={() => remove(item)} className="rounded-lg border border-rose-200 px-3 py-2 font-semibold text-rose-700">Remove</button></div>)}</div> : <p className="text-slate-500">No leave dates recorded for {mentorDisplayName(selectedMentor)}.</p>}
    </>}
  </Panel>;
};

export const StudentLeaveRequestsPanel = () => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const load = async () => {
    setLoading(true);
    try { setItems(await getStudentLeaveRequests(status)); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not load student leave requests'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [status]);
  const review = async (item, decision) => {
    const review_note = window.prompt(`${decision === 'APPROVED' ? 'Approval' : 'Rejection'} note (optional):`, item.review_note || '');
    if (review_note === null) return;
    setBusyId(item.id);
    try { await reviewStudentLeaveRequest(item.id, { status: decision, review_note }); toast.success(`Request ${decision.toLowerCase()}`); await load(); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not review request'); }
    finally { setBusyId(null); }
  };
  const studentName = (student) => [student?.first_name, student?.middle_name, student?.last_name].filter(Boolean).join(' ') || 'Student';
  return <Panel>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-2xl font-black">Student leave requests</h3><p className="mt-1 text-slate-500">Review date ranges, approve or reject requests, and keep the student informed by email. Approved leave excuses existing absences for those class dates.</p></div><div className="flex gap-2"><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 outline-none focus:border-orange-500 font-semibold"><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="CANCELLED">Cancelled</option><option value="ALL">All requests</option></select><button onClick={load} className="rounded-full bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-700">Refresh</button></div></div>
    {loading ? <div className="p-8 text-center text-slate-500">Loading requests…</div> : !items.length ? <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">No {status.toLowerCase()} leave requests.</div> : <div className="space-y-3">{items.map((item) => <article key={item.id} className="rounded-2xl border-l-8 border-orange-500 bg-white p-4 shadow-md sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h4 className="text-lg font-extrabold text-slate-900">{studentName(item.student)}</h4><span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">{item.leave_type}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : item.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : item.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span></div><p className="mt-1 text-sm text-slate-500">{item.student?.email || 'No email'} · {item.enrollment?.course?.title || 'All courses'}</p><p className="mt-3 font-bold text-slate-800">{item.start_date} – {item.end_date}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.reason}</p>{item.review_note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><b>Review note:</b> {item.review_note}{item.reviewer_name ? ` · ${item.reviewer_name}` : ''}</p>}<p className="mt-3 text-xs text-slate-400">Submitted {item.created_at ? new Date(item.created_at).toLocaleString() : ''}</p></div>{item.status === 'PENDING' && <div className="flex shrink-0 gap-2"><button disabled={busyId === item.id} onClick={() => review(item, 'APPROVED')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Approve</button><button disabled={busyId === item.id} onClick={() => review(item, 'REJECTED')} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-60">Reject</button></div>}</div></article>)}</div>}
  </Panel>;
};

export const OperationsPanel = () => {
  const [overview, setOverview] = useState(null);
  const [logs, setLogs] = useState([]);
  const [deleted, setDeleted] = useState({ users: [], courses: [], batches: [] });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      const [ops, audit, records] = await Promise.all([getOperationsOverview(), getAdminAuditLogs({ page: 1, limit: 25 }), getDeletedRecords()]);
      setOverview(ops); setLogs(audit.items || []); setDeleted(records || { users: [], courses: [], batches: [] });
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Could not load operations overview"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const retryEmails = async () => {
    setWorking(true);
    try { const result = await retryFailedNotifications(); toast.success(`Retried ${result.requeued || 0} failed notification(s)`); await load(); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not retry emails"); }
    finally { setWorking(false); }
  };

  const restore = async (type, record) => {
    const label = record.first_name ? `${record.first_name} ${record.last_name || ""}`.trim() : record.title || record.batch_name;
    if (!window.confirm(`Restore ${label}?`)) return;
    setWorking(true);
    try {
      if (type === "user") await updateUserStatus(record.id, { is_deleted: false, is_active: true });
      else if (type === "course") await updateCourseStatus(record.id, { is_deleted: false, is_active: true });
      else await updateBatchStatus(record.id, { is_deleted: false, status: "ACTIVE" });
      toast.success(`${label} restored`); await load();
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Could not restore record"); }
    finally { setWorking(false); }
  };

  if (loading && !overview) return <Panel><div className="flex items-center gap-2 text-slate-500"><FaSpinner className="animate-spin" />Loading operations health…</div></Panel>;
  return <div className="space-y-6">
    <Panel>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-2xl font-black">Operations health</h3><p className="mt-1 text-slate-500">Payment and email delivery queues, upcoming sessions, and active staffing.</p></div><button onClick={load} className="rounded-full bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-700">Refresh</button></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(overview?.metrics || {}).map(([key, value]) => <div key={key} className="rounded-2xl bg-slate-900 p-5"><div className="text-3xl font-black text-orange-400">{value}</div><div className="text-sm capitalize text-slate-300">{key.replaceAll("_", " ")}</div></div>)}</div>
      <div className="mt-5 space-y-2">{overview?.alerts?.length ? overview.alerts.map((alert) => <div key={alert.code} className={`rounded-xl border p-3 text-sm ${alert.severity === "high" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{alert.message}</div>) : <p className="rounded-xl bg-emerald-50 p-3 text-emerald-800">No operational alerts right now.</p>}</div>
      <button disabled={working || !(overview?.metrics?.failed_emails || overview?.metrics?.pending_emails)} onClick={retryEmails} className="mt-4 rounded-full bg-orange-500 px-5 py-2 font-black text-slate-900 disabled:opacity-50">Process / retry email queue</button>
    </Panel>
    <Panel><h3 className="mb-4 text-xl font-black">Recently removed records</h3><p className="mb-4 text-sm text-slate-500">Restore requires confirmation. Restored accounts and courses are enabled; batches return to active status.</p>
      {[['users', 'user', 'Users'], ['courses', 'course', 'Courses'], ['batches', 'batch', 'Batches']].map(([key, type, title]) => <div key={key} className="mb-5"><h4 className="mb-2 font-bold">{title} ({deleted[key]?.length || 0})</h4>{deleted[key]?.length ? <div className="space-y-2">{deleted[key].map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3"><div><strong>{record.first_name ? `${record.first_name} ${record.last_name || ""}` : record.title || record.batch_name}</strong><p className="text-xs text-slate-500">{record.email || record.role || record.category || `ID ${record.id}`}</p></div><button disabled={working} onClick={() => restore(type, record)} className="rounded-lg border border-emerald-200 px-3 py-2 font-semibold text-emerald-700 disabled:opacity-50">Restore</button></div>)}</div> : <p className="text-sm text-slate-500">None</p>}</div>)}
    </Panel>
    <Panel><h3 className="mb-4 text-xl font-black">Admin audit trail</h3>{logs.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="bg-slate-900 text-white"><th className="p-3">When</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Result</th><th className="p-3">IP</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id} className="border-b border-slate-100"><td className="p-3">{new Date(log.created_at).toLocaleString()}</td><td className="p-3">{log.actor_role} #{log.actor_user_id}</td><td className="p-3">{log.action}</td><td className="p-3">{log.response_status}</td><td className="p-3">{log.ip_address || "—"}</td></tr>)}</tbody></table></div> : <p className="text-slate-500">No admin changes have been recorded yet.</p>}</Panel>
  </div>;
};

export const CourseDataPanel = ({ courses, onOpenCourse, isSuperadmin, onEditPricing, onEditDuration }) => (
  <Panel>
    <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-xl text-slate-900">
          <FaBookOpen />
        </div>
        <div>
          <h3 className="text-2xl font-black">Course Data</h3>
          <p className="text-slate-500">Existing courses available for individual enrollment and batch creation.</p>
        </div>
      </div>
      {isSuperadmin && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 border border-purple-200 px-3 py-1 text-xs font-bold text-purple-700 shadow-2xs">
          <FaTag className="text-[10px]" />
          Superadmin: Pricing, Discounts &amp; Duration Enabled
        </span>
      )}
    </div>
    <CourseTable courses={courses} onOpenCourse={onOpenCourse} isSuperadmin={isSuperadmin} onEditPricing={onEditPricing} onEditDuration={onEditDuration} />
  </Panel>
);

export const BatchDataPanel = ({
  batches,
  mentors,
  courses,
  initialFilterCourse = "",
  initialSearchTerm = "",
  onManageMentors,
  onViewRoster,
  onOpenBatch,
  onRefresh,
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

  return (
    <Panel>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-xl text-slate-900">
            <FaLayerGroup />
          </div>
          <div>
            <h3 className="text-2xl font-black text-slate-900">Batch Management &amp; Teachers</h3>
            <p className="text-slate-500 text-sm">
              Manage instructors, substitute coverage, and view student allocations across academy batches.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
          >
            <option value="">All Courses</option>
            {courses?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              placeholder="Search batches..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-medium text-slate-700 shadow-2xs placeholder:text-slate-400 focus:border-orange-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      <BatchTable
        batches={filteredBatches}
        onManageMentors={onManageMentors}
        onViewRoster={onViewRoster}
        onOpenBatch={onOpenBatch}
      />
    </Panel>
  );
};

export const AdminFormPanel = ({ form, errors, loading, imageFile, onImageChange, onChange, onSubmit }) => (
  <Panel>
    <FormHeader icon={<FaUserShield />} title="Add Admin" text="Create an admin account for academy operations." />
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-3">
        <FormField label="First Name" name="first_name" value={form.first_name} error={errors.first_name} onChange={onChange} required />
        <FormField label="Middle Name" name="middle_name" value={form.middle_name} error={errors.middle_name} onChange={onChange} />
        <FormField label="Last Name" name="last_name" value={form.last_name} error={errors.last_name} onChange={onChange} />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Email" type="email" name="email" value={form.email} error={errors.email} onChange={onChange} required />
        <FormField label="Phone Number" name="phone_number" value={form.phone_number} error={errors.phone_number} onChange={onChange} required />
        <FormField label="Password" type="password" name="password" value={form.password} error={errors.password} onChange={onChange} required />
        <FormField label="Confirm Password" type="password" name="confirm_password" value={form.confirm_password} error={errors.confirm_password} onChange={onChange} required />
        <FormField label="Department" name="department" value={form.department} error={errors.department} onChange={onChange} required />
      </div>
      <RequiredImageField label="Admin Profile Image" imageFile={imageFile} error={errors.profile_image} onChange={onImageChange} />
      <SubmitButton loading={loading} text="Create Admin" />
    </form>
  </Panel>
);

export const MentorFormPanel = ({ form, errors, loading, imageFile, onImageChange, onChange, onSubmit }) => (
  <Panel>
    <FormHeader icon={<FaUsers />} title="Add Mentor" text="Create a mentor account and profile." />
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-3">
        <FormField label="First Name" name="first_name" value={form.first_name} error={errors.first_name} onChange={onChange} required />
        <FormField label="Middle Name" name="middle_name" value={form.middle_name} error={errors.middle_name} onChange={onChange} />
        <FormField label="Last Name" name="last_name" value={form.last_name} error={errors.last_name} onChange={onChange} />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Email" type="email" name="email" value={form.email} error={errors.email} onChange={onChange} required />
        <FormField label="Phone Number" name="phone_number" value={form.phone_number} error={errors.phone_number} onChange={onChange} />
        <FormField label="Password" type="password" name="password" value={form.password} error={errors.password} onChange={onChange} required />
        <FormField label="Confirm Password" type="password" name="confirm_password" value={form.confirm_password} error={errors.confirm_password} onChange={onChange} required />
      </div>
      <FormField label="Subjects" name="subjects_text" value={form.subjects_text} error={errors.subjects} onChange={onChange} placeholder="Frontend, Backend, Database" required />
      <TextAreaField label="Bio" name="bio" value={form.bio} error={errors.bio} onChange={onChange} />
      <RequiredImageField label="Mentor Profile Image" imageFile={imageFile} error={errors.profile_image} onChange={onImageChange} />
      <SubmitButton loading={loading} text="Create Mentor" />
    </form>
  </Panel>
);

const RequiredImageField = ({ label, imageFile, error, onChange }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-semibold text-slate-700">
      {label} <span className="text-rose-500">*</span>
    </span>
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      required
      onChange={(event) => onChange(event.target.files?.[0] || null)}
      className={`w-full rounded-xl border px-4 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:text-white ${
        error ? "border-rose-400" : "border-slate-200"
      }`}
      aria-invalid={Boolean(error)}
    />
    {imageFile && <p className="mt-1 text-xs text-emerald-600">Selected: {imageFile.name}</p>}
    <p className="mt-1 text-xs text-slate-500">JPEG, PNG, or WebP; up to 5 MB.</p>
    {error && <p className="mt-1 text-xs font-medium text-rose-500">{error}</p>}
  </label>
);

export const CourseFormPanel = ({ form, errors, loading, onChange, onSubmit }) => (
  <Panel>
    <FormHeader icon={<FaBookOpen />} title="Add Course" text="Create a course before assigning batches." />
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField label="Title" name="title" value={form.title} error={errors.title} onChange={onChange} required />
        <FormField label="Slug" name="slug" value={form.slug} error={errors.slug} onChange={onChange} placeholder="optional" />
        <SelectField label="Category" name="category" value={form.category} error={errors.category} onChange={onChange}>
          <option value="FRONTEND">Frontend</option>
          <option value="BACKEND">Backend</option>
          <option value="DATABASE">Database</option>
          <option value="FULLSTACK">Fullstack</option>
          <option value="DEVOPS">Devops</option>
          <option value="AI_ML">AI/ML</option>
        </SelectField>
        <FormField label="Duration Weeks" type="number" name="duration_weeks" value={form.duration_weeks} error={errors.duration_weeks} onChange={onChange} required />
        <FormField label="Thumbnail URL" name="thumbnail_url" value={form.thumbnail_url} error={errors.thumbnail_url} onChange={onChange} />
        <FormField
          label="Google Classroom Link"
          name="google_classroom_link"
          value={form.google_classroom_link || ""}
          error={errors.google_classroom_link}
          onChange={onChange}
          placeholder="https://classroom.google.com/c/..."
        />
      </div>
      <TextAreaField label="Description" name="description" value={form.description} error={errors.description} onChange={onChange} />
      <SubmitButton loading={loading} text="Create Course" />
    </form>
  </Panel>
);

export const BatchFormPanel = ({ form, errors, loading, courses, mentors, batches, onChange, onSubmit }) => (
  <Panel>
    <FormHeader icon={<FaLayerGroup />} title="Add Batch" text="Assign a course batch to a mentor." />
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <SelectField label="Course" name="course_id" value={form.course_id} error={errors.course_id} onChange={onChange} required>
          <option value="">Select course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </SelectField>
        <SelectField label="Mentor" name="mentor_id" value={form.mentor_id} error={errors.mentor_id} onChange={onChange} required>
          <option value="">Select mentor</option>
          {mentors.filter(isActiveMentor).map((mentor) => (
            <option key={mentor.id} value={mentor.id}>{fullName(mentor) || mentor.email}</option>
          ))}
        </SelectField>
        <FormField label="Batch Name" name="batch_name" value={form.batch_name} error={errors.batch_name} onChange={onChange} required />
        <SelectField label="Batch Timing" name="batch_timing" value={form.batch_timing} error={errors.batch_timing} onChange={onChange}>
          <option value="MORNING">Morning</option>
          <option value="AFTERNOON">Afternoon</option>
          <option value="EVENING">Evening</option>
          <option value="NIGHT">Night</option>
        </SelectField>
        <FormField label="Start Date" type="date" name="start_date" value={form.start_date} error={errors.start_date} onChange={onChange} />
        <FormField label="End Date" type="date" name="end_date" value={form.end_date} error={errors.end_date} onChange={onChange} />
        <SelectField label="Status" name="status" value={form.status} error={errors.status} onChange={onChange}>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </SelectField>
      </div>
      <SubmitButton loading={loading} text="Create Batch" />
    </form>
    <div className="mt-8">
      <h4 className="mb-4 text-lg font-bold">Current Batches</h4>
      <BatchTable batches={batches} />
    </div>
  </Panel>
);

export const BatchTable = ({ batches, onManageMentors, onViewRoster, onOpenBatch }) =>
  batches.length ? (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-900 text-xs font-bold uppercase text-white">
          <tr>
            <th className="py-3 px-4">Batch Details</th>
            <th className="py-3 px-4">Course</th>
            <th className="py-3 px-4">Primary Instructor</th>
            <th className="py-3 px-4">Substitute Coverage</th>
            <th className="py-3 px-4">Students</th>
            <th className="py-3 px-4">Status</th>
            {(onManageMentors || onViewRoster || onOpenBatch) && <th className="py-3 px-4 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {batches.map((batch) => {
            const activeSub = (batch.substitutes || []).find((s) => s.status === "ACTIVE") || batch.substitutes?.[0];
            const studentCount = batch.student_count ?? batch.enrollment_count ?? batch.enrollments?.length ?? 0;

            return (
              <tr key={batch.id} className="hover:bg-slate-50/70 transition">
                <td className="py-3.5 px-4 font-semibold text-slate-900">
                  <div
                    onClick={() => onOpenBatch?.(batch)}
                    className={`text-sm font-bold ${onOpenBatch ? "cursor-pointer text-orange-600 hover:underline" : "text-slate-900"}`}
                  >
                    {batch.batch_name}
                  </div>
                  <div className="mt-0.5 inline-flex items-center gap-1.5">
                    <span className="rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-700 border border-orange-200">
                      {batch.batch_timing} BATCH
                    </span>
                    {batch.start_date && (
                      <span className="text-[11px] text-slate-400">
                        Starts {new Date(batch.start_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </td>

                <td className="py-3.5 px-4 text-slate-600">
                  <div className="font-semibold text-slate-900">{batch.course?.title || "N/A"}</div>
                  <div className="text-xs text-slate-400">{batch.course?.category || "Course"}</div>
                </td>

                <td className="py-3.5 px-4">
                  {batch.mentor ? (
                    <div>
                      <div className="font-semibold text-slate-800 text-sm">
                        {fullName(batch.mentor) || batch.mentor.email}
                      </div>
                      <div className="text-xs text-slate-500">{batch.mentor.email}</div>
                    </div>
                  ) : (
                    <span className="text-xs text-rose-500 font-semibold">Unassigned</span>
                  )}
                </td>

                <td className="py-3.5 px-4">
                  {activeSub && activeSub.status === "ACTIVE" ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                        {fullName(activeSub.substitute_mentor) || activeSub.substitute_mentor?.email || "Substitute"}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {activeSub.start_date?.slice(0, 10)} to {activeSub.end_date?.slice(0, 10)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">None Active</span>
                  )}
                </td>

                <td className="py-3.5 px-4">
                  <button
                    type="button"
                    onClick={() => onViewRoster?.(batch)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700 transition"
                  >
                    <span>{studentCount} Students</span>
                    <FaEye className="text-slate-400 text-[10px]" />
                  </button>
                </td>

                <td className="py-3.5 px-4">
                  <StatusBadge status={batch.status} />
                </td>

                {(onManageMentors || onViewRoster || onOpenBatch) && (
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      {onOpenBatch && (
                        <button
                          type="button"
                          onClick={() => onOpenBatch(batch)}
                          className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition inline-flex items-center gap-1.5"
                          title="View batch details and actions"
                        >
                          <FaEye className="text-slate-500 text-xs" />
                          <span>View</span>
                        </button>
                      )}
                      {onManageMentors && (
                        <button
                          type="button"
                          onClick={() => onManageMentors(batch)}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 text-xs font-bold text-indigo-700 shadow-2xs transition"
                          title="Manage primary and substitute instructors"
                        >
                          Manage Mentors
                        </button>
                      )}
                      {onViewRoster && (
                        <button
                          type="button"
                          onClick={() => onViewRoster(batch)}
                          className="rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 px-2.5 py-1.5 text-xs font-bold text-orange-700 shadow-2xs transition"
                          title="View enrolled students roster"
                        >
                          Roster
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState text="No batches created yet." />
  );
