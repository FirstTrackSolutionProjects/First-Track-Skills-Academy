import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBars, FaBookOpen, FaCalendarCheck, FaChevronDown, FaChevronRight, FaClock, FaCreditCard, FaEnvelopeOpenText,
  FaHistory, FaHome, FaLayerGroup, FaReceipt, FaShareAlt, FaSignOutAlt, FaSpinner, FaTimes, FaUserGraduate, FaCertificate,
} from "react-icons/fa";
import { getCourses } from "../../service/courseService";
import { getMyMentorBatches } from "../../service/batchService";
import { getMyEnrolledCourses } from "../../service/enrollmentService";
import useStore, { storeActions } from "../../store/useStore";
import { logoutUser } from "../../service/authService";
import { getMyStudentProfile } from "../../service/userService";
import { getMyMentorProfile } from "../../service/mentorService";
import StudentAttendancePanel from "../../components/student/attendance/StudentAttendancePanel";
import UserCourseHistoryPanel from "../../components/courses/UserCourseHistoryPanel";
import UserPaymentHistoryPanel from "../../components/payments/UserPaymentHistoryPanel";
import StudentEmiPlansPanel from "../../components/payments/StudentEmiPlansPanel";
import ReferralWalletPanel from "../../components/student/referrals/ReferralWalletPanel";
import StudentProfilePanel from "../../components/student/profile/StudentProfilePanel";
import StudentLeavePanel from "../../components/student/attendance/StudentLeavePanel";
import { formatCourseDuration } from "../../utils/courseDuration";
import { BatchDetails, BatchPanel, BatchTimingsPanel } from "../../components/mentor/MentorBatchPanels";
import MentorProfilePanel from "../../components/mentor/MentorProfilePanel";
import MentorAttendancePanel from "../../components/mentor/MentorAttendancePanel";
import MentorLeaveRequestsPanel from "../../components/mentor/MentorLeaveRequestsPanel";
import { mentorMenu, mentorRoleCopy } from "../../components/mentor/mentorDashboardConfig";
import BirthdayGreeting from "../../components/BirthdayGreeting";
import StudentCertificatesPanel from "../../components/student/certificates/StudentCertificatesPanel";

const roleCopy = {
  MENTOR: mentorRoleCopy,
  STUDENT: {
    label: "STUDENT PANEL",
    title: "Student Dashboard",
    subtitle: "Your enrolled courses, schedules, and learning materials.",
    icon: <FaUserGraduate />,
  },
};

const menuByRole = {
  MENTOR: mentorMenu,
  STUDENT: [
    { title: "Overview", icon: <FaHome />, items: [{ name: "Dashboard", icon: <FaHome /> }] },
    {
      title: "Courses",
      icon: <FaBookOpen />,
      items: [
        { name: "Courses", icon: <FaBookOpen /> },
        { name: "Course History", icon: <FaHistory /> },
        { name: "Certificates", icon: <FaCertificate /> },
        { name: "Attendance", icon: <FaCalendarCheck /> },
        { name: "Leave Requests", icon: <FaCalendarCheck /> },
      ],
    },
    {
      title: "Finance",
      icon: <FaReceipt />,
      items: [
        { name: "Payment History", icon: <FaCreditCard /> },
        { name: "EMI Plans", icon: <FaCalendarCheck /> },
        { name: "Referral Rewards", icon: <FaShareAlt /> },
      ],
    },
    { title: "Account", icon: <FaUserGraduate />, items: [{ name: "Profile", icon: <FaUserGraduate /> }] },
  ],
};

const RoleDashboard = ({ expectedRole = null } = {}) => {
  const navigate = useNavigate();
  const { auth } = useStore();
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = auth?.user?.role;
  const isStudent = role === "STUDENT";
  const copy = roleCopy[role];

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    if (mobileMenuOpen) window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        if (role === "STUDENT") {
          const enrolledData = await getMyEnrolledCourses();
          setCourses(enrolledData || []);
        } else if (role === "MENTOR") {
          const batchData = await getMyMentorBatches();
          const normalized = Array.isArray(batchData)
            ? batchData.map((batch) => ({
                ...batch,
                role_type: batch.is_user_substitute ? "SUBSTITUTE" : "PRIMARY",
              }))
            : [
                ...(batchData?.primary_batches || []).map((batch) => ({ ...batch, role_type: "PRIMARY" })),
                ...(batchData?.substitute_batches || []).map((batch) => ({ ...batch, role_type: "SUBSTITUTE" })),
              ];

          setBatches(normalized);
          const accessibleCourses = new Map();
          normalized.forEach((batch) => {
            const courseId = batch.course_id ?? batch.course?.id;
            if (!courseId || accessibleCourses.has(String(courseId))) return;
            accessibleCourses.set(String(courseId), {
              ...(batch.course || {}),
              id: courseId,
              title: batch.course?.title || batch.course_title || "Course",
              category: batch.course?.category || batch.course_category || "",
              duration_weeks: batch.course?.duration_weeks ?? batch.duration_weeks ?? null,
            });
          });
          setCourses([...accessibleCourses.values()]);
        } else {
          const courseData = await getCourses(auth.token);
          setCourses(courseData || []);
        }
      } catch (error) {
        toast.error(error.message);
      } finally {
        setLoading(false);
      }
    };

    if (copy && auth?.token) {
      loadCourses();
    }
  }, [auth, copy, role]);

  // Student profile image URLs are short-lived S3 signed URLs. The auth object
  // is persisted in localStorage, so its image URL can expire between visits.
  // Rehydrate the profile on each dashboard load to get a fresh signed URL.
  useEffect(() => {
    if (role !== "STUDENT" || !auth?.token || !auth?.user?.id) return undefined;
    let active = true;
    getMyStudentProfile()
      .then((freshProfile) => {
        if (!active || !freshProfile) return;
        const latestAuth = storeActions.getAuth() || auth;
        storeActions.setAuth({
          ...latestAuth,
          user: {
            ...latestAuth.user,
            ...freshProfile,
            student_profile: {
              ...latestAuth.user?.student_profile,
              ...freshProfile.student_profile,
            },
          },
        });
      })
      .catch(() => {
        // Keep the saved profile visible if the refresh endpoint is temporarily unavailable.
      });
    return () => { active = false; };
  }, [role, auth?.token, auth?.user?.id]);

  useEffect(() => {
    if (role !== "MENTOR" || !auth?.token || !auth?.user?.id) return undefined;
    let active = true;
    getMyMentorProfile()
      .then((freshProfile) => {
        if (!active || !freshProfile) return;
        const latestAuth = storeActions.getAuth() || auth;
        storeActions.setAuth({
          ...latestAuth,
          user: {
            ...latestAuth.user,
            ...freshProfile,
            mentor_profile: {
              ...latestAuth.user?.mentor_profile,
              ...freshProfile.mentor_profile,
            },
          },
        });
      })
      .catch(() => {
        // Keep the saved account data available if profile refresh fails.
      });
    return () => { active = false; };
  }, [role, auth?.token, auth?.user?.id]);

  const metrics = useMemo(() => {
    const activeBatches = courses.filter(
      (course) => course.is_allocated && course.enrollment_status !== "COMPLETED"
    ).length;
    const pendingCourses = courses.filter(
      (course) =>
        !course.is_allocated &&
        course.enrollment_status !== "COMPLETED" &&
        course.enrollment_status !== "APPLIED"
    ).length;
    const studentBatchStatus =
      activeBatches > 0
        ? `${activeBatches} Active${pendingCourses > 0 ? `, ${pendingCourses} Pending` : ""}`
        : pendingCourses > 0
          ? "Pending Batch"
          : "No Active Batch";

    return { courses: courses.length, studentBatchStatus };
  }, [courses]);

  if (!auth) return <Navigate to="/login" replace />;
  if (expectedRole && role !== expectedRole) return <Navigate to="/dashboard" replace />;
  if (role === "SUPERADMIN" || role === "ADMIN") return <Navigate to="/admin-dashboard" replace />;
  if (role === "COLLEGE") return <Navigate to="/college-dashboard" replace />;
  if (!copy) return <Navigate to="/" replace />;

  const sections = menuByRole[role] || menuByRole.STUDENT;

  const handleMenuClick = (name) => {
    setActiveMenu(name);
    if (name !== "Batch Details") setSelectedBatch(null);
    setMobileMenuOpen(false);
  };

  const openBatch = (batch) => {
    setSelectedBatch(batch);
    setActiveMenu("Batch Details");
  };

  const handleCourseSelect = (courseId) => navigate(`/course/${courseId}/classes`);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <PortalSidebar
        sections={sections}
        activeMenu={activeMenu}
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onMenuClick={handleMenuClick}
        onLogout={logoutUser}
      />

      <section className="min-h-screen lg:ml-[255px]">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open Navigation Menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-slate-900 lg:hidden">
                <FaBars />
              </button>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-black text-slate-900">{activeMenu}</h2>
                <p className="text-xs text-slate-500">{isStudent ? "Student Panel" : "Mentor Panel"}</p>
              </div>
            </div>
            <ProfileMenu user={auth.user} onProfile={() => handleMenuClick("Profile")} />
          </div>
        </header>

        <main className="space-y-6 p-4 sm:p-6">
          <BirthdayGreeting
            key={`${auth.user.id}-${role}-${auth.user.student_profile?.dob || auth.user.mentor_profile?.dob || "no-dob"}`}
            user={auth.user}
          />
          {loading ? (
            <div className="flex min-h-[360px] items-center justify-center gap-3 font-semibold text-slate-600">
              <FaSpinner className="animate-spin text-orange-500" />
              Loading dashboard...
            </div>
          ) : (
            <>
              {activeMenu === "Dashboard" && role === "MENTOR" && (
                <>
                  <MentorHome user={auth.user} courses={courses} batches={batches} onNavigate={handleMenuClick} />
                  {batches.length > 0 && (
                    <div className="mx-auto max-w-6xl">
                      <BatchPanel batches={batches} onOpenBatch={openBatch} />
                    </div>
                  )}
                </>
              )}
              {activeMenu === "Dashboard" && isStudent && (
                <>
                  <StudentHero user={auth.user} metrics={metrics} onNavigate={handleMenuClick} />
                  <CoursePanel courses={courses} isStudent={isStudent} onSelectCourse={handleCourseSelect} onNavigate={handleMenuClick} />
                </>
              )}
              {activeMenu === "Courses" && (
                <CoursePanel courses={courses} isStudent={isStudent} onSelectCourse={handleCourseSelect} onNavigate={handleMenuClick} />
              )}
              {(activeMenu === "Course History" || activeMenu === "Enrollments") && (
                <UserCourseHistoryPanel
                  courses={courses}
                  currentUser={auth.user}
                  onSelectCourse={handleCourseSelect}
                  onViewPayments={() => handleMenuClick("Payment History")}
                />
              )}
              {activeMenu === "Certificates" && isStudent && <StudentCertificatesPanel courses={courses} user={auth.user} />}
              {activeMenu === "Payment History" && <UserPaymentHistoryPanel currentUser={auth.user} />}
              {activeMenu === "EMI Plans" && isStudent && <StudentEmiPlansPanel currentUser={auth.user} />}
              {activeMenu === "Referral Rewards" && isStudent && <ReferralWalletPanel />}
              {activeMenu === "Batches" && <BatchPanel batches={batches} onOpenBatch={openBatch} />}
              {activeMenu === "Batch Details" && selectedBatch && (
                <BatchDetails batch={selectedBatch} onBack={() => handleMenuClick("Batches")} />
              )}
              {activeMenu === "Batch Timings" && <BatchTimingsPanel batches={batches} />}
              {activeMenu === "Attendance" && role === "MENTOR" && <MentorAttendancePanel courses={courses} batches={batches} />}
              {activeMenu === "Leave Requests" && role === "MENTOR" && <MentorLeaveRequestsPanel mentorId={auth.user.id} />}
              {activeMenu === "Attendance" && isStudent && <StudentAttendancePanel />}
              {activeMenu === "Leave Requests" && isStudent && <StudentLeavePanel courses={courses} />}
              {activeMenu === "Profile" &&
                (isStudent ? <StudentProfilePanel auth={auth} /> : <MentorProfilePanel auth={auth} user={auth.user} batches={batches} />)}
            </>
          )}
        </main>
      </section>
    </div>
  );
};

const ProfileMenu = ({ user, onProfile }) => {
  const [open, setOpen] = useState(false);
  const [failedImage, setFailedImage] = useState(null);
  const menuRef = useRef(null);
  const image = user.student_profile?.profile_image || user.mentor_profile?.profile_image;
  const name = user.first_name || user.name || "User";
  const imageFailed = failedImage === image;

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.key === "Escape" || (e.type === "mousedown" && !menuRef.current?.contains(e.target))) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const avatar = (size) =>
    image && !imageFailed ? (
      <img src={image} alt="" onError={() => setFailedImage(image)} className={size + " shrink-0 rounded-full border-2 border-orange-500 object-cover"} />
    ) : (
      <span className={size + " flex shrink-0 items-center justify-center rounded-full bg-orange-500 font-black text-slate-900"}>
        {name[0].toUpperCase()}
      </span>
    );

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Open account menu" className="flex cursor-pointer items-center gap-3 rounded-full bg-[#0d1428] p-1.5 text-white hover:bg-slate-700 sm:pr-4">
        {avatar("h-9 w-9")}
        <span className="hidden text-sm font-bold sm:block">{name}</span>
        <FaChevronDown className={"mr-1.5 text-xs transition sm:mr-0 " + (open ? "rotate-180" : "")} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-orange-50 p-4">
            {avatar("h-12 w-12")}
            <div className="min-w-0">
              <p className="truncate font-black text-slate-900">{name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="p-2">
            <button type="button" onClick={() => { setOpen(false); onProfile(); }} className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-slate-700 hover:bg-orange-50 hover:text-orange-600">
              <FaUserGraduate /> My profile
            </button>
            <button type="button" onClick={logoutUser} className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-red-600 hover:bg-red-50">
              <FaSignOutAlt /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400";

const PortalSidebar = ({ sections, activeMenu, open, onClose, onMenuClick, onLogout }) => (
  <>
    {open && <div className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm lg:hidden" onClick={onClose} />}
    <aside className={`fixed left-0 top-0 z-50 flex h-dvh w-[275px] flex-col bg-[#0d1428] shadow-2xl transition-transform duration-300 motion-reduce:transition-none lg:z-30 lg:w-[255px] lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="relative shrink-0 overflow-hidden border-b border-white/10 px-4 pb-4 pt-5">
        <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 h-36 w-36 rounded-full border-2 border-orange-500/30 p-2">
          <div className="h-full w-full rounded-full border-2 border-orange-500/20" />
        </div>
        <div className="relative mb-4 flex items-center justify-between">
          <Link to="/" onClick={onClose} className={`flex items-center gap-3 rounded-lg ${focusRing}`} title="Go to Website Homepage">
            <img src="/images/companylogo.jpg" alt="First Track" className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-orange-500 ring-offset-2 ring-offset-[#0d1428]" />
            <div>
              <h1 className="text-base font-black leading-tight text-white">First Track <span className="block text-orange-500">Skills Academy</span></h1>
              <p className="text-[11px] text-slate-400">Academy Portal</p>
            </div>
          </Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="p-2 text-slate-400 hover:text-white lg:hidden"><FaTimes /></button>
        </div>
        <div className="relative grid grid-cols-3 gap-1 rounded-lg bg-black/30 p-1 text-xs">
          {[["Home", "/"], ["Courses", "/courses"], ["Career", "/career"]].map(([label, to]) => (
            <Link key={to} to={to} onClick={onClose} className={`rounded-md py-1.5 text-center font-semibold text-slate-300 hover:bg-white/10 hover:text-white ${focusRing}`}>{label}</Link>
          ))}
        </div>
      </div>

      <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4 [scrollbar-color:#334155_transparent] [scrollbar-width:thin]">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            <p className="px-2 text-xs font-semibold text-slate-500">{section.title}</p>
            {section.items.map((item) => {
              const active = activeMenu === item.name;
              return (
                <button key={item.name} type="button" onClick={() => onMenuClick(item.name)} aria-current={active ? "page" : undefined}
                  className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm transition-colors ${focusRing} ${active ? "bg-gradient-to-r from-orange-500 to-orange-400 font-bold text-slate-950 shadow-lg shadow-orange-500/25" : "font-medium text-slate-300 hover:bg-white/[0.07] hover:text-white"}`}>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[13px] ${active ? "bg-slate-950 text-orange-400" : "bg-white/5 text-slate-400 group-hover:text-orange-400"}`}>{item.icon}</span>
                  {item.name}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <button type="button" onClick={() => { onClose(); onLogout(); }} className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-400/20 bg-red-500/10 text-sm font-bold text-red-300 hover:bg-red-500 hover:text-white ${focusRing}`}>
          <FaSignOutAlt /> Logout
        </button>
      </div>
    </aside>
  </>
);

const StudentHero = ({ user, metrics, onNavigate }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = user.first_name || user.name || "Student";
  const stats = [
    ["My courses", metrics.courses, "Courses", <FaBookOpen />],
    ["Course status", metrics.studentBatchStatus, "Course History", <FaLayerGroup />],
  ];

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-[28px] bg-[#0d1428] text-white shadow-xl shadow-slate-900/15">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-[34rem] rounded-full border-2 border-orange-500/40 p-5">
          <div className="h-full w-full rounded-full border-2 border-orange-500/25 p-5">
            <div className="h-full w-full rounded-full border-2 border-orange-500/15" />
          </div>
        </div>
        <div className="relative flex flex-wrap items-start justify-between gap-6 p-6 sm:p-8">
          <div>
            <p className="text-sm font-semibold text-orange-400">{greeting}</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Welcome back, {name}</h1>
            <p className="mt-2 text-sm text-slate-400">Your courses, classes and payments in one place.</p>
          </div>
          <div className="sm:text-right">
            <p className="text-4xl font-light tabular-nums tracking-tight">{now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</p>
            <p className="mt-1 text-sm text-slate-400">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
          </div>
        </div>
        <div className="relative flex flex-wrap gap-2 border-t border-white/10 bg-black/20 px-6 py-4 sm:px-8">
          <button type="button" onClick={() => onNavigate("Course History")} className={`inline-flex cursor-pointer items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400 ${focusRing}`}><FaHistory /> Course history</button>
          <button type="button" onClick={() => onNavigate("Payment History")} className={`inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-bold hover:bg-white/10 ${focusRing}`}><FaReceipt /> Payment history</button>
        </div>
      </section>

      <div className="grid gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 shadow-sm sm:grid-cols-2">
        {stats.map(([label, value, menu, icon]) => (
          <button key={label} type="button" onClick={() => onNavigate(menu)} className="flex cursor-pointer items-center gap-4 bg-white p-5 text-left transition-colors hover:bg-orange-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-lg text-orange-600">{icon}</span>
            <span>
              <span className="block text-sm font-semibold text-slate-500">{label}</span>
              <span className="block text-2xl font-black text-slate-900">{value}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

const mentorActions = [
  ["Attendance", "Mark attendance", "Record today's class", <FaCalendarCheck />],
  ["Batch Timings", "Batch timings", "See your class schedule", <FaClock />],
  ["Leave Requests", "Leave requests", "Review student leave", <FaEnvelopeOpenText />],
];

const MentorHome = ({ user, courses, batches, onNavigate }) => {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = user.first_name || user.name || "Mentor";
  const stats = [
    ["Assigned batches", batches.length],
    ["Substitute batches", batches.filter((batch) => batch.role_type === "SUBSTITUTE").length],
    ["Courses", courses.length],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <section className="relative overflow-hidden rounded-[28px] bg-[#0d1428] text-white shadow-xl shadow-slate-900/15">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-[34rem] rounded-full border-2 border-orange-500/40 p-5">
          <div className="h-full w-full rounded-full border-2 border-orange-500/25 p-5">
            <div className="h-full w-full rounded-full border-2 border-orange-500/15" />
          </div>
        </div>
        <div className="relative p-6 sm:p-8">
          <p className="text-sm font-semibold text-orange-400">{greeting}</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Welcome back, {name}</h1>
          <p className="mt-2 text-sm text-slate-400">
            {now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <dl className="relative grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 bg-black/20">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end px-4 py-4 sm:px-8">
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="text-3xl font-black tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="grid gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 shadow-sm sm:grid-cols-3">
        {mentorActions.map(([menu, title, note, icon]) => (
          <button key={menu} type="button" onClick={() => onNavigate(menu)} className="group flex cursor-pointer items-center gap-3 bg-white p-5 text-left transition-colors hover:bg-orange-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-lg text-orange-600 group-hover:bg-orange-500 group-hover:text-slate-950">{icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-slate-900">{title}</span>
              <span className="block text-xs text-slate-500">{note}</span>
            </span>
            <FaChevronRight className="text-xs text-slate-300 group-hover:text-orange-500" />
          </button>
        ))}
      </section>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">Your courses</h2>
          <button type="button" onClick={() => onNavigate("Courses")} className={`cursor-pointer rounded-full border border-slate-200 px-4 py-1.5 text-sm font-semibold text-slate-700 hover:border-orange-500 ${focusRing}`}>
            View all
          </button>
        </div>
        {courses.length ? (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {courses.map((course) => (
              <li key={course.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0d1428] text-orange-400"><FaLayerGroup /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900">{course.title}</p>
                  <p className="truncate text-sm text-slate-500">{course.description || course.category?.replaceAll("_", " ") || "No description added"}</p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{formatCourseDuration(course.duration_weeks)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-t border-slate-100 px-5 py-10 text-center text-sm text-slate-500">
            No batch is assigned to you yet. Courses will show here once your admin assigns one.
          </p>
        )}
      </section>
    </div>
  );
};

const CoursePanel = ({ courses, isStudent, onSelectCourse, onNavigate }) => (
  <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-2xl font-black text-slate-900">{isStudent ? "My Enrolled Courses" : "Courses"}</h2>
        <p className="text-sm text-slate-500">{courses.length} {courses.length === 1 ? "course" : "courses"}</p>
      </div>
      {isStudent && courses.length > 0 && (
        <button type="button" onClick={() => onNavigate?.("Course History")} className="cursor-pointer rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700">
          View full history &rarr;
        </button>
      )}
    </div>

    {courses.length ? (
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((course) => {
          const status = course.enrollment_status === "APPLIED" ? "Applied" : course.is_allocated ? "Batch Active" : "Enrolled";
          return (
            <div
              key={course.enrollment_id || course.id}
              onClick={() => isStudent && onSelectCourse?.(course.course_id || course.id)}
              className={"group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition " + (isStudent ? "cursor-pointer hover:border-orange-400 hover:shadow-xl" : "")}
            >
              <div className="relative overflow-hidden bg-[#0d1428] p-6 text-white">
                <div aria-hidden="true" className="absolute -right-10 -top-12 h-36 w-36 rounded-full border-2 border-orange-500/50 p-3">
                  <div className="h-full w-full rounded-full border-2 border-orange-500/25" />
                </div>
                <p className="relative text-xs font-bold text-orange-400">{course.category || "DEVOPS"}</p>
                <h3 className="relative mt-2 pr-10 text-xl font-black">{course.title}</h3>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="line-clamp-2 text-sm text-slate-600">
                  {course.description || `Practical training & deployment. Duration: ${formatCourseDuration(course.duration_weeks)}.`}
                </p>
                <div className="my-4 flex flex-wrap gap-2 text-xs font-bold">
                  {isStudent && <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-800">{status}</span>}
                  {course.batch_timing && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{course.batch_timing} BATCH</span>}
                  {!isStudent && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{formatCourseDuration(course.duration_weeks)}</span>}
                </div>
                {isStudent && course.is_allocated && (
                  <p className="mb-4 text-xs text-slate-500">{course.batch_name || "Assigned Batch"} • {course.mentor_name || "Instructor"}</p>
                )}
                {isStudent && (
                  <button type="button" className="mt-auto w-full rounded-full bg-orange-500 py-3 text-sm font-black text-slate-900 group-hover:bg-orange-400">
                    View classes &rarr;
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    ) : isStudent ? (
      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="relative overflow-hidden bg-[#0d1428] p-7 text-white sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-20 h-80 w-[30rem] rounded-full border-2 border-orange-500/40 p-5">
            <div className="h-full w-full rounded-full border-2 border-orange-500/25 p-5">
              <div className="h-full w-full rounded-full border-2 border-orange-500/15" />
            </div>
          </div>
          <div className="relative">
            <h3 className="text-2xl font-black sm:text-3xl">Your first course starts here</h3>
            <p className="mt-2 max-w-md text-sm text-slate-400">You have not enrolled yet. Pick a career-oriented program to get live classrooms and projects.</p>
            <Link to="/courses" className="mt-5 inline-flex items-center gap-2 rounded-full bg-orange-500 px-7 py-3 text-sm font-black text-slate-950 hover:bg-orange-400">
              <FaBookOpen /> Explore courses
            </Link>
          </div>
        </div>
        <ol className="grid gap-px bg-slate-200 sm:grid-cols-3">
          {[
            ["Choose a course", "Compare programs, duration and fees."],
            ["Get your batch", "A batch and mentor are assigned after you enroll."],
            ["Join live classes", "Attend sessions and track your attendance here."],
          ].map(([title, note], index) => (
            <li key={title} className="flex gap-3 bg-white p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-black text-orange-600">{index + 1}</span>
              <span>
                <span className="block text-sm font-bold text-slate-900">{title}</span>
                <span className="block text-sm text-slate-500">{note}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    ) : (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <FaBookOpen className="mx-auto text-4xl text-orange-500" />
        <p className="mt-4 text-xl font-black text-slate-900">No courses found</p>
        <p className="mt-2 text-slate-500">Courses will appear here once configured.</p>
      </div>
    )}
  </div>
);

export default RoleDashboard;


