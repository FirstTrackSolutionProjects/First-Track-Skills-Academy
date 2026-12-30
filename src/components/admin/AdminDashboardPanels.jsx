import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { FaBookOpen, FaBuilding, FaEye, FaEyeSlash, FaLayerGroup, FaPlus, FaSearch, FaSpinner, FaSyncAlt, FaTimes, FaUserGraduate, FaUserShield, FaUserTimes, FaUsers } from "react-icons/fa";
import { getOperationsOverview, getAdminAuditLogs, getDeletedRecords, retryFailedNotifications } from "../../service/adminService";
import { getStudentLeaveRequests, reviewStudentLeaveRequest } from "../../service/leaveService";
import { getMentorUnavailability, addMentorUnavailability, removeMentorUnavailability } from "../../service/mentorService";
import { formatCoursePrice, getCoursePricing } from "../../utils/coursePricing";
import { formatCourseDuration } from "../../utils/courseDuration";
import { StatusBadge, EmptyState, Panel } from "./AdminDashboardWidgets";
import { FormHeader, FormField, SubmitButton } from "./AdminDashboardFormFields";
import { CourseTable } from "./AdminDashboardCourseComponents";
import { updateUserStatus } from "../../service/userService";
import { updateCourseStatus } from "../../service/courseService";
import { updateBatchStatus } from "../../service/batchService";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");
const isActiveMentor = (mentor) => mentor?.is_active !== false && mentor?.user?.is_active !== false;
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

const photoOf = (user) =>
  user?.profile_image_url || user?.profile_image || user?.mentor_profile?.profile_image_url || user?.mentor_profile?.profile_image || user?.admin_profile?.profile_image || "";
const emailOf = (user) => (!user?.email || user.email.startsWith("mentor-roster-") ? "" : user.email);
const headlineOf = (user) =>
  user?.mentor_profile?.designation || user?.designation || [user?.mentor_profile?.subjects].flat().filter(Boolean).join(", ") || user?.admin_profile?.department || user?.department || "";

const Avatar = ({ user }) => {
  const [failed, setFailed] = useState(false);
  const photo = photoOf(user);
  const initials = (fullName(user) || user?.email || "?").split(" ").filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("");
  return photo && !failed ? (
    <img src={photo} alt="" onError={() => setFailed(true)} className="h-16 w-16 shrink-0 rounded-2xl object-cover object-top" />
  ) : (
    <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-lg font-black text-orange-400">{initials}</span>
  );
};

const PeopleDirectory = ({ title, subtitle, users, onOpen, emptyText, action, note }) => {
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("cards");
  const activeCount = users.filter(isActiveMentor).length;
  const query = term.trim().toLowerCase();
  const visible = users.filter((user) =>
    (filter === "all" || isActiveMentor(user) === (filter === "active")) &&
    `${fullName(user)} ${emailOf(user)} ${headlineOf(user)}`.toLowerCase().includes(query));
  const tabs = [["all", "All", users.length], ["active", "Active", activeCount], ["inactive", "Inactive", users.length - activeCount]];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 p-6 sm:p-8">
        <div>
          <h3 className="text-2xl font-semibold tracking-tight text-white">{title}</h3>
          <p className="mt-1 max-w-xl text-sm text-slate-400">{subtitle}</p>
        </div>
        {action}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {tabs.map(([key, label, count]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`rounded-lg px-4 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-orange-500 ${filter === key ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {label} <span className={`ml-1 tabular-nums ${filter === key ? "text-orange-400" : "text-slate-400"}`}>{count}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {[["cards", "Cards"], ["table", "Columns"]].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)} className={`rounded-lg px-4 py-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-orange-500 ${view === key ? "bg-orange-500 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-80">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search by name, email or skill" aria-label={`Search ${title}`} className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100" />
        </div>
      </div>

      {note && <p className="text-sm text-slate-500">{note}</p>}

      {visible.length && view === "table" ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-900 text-slate-300">
              <tr>{["Name", "Role", "Email", "Status", "Action"].map((head) => <th key={head} className="px-5 py-3.5 font-medium">{head}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar user={user} />
                      <div>
                        <p className="font-semibold text-slate-900">{fullName(user) || "Unnamed"}</p>
                        <p className="text-slate-500">{headlineOf(user)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-medium capitalize text-orange-600">{String(user.role || "").toLowerCase()}</td>
                  <td className="px-5 py-3 text-slate-700">{emailOf(user) || "Not added"}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isActiveMentor(user) ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{isActiveMentor(user) ? "Active" : "Inactive"}</span>
                  </td>
                  <td className="px-5 py-3">
                    <button type="button" onClick={() => onOpen(user)} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-900 hover:bg-slate-900 hover:text-white">
                      <FaEye /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : visible.length ? (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((user) => {
            const active = isActiveMentor(user);
            const email = emailOf(user);
            return (
              <li key={user.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-xl hover:shadow-slate-900/10">
                <div className="relative h-20 bg-slate-900">
                  <span className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white">
                    <span className={`h-2 w-2 rounded-full ${active ? "bg-emerald-400" : "bg-slate-500"}`} />
                    {active ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-5 pb-5">
                  <div className="relative -mt-8 w-fit rounded-[20px] bg-white p-1">
                    <Avatar user={user} />
                  </div>
                  <h4 className="mt-3 break-words text-lg font-semibold leading-snug text-slate-900">{fullName(user) || "Unnamed"}</h4>
                  {headlineOf(user) && <p className="mt-0.5 text-sm text-slate-500">{headlineOf(user)}</p>}
                  <dl className="my-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    {user.role && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-slate-500">Role</dt>
                        <dd className="font-medium capitalize text-orange-600">{String(user.role).toLowerCase()}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Email</dt>
                      <dd className={`min-w-0 break-all text-right ${email ? "text-slate-800" : "italic text-slate-400"}`}>{email || "Not added"}</dd>
                    </div>
                  </dl>
                  <button type="button" onClick={() => onOpen(user)} className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-900 hover:bg-slate-900 hover:text-white focus-visible:ring-4 focus-visible:ring-orange-200">
                    <FaEye /> View profile
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          {users.length ? "No one matches this search or filter." : emptyText}
        </p>
      )}
    </div>
  );
};

export const AdminDataPanel = ({ admins, onOpenAdmin }) => (
  <PeopleDirectory title="Admins" subtitle="Admins and superadmins currently in the system." users={admins} onOpen={onOpenAdmin} emptyText="No admins found." />
);

export const MentorDataPanel = ({ mentors, onOpenMentor, onSyncRoster }) => {
  const [syncing, setSyncing] = useState(false);
  const sync = async () => {
    setSyncing(true);
    try {
      await onSyncRoster();
      toast.success("Academy mentor profiles are ready. Review their status and assign active mentors to batches.");
    } catch (error) {
      toast.error(error.message || "Could not prepare the mentor roster");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <PeopleDirectory
      title="Mentors"
      subtitle="Profiles, contact details, expertise and account status."
      users={mentors}
      onOpen={onOpenMentor}
      emptyText="No mentors yet. Sync the academy roster to add them."
      note="Newly synced profiles stay inactive until the owner enables them."
      action={
        <button type="button" onClick={sync} disabled={syncing} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
          <FaSyncAlt className={syncing ? "animate-spin" : ""} /> {syncing ? "Syncing…" : "Sync mentor roster"}
        </button>
      }
    />
  );
};

const mentorUserId = (mentor) => mentor?.user?.id || mentor?.user_id || mentor?.id;
const mentorDisplayName = (mentor) => fullName(mentor?.user || mentor) || mentor?.user?.email || mentor?.email || "Mentor";

export const MentorAvailabilityPanel = ({ mentors = [] }) => {
  const availableMentors = mentors.filter((mentor) => mentorUserId(mentor));
  const [mentorId, setMentorId] = useState("");
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ start_date: "", end_date: "", reason: "" });
  const [loading, setLoading] = useState(false);
  const effectiveMentorId = mentorId || (availableMentors[0] ? String(mentorUserId(availableMentors[0])) : "");
  const selectedMentor = availableMentors.find((mentor) => String(mentorUserId(mentor)) === String(effectiveMentorId));

  const load = async () => {
    if (!effectiveMentorId) return;
    setLoading(true);
    try { setItems(await getMentorUnavailability(effectiveMentorId)); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not load mentor leave dates"); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    if (!effectiveMentorId) return undefined;
    let active = true;
    getMentorUnavailability(effectiveMentorId)
      .then((data) => { if (active) setItems(data || []); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || error.message || "Could not load mentor leave dates"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [effectiveMentorId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.start_date || !form.end_date) return toast.error("Select a leave date range");
    setLoading(true);
    try {
      await addMentorUnavailability(effectiveMentorId, form);
      toast.success("Mentor leave dates saved. Conflicting live classes are blocked.");
      setForm({ start_date: "", end_date: "", reason: "" });
      await load();
    } catch (error) { toast.error(error.response?.data?.message || error.message || "Could not save mentor leave dates"); }
    finally { setLoading(false); }
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove leave dates ${item.start_date} to ${item.end_date}?`)) return;
    try { await removeMentorUnavailability(effectiveMentorId, item.id); toast.success("Leave record removed"); await load(); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Could not remove leave record"); }
  };

  const dayCount = (from, to) => Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
  const niceDate = (value) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const selectedDays = form.start_date && form.end_date && form.end_date >= form.start_date ? dayCount(form.start_date, form.end_date) : 0;
  const input = "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100";

  return (
    <div className="space-y-5">
      <header>
        <h3 className="text-xl font-bold text-slate-900">Mentor availability</h3>
        <p className="mt-1 text-sm text-slate-500">Record planned leave. Classes that overlap leave or another scheduled class are blocked.</p>
      </header>

      {!availableMentors.length ? (
        <p className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No mentor profiles are available yet.</p>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[18rem_1fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-3">
            <h4 className="px-2 py-2 text-sm font-extrabold text-slate-900">Choose a mentor</h4>
            <ul className="max-h-60 space-y-1 overflow-y-auto xl:max-h-[32rem]">
              {availableMentors.map((mentor) => {
                const id = String(mentorUserId(mentor));
                const selected = id === String(effectiveMentorId);
                return (
                  <li key={id}>
                    <button type="button" aria-pressed={selected} disabled={loading} onClick={() => { setItems([]); setMentorId(id); }} className={`w-full rounded-xl px-3 py-3 text-left text-sm font-bold disabled:cursor-wait ${selected ? "bg-orange-500 text-slate-900" : "text-slate-700 hover:bg-slate-100"}`}>
                      {mentorDisplayName(mentor)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="space-y-5">
            <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
              <h4 className="text-lg font-extrabold text-slate-900">Add leave for {mentorDisplayName(selectedMentor)}</h4>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">First day
                  <input required type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} className={input} />
                </label>
                <label className="text-sm font-semibold text-slate-700">Last day
                  <input required type="date" min={form.start_date || undefined} value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} className={input} />
                </label>
                <label className="text-sm font-semibold text-slate-700 md:col-span-2">Reason (optional)
                  <input maxLength={500} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="e.g. Family function, exam duty" className={input} />
                </label>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500">{selectedDays ? `${selectedDays} ${selectedDays === 1 ? "day" : "days"} selected` : "Select both dates."}</p>
                <button disabled={loading} className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
                  {loading ? "Please wait…" : "Save leave"}
                </button>
              </div>
            </form>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
              <h4 className="text-lg font-extrabold text-slate-900">Recorded leave</h4>
              {loading && !items.length ? (
                <p className="mt-3 text-sm text-slate-500">Loading…</p>
              ) : items.length ? (
                <ul className="mt-2 divide-y divide-slate-100">
                  {items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-4 py-4">
                      <span className="w-20 rounded-xl bg-orange-50 py-2 text-center text-sm font-black text-orange-800">
                        {dayCount(item.start_date, item.end_date)} {dayCount(item.start_date, item.end_date) === 1 ? "day" : "days"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900">{niceDate(item.start_date)} to {niceDate(item.end_date)}</p>
                        <p className="break-words text-sm text-slate-500">{item.reason || "No reason added"}</p>
                      </div>
                      <button type="button" onClick={() => remove(item)} className="rounded-xl px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50">Remove</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No leave recorded for {mentorDisplayName(selectedMentor)}.</p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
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
  useEffect(() => {
    let active = true;
    getStudentLeaveRequests(status)
      .then((data) => { if (active) setItems(data || []); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || 'Could not load student leave requests'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [status]);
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
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-2xl font-black">Student leave requests</h3><p className="mt-1 text-slate-500">Review date ranges, approve or reject requests, and keep the student informed by email. Approved leave excuses existing absences for those class dates.</p></div><div className="flex gap-2"><select value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value); }} className="rounded-xl border-2 border-slate-100 bg-slate-50 px-3 py-2.5 outline-none focus:border-orange-500 font-semibold"><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="CANCELLED">Cancelled</option><option value="ALL">All requests</option></select><button onClick={load} className="rounded-full bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-700">Refresh</button></div></div>
    {loading ? <div className="p-8 text-center text-slate-500">Loading requests…</div> : !items.length ? <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">No {status.toLowerCase()} leave requests.</div> : <div className="space-y-3">{items.map((item) => <article key={item.id} className="rounded-2xl border-l-8 border-orange-500 bg-white p-4 shadow-md sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h4 className="text-lg font-extrabold text-slate-900">{studentName(item.student)}</h4><span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">{item.leave_type}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : item.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : item.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span></div><p className="mt-1 text-sm text-slate-500">{item.student?.email || 'No email'} · {item.enrollment?.course?.title || 'All courses'}</p><p className="mt-3 font-bold text-slate-800">{item.start_date} – {item.end_date}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.reason}</p>{item.review_note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><b>Review note:</b> {item.review_note}{item.reviewer_name ? ` · ${item.reviewer_name}` : ''}</p>}<p className="mt-3 text-xs text-slate-400">Submitted {item.created_at ? new Date(item.created_at).toLocaleString() : ''}</p></div>{item.status === 'PENDING' && <div className="flex shrink-0 gap-2"><button disabled={busyId === item.id} onClick={() => review(item, 'APPROVED')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Approve</button><button disabled={busyId === item.id} onClick={() => review(item, 'REJECTED')} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-60">Reject</button></div>}</div></article>)}</div>}
  </Panel>;
};

export const OperationsPanel = () => {
  const [overview, setOverview] = useState(null);
  const [logs, setLogs] = useState([]);
  const [deleted, setDeleted] = useState({ users: [], courses: [], batches: [] });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [tab, setTab] = useState("users");

  const fetchAll = () => Promise.all([getOperationsOverview(), getAdminAuditLogs({ page: 1, limit: 25 }), getDeletedRecords()]);
  const apply = ([ops, audit, records]) => {
    setOverview(ops);
    setLogs(audit.items || []);
    setDeleted(records || { users: [], courses: [], batches: [] });
  };
  const fail = (error, fallback) => toast.error(error.response?.data?.message || error.message || fallback);

  const load = async () => {
    setLoading(true);
    try { apply(await fetchAll()); }
    catch (error) { fail(error, "Could not load operations overview"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    let active = true;
    fetchAll()
      .then((data) => { if (active) apply(data); })
      .catch((error) => { if (active) fail(error, "Could not load operations overview"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const retryEmails = async () => {
    setWorking(true);
    try { const result = await retryFailedNotifications(); toast.success(`Retried ${result.requeued || 0} failed notification(s)`); await load(); }
    catch (error) { fail(error, "Could not retry emails"); }
    finally { setWorking(false); }
  };

  const nameOf = (record) => record.first_name ? `${record.first_name} ${record.last_name || ""}`.trim() : record.title || record.batch_name || `ID ${record.id}`;

  const restore = async (type, record) => {
    const label = nameOf(record);
    if (!window.confirm(`Restore ${label}?`)) return;
    setWorking(true);
    try {
      if (type === "users") await updateUserStatus(record.id, { is_deleted: false, is_active: true });
      else if (type === "courses") await updateCourseStatus(record.id, { is_deleted: false, is_active: true });
      else await updateBatchStatus(record.id, { is_deleted: false, status: "ACTIVE" });
      toast.success(`${label} restored`);
      await load();
    } catch (error) { fail(error, "Could not restore record"); }
    finally { setWorking(false); }
  };

  if (loading && !overview) return <Panel><div className="flex items-center gap-2 text-slate-500"><FaSpinner className="animate-spin" />Loading operations health…</div></Panel>;

  const metrics = overview?.metrics || {};
  const queueKeys = ["pending_payments", "failed_payments", "pending_emails", "failed_emails"];
  const others = Object.entries(metrics).filter(([key]) => !queueKeys.includes(key));
  const card = "rounded-2xl border border-slate-200 bg-white";
  const records = deleted[tab] || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl bg-slate-900 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-white">Operations health</h3>
              <p className="mt-1 text-sm text-slate-400">Payment and email delivery queues</p>
            </div>
            <button type="button" onClick={load} disabled={loading} className="flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-50">
              <FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>

          <div className="mt-4 divide-y divide-white/10">
            {["payments", "emails"].map((queue) => {
              const pending = metrics[`pending_${queue}`] || 0;
              const failed = metrics[`failed_${queue}`] || 0;
              return (
                <div key={queue} className="flex items-center gap-4 py-5">
                  <span className={`h-2.5 w-2.5 rounded-full ${failed ? "bg-rose-500" : pending ? "bg-amber-400" : "bg-emerald-400"}`} />
                  <p className="flex-1 font-semibold capitalize text-white">{queue}</p>
                  {[["Pending", pending], ["Failed", failed]].map(([label, value]) => (
                    <div key={label} className="w-16 text-right">
                      <p className={`text-3xl font-semibold tabular-nums ${value ? "text-orange-400" : "text-slate-500"}`}>{value}</p>
                      <p className="text-xs text-slate-400">{label}</p>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <button type="button" disabled={working || !(metrics.failed_emails || metrics.pending_emails)} onClick={retryEmails} className="mt-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500">
            Process / retry email queue
          </button>
        </div>

        <dl className={`${card} flex flex-col justify-center divide-y divide-slate-100 px-6`}>
          {others.map(([key, value]) => (
            <div key={key} className="flex items-center justify-between py-6">
              <dt className="text-sm font-medium capitalize text-slate-500">{key.replaceAll("_", " ")}</dt>
              <dd className="text-3xl font-semibold tabular-nums text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="space-y-2">
        {overview?.alerts?.length ? overview.alerts.map((alert) => (
          <p key={alert.code} className={`rounded-xl border px-4 py-3 text-sm ${alert.severity === "high" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{alert.message}</p>
        )) : <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">No operational alerts right now.</p>}
      </div>

      <section className={`${card} p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Recently removed</h3>
            <p className="text-sm text-slate-500">Restoring asks for confirmation first.</p>
          </div>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {["users", "courses", "batches"].map((key) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${tab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
                {key} {deleted[key]?.length || 0}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-4 max-h-96 divide-y divide-slate-100 overflow-y-auto">
          {!records.length && <li className="py-10 text-center text-sm text-slate-500">No removed {tab}.</li>}
          {records.map((record) => (
            <li key={record.id} className="flex items-center gap-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold uppercase text-slate-600">{nameOf(record)[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{nameOf(record)}</p>
                <p className="truncate text-sm text-slate-500">{record.email || record.role || record.category || `ID ${record.id}`}</p>
              </div>
              <button type="button" disabled={working} onClick={() => restore(tab, record)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50">Restore</button>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${card} overflow-hidden`}>
        <h3 className="px-6 py-5 text-lg font-semibold text-slate-900">Admin audit trail</h3>
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-slate-500">
              <tr>{["When", "Actor", "Action", "Result", "IP"].map((head) => <th key={head} className="px-6 py-3 font-medium">{head}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!logs.length && <tr><td colSpan={5} className="px-6 py-10 text-center text-slate-500">No admin changes have been recorded yet.</td></tr>}
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">{new Date(log.created_at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="whitespace-nowrap px-6 py-3.5 font-medium text-slate-900">{log.actor_role} #{log.actor_user_id}</td>
                  <td className="px-6 py-3.5 text-slate-700">{log.action}</td>
                  <td className="px-6 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${log.response_status < 400 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{log.response_status}</span>
                  </td>
                  <td className="px-6 py-3.5 text-slate-500">{log.ip_address || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export const CourseDataPanel = ({ courses, onOpenCourse, isSuperadmin, onEditPricing, onEditDuration }) => (
  <div className="space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-400 px-6 py-5 text-slate-900">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-xl text-orange-400"><FaBookOpen /></span>
        <div>
          <h3 className="text-2xl font-black">Courses</h3>
          <p className="text-sm font-medium">Fees, duration and details of every course.</p>
        </div>
      </div>
      <div className="flex gap-3">
        {[["Total", courses.length], ["Active", courses.filter((course) => course.is_active !== false).length]].map(([label, value]) => (
          <p key={label} className="rounded-xl bg-white px-5 py-2 text-center">
            <span className="block text-2xl font-black">{value}</span>
            <span className="block text-xs text-slate-500">{label}</span>
          </p>
        ))}
      </div>
    </header>
    <CourseTable courses={courses} onOpenCourse={onOpenCourse} isSuperadmin={isSuperadmin} onEditPricing={onEditPricing} onEditDuration={onEditDuration} />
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

const useFormPopup = (loading, resetValue) => {
  const [open, setOpen] = useState(false);
  const wasLoading = useRef(false);

  // close after a successful save (the parent clears the form)
  useEffect(() => {
    if (wasLoading.current && !loading && !resetValue) setOpen(false);
    wasLoading.current = loading;
  }, [loading, resetValue]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "auto";
    };
  }, [open]);

  return [open, setOpen];
};

const PageBar = ({ title, subtitle, buttonText, onAdd, stats = [] }) => (
  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-orange-950 p-5 text-white sm:p-6">
    <div aria-hidden="true" className="absolute -right-10 -top-24 h-56 w-56 rounded-full border-[22px] border-orange-500/30" />
    <div className="relative flex flex-wrap items-center justify-between gap-4">
      <div>
        <h3 className="text-2xl font-black">{title}</h3>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>
      <button type="button" onClick={onAdd} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-slate-900 hover:bg-orange-400">
        <FaPlus /> {buttonText}
      </button>
    </div>
    <div className="relative mt-4 flex flex-wrap gap-3">
      {stats.map(([label, value]) => (
        <div key={label} className="min-w-28 rounded-2xl bg-white/10 px-4 py-2">
          <p className="text-2xl font-black">{value}</p>
          <p className="text-xs text-slate-300">{label}</p>
        </div>
      ))}
    </div>
  </div>
);

const DataList = ({ rows, columns, searchText, emptyText }) => {
  const [term, setTerm] = useState("");
  const visible = rows.filter((row) => searchText(row).toLowerCase().includes(term.trim().toLowerCase()));

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-3">
        <div className="relative w-full max-w-xs">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
          <input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search…" aria-label="Search" className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-orange-500" />
        </div>
        <span className="text-sm text-slate-500">{visible.length} of {rows.length}</span>
      </div>
      {visible.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>{columns.map(([head]) => <th key={head} className="whitespace-nowrap px-4 py-3 font-semibold">{head}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => (
                <tr key={row.id} className="hover:bg-orange-50">
                  {columns.map(([head, render]) => <td key={head} className="px-4 py-3 text-slate-600">{render(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="p-8 text-center text-sm text-slate-500">{emptyText}</p>
      )}
    </section>
  );
};

const bold = (text) => <span className="font-bold text-slate-900">{text}</span>;
const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not set";

const FormPopup = ({ title, subtitle, icon, loading, submitText, onClose, onSubmit, children }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit} className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div className="flex shrink-0 items-center gap-3 bg-slate-900 px-5 py-4 text-white">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-slate-900">{icon}</span>
        <div>
          <h3 className="text-lg font-black">{title}</h3>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"><FaTimes /></button>
      </div>
      <div className="grid min-h-0 gap-4 overflow-y-auto p-5 md:grid-cols-6">{children}</div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700">Cancel</button>
        <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
          {loading ? <FaSpinner className="animate-spin" /> : <FaPlus />}
          {loading ? "Saving…" : submitText}
        </button>
      </div>
    </form>
  </div>
);

const PopupInput = ({ form, errors, onChange, name, label, span = "md:col-span-3", errorKey = name, type = "text", required, ...rest }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div className={span}>
      <BatchField label={label} error={errors[errorKey]} required={required}>
        <span className="relative block">
          <input {...rest} name={name} type={isPassword && show ? "text" : type} value={form[name] ?? ""} required={required} onChange={(event) => onChange(name, event.target.value)} className={`${batchInput(errors[errorKey])} ${isPassword ? "pr-11" : ""}`} />
          {isPassword && (
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/3 text-slate-400">
              {show ? <FaEyeSlash /> : <FaEye />}
            </button>
          )}
        </span>
      </BatchField>
    </div>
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

export const MentorFormPanel = ({ form, errors, loading, imageFile, onImageChange, onChange, onSubmit, mentors = [] }) => {
  const [open, setOpen] = useFormPopup(loading, form.first_name);
  const field = { form, errors, onChange };

  return (
    <div className="space-y-4">
      <PageBar title="Mentors" subtitle="Mentor accounts, contacts and subjects." buttonText="Add mentor" onAdd={() => setOpen(true)}
        stats={[["Total", mentors.length], ["Active", mentors.filter(isActiveMentor).length], ["Inactive", mentors.length - mentors.filter(isActiveMentor).length]]} />

      <DataList
        rows={mentors}
        searchText={(mentor) => `${fullName(mentor)} ${mentor.email || ""}`}
        emptyText="No mentors found."
        columns={[
          ["Name", (mentor) => bold(fullName(mentor) || "Unnamed")],
          ["Email", (mentor) => (mentor.email?.startsWith("mentor-roster-") ? "Not added" : mentor.email)],
          ["Phone", (mentor) => mentor.phone_number || mentor.mentor_profile?.phone_number || "Not added"],
          ["Subjects", (mentor) => [mentor.mentor_profile?.subjects].flat().filter(Boolean).join(", ") || "Not added"],
          ["Status", (mentor) => <StatusBadge status={isActiveMentor(mentor) ? "ACTIVE" : "INACTIVE"} />],
        ]}
      />

      {open && (
        <FormPopup title="Add mentor" subtitle="Create a mentor account and profile." icon={<FaUsers />} loading={loading} submitText="Create mentor" onClose={() => setOpen(false)} onSubmit={onSubmit}>
          <PopupInput {...field} name="first_name" label="First name" span="md:col-span-2" required />
          <PopupInput {...field} name="middle_name" label="Middle name" span="md:col-span-2" />
          <PopupInput {...field} name="last_name" label="Last name" span="md:col-span-2" />
          <PopupInput {...field} name="email" label="Email" type="email" autoComplete="off" required />
          <PopupInput {...field} name="phone_number" label="Phone number" type="tel" />
          <PopupInput {...field} name="password" label="Password" type="password" autoComplete="new-password" required />
          <PopupInput {...field} name="confirm_password" label="Confirm password" type="password" autoComplete="new-password" required />
          <PopupInput {...field} name="subjects_text" errorKey="subjects" label="Subjects" span="md:col-span-6" placeholder="Frontend, Backend, Database" required />
          <div className="md:col-span-6">
            <BatchField label="Bio" error={errors.bio}>
              <textarea rows={3} value={form.bio} onChange={(event) => onChange("bio", event.target.value)} className={`${batchInput(errors.bio)} !h-auto py-2`} />
            </BatchField>
          </div>
          <div className="md:col-span-6">
            <RequiredImageField label="Mentor Profile Image" imageFile={imageFile} error={errors.profile_image} onChange={onImageChange} />
          </div>
        </FormPopup>
      )}
    </div>
  );
};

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

export const CourseFormPanel = ({ form, errors, loading, onChange, onSubmit, courses = [] }) => {
  const [open, setOpen] = useFormPopup(loading, form.title);
  const field = { form, errors, onChange };

  return (
    <div className="space-y-4">
      <PageBar title="Courses" subtitle="Create a course before assigning batches." buttonText="Add course" onAdd={() => setOpen(true)}
        stats={[["Total", courses.length], ["Active", courses.filter((course) => course.is_active !== false).length]]} />

      <DataList
        rows={courses}
        searchText={(course) => `${course.title || ""} ${course.category || ""}`}
        emptyText="No courses found."
        columns={[
          ["Course", (course) => bold(course.title)],
          ["Category", (course) => <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">{course.category}</span>],
          ["Duration", (course) => formatCourseDuration(course.duration_weeks)],
          ["Fee with GST", (course) => `₹${formatCoursePrice(getCoursePricing(course).totalPrice)}`],
          ["Created", (course) => shortDate(course.created_at)],
          ["Status", (course) => <StatusBadge status={course.is_active === false ? "INACTIVE" : "ACTIVE"} />],
        ]}
      />

      {open && (
        <FormPopup title="Add course" subtitle="Fill in the course details." icon={<FaBookOpen />} loading={loading} submitText="Create course" onClose={() => setOpen(false)} onSubmit={onSubmit}>
          <PopupInput {...field} name="title" label="Title" span="md:col-span-6" required />
          <div className="md:col-span-3">
            <BatchField label="Category" error={errors.category}>
              <select value={form.category} onChange={(event) => onChange("category", event.target.value)} className={batchInput(errors.category)}>
                {[["FRONTEND", "Frontend"], ["BACKEND", "Backend"], ["DATABASE", "Database"], ["FULLSTACK", "Fullstack"], ["DEVOPS", "Devops"], ["AI_ML", "AI/ML"]].map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </BatchField>
          </div>
          <PopupInput {...field} name="duration_weeks" label="Duration (weeks)" type="number" min="1" required />
          <PopupInput {...field} name="slug" label="Slug" placeholder="optional" />
          <PopupInput {...field} name="thumbnail_url" label="Thumbnail URL" />
          <PopupInput {...field} name="google_classroom_link" label="Google Classroom link" span="md:col-span-6" placeholder="https://classroom.google.com/c/..." />
          <div className="md:col-span-6">
            <BatchField label="Description" error={errors.description}>
              <textarea rows={3} value={form.description} onChange={(event) => onChange("description", event.target.value)} className={`${batchInput(errors.description)} !h-auto py-2`} />
            </BatchField>
          </div>
        </FormPopup>
      )}
    </div>
  );
};

const withCourse = (batches, courses = []) =>
  batches.map((batch) => ({
    ...batch,
    course: batch.course || courses.find((course) => String(course.id) === String(batch.course_id)),
  }));

const batchInput = (error) =>
  `mt-1.5 h-11 w-full rounded-xl border bg-white px-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100 ${error ? "border-rose-400" : "border-slate-200"}`;

const BatchField = ({ label, error, required, children }) => (
  <label className="block text-sm font-semibold text-slate-700">
    {label} {required && <span className="text-rose-500">*</span>}
    {children}
    {error && <span className="mt-1 block text-xs font-medium text-rose-600">{error}</span>}
  </label>
);

export const BatchFormPanel = ({ form, errors, loading, courses, mentors, batches, onChange, onSubmit }) => {
  const activeMentors = mentors.filter(isActiveMentor);
  const change = (event) => onChange(event.target.name, event.target.value);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "auto";
    };
  }, [open]);

  return (
    <div className="space-y-4">
      <PageBar title="Batches" subtitle="Schedule, mentor and seats for every batch." buttonText="Add batch" onAdd={() => setOpen(true)}
        stats={[["Total", batches.length], ["Active", batches.filter((batch) => batch.status === "ACTIVE").length], ["Without mentor", batches.filter((batch) => !batch.mentor).length]]} />

      <DataList
        rows={withCourse(batches, courses)}
        searchText={(batch) => `${batch.batch_name || ""} ${batch.course?.title || ""} ${fullName(batch.mentor)}`}
        emptyText="No batches found."
        columns={[
          ["Batch", (batch) => bold(batch.batch_name)],
          ["Course", (batch) => batch.course?.title || "N/A"],
          ["Mentor", (batch) => (batch.mentor ? fullName(batch.mentor) || batch.mentor.email : <span className="font-semibold text-rose-600">Unassigned</span>)],
          ["Timing", (batch) => batch.batch_timing],
          ["Start", (batch) => shortDate(batch.start_date)],
          ["End", (batch) => shortDate(batch.end_date)],
          ["Seats", (batch) => `${batch.student_count ?? batch.enrollment_count ?? batch.enrollments?.length ?? 0} / ${batch.max_capacity ?? 50}`],
          ["Status", (batch) => <StatusBadge status={batch.status} />],
        ]}
      />

      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Create a new batch" className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <form onSubmit={onSubmit} className="flex min-h-0 flex-col">
          <div className="flex shrink-0 items-center gap-3 bg-slate-900 px-5 py-4 text-white">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-slate-900"><FaLayerGroup /></span>
            <div>
              <h3 className="text-lg font-black">Create a new batch</h3>
              <p className="text-sm text-slate-300">Pick a course and mentor, then set the schedule.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="ml-auto rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"><FaTimes /></button>
          </div>

          <div className="min-h-0 space-y-4 overflow-y-auto p-5">
            <fieldset className="grid gap-4 md:grid-cols-2">
              <legend className="mb-3 font-bold text-slate-900">Batch details</legend>
              <BatchField label="Course" error={errors.course_id} required>
                <select name="course_id" value={form.course_id} onChange={change} required className={batchInput(errors.course_id)}>
                  <option value="">Select course</option>
                  {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </select>
              </BatchField>
              <BatchField label="Mentor" error={errors.mentor_id} required>
                <select name="mentor_id" value={form.mentor_id} onChange={change} required className={batchInput(errors.mentor_id)}>
                  <option value="">{activeMentors.length ? "Select mentor" : "No active mentors"}</option>
                  {activeMentors.map((item) => <option key={item.id} value={item.id}>{fullName(item) || item.email}</option>)}
                </select>
              </BatchField>
              <div className="md:col-span-2">
                <BatchField label="Batch name" error={errors.batch_name} required>
                  <input name="batch_name" value={form.batch_name} onChange={change} required placeholder="e.g. Frontend Morning" className={batchInput(errors.batch_name)} />
                </BatchField>
              </div>
            </fieldset>

            <fieldset className="grid gap-4 md:grid-cols-2">
              <legend className="mb-3 font-bold text-slate-900">Schedule</legend>
              <div className="md:col-span-2">
                <p className="mb-1.5 text-sm font-semibold text-slate-700">Batch timing</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {["MORNING", "AFTERNOON", "EVENING", "NIGHT"].map((timing) => (
                    <button
                      key={timing}
                      type="button"
                      aria-pressed={form.batch_timing === timing}
                      onClick={() => onChange("batch_timing", timing)}
                      className={`h-11 rounded-xl border text-sm font-bold ${form.batch_timing === timing ? "border-orange-500 bg-orange-500 text-slate-900" : "border-slate-200 text-slate-600 hover:border-orange-400"}`}
                    >
                      {timing.charAt(0) + timing.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
                {errors.batch_timing && <p className="mt-1 text-xs text-rose-600">{errors.batch_timing}</p>}
              </div>
              <BatchField label="Start date" error={errors.start_date}>
                <input type="date" name="start_date" value={form.start_date} onChange={change} className={batchInput(errors.start_date)} />
              </BatchField>
              <BatchField label="End date" error={errors.end_date}>
                <input type="date" name="end_date" min={form.start_date || undefined} value={form.end_date} onChange={change} className={batchInput(errors.end_date)} />
              </BatchField>
              <BatchField label="Status" error={errors.status}>
                <select name="status" value={form.status} onChange={change} className={batchInput(errors.status)}>
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </BatchField>
            </fieldset>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700">Cancel</button>
            <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-slate-900 hover:bg-orange-400 disabled:opacity-60">
              {loading ? <FaSpinner className="animate-spin" /> : <FaPlus />}
              {loading ? "Creating…" : "Create batch"}
            </button>
          </div>
        </form>

          </div>
        </div>
      )}
    </div>
  );
};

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