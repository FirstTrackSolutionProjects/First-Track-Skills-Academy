import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBars,
  FaBookOpen,
  FaCamera,
  FaCalendarCheck,
  FaChevronDown,
  FaClock,
  FaCreditCard,
  FaHistory,
  FaHome,
  FaLayerGroup,
  FaReceipt,
  FaShareAlt,
  FaSignOutAlt,
  FaSpinner,
  FaTimes,
  FaUserGraduate,
  FaUserTie,
} from "react-icons/fa";
import { getBatches, getCourses } from "../service/courseService";
import { getMyMentorBatches, getBatchStudents } from "../service/batchService";
import { getMyEnrolledCourses } from "../service/enrollmentService";
import useStore, { storeActions } from "../store/useStore";
import { logoutUser } from "../service/authService";
import StudentAttendancePanel from "../components/attendance/StudentAttendancePanel";
import UserCourseHistoryPanel from "../components/courses/UserCourseHistoryPanel";
import UserPaymentHistoryPanel from "../components/payments/UserPaymentHistoryPanel";
import ReferralWalletPanel from "../components/referrals/ReferralWalletPanel";
import StudentProfilePanel from "../components/profile/StudentProfilePanel";
import StudentLeavePanel from "../components/attendance/StudentLeavePanel";
import { updateMyMentorProfile } from "../service/mentorService";
import uploadProfileImage from "../services/profileImageUpload";
import { formatCourseDuration } from "../utils/courseDuration";

const roleCopy = {
  MENTOR: {
    label: "MENTOR PANEL",
    title: "Mentor Dashboard",
    subtitle: "Batches, courses, and mentor activity mapped to your access.",
    icon: <FaUserTie />,
  },
  STUDENT: {
    label: "STUDENT PANEL",
    title: "Student Dashboard",
    subtitle: "Your enrolled courses, schedules, and learning materials.",
    icon: <FaUserGraduate />,
  },
};

const menuByRole = {
  MENTOR: [
    {
      title: "Overview",
      icon: <FaHome />,
      items: [{ name: "Dashboard", icon: <FaHome /> }],
    },
    {
      title: "Batches",
      icon: <FaLayerGroup />,
      items: [
        { name: "Batches", icon: <FaLayerGroup /> },
        { name: "Batch Timings", icon: <FaClock /> },
      ],
    },
    {
      title: "Courses",
      icon: <FaBookOpen />,
      items: [{ name: "Courses", icon: <FaBookOpen /> }],
    },
    {
      title: "Account",
      icon: <FaUserTie />,
      items: [{ name: "Profile", icon: <FaUserTie /> }],
    },
  ],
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

const formatBatchTiming = (timing) =>
  timing === "MORNING" ? "MORNING (09:00–11:00)" : timing ? `${timing} BATCH` : "Timing not set";

const formatBatchDate = (date) => {
  if (!date) return "No start date";
  const parsedDate = new Date(`${String(date).slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsedDate.getTime()) ? String(date) : parsedDate.toLocaleDateString();
};

const getAssignedMentorName = (batch) =>
  batch.role_type === "SUBSTITUTE" || batch.is_user_substitute
    ? batch.active_substitute?.substitute_name || batch.mentor_name || "Not assigned"
    : batch.mentor_name || "Not assigned";

const RoleDashboard = () => {
  const navigate = useNavigate();
  const { auth } = useStore();
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openSections, setOpenSections] = useState({
    Overview: true,
    Batches: true,
    Courses: true,
    Finance: true,
    Account: true,
  });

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
        } else {
          const courseData = await getCourses(auth.token);
          setCourses(courseData || []);
        }

        if (role === "MENTOR") {
          const batchData = await getMyMentorBatches();
          if (Array.isArray(batchData)) {
            const normalized = batchData.map((b) => ({
              ...b,
              role_type: b.is_user_substitute ? "SUBSTITUTE" : "PRIMARY",
            }));
            setBatches(normalized);
          } else {
            const primary = (batchData?.primary_batches || []).map((b) => ({ ...b, role_type: "PRIMARY" }));
            const substitute = (batchData?.substitute_batches || []).map((b) => ({ ...b, role_type: "SUBSTITUTE" }));
            setBatches([...primary, ...substitute]);
          }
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
                isOpen={openSections[section.title]}
                onToggle={(title) => setOpenSections((prev) => ({ ...prev, [title]: !prev[title] }))}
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
              {activeMenu === "Dashboard" && (
                <>
                  <HeroPanel
                    copy={copy}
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
                  {role === "MENTOR" && <BatchPanel batches={batches} onOpenBatch={openBatch} />}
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
              {activeMenu === "Attendance" && isStudent && (
                <StudentAttendancePanel />
              )}
              {activeMenu === "Leave Requests" && isStudent && <StudentLeavePanel courses={courses} />}
              {activeMenu === "Profile" && (
                isStudent ? <StudentProfilePanel auth={auth} /> : <ProfilePanel
                  auth={auth}
                  user={auth.user}
                  courses={courses}
                  batches={batches}
                  isStudent={false}
                  onNavigate={handleMenuClick}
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
  const [imageFailed, setImageFailed] = useState(false);
  const menuRef = useRef(null);
  const image = user.student_profile?.profile_image || user.mentor_profile?.profile_image;
  const name = user.first_name || user.name || "User";

  useEffect(() => setImageFailed(false), [image]);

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
      <img src={image} alt="" onError={() => setImageFailed(true)} className={size + " shrink-0 rounded-full border-2 border-orange-500 object-cover"} />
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

const SidebarSection = ({ section, activeMenu, isOpen, onToggle, onMenuClick }) => (
  <div>
    <button
      onClick={() => onToggle(section.title)}
      className="flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-400 hover:bg-white/5"
    >
      <span className="flex items-center gap-2">
        {section.icon}
        {section.title}
      </span>
      <FaChevronDown className={`transition ${isOpen ? "rotate-180" : ""}`} />
    </button>
    {isOpen && (
      <div className="mt-1 grid gap-1.5">
        {section.items.map((item) => (
          <button
            key={item.name}
            onClick={() => onMenuClick(item.name)}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
              activeMenu === item.name
                ? "bg-orange-500 text-slate-900 font-bold shadow-lg"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span className="text-base">{item.icon}</span>
            {item.name}
          </button>
        ))}
      </div>
    )}
  </div>
);

const HeroPanel = ({ copy, user, metrics, isStudent, onNavigate }) => {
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

const BatchPanel = ({ batches, onOpenBatch }) => (
  <Panel icon={<FaLayerGroup />} title="My Assigned Batches">
    {batches.length ? (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {batches.map((batch) => (
          <button
            key={`${batch.id}-${batch.role_type || "batch"}`}
            onClick={() => onOpenBatch(batch)}
            className={`rounded-xl border p-5 text-left shadow-sm transition hover:shadow-md ${
              batch.role_type === "SUBSTITUTE"
                ? "border-amber-200 bg-amber-50/20 hover:border-amber-400 hover:bg-amber-50/40"
                : "border-slate-200 bg-white hover:border-orange-400 hover:bg-orange-50/20"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {batch.course?.category || "COURSE"}
              </span>
              {batch.role_type === "SUBSTITUTE" ? (
                <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-800 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-600 animate-pulse" />
                  SUBSTITUTE COVERAGE
                </span>
              ) : (
                <span className="rounded-full bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                  PRIMARY INSTRUCTOR
                </span>
              )}
            </div>

            <h3 className="mt-3 text-xl font-bold text-slate-900">{batch.batch_name}</h3>
            <p className="mt-1 text-sm font-semibold text-slate-700">{batch.course?.title || batch.course_title || "Course"}</p>
            <p className="mt-1 text-xs text-slate-500">Assigned Mentor: {getAssignedMentorName(batch)}</p>

            {batch.role_type === "SUBSTITUTE" && batch.substitute_info && (
              <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900">
                <p className="font-semibold">
                  Coverage: {batch.substitute_info.start_date?.slice(0, 10)} &rarr; {batch.substitute_info.end_date?.slice(0, 10)}
                </p>
                {batch.substitute_info.reason && (
                  <p className="mt-1 text-amber-700">Reason: {batch.substitute_info.reason}</p>
                )}
              </div>
            )}

            <div className="mt-4 grid gap-1 text-xs text-slate-500">
              <p><span className="font-semibold text-slate-700">Timing:</span> {formatBatchTiming(batch.batch_timing)}</p>
              <p><span className="font-semibold text-slate-700">Start Date:</span> {formatBatchDate(batch.start_date)}</p>
            </div>

            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-orange-600">
              View Class &amp; Student Roster &rarr;
            </span>
          </button>
        ))}
      </div>
    ) : (
      <p className="text-slate-600">No batches assigned yet.</p>
    )}
  </Panel>
);

const BatchDetails = ({ batch, onBack }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (batch?.id) {
      setLoading(true);
      getBatchStudents(batch.id)
        .then((data) => setStudents(data || []))
        .catch((err) => toast.error(err.message))
        .finally(() => setLoading(false));
    }
  }, [batch?.id]);

  return (
    <Panel icon={<FaLayerGroup />} title={batch.batch_name}>
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold text-slate-900">{batch.batch_name}</h3>
            {batch.role_type === "SUBSTITUTE" ? (
              <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                SUBSTITUTE COVERAGE
              </span>
            ) : (
              <span className="rounded-full bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                PRIMARY INSTRUCTOR
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-orange-600 mt-1">
            {batch.course?.title || batch.course_title || "Course unavailable"}
          </p>
        </div>
        <button
          onClick={onBack}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          &larr; Back to Batches
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <InfoBox label="Batch Timing" value={formatBatchTiming(batch.batch_timing)} />
        <InfoBox label="Start Date" value={batch.start_date ? formatBatchDate(batch.start_date) : "N/A"} />
        <InfoBox label="End Date" value={batch.end_date ? new Date(batch.end_date).toLocaleDateString() : "N/A"} />
        <InfoBox label="Status" value={batch.status} />
        <InfoBox label="Course Category" value={batch.course?.category || batch.course_category || "N/A"} />
        <InfoBox label="Assigned Mentor" value={getAssignedMentorName(batch)} />
        <InfoBox label="Enrolled Students" value={`${students.length} Students`} />
      </div>

      {batch.role_type === "SUBSTITUTE" && batch.substitute_info && (
        <div className="mb-8 rounded-xl bg-amber-50 border border-amber-200 p-4">
          <h4 className="font-bold text-amber-900 text-sm">Substitute Coverage Period</h4>
          <p className="text-xs text-amber-800 mt-1">
            Active from <span className="font-semibold">{batch.substitute_info.start_date?.slice(0, 10)}</span> to <span className="font-semibold">{batch.substitute_info.end_date?.slice(0, 10)}</span>
          </p>
          {batch.substitute_info.reason && (
            <p className="text-xs text-amber-700 mt-1">Coverage Reason: {batch.substitute_info.reason}</p>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-lg font-bold text-slate-900">Enrolled Student Roster</h4>
            <p className="text-xs text-slate-500">Students assigned to this batch across colleges</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {students.length} Students
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center p-8">
            <FaSpinner className="animate-spin text-orange-500 text-2xl" />
          </div>
        ) : students.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">College / Origin</th>
                  <th className="py-3 px-4">Timing</th>
                  <th className="py-3 px-4">Allocated Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => (
                  <tr key={st.enrollment_id || st.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>{st.student_name || "Student"}</div>
                      <div className="text-xs text-slate-500 font-normal">{st.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {st.college_name || "Direct Student"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{st.batch_timing || batch.batch_timing}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {st.allocated_at ? new Date(st.allocated_at).toLocaleDateString() : (st.enrolled_at ? new Date(st.enrolled_at).toLocaleDateString() : "N/A")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            No students currently enrolled in this batch.
          </div>
        )}
      </div>
    </Panel>
  );
};

const BatchTimingsPanel = ({ batches }) => (
  <Panel icon={<FaClock />} title="Batch Timings">
    {batches.length ? (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {batches.map((batch) => (
          <InfoBox
            key={batch.id}
            label={batch.batch_name}
            value={`${formatBatchTiming(batch.batch_timing)} | ${formatBatchDate(batch.start_date)}`}
          />
        ))}
      </div>
    ) : (
      <p className="text-slate-600">No batch timings found.</p>
    )}
  </Panel>
);

const ProfilePanel = ({ auth, user, courses = [], batches = [], isStudent, onNavigate }) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const mentorProfile = user?.mentor_profile || {};
  const [mentorForm, setMentorForm] = useState(() => ({
    phone_number: mentorProfile.phone_number || user?.phone_number || "",
    designation: mentorProfile.designation || "",
    subjects: Array.isArray(mentorProfile.subjects) ? mentorProfile.subjects.join(", ") : mentorProfile.subjects || "",
    bio: mentorProfile.bio || "",
  }));
  const role = user?.role || (isStudent ? "STUDENT" : "MENTOR");
  const fullNameStr = [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ") || user?.name || (isStudent ? "Student User" : "Mentor User");
  const profile = user?.student_profile || user?.mentor_profile || user?.admin_profile || user?.college_profile || {};
  const profileImageUrl = profile?.profile_image || profile?.logo_url;

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl(profileImageUrl || "");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photoFile, profileImageUrl]);

  return (
    <Panel icon={isStudent ? <FaUserGraduate /> : <FaUserTie />} title="Personal Profile">
      {/* Profile Header Banner */}
      <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50/90 to-amber-50/70 p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {photoPreviewUrl ? (
            <img
              src={photoPreviewUrl}
              alt={`${fullNameStr} profile`}
              className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-md"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-2xl font-bold text-white shadow-md">
              {(user?.first_name?.[0] || user?.name?.[0] || "U").toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-bold text-slate-900">{fullNameStr}</h3>
              <span className="rounded-full bg-orange-100 text-orange-700 border border-orange-200 px-3 py-0.5 text-xs font-bold">
                {role}
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-0.5">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isStudent && <button type="button" onClick={() => setEditing((value) => { if (value) { setPhotoFile(null); setPhotoError(""); } return !value; })} className="rounded-xl border border-orange-200 bg-white px-4 py-2 text-sm font-bold text-orange-700 hover:bg-orange-50">{editing ? "Cancel edit" : "Edit profile"}</button>}
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
            Active Verified Account
          </span>
        </div>
      </div>

      <h4 className="text-base font-bold text-slate-800 mb-4">Personal & Contact Details</h4>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <InfoBox label="Full Name" value={fullNameStr} />
        <InfoBox label="Email Address" value={user?.email || "N/A"} />
        <InfoBox
          label="Phone Number"
          value={user?.phone_number || profile?.phone_number || user?.phone || (user?.role === "MENTOR" ? "Not provided" : "+91 91234 65569")}
        />
        {isStudent && (
          <>
            <InfoBox label="Gender" value={profile?.gender || "Not specified"} />
            <InfoBox label="Date of Birth" value={profile?.dob ? profile.dob.slice(0, 10) : "Not specified"} />
            <InfoBox label="District / City" value={profile?.district || "Not specified"} />
            <InfoBox label="State" value={profile?.state || "Not specified"} />
            <InfoBox label="PIN Code" value={profile?.pin || "Not specified"} />
          </>
        )}
        <InfoBox label="Role" value={role} />
        <InfoBox label="Account ID" value={`#${role.slice(0, 3)}-${user?.id || "001"}`} />
        <InfoBox label="Account Status" value="Active" />
      </div>

      {isStudent ? (
        <>
          <h4 className="text-base font-bold text-slate-800 mb-4">Educational Background</h4>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            <InfoBox label="Highest Qualification" value={profile?.qualification || "Bachelor's / Pursuing Degree"} />
            <InfoBox label="College / University" value={profile?.college || "First Track Skills Academy"} />
            <InfoBox
              label="Profile Image"
              value={profile?.profile_image ? (
                <a href={profile.profile_image} target="_blank" rel="noreferrer" className="text-orange-600 hover:underline">
                  View image
                </a>
              ) : "Not available"}
            />
            <InfoBox
              label="Resume"
              value={profile?.resume ? (
                <a href={profile.resume} target="_blank" rel="noreferrer" className="text-orange-600 hover:underline">
                  Open resume
                </a>
              ) : "Not attached"}
            />
          </div>

          <h4 className="text-base font-bold text-slate-800 mb-4">Academic & Enrollment Overview</h4>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoBox label="Enrolled Courses" value={`${courses.length} Active Program${courses.length === 1 ? "" : "s"}`} />
            <InfoBox label="Course Status" value="Pending Batch Allocation" />
            <InfoBox label="Institution" value="First Track Skills Academy" />
          </div>

          <div className="mt-6 flex items-center gap-3 pt-4 border-t border-slate-100 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate?.("Course History")}
              className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100 transition shadow-2xs cursor-pointer"
            >
              <FaHistory />
              View Full Course History
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("Payment History")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 transition shadow-2xs cursor-pointer"
            >
              <FaReceipt />
              View Fee Payment History
            </button>
          </div>
        </>
      ) : (
        <>
          <h4 className="text-base font-bold text-slate-800 mb-4">Instructor & Mentorship Overview</h4>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoBox label="Assigned Batches" value={`${batches.length} Active Batches`} />
            <InfoBox label="Specialization" value={Array.isArray(profile?.subjects) ? profile.subjects.join(", ") : profile?.subjects || "Not added"} />
            <InfoBox label="Instructor Status" value="Official Academy Mentor" />
            {profile?.designation && <InfoBox label="Designation" value={profile.designation} />}
            {profile?.bio && <div className="sm:col-span-2 lg:col-span-3"><InfoBox label="Bio / Experience" value={profile.bio} /></div>}
          </div>
          {editing && <form className="mt-6 grid gap-4 rounded-2xl border border-orange-100 bg-orange-50/50 p-5 sm:grid-cols-2" onSubmit={async (event) => {
            event.preventDefault();
            setSaving(true);
            try {
              const payload = { ...mentorForm, subjects: mentorForm.subjects.split(",").map((item) => item.trim()).filter(Boolean) };
              if (photoFile) payload.profile_image = await uploadProfileImage(photoFile);
              const updated = await updateMyMentorProfile(payload);
              storeActions.setAuth({ ...auth, user: { ...user, ...updated, mentor_profile: { ...user.mentor_profile, ...updated.mentor_profile } } });
              setPhotoFile(null);
              setEditing(false);
              toast.success("Mentor profile saved");
            } catch (error) {
              toast.error(error.response?.data?.message || error.message || "Could not save profile");
            } finally { setSaving(false); }
          }}>
            {[['phone_number','Phone number'],['designation','Designation'],['subjects','Expertise (comma separated)']].map(([name,label]) => <label key={name} className="text-sm font-bold text-slate-700">{label}<input className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium" value={mentorForm[name]} onChange={(event) => setMentorForm((value) => ({ ...value, [name]: event.target.value }))} /></label>)}
            <div className="rounded-xl border border-orange-200 bg-white p-4">
              <p className="text-sm font-bold text-slate-700">Profile photo</p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {photoPreviewUrl ? <img src={photoPreviewUrl} alt="Selected mentor profile preview" className="h-20 w-20 rounded-2xl border border-slate-200 object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-orange-100 text-2xl font-black text-orange-700">{(user?.first_name?.[0] || "M").toUpperCase()}</div>}
                <div className="min-w-0 flex-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400">
                    <FaCamera /> {photoFile ? "Choose another photo" : "Change profile photo"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      setPhotoError("");
                      if (file && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                        setPhotoFile(null);
                        setPhotoError("Choose a JPEG, PNG, or WebP image.");
                      } else if (file && file.size > 5 * 1024 * 1024) {
                        setPhotoFile(null);
                        setPhotoError("The image must be 5 MB or smaller.");
                      } else {
                        setPhotoFile(file);
                      }
                      event.target.value = "";
                    }} />
                  </label>
                  <p className="mt-2 truncate text-xs text-slate-500">{photoFile ? photoFile.name : "Current photo will stay until you choose a replacement."}</p>
                  {photoError && <p role="alert" className="mt-1 text-sm font-semibold text-rose-600">{photoError}</p>}
                  <p className="mt-1 text-xs text-slate-500">JPEG, PNG or WebP · up to 5 MB</p>
                </div>
              </div>
            </div>
            <label className="text-sm font-bold text-slate-700 sm:col-span-2">Bio / Experience<textarea maxLength={1000} rows={4} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium" value={mentorForm.bio} onChange={(event) => setMentorForm((value) => ({ ...value, bio: event.target.value }))} /></label>
            <div className="flex items-center justify-between text-xs text-slate-500 sm:col-span-2"><span>Expertise ko comma se alag karein. Photo JPEG/PNG/WebP, max 5 MB.</span><span>{mentorForm.bio.length}/1000</span></div>
            <button disabled={saving} className="rounded-xl bg-orange-500 px-5 py-3 font-bold text-slate-950 disabled:opacity-50 sm:col-span-2">{saving ? "Saving…" : "Save profile"}</button>
          </form>}
        </>
      )}
    </Panel>
  );
};

const InfoBox = ({ label, value }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
    <p className="mt-2 break-words text-lg font-semibold text-slate-900">{value}</p>
  </div>
);

const Panel = ({ icon, title, action, children }) => (
  <section className="rounded-3xl bg-white p-4 shadow-lg sm:p-8">
    <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-lg text-slate-900">
          {icon}
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
      </div>
      {action && <div>{action}</div>}
    </div>
    {children}
  </section>
);

export default RoleDashboard;
