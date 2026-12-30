import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBars,
  FaBookOpen,
  FaCalendarCheck,
  FaChevronDown,
  FaChevronRight,
  FaClock,
  FaCreditCard,
  FaEnvelopeOpenText,
  FaHistory,
  FaHome,
  FaLayerGroup,
  FaReceipt,
  FaShareAlt,
  FaSignOutAlt,
  FaSpinner,
  FaTimes,
  FaUserGraduate,
} from "react-icons/fa";
import { getCourses } from "../service/courseService";
import { getMyMentorBatches } from "../service/batchService";
import { getMyEnrolledCourses } from "../service/enrollmentService";
import useStore from "../store/useStore";
import { logoutUser } from "../service/authService";
import StudentAttendancePanel from "../components/attendance/StudentAttendancePanel";
import UserCourseHistoryPanel from "../components/courses/UserCourseHistoryPanel";
import UserPaymentHistoryPanel from "../components/payments/UserPaymentHistoryPanel";
import ReferralWalletPanel from "../components/referrals/ReferralWalletPanel";
import StudentProfilePanel from "../components/profile/StudentProfilePanel";
import StudentLeavePanel from "../components/attendance/StudentLeavePanel";
import { formatCourseDuration } from "../utils/courseDuration";
import { BatchDetails, BatchPanel, BatchTimingsPanel } from "../components/mentor/MentorBatchPanels";
import MentorProfilePanel from "../components/mentor/MentorProfilePanel";
import MentorAttendancePanel from "../components/mentor/MentorAttendancePanel";
import MentorLeaveRequestsPanel from "../components/mentor/MentorLeaveRequestsPanel";
import { mentorMenu, mentorRoleCopy } from "../components/mentor/mentorDashboardConfig";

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
    {
      title: "Overview",
      icon: <FaHome />,
      items: [{ name: "Dashboard", icon: <FaHome /> }],
    },
    {
      title: "Courses",
      icon: <FaBookOpen />,
      items: [
        { name: "Courses", icon: <FaBookOpen /> },
        { name: "Course History", icon: <FaHistory /> },
        { name: "Attendance", icon: <FaCalendarCheck /> },
        { name: "Leave Requests", icon: <FaCalendarCheck /> },
      ],
    },
    {
      title: "Finance",
      icon: <FaReceipt />,
      items: [
        { name: "Payment History", icon: <FaCreditCard /> },
        { name: "Referral Rewards", icon: <FaShareAlt /> },
      ],
    },
    {
      title: "Account",
      icon: <FaUserGraduate />,
      items: [{ name: "Profile", icon: <FaUserGraduate /> }],
    },
  ],
};

const RoleDashboard = () => {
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
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "auto";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    if (mobileMenuOpen) window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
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

  const metrics = useMemo(
    () => {
      const activeBatches = courses.filter(
        (course) =>
          course.is_allocated && course.enrollment_status !== "COMPLETED"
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

      return {
        courses: courses.length,
        batches: role === "MENTOR" ? batches.length : "N/A",
        studentBatchStatus,
        status: role || "USER",
      };
    },
    [batches, courses, role]
  );

  if (!auth) return <Navigate to="/login" replace />;
  if (role === "SUPERADMIN" || role === "ADMIN") return <Navigate to="/admin-dashboard" replace />;
  if (role === "COLLEGE") return <Navigate to="/college-dashboard" replace />;
  if (!copy) return <Navigate to="/" replace />;

  const sections = menuByRole[role] || menuByRole.STUDENT;

  const handleMenuClick = (name) => {
    setActiveMenu(name);
    if (name !== "Batch Details") {
      setSelectedBatch(null);
    }
    setMobileMenuOpen(false);
  };

  const openBatch = (batch) => {
    setSelectedBatch(batch);
    setActiveMenu("Batch Details");
  };

  const handleCourseSelect = (courseId) => {
    navigate(`/course/${courseId}/classes`);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] text-slate-950">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Drawer on Mobile / Fixed Sidebar on Desktop */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-[275px] lg:w-[255px] bg-slate-900 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out lg:z-30 lg:translate-x-0 lg:shadow-none lg:border-b-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Pinned Top: Logo & Navigation Shortcuts */}
        <div className="shrink-0 p-4 sm:p-5 pb-3 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="group block"
              title="Go to Website Homepage"
            >
              <div className="flex items-center gap-2.5 sm:gap-3">
                <img
                  src="/images/companylogo.jpg"
                  alt="First Track"
                  className="h-10 w-10 rounded-full border-2 border-orange-500 object-cover shadow-sm transition group-hover:scale-105 shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-extrabold text-white transition group-hover:text-orange-500 leading-tight">
                    First Track <span className="text-orange-500">Skills Academy</span>
                  </h1>
                  <p className="text-[11px] font-semibold text-slate-400">Academy Portal</p>
                </div>
              </div>
            </Link>

            {/* Mobile close button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              aria-label="Close menu"
            >
              <FaTimes className="text-lg" />
            </button>
          </div>

          <div className="space-y-1.5">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-slate-900 transition hover:bg-orange-400"
            >
              <FaHome className="text-sm" />
              Back to Homepage
            </Link>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <Link
                to="/courses"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-1 rounded-xl bg-white/10 py-1.5 font-bold text-slate-200 hover:bg-white/20 transition"
              >
                Courses
              </Link>
              <Link
                to="/career"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-1 rounded-xl bg-white/10 py-1.5 font-bold text-slate-200 hover:bg-white/20 transition"
              >
                Career
              </Link>
            </div>
          </div>
        </div>

        {/* Scrollable Middle: Navigation Menu */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 [scrollbar-width:thin] [scrollbar-color:#334155_transparent]">
          <nav className="space-y-3">
            {sections.map((section) => (
              <SidebarSection
                key={section.title}
                section={section}
                activeMenu={activeMenu}
                onMenuClick={handleMenuClick}
              />
            ))}
          </nav>
        </div>

        {/* Pinned Bottom: Logout Button (ALWAYS VISIBLE) */}
        <div className="shrink-0 border-t border-white/10 p-3 sm:p-4">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              logoutUser();
            }}
            className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-bold text-red-300 bg-red-500/10 hover:bg-red-500 hover:text-white transition cursor-pointer"
          >
            <FaSignOutAlt className="text-base shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <section className="min-h-screen lg:ml-[255px]">
        <header className="sticky top-0 z-20 border-b border-orange-100 bg-white/95 backdrop-blur-md px-3 sm:px-6 py-2.5 sm:py-3.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2.5 sm:gap-4">
            {/* Left: Mobile Hamburger & Brand (< lg) / Desktop Panel Heading (lg+) */}
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
              {/* Mobile Burger Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open Navigation Menu"
                className="lg:hidden flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 hover:text-orange-800 transition shadow-2xs"
              >
                <FaBars className="text-base sm:text-lg" />
              </button>

              {/* Mobile / Tablet Brand (< lg) */}
              <Link to="/" className="lg:hidden flex items-center gap-2 sm:gap-2.5 shrink-0" title="First Track Skills Academy">
                <img
                  src="/images/companylogo.jpg"
                  alt="First Track"
                  className="h-8 w-8 sm:h-9 sm:w-9 rounded-full border-2 border-orange-500 object-cover shadow-2xs"
                />
                <div className="leading-tight">
                  <div className="text-xs sm:text-sm font-black text-gray-900 leading-tight">
                    First Track <span className="text-orange-500 font-extrabold">Skills Academy</span>
                  </div>
                  <p className="text-[10px] font-semibold text-gray-400 hidden sm:block">
                    Learn • Grow • Succeed
                  </p>
                </div>
              </Link>

              {/* Desktop Active Menu & Panel Info (Visible on lg: 1024px+) */}
              <div className="hidden lg:flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-xl text-orange-600 shadow-2xs">
                  {copy.icon}
                </div>
                <div>
                  <span className="inline-block bg-orange-100 text-orange-700 border border-orange-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase">
                    {copy.label}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight mt-0.5">
                    {activeMenu}
                  </h2>
                </div>
              </div>
            </div>

            {/* Right: Profile menu */}
            <ProfileMenu user={auth.user} onProfile={() => handleMenuClick("Profile")} />
          </div>
        </header>

        <main className="space-y-6 p-4 sm:p-6">
          {loading ? (
            <div className="flex min-h-[360px] items-center justify-center gap-3 font-semibold text-blue-700">
              <FaSpinner className="animate-spin" />
              Loading dashboard...
            </div>
          ) : (
            <>
              {activeMenu === "Dashboard" && role === "MENTOR" && (
                <>
                  <MentorOverview
                    user={auth.user}
                    courses={courses}
                    batches={batches}
                    onNavigate={handleMenuClick}
                  />
                  {batches.length > 0 && (
                    <div className="mx-auto max-w-6xl">
                      <BatchPanel batches={batches} onOpenBatch={openBatch} />
                    </div>
                  )}
                </>
              )}
              {activeMenu === "Dashboard" && isStudent && (
                <>
                  <HeroPanel
                    user={auth.user}
                    metrics={metrics}
                    isStudent={isStudent}
                    onNavigate={handleMenuClick}
                  />
                  <CoursePanel
                    courses={courses}
                    isStudent={isStudent}
                    onSelectCourse={handleCourseSelect}
                    onNavigate={handleMenuClick}
                  />
                </>
              )}
              {activeMenu === "Courses" && (
                <CoursePanel
                  courses={courses}
                  isStudent={isStudent}
                  onSelectCourse={handleCourseSelect}
                  onNavigate={handleMenuClick}
                />
              )}
              {(activeMenu === "Course History" || activeMenu === "Enrollments") && (
                <UserCourseHistoryPanel
                  courses={courses}
                  currentUser={auth.user}
                  onSelectCourse={handleCourseSelect}
                  onViewPayments={() => handleMenuClick("Payment History")}
                />
              )}
              {activeMenu === "Payment History" && (
                <UserPaymentHistoryPanel currentUser={auth.user} />
              )}
              {activeMenu === "Referral Rewards" && isStudent && <ReferralWalletPanel />}
              {activeMenu === "Batches" && <BatchPanel batches={batches} onOpenBatch={openBatch} />}
              {activeMenu === "Batch Details" && selectedBatch && (
                <BatchDetails batch={selectedBatch} onBack={() => handleMenuClick("Batches")} />
              )}
              {activeMenu === "Batch Timings" && <BatchTimingsPanel batches={batches} />}
              {activeMenu === "Attendance" && role === "MENTOR" && <MentorAttendancePanel courses={courses} batches={batches} />}
              {activeMenu === "Leave Requests" && role === "MENTOR" && <MentorLeaveRequestsPanel mentorId={auth.user.id} />}
              {activeMenu === "Attendance" && isStudent && (
                <StudentAttendancePanel />
              )}
              {activeMenu === "Leave Requests" && isStudent && <StudentLeavePanel courses={courses} />}
              {activeMenu === "Profile" && (
                isStudent ? <StudentProfilePanel auth={auth} /> : <MentorProfilePanel
                  auth={auth}
                  user={auth.user}
                  batches={batches}
                />
              )}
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
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Open account menu"
        className="flex cursor-pointer items-center gap-3 rounded-full bg-slate-900 p-1.5 text-white transition hover:bg-slate-700 sm:pr-4"
      >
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
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onProfile();
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-slate-700 hover:bg-orange-50 hover:text-orange-600"
            >
              <FaUserGraduate /> My profile
            </button>
            <button
              type="button"
              onClick={logoutUser}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-red-600 hover:bg-red-50"
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const SidebarSection = ({ section, activeMenu, onMenuClick }) => (
  <div>
    <p className="px-3 pb-1 text-xs font-semibold text-slate-500">{section.title}</p>
    <div className="grid gap-0.5">
      {section.items.map((item) => (
        <button
          key={item.name}
          type="button"
          onClick={() => onMenuClick(item.name)}
          className={`flex cursor-pointer items-center gap-3 rounded-lg border-l-4 px-3 py-2 text-left text-sm font-semibold transition ${
            activeMenu === item.name
              ? "border-orange-500 bg-white/10 text-white"
              : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
          }`}
        >
          <span className={activeMenu === item.name ? "text-orange-400" : "text-slate-400"}>{item.icon}</span>
          {item.name}
        </button>
      ))}
    </div>
  </div>
);

const HeroPanel = ({ user, metrics, isStudent, onNavigate }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 21 ? "Good evening" : "Good night";
  const clock = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const date = now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <section className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-xl sm:p-10">
      <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full border-[28px] border-orange-500/80" />
      <div aria-hidden="true" className="absolute -right-10 -top-10 h-52 w-52 rounded-full border-[20px] border-orange-500/30" />
      <div className="relative">
        <div className="mb-4 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-orange-200">
          <span>{greeting}, {user.first_name || user.name || "Student"}</span>
          <span className="text-white/40" aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-2 text-white"><FaClock className="text-orange-300" />{clock}</span>
          <span className="hidden text-slate-300 sm:inline">{date}</span>
        </div>
        <h1 className="text-3xl font-black sm:text-5xl">
          Welcome back, {user.first_name || user.name || "Student"}
        </h1>
        <p className="mt-3 max-w-xl text-slate-300">
          {isStudent ? "Your courses, classes and payments in one place." : "Manage your batches, mentor assignments and course updates."}
        </p>
        {isStudent && (
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => onNavigate("Course History")} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3 text-sm font-bold text-slate-900 hover:bg-orange-400 transition">
              <FaHistory /> Course history
            </button>
            <button type="button" onClick={() => onNavigate("Payment History")} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm font-bold hover:bg-white/20 transition">
              <FaReceipt /> Payment history
            </button>
          </div>
        )}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <MiniMetric label={isStudent ? "My courses" : "Courses"} value={metrics.courses} onClick={isStudent ? () => onNavigate("Courses") : undefined} />
          <MiniMetric label={isStudent ? "Course status" : "Batches"} value={isStudent ? metrics.studentBatchStatus : metrics.batches} onClick={isStudent ? () => onNavigate("Course History") : undefined} />
          <MiniMetric label="Role" value={metrics.status} />
        </div>
      </div>
    </section>
  );
};

const MiniMetric = ({ label, value, onClick }) => (
  <div onClick={onClick} className={"rounded-2xl bg-white p-5 text-slate-900 " + (onClick ? "cursor-pointer transition hover:-translate-y-1" : "")}>
    <p className="text-sm font-bold text-slate-500">{label}</p>
    <p className="mt-1 break-words text-2xl font-black">{value}</p>
  </div>
);

const mentorActions = [
  { menu: "Attendance", title: "Mark attendance", note: "Record today's class", icon: <FaCalendarCheck /> },
  { menu: "Batch Timings", title: "Batch timings", note: "See your class schedule", icon: <FaClock /> },
  { menu: "Leave Requests", title: "Leave requests", note: "Review student leave", icon: <FaEnvelopeOpenText /> },
];

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500";

const MentorOverview = ({ user, courses, batches, onNavigate }) => {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const date = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const name = user.first_name || user.name || "Mentor";
  const substituteCount = batches.filter((b) => b.role_type === "SUBSTITUTE").length;

  const stats = [
    { label: "Assigned batches", value: batches.length },
    { label: "Substitute batches", value: substituteCount },
    { label: "Courses", value: courses.length },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="overflow-hidden rounded-2xl bg-slate-900 text-white">
        <div className="flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm text-slate-400">{date}</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              {greeting}, {name}
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              {batches.length
                ? "Pick up where you left off with your batches."
                : "No batch is assigned to you yet. Your admin can assign one."}
            </p>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-white/10">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse justify-end px-4 first:pl-0 last:pr-0 sm:px-6">
                <dt className="mt-1 text-xs text-slate-400">{stat.label}</dt>
                <dd className="text-3xl font-bold tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="h-1 bg-orange-500" />
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {mentorActions.map((action) => (
          <button
            key={action.menu}
            type="button"
            onClick={() => onNavigate(action.menu)}
            className={`group flex cursor-pointer items-center gap-3 rounded-xl border border-orange-100 bg-white p-4 text-left transition hover:border-orange-400 ${focusRing}`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              {action.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-slate-900">{action.title}</span>
              <span className="block text-xs text-slate-500">{action.note}</span>
            </span>
            <FaChevronRight className="text-xs text-slate-300 group-hover:text-orange-500" />
          </button>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-orange-100 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">Your courses</h2>
          <button
            type="button"
            onClick={() => onNavigate("Courses")}
            className={`cursor-pointer rounded-md text-sm font-semibold text-orange-600 hover:text-orange-700 ${focusRing}`}
          >
            View all
          </button>
        </div>

        {courses.length ? (
          <ul className="divide-y divide-slate-100">
            {courses.map((course) => (
              <li key={course.id} className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-orange-400">
                  <FaLayerGroup />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900">{course.title}</p>
                  <p className="truncate text-sm text-slate-500">
                    {course.description || course.category?.replaceAll("_", " ") || "No description added"}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-slate-600">
                  {formatCourseDuration(course.duration_weeks)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            Courses will show here once a batch is assigned to you.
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
        <p className="text-sm text-slate-500">
          {courses.length} {courses.length === 1 ? "course" : "courses"}
        </p>
      </div>
      {isStudent && courses.length > 0 && (
        <button type="button" onClick={() => onNavigate?.("Course History")} className="cursor-pointer rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700">
          View full history &rarr;
        </button>
      )}
    </div>

    {courses.length ? (
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((course) => {
          const status =
            course.enrollment_status === "APPLIED" ? "Applied" : course.is_allocated ? "Batch Active" : "Enrolled";

          return (
            <div
              key={course.enrollment_id || course.id}
              onClick={() => isStudent && onSelectCourse?.(course.course_id || course.id)}
              className={"group flex flex-col overflow-hidden rounded-3xl bg-white shadow-lg transition " + (isStudent ? "cursor-pointer hover:-translate-y-1 hover:shadow-2xl" : "")}
            >
              <div className="relative overflow-hidden bg-slate-900 p-6 text-white">
                <div aria-hidden="true" className="absolute -right-10 -top-12 h-36 w-36 rounded-full border-[14px] border-orange-500/70" />
                <p className="relative text-xs font-bold text-orange-400">{course.category || "DEVOPS"}</p>
                <h3 className="relative mt-2 pr-10 text-xl font-black">{course.title}</h3>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="line-clamp-2 text-sm text-slate-600">
                  {course.description || `Practical training & deployment. Duration: ${formatCourseDuration(course.duration_weeks)}.`}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
                  {isStudent && <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-800">{status}</span>}
                  {course.batch_timing && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{course.batch_timing} BATCH</span>}
                  {!isStudent && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{formatCourseDuration(course.duration_weeks)}</span>}
                </div>
                {isStudent && course.is_allocated && (
                  <p className="mt-3 text-xs text-slate-500">
                    {course.batch_name || "Assigned Batch"} • {course.mentor_name || "Instructor"}
                  </p>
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
    ) : (
      <div className="rounded-3xl bg-white p-10 text-center shadow-lg sm:p-14">
        <FaBookOpen className="mx-auto text-5xl text-orange-500" />
        <p className="mt-4 text-2xl font-black text-slate-900">
          {isStudent ? "You have not enrolled in any courses yet" : "No courses found"}
        </p>
        <p className="mx-auto mt-2 max-w-md text-slate-500">
          {isStudent
            ? "Explore our career-oriented programs and enroll to access live classrooms and projects."
            : "Courses will appear here once configured."}
        </p>
        {isStudent && (
          <Link to="/courses" className="mt-6 inline-block rounded-full bg-orange-500 px-8 py-3 font-black text-slate-900 hover:bg-orange-400">
            Explore Courses
          </Link>
        )}
      </div>
    )}
  </div>
);

export default RoleDashboard;