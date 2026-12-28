import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaSpinner, FaEnvelope, FaPhoneAlt, FaBuilding, FaShieldAlt, FaSignOutAlt, FaChalkboardTeacher, FaBookOpen, FaLayerGroup, FaUniversity, FaUserGraduate, FaUserCog, FaChevronRight } from "react-icons/fa";
import MarkAttendancePanel from "../components/attendance/MarkAttendancePanel";
import AttendanceSessionsPanel from "../components/attendance/AttendanceSessionsPanel";
import ScheduleLiveSessionPanel from "../components/attendance/ScheduleLiveSessionPanel";
import PaymentTransactionsPanel from "../components/payments/PaymentTransactionsPanel";
import ReferralWithdrawalsAdminPanel from "../components/referrals/ReferralWithdrawalsAdminPanel";
import useStore, { storeActions } from "../store/useStore";
import { logoutUser } from "../service/authService";
import { createAdmin, getAdminDashboardStats } from "../service/adminService";
import {
  getColleges,
  getSuperadminColleges,
  getSuperadminStudents,
  updateCollegeStatus,
} from "../service/collegeService";
import { createBatch, createCourse, getBatches, getCourses } from "../service/courseService";
import { getBatches as fetchBatchesApi } from "../service/batchService";
import { createMentor, ensureAcademyMentorRoster, getMentors } from "../service/mentorService";
import { getUsers, updateUserProfile } from "../service/userService";
import { collegeProfileIdParamSchema, updateCollegeProfileStatusSchema } from "../validator/collegeProfileSchema";
import { createBatchSchema, createCourseSchema } from "../validator/courseSchema";
import { adminOnboardingSchema } from "../validator/adminProfileSchema";
import { mentorOnboardingSchema } from "../validator/mentorSchema";
import { mapZodIssuesToFieldErrors } from "../validator/validation";
import { AdminDashboardHeader, AdminDashboardSidebar } from "../components/admin/AdminDashboardNavigation";
import { MiniMetric, MetricCard, CollegeList, ActionButtons, CollegeDetails, UserTable, StudentMiniTable, StudentEnrollmentTable, Pagination, TextInput, SelectInput, SearchBox, StatusBadge, InfoBox, EmptyState, Panel } from "../components/admin/AdminDashboardWidgets";
import { CollegeDrilldown, StudentsPanel, StudentAccountsPanel } from "../components/admin/AdminDashboardStudentPanels";
import { HeroPanel, MetricSection, AdminDataPanel, MentorDataPanel, MentorAvailabilityPanel, StudentLeaveRequestsPanel, OperationsPanel, CourseDataPanel, BatchDataPanel, AdminFormPanel, MentorFormPanel, CourseFormPanel, BatchFormPanel, BatchTable } from "../components/admin/AdminDashboardPanels";
import { EditCourseDurationModal, EditCoursePricingModal } from "../components/admin/AdminDashboardCourseComponents";
import { ManageMentorsModal, BatchRosterModal, StudentBatchTrackerModal, StudentAllocationPanel } from "../components/admin/AdminDashboardBatchComponents";
import { DetailModal } from "../components/admin/AdminDashboardAccountModals";
import { formatCoursePrice, getCoursePricing } from "../utils/coursePricing";
import { formatCourseDuration } from "../utils/courseDuration";
import uploadProfileImage from "../services/profileImageUpload";

const statusColors = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-100",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-100",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-100",
  ENROLLED: "bg-blue-50 text-blue-700 border-blue-100",
  APPLIED: "bg-purple-50 text-purple-700 border-purple-200",
  SUCCESS: "bg-emerald-50 text-emerald-700 border-emerald-100",
  FAILED: "bg-rose-50 text-rose-700 border-rose-100",
  IN_PROGRESS: "bg-amber-50 text-amber-700 border-amber-100",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-100",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-100",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-100",
  INACTIVE: "bg-slate-50 text-slate-700 border-slate-200",
};

const initialStudentFilters = {
  search: "",
  college_id: "",
  course_id: "",
  batch_timing: "",
  enrollment_status: "",
  sort_by: "joined_at",
  sort_direction: "desc",
  page: 1,
  limit: 20,
};

const initialAdminForm = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email: "",
  password: "",
  confirm_password: "",
  department: "",
  phone_number: "",
  role: "ADMIN",
};

const initialMentorForm = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email: "",
  phone_number: "",
  password: "",
  confirm_password: "",
  subjects_text: "",
  bio: "",
  role: "MENTOR",
};

const initialCourseForm = {
  title: "",
  slug: "",
  category: "FRONTEND",
  description: "",
  duration_weeks: 12,
  thumbnail_url: "",
  google_classroom_link: "",
};

const initialBatchForm = {
  course_id: "",
  mentor_id: "",
  batch_name: "",
  batch_timing: "MORNING",
  start_date: "",
  end_date: "",
  status: "ACTIVE",
};

const adminMenuRouteSlugs = {
  Dashboard: "dashboard",
  Operations: "operations",
  "Admin Data": "admin-data",
  "Add Admin": "add-admin",
  "Mentor Data": "mentor-data",
  "Mentor Availability": "mentor-availability",
  "Add Mentor": "add-mentor",
  "Course Data": "course-data",
  "Add Course": "add-course",
  "Batch Data": "batch-data",
  "Add Batch": "add-batch",
  "College Names": "college-names",
  "College Verification": "college-verification",
  Pending: "pending-colleges",
  Approved: "approved-colleges",
  Rejected: "rejected-colleges",
  "All Colleges": "all-colleges",
  Students: "students",
  "Student Accounts": "student-accounts",
  "Student Leave Requests": "student-leave-requests",
  "Student Allocation": "student-allocation",
  "Mark Attendance": "mark-attendance",
  "Attendance Sessions": "attendance-sessions",
  "Schedule Live Class": "schedule-live-class",
  Transactions: "transactions",
  "Referral Withdrawals": "referral-withdrawals",
  Profile: "profile",
};

const adminMenuByRouteSlug = Object.fromEntries(
  Object.entries(adminMenuRouteSlugs).map(([label, slug]) => [slug, label])
);

const getAdminMenuFromPath = (pathname, role) => {
  const routeSlug = pathname.split("/").filter(Boolean).at(-1);
  const menu = adminMenuByRouteSlug[routeSlug] || "Dashboard";
  return role && role !== "SUPERADMIN" && ["Admin Data", "Add Admin"].includes(menu) ? "Dashboard" : menu;
};

const fullName = (user) =>
  [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");

const isActiveMentor = (mentor) => mentor?.is_active !== false && mentor?.user?.is_active !== false;

const getAdminRows = (admin) => [
  { label: "Full Name", value: fullName(admin) || (admin?.role === "SUPERADMIN" ? "First Track Solution Technologies" : "Admin User") },
  { label: "Email Address", value: admin.email || "N/A" },
  { label: "Phone Number", value: admin.phone_number || admin.admin_profile?.phone_number || (admin?.role === "SUPERADMIN" ? "8240742313" : "+91 91000 00001") },
  { label: "System Role", value: admin.role || "ADMIN" },
  { label: "Department", value: admin.department || admin.admin_profile?.department || "Administration" },
  { label: "Account ID", value: `#ADM-${admin.id || "001"}` },
  { label: "Account Status", value: admin.is_active === false ? "Disabled" : "Active Verified" },
  { label: "Account Created", value: admin.created_at ? new Date(admin.created_at).toLocaleString() : "N/A" },
];

const getMentorRows = (mentor) => {
  const profile = mentor.mentor_profile || {};
  const subjects = Array.isArray(profile.subjects)
    ? profile.subjects.join(", ")
    : profile.subjects || "AWS Deployment, DevOps & Cloud";
  const isActive = (mentor.is_active !== undefined ? mentor.is_active : mentor.user?.is_active) !== false;

  return [
    { label: "Full Name", value: fullName(mentor) || "Aditya Kumar" },
    { label: "Designation", value: profile.designation || "Mentor" },
    { label: "Email Address", value: mentor.email?.startsWith("mentor-roster-") ? "Not added yet" : mentor.email || "N/A" },
    { label: "Phone Number", value: mentor.phone_number || profile.phone_number || "Not provided" },
    { label: "System Role", value: mentor.role || "MENTOR" },
    { label: "Subjects / Expertise", value: subjects },
    { label: "Bio / Experience", value: profile.bio || "AWS Cloud & Deployment mentor guiding students through CI/CD, containerization, and AWS cloud management." },
    { label: "Account ID", value: `#MEN-${mentor.id || "001"}` },
    { label: "Account Status", value: !isActive ? "Disabled" : "Active Instructor" },
    { label: "Account Created", value: mentor.created_at ? new Date(mentor.created_at).toLocaleString() : "N/A" },
  ];
};

const getStudentRows = (student) => {
  const profile = student.student_profile || {};
  const phone = student.phone_number || profile.phone_number || student.phone || "+91 91234 65569";
  const gender = student.gender || profile.gender || "N/A";
  const dob = student.dob || profile.dob ? (student.dob || profile.dob).toString().slice(0, 10) : "N/A";
  const qualification = student.qualification || profile.qualification || "N/A";
  const collegeName = student.student_college || profile.college || student.college_name || "First Track Skills Academy";
  const addressParts = [
    student.district || profile.district,
    student.state || profile.state,
    student.pin || profile.pin ? `PIN: ${student.pin || profile.pin}` : null,
  ].filter(Boolean);
  const location = addressParts.length
    ? addressParts.join(", ")
    : student.college_city
    ? `${student.college_city}, ${student.college_state || ""}`
    : "N/A";
  const isActive = student.is_active !== false;

  return [
    { label: "Student Name", value: student.student_name || fullName(student) || "Student" },
    { label: "Email Address", value: student.email || "N/A" },
    { label: "Phone Number", value: phone },
    { label: "Gender", value: gender },
    { label: "Date of Birth", value: dob },
    { label: "Highest Qualification", value: qualification },
    { label: "College / University", value: collegeName },
    { label: "Address / Location", value: location },
    { label: "System Role", value: student.role || "STUDENT" },
    { label: "Account Status", value: !isActive ? "Disabled" : (student.enrollment_status || "Active Student") },
    { label: "Enrolled Course", value: student.course_title || "AWS Deployment" },
    { label: "Course Category", value: student.course_category || "DEVOPS" },
    { label: "Batch Timing", value: student.batch_timing || "MORNING BATCH" },
    { label: "Enrollment Status", value: student.enrollment_status || "ENROLLED" },
    { label: "Enrollment ID", value: student.enrollment_id ? `#ENR-${student.enrollment_id}` : `#ENR-${student.id || "001"}` },
    { label: "Joined Date", value: student.joined_at ? new Date(student.joined_at).toLocaleString() : (student.created_at ? new Date(student.created_at).toLocaleString() : "N/A") },
    ...(student.profile_image || profile.profile_image
      ? [{ label: "Profile Image", value: "Open profile image", href: student.profile_image || profile.profile_image }]
      : []),
    ...(student.resume || profile.resume
      ? [{ label: "Resume", value: "Open resume", href: student.resume || profile.resume }]
      : []),
  ];
};

const getCourseRows = (course) => {
  const { basePrice, effectivePrice, gstAmount, totalPrice } = getCoursePricing(course);
  const discountPct = Number(course.discount_percentage) || 0;
  const discountPrice = course.discount_price !== null && course.discount_price !== undefined ? Number(course.discount_price) : null;

  return [
    { label: "Course Title", value: course.title || "N/A" },
    { label: "Course Slug", value: course.slug || "No slug" },
    { label: "Category", value: course.category || "N/A" },
    { label: "Course Fee (before GST)", value: `₹${formatCoursePrice(basePrice)}` },
    { label: "Discount", value: discountPct > 0 ? `${discountPct}% OFF` : (discountPrice !== null && effectivePrice < basePrice ? `Fixed discount (₹${formatCoursePrice(basePrice - effectivePrice)})` : "None (0%)") },
    { label: "Effective Student Fee (before GST)", value: `₹${formatCoursePrice(effectivePrice)}` },
    { label: "GST (18%)", value: `₹${formatCoursePrice(gstAmount)}` },
    { label: "Total Payable", value: `₹${formatCoursePrice(totalPrice)}` },
    { label: "Duration", value: formatCourseDuration(course.duration_weeks) },
    { label: "Description", value: course.description || "No description provided." },
    { label: "Google Classroom Link", value: course.google_classroom_link || "N/A" },
    { label: "Course Status", value: course.is_active === false ? "Disabled" : "Active" },
    { label: "Course ID", value: `#CRS-${course.id}` },
    { label: "Created At", value: course.created_at ? new Date(course.created_at).toLocaleString() : "N/A" },
  ];
};

const getBatchRows = (batch) => [
  { label: "Batch Name", value: batch.batch_name || "N/A" },
  { label: "Course", value: batch.course?.title || batch.course_title || "N/A" },
  { label: "Mentor / Instructor", value: batch.mentor ? fullName(batch.mentor) : batch.mentor_name || "Unassigned" },
  { label: "Batch Timing", value: `${batch.batch_timing || "MORNING"} BATCH` },
  { label: "Start Date", value: batch.start_date ? new Date(batch.start_date).toLocaleDateString() : "N/A" },
  { label: "End Date", value: batch.end_date ? new Date(batch.end_date).toLocaleDateString() : "N/A" },
  { label: "Status", value: batch.status || "ACTIVE" },
  { label: "Enrolled Students", value: `${batch.student_count ?? batch.enrollments?.length ?? 0} students` },
  { label: "Batch ID", value: `#BTC-${batch.id}` },
  { label: "Created At", value: batch.created_at ? new Date(batch.created_at).toLocaleString() : "N/A" },
];

const AdminDashboard = () => {
  const { auth } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [colleges, setColleges] = useState([]);
  const [users, setUsers] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [superColleges, setSuperColleges] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [studentsPage, setStudentsPage] = useState({ data: [], page: 1, limit: 20, totalPages: 1, count: 0 });
  const [studentAccountsPage, setStudentAccountsPage] = useState({ data: [], page: 1, limit: 100, totalPages: 1, count: 0 });
  const [studentFilters, setStudentFilters] = useState(initialStudentFilters);
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentAccountsLoading, setStudentAccountsLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [activeMenu, setActiveMenu] = useState(() => getAdminMenuFromPath(location.pathname, auth?.user?.role));
  const [openSections, setOpenSections] = useState({
    Overview: true,
    Admin: false,
    Mentors: false,
    Courses: false,
    Colleges: false,
    "College Verification": false,
    Students: false,
    College: false,
    Attendance: false,
    Payments: false,
    Account: false,
  });
  const [attendancePreselection, setAttendancePreselection] = useState(null);
  const [openCollegeIds, setOpenCollegeIds] = useState({});
  const [openCourseIds, setOpenCourseIds] = useState({});
  const [search, setSearch] = useState("");
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [adminForm, setAdminForm] = useState(initialAdminForm);
  const [mentorForm, setMentorForm] = useState(initialMentorForm);
  const [adminImageFile, setAdminImageFile] = useState(null);
  const [mentorImageFile, setMentorImageFile] = useState(null);
  const [courseForm, setCourseForm] = useState(initialCourseForm);
  const [batchForm, setBatchForm] = useState(initialBatchForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [selectedBatchForMentors, setSelectedBatchForMentors] = useState(null);
  const [selectedBatchForRoster, setSelectedBatchForRoster] = useState(null);
  const [batchDataNavigation, setBatchDataNavigation] = useState({ courseId: "", searchTerm: "" });
  const [selectedCourseForPricing, setSelectedCourseForPricing] = useState(null);
  const [selectedCourseForDuration, setSelectedCourseForDuration] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ownProfileEditing, setOwnProfileEditing] = useState(false);
  const [ownProfileSaving, setOwnProfileSaving] = useState(false);
  const [ownProfileForm, setOwnProfileForm] = useState({});

  const role = auth?.user?.role;
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";
  const isSuperadmin = role === "SUPERADMIN";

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

  const loadBaseData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const [collegeData, userData, mentorData, superCollegeData, courseData, batchData, statsData] = await Promise.all([
        getColleges(auth.token).catch((err) => { console.warn("Failed to load colleges:", err); return []; }),
        getUsers(auth.token, { limit: 100 }).catch((err) => { console.warn("Failed to load users:", err); return { data: [] }; }),
        getMentors({ limit: 100 }).catch((err) => { console.warn("Failed to load mentors:", err); return { data: [] }; }),
        isSuperadmin
          ? getSuperadminColleges(auth.token).catch((err) => { console.warn("Failed to load superadmin colleges:", err); return []; })
          : Promise.resolve([]),
        getCourses().catch((err) => { console.warn("Failed to load courses:", err); return []; }),
        fetchBatchesApi().catch((err) => { console.warn("Failed to load batches:", err); return []; }),
        getAdminDashboardStats().catch((err) => {
          console.error("Failed to load dashboard statistics:", err);
          toast.error(err.response?.data?.message || "Failed to load dashboard statistics");
          return null;
        }),
      ]);
      setColleges(collegeData || []);
      setUsers(userData?.data || []);
      setMentors((mentorData?.data || []).map((mentor) => ({
        ...mentor.user,
        mentor_profile: mentor,
      })));
      setSuperColleges(superCollegeData || []);
      setCourses(courseData || []);
      setBatches(batchData || []);
      setDashboardStats(statsData);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [auth, isSuperadmin]);

  const loadStudents = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setStudentsLoading(true);
      const data = await getSuperadminStudents(auth.token, studentFilters);
      setStudentsPage(data || { data: [], page: 1, limit: 20, totalPages: 1, count: 0 });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setStudentsLoading(false);
    }
  }, [auth, isAdmin, studentFilters]);

  const loadStudentAccounts = useCallback(async (page = 1) => {
    if (!isAdmin) return;
    try {
      setStudentAccountsLoading(true);
      const result = await getUsers(auth.token, { page, limit: 100, filters: { role: "STUDENT" } });
      setStudentAccountsPage(result || { data: [], page, limit: 100, totalPages: 1, count: 0 });
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to load student accounts");
    } finally {
      setStudentAccountsLoading(false);
    }
  }, [auth, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      Promise.resolve().then(() => loadBaseData(false));
    }
  }, [isAdmin, loadBaseData]);

  useEffect(() => {
    if (activeMenu === "Students") {
      Promise.resolve().then(loadStudents);
    }
  }, [activeMenu, loadStudents]);

  useEffect(() => {
    if (activeMenu === "Student Accounts") {
      Promise.resolve().then(loadStudentAccounts);
    }
  }, [activeMenu, loadStudentAccounts]);

  useEffect(() => {
    const menuFromUrl = getAdminMenuFromPath(location.pathname, role);
    setActiveMenu((currentMenu) => (menuFromUrl === currentMenu ? currentMenu : menuFromUrl));
    const routeSlug = location.pathname.split("/").filter(Boolean).at(-1);
    if (menuFromUrl === "Dashboard" && routeSlug !== "dashboard" && routeSlug !== "admin-dashboard") {
      navigate("/admin-dashboard/dashboard", { replace: true });
    }
  }, [location.pathname, navigate, role]);

  const metrics = useMemo(() => ({
    total: dashboardStats?.colleges?.total ?? null,
    pending: dashboardStats?.colleges?.pending ?? null,
    approved: dashboardStats?.colleges?.approved ?? null,
    rejected: dashboardStats?.colleges?.rejected ?? null,
    admins: dashboardStats?.admins?.total ?? null,
    activeAdmins: dashboardStats?.admins?.active ?? null,
    inactiveAdmins: dashboardStats?.admins?.inactive ?? null,
    mentors: dashboardStats?.mentors?.total ?? null,
    activeColleges: dashboardStats?.colleges?.active ?? null,
    activeMentors: dashboardStats?.mentors?.active ?? null,
    inactiveMentors: dashboardStats?.mentors?.inactive ?? null,
    students: dashboardStats?.students?.total ?? null,
    enrolledStudents: dashboardStats?.students?.enrolled ?? null,
    activeBatches: dashboardStats?.batches?.active ?? null,
  }), [dashboardStats]);

  const visibleColleges = useMemo(() => {
    const statusByMenu = { Pending: "PENDING", "College Verification": "PENDING", Approved: "APPROVED", Rejected: "REJECTED" };
    const status = statusByMenu[activeMenu];
    const term = search.trim().toLowerCase();
    return colleges.filter((college) => {
      const matchesStatus = !status || college.status === status;
      const text = `${college.college_name || ""} ${college.city || ""} ${college.state || ""} ${college.user?.email || ""}`.toLowerCase();
      return matchesStatus && (!term || text.includes(term));
    });
  }, [activeMenu, colleges, search]);

  const courseOptions = useMemo(() => {
    if (!isSuperadmin) return courses.map((course) => ({ id: course.id, title: course.title }));

    const map = new Map();
    superColleges.forEach((college) => {
      college.courses?.forEach((course) => map.set(course.id, course.title));
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [courses, isSuperadmin, superColleges]);

  const handleStatus = async (collegeId, status) => {
    const parsedParams = collegeProfileIdParamSchema.safeParse({ college_id: collegeId });
    const parsedBody = updateCollegeProfileStatusSchema.safeParse({ status });

    if (!parsedParams.success || !parsedBody.success) {
      const errors = {
        ...(!parsedParams.success ? mapZodIssuesToFieldErrors(parsedParams.error) : {}),
        ...(!parsedBody.success ? mapZodIssuesToFieldErrors(parsedBody.error) : {}),
      };
      toast.error(Object.values(errors)[0] || "Please fix the highlighted errors");
      return;
    }

    try {
      setUpdatingId(collegeId);
      await updateCollegeStatus(parsedParams.data.college_id, parsedBody.data.status, auth.token);
      toast.success(`College ${status.toLowerCase()}`);
      await loadBaseData(false);
      if (selectedCollege?.id === collegeId) {
        setSelectedCollege((college) => ({ ...college, status }));
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMenuClick = (name) => {
    setActiveMenu(name);
    const routeSlug = adminMenuRouteSlugs[name];
    if (routeSlug) navigate(`/admin-dashboard/${routeSlug}`);
    setFieldErrors({});
    setSelectedDetail(null);
    if (name !== "College Details") setSelectedCollege(null);
    setMobileMenuOpen(false);
  };

  const openDetail = (title, rows, target = null) => {
    setSelectedDetail({ title, rows, target });
  };

  const openBatchDetailsFromDashboard = (batch) => {
    const courseId = batch.course_id ?? batch.course?.id;
    setBatchDataNavigation({
      courseId: courseId == null ? "" : String(courseId),
      searchTerm: batch.batch_name || "",
    });
    setActiveMenu("Batch Data");
    navigate(`/admin-dashboard/${adminMenuRouteSlugs["Batch Data"]}`);
    openDetail("Batch Details", getBatchRows(batch), {
      type: "BATCH",
      id: batch.id,
      entity: batch,
      is_active: batch.status !== "CANCELLED" && batch.status !== "INACTIVE",
    });
  };

  const openCourseBatches = (courseId) => {
    setBatchDataNavigation({ courseId: String(courseId), searchTerm: "" });
    setActiveMenu("Batch Data");
    navigate(`/admin-dashboard/${adminMenuRouteSlugs["Batch Data"]}`);
    setSelectedDetail(null);
  };

  const updateStudentFilter = (name, value) => {
    setStudentFilters((prev) => ({ ...prev, [name]: value, page: name === "page" ? value : 1 }));
  };

  const changeAdminForm = (name, value) => {
    setAdminForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const changeMentorForm = (name, value) => {
    setMentorForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const changeCourseForm = (name, value) => {
    setCourseForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const changeBatchForm = (name, value) => {
    setBatchForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const submitAdmin = async (event) => {
    event.preventDefault();

    if (!adminImageFile) {
      setFieldErrors((previous) => ({ ...previous, profile_image: "A profile image is required" }));
      toast.error("Upload an admin profile image to continue");
      return;
    }

    const parsed = adminOnboardingSchema.safeParse(adminForm);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      const profile_image = await uploadProfileImage(adminImageFile);
      await createAdmin({ ...parsed.data, profile_image });
      toast.success("Admin account created");
      setAdminForm(initialAdminForm);
      setAdminImageFile(null);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const submitMentor = async (event) => {
    event.preventDefault();

    if (!mentorImageFile) {
      setFieldErrors((previous) => ({ ...previous, profile_image: "A profile image is required" }));
      toast.error("Upload a mentor profile image to continue");
      return;
    }

    const mentorPayload = {
      ...mentorForm,
      subjects: mentorForm.subjects_text.split(",").map((subject) => subject.trim()).filter(Boolean),
    };
    delete mentorPayload.subjects_text;

    const parsed = mentorOnboardingSchema.safeParse(mentorPayload);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      const profile_image = await uploadProfileImage(mentorImageFile);
      await createMentor({ ...parsed.data, profile_image });
      toast.success("Mentor account created");
      setMentorForm(initialMentorForm);
      setMentorImageFile(null);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const submitCourse = async (event) => {
    event.preventDefault();

    const parsed = createCourseSchema.safeParse(courseForm);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      await createCourse(parsed.data);
      toast.success("Course created");
      setCourseForm(initialCourseForm);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const submitBatch = async (event) => {
    event.preventDefault();

    const parsed = createBatchSchema.safeParse(batchForm);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setFormLoading(true);
      await createBatch(parsed.data);
      toast.success("Batch created");
      setBatchForm(initialBatchForm);
      setFieldErrors({});
      await loadBaseData(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  if (!auth) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <AdminDashboardSidebar role={role} isSuperadmin={isSuperadmin} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} activeMenu={activeMenu} openSections={openSections} setOpenSections={setOpenSections} onMenuClick={handleMenuClick} onLogout={logoutUser} />

      <section className="min-h-screen lg:ml-[230px]">
        <AdminDashboardHeader activeMenu={activeMenu} isSuperadmin={isSuperadmin} role={role} onOpenMenu={() => setMobileMenuOpen(true)} onLogout={logoutUser} />

        <main className="p-4 sm:p-6 lg:p-8">
          {loading ? (
            <div className="flex min-h-[360px] items-center justify-center gap-3 font-semibold text-blue-700">
              <FaSpinner className="animate-spin" />
              Loading dashboard...
            </div>
          ) : (
            <div className="space-y-6">
              {activeMenu === "Dashboard" && (
                <>
                  <HeroPanel isSuperadmin={isSuperadmin} />
                  <MetricSection
                    metrics={metrics}
                    courses={courses}
                    batches={batches}
                    onOpenBatch={openBatchDetailsFromDashboard}
                    onOpenCourse={openCourseBatches}
                  />
                </>
              )}

              {activeMenu === "Admin Data" && isSuperadmin && (
                <AdminDataPanel
                  admins={users.filter((user) => ["ADMIN", "SUPERADMIN"].includes(user.role))}
                  onOpenAdmin={(admin) =>
                    openDetail("Admin Details", getAdminRows(admin), {
                      type: "USER",
                      role: admin.role,
                      id: admin.id,
                      entity: admin,
                      is_active: admin.is_active !== false,
                    })
                  }
                />
              )}
              {activeMenu === "Mentor Data" && (
                <MentorDataPanel
                  mentors={mentors}
                  onSyncRoster={async () => {
                    const roster = await ensureAcademyMentorRoster();
                    setMentors(roster);
                  }}
                  onOpenMentor={(mentor) =>
                    openDetail("Mentor Details", getMentorRows(mentor), {
                      type: "USER",
                      role: "MENTOR",
                      id: mentor.id || mentor.mentor_profile?.id || mentor.user?.id,
                      entity: mentor,
                      is_active: (mentor.is_active !== undefined ? mentor.is_active : mentor.user?.is_active) !== false,
                    })
                  }
                />
              )}
              {activeMenu === "Mentor Availability" && <MentorAvailabilityPanel mentors={mentors} />}
              {activeMenu === "Operations" && <OperationsPanel />}
              {activeMenu === "Student Leave Requests" && <StudentLeaveRequestsPanel />}
              {activeMenu === "Course Data" && (
                <CourseDataPanel
                  courses={courses}
                  isSuperadmin={isSuperadmin}
                  onEditPricing={(course) => setSelectedCourseForPricing(course)}
                  onEditDuration={(course) => setSelectedCourseForDuration(course)}
                  onOpenCourse={(course) =>
                    openDetail("Course Details", getCourseRows(course), {
                      type: "COURSE",
                      id: course.id,
                      entity: course,
                      is_active: course.is_active !== false,
                    })
                  }
                />
              )}
              {activeMenu === "Batch Data" && (
                <BatchDataPanel
                  batches={batches}
                  mentors={mentors}
                  courses={courses}
                  initialFilterCourse={batchDataNavigation.courseId}
                  initialSearchTerm={batchDataNavigation.searchTerm}
                  onManageMentors={(batch) => setSelectedBatchForMentors(batch)}
                  onViewRoster={(batch) => setSelectedBatchForRoster(batch)}
                  onOpenBatch={(batch) =>
                    openDetail("Batch Details", getBatchRows(batch), {
                      type: "BATCH",
                      id: batch.id,
                      entity: batch,
                      is_active: batch.status !== "CANCELLED" && batch.status !== "INACTIVE",
                    })
                  }
                  onRefresh={() => loadBaseData(false)}
                />
              )}
              {activeMenu === "Add Admin" && isSuperadmin && (
                <AdminFormPanel form={adminForm} errors={fieldErrors} loading={formLoading} imageFile={adminImageFile} onImageChange={(file) => { setAdminImageFile(file); setFieldErrors((previous) => ({ ...previous, profile_image: "" })); }} onChange={changeAdminForm} onSubmit={submitAdmin} />
              )}
              {activeMenu === "Add Mentor" && (
                <MentorFormPanel form={mentorForm} errors={fieldErrors} loading={formLoading} imageFile={mentorImageFile} onImageChange={(file) => { setMentorImageFile(file); setFieldErrors((previous) => ({ ...previous, profile_image: "" })); }} onChange={changeMentorForm} onSubmit={submitMentor} />
              )}
              {activeMenu === "Add Course" && (
                <CourseFormPanel form={courseForm} errors={fieldErrors} loading={formLoading} onChange={changeCourseForm} onSubmit={submitCourse} />
              )}
              {activeMenu === "Add Batch" && (
                <BatchFormPanel
                  form={batchForm}
                  errors={fieldErrors}
                  loading={formLoading}
                  courses={courses}
                  mentors={mentors}
                  batches={batches}
                  onChange={changeBatchForm}
                  onSubmit={submitBatch}
                />
              )}

              {activeMenu === "College Names" && (
                <CollegeDrilldown
                  colleges={superColleges}
                  openCollegeIds={openCollegeIds}
                  openCourseIds={openCourseIds}
                  onToggleCollege={(id) => setOpenCollegeIds((prev) => ({ ...prev, [id]: !prev[id] }))}
                  onToggleCourse={(key) => setOpenCourseIds((prev) => ({ ...prev, [key]: !prev[key] }))}
                  onOpenStudent={(student) =>
                    openDetail("Student Details", getStudentRows(student), {
                      type: "USER",
                      role: "STUDENT",
                      id: student.student_id || student.id,
                      entity: { ...student, role: "STUDENT" },
                      is_active: student.is_active !== false,
                    })
                  }
                />
              )}

              {activeMenu === "Students" && (
                <StudentsPanel
                  colleges={superColleges}
                  courseOptions={courseOptions}
                  filters={studentFilters}
                  studentsPage={studentsPage}
                  loading={studentsLoading}
                  onFilterChange={updateStudentFilter}
                  onOpenStudent={(student) =>
                    openDetail("Student Details", getStudentRows(student), {
                      type: "USER",
                      role: "STUDENT",
                      id: student.student_id || student.id,
                      entity: { ...student, role: "STUDENT" },
                      is_active: student.is_active !== false,
                    })
                  }
                />
              )}

              {activeMenu === "Student Accounts" && (
                <StudentAccountsPanel
                  studentsPage={studentAccountsPage}
                  loading={studentAccountsLoading}
                  onPageChange={loadStudentAccounts}
                  onOpenStudent={(student) =>
                    openDetail("Student Details", getStudentRows(student), {
                      type: "USER",
                      role: "STUDENT",
                      id: student.id,
                      entity: student,
                      is_active: student.is_active !== false,
                    })
                  }
                />
              )}

              {activeMenu === "Student Allocation" && (
                <StudentAllocationPanel
                  batches={batches}
                  courses={courses}
                  colleges={colleges}
                  onRefresh={() => loadBaseData(false)}
                  onOpenStudent={(student) =>
                    openDetail("Student Details", getStudentRows(student), {
                      type: "USER",
                      role: "STUDENT",
                      id: student.student_id || student.id,
                      entity: { ...student, role: "STUDENT" },
                      is_active: student.is_active !== false,
                    })
                  }
                />
              )}

              {["Pending", "College Verification", "Approved", "Rejected", "All Colleges"].includes(activeMenu) && (
                <Panel>
                  <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h3 className="text-2xl font-bold">{activeMenu}</h3>
                      <p className="mt-1 text-slate-500">
                        {activeMenu === "College Verification"
                          ? "Verify newly created college accounts and approve or reject access."
                          : "Open a college to view details or update its approval status."}
                      </p>
                    </div>
                    <SearchBox value={search} onChange={setSearch} placeholder="Search colleges" />
                  </div>
                  <CollegeList
                    colleges={visibleColleges}
                    updatingId={updatingId}
                    onOpen={(college) => {
                      setSelectedCollege(college);
                      setActiveMenu("College Details");
                    }}
                    onStatus={handleStatus}
                    emptyText="No colleges found."
                  />
                </Panel>
              )}

              {activeMenu === "College Details" && selectedCollege && (
                <CollegeDetails
                  college={selectedCollege}
                  updatingId={updatingId}
                  onBack={() => handleMenuClick("All Colleges")}
                  onStatus={handleStatus}
                />
              )}

              {activeMenu === "Mark Attendance" && (
                <MarkAttendancePanel
                  courses={courses}
                  batches={batches}
                  initialBatchId={attendancePreselection?.batchId}
                  initialDate={attendancePreselection?.date}
                />
              )}

              {activeMenu === "Attendance Sessions" && (
                <AttendanceSessionsPanel
                  courses={courses}
                  batches={batches}
                  onEditSession={({ batchId, date }) => {
                    setAttendancePreselection({ batchId, date });
                    setActiveMenu("Mark Attendance");
                    navigate(`/admin-dashboard/${adminMenuRouteSlugs["Mark Attendance"]}`);
                  }}
                />
              )}

              {activeMenu === "Schedule Live Class" && <ScheduleLiveSessionPanel batches={batches} courses={courses} />}

              {activeMenu === "Transactions" && (
                <PaymentTransactionsPanel />
              )}

              {activeMenu === "Referral Withdrawals" && (
                <ReferralWithdrawalsAdminPanel />
              )}

              {activeMenu === "Profile" && (
                <div className="mx-auto grid max-w-6xl items-start gap-6 lg:grid-cols-[20rem_1fr]">
                  <aside className="overflow-hidden rounded-3xl bg-slate-900 text-white shadow-xl shadow-slate-900/10">
                    <div className="h-24 bg-gradient-to-br from-orange-500 to-orange-600" />
                    <div className="px-6 pb-6 text-center">
                      <span className="mx-auto -mt-12 flex h-24 w-24 items-center justify-center rounded-full bg-white text-4xl font-extrabold text-orange-600 ring-4 ring-slate-900">
                        {(auth?.user?.first_name?.[0] || auth?.user?.name?.[0] || (isSuperadmin ? "F" : "A")).toUpperCase()}
                      </span>
                      <h3 className="mt-4 break-words text-xl font-bold leading-snug text-white">
                        {fullName(auth?.user) || auth?.user?.name || (isSuperadmin ? "First Track Solution Technologies" : "Administrator")}
                      </h3>
                      <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-orange-500/15 px-3 py-1 text-sm font-semibold text-orange-300">
                        <FaShieldAlt /> {isSuperadmin ? "Superadmin" : "Admin"}
                      </span>

                      <ul className="mt-6 space-y-4 border-t border-white/10 pt-6 text-left text-sm">
                        {[
                          [FaEnvelope, auth?.user?.email, auth?.user?.email && `mailto:${auth.user.email}`],
                          [FaPhoneAlt, auth?.user?.phone_number || (isSuperadmin ? "8240742313" : ""), `tel:${auth?.user?.phone_number || (isSuperadmin ? "8240742313" : "")}`],
                          [FaBuilding, auth?.user?.department || "Operations & Administration"],
                        ].map(([Icon, value, href], index) => (
                          <li key={index} className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-orange-400"><Icon /></span>
                            {value && href ? (
                              <a href={href} className="min-w-0 break-all text-slate-200 hover:text-orange-300">{value}</a>
                            ) : (
                              <span className="min-w-0 break-words text-slate-200">{value || "Not added"}</span>
                            )}
                          </li>
                        ))}
                      </ul>

                      <button type="button" onClick={logoutUser} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 py-3 text-sm font-semibold hover:border-rose-400 hover:bg-rose-500/10 hover:text-rose-300">
                        <FaSignOutAlt /> Log out
                      </button>
                    </div>
                  </aside>

                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        ["Mentor Data", "Mentors", mentors.length, FaChalkboardTeacher, "bg-orange-100 text-orange-600"],
                        ["Course Data", "Courses", courses.length, FaBookOpen, "bg-blue-100 text-blue-600"],
                        ["Batch Data", "Batches", batches.length, FaLayerGroup, "bg-emerald-100 text-emerald-600"],
                        ["All Colleges", "Colleges", colleges.length, FaUniversity, "bg-violet-100 text-violet-600"],
                      ].map(([menu, label, count, Icon, tone]) => (
                        <button key={menu} type="button" onClick={() => handleMenuClick(menu)} className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-orange-300 hover:shadow-md sm:p-5">
                          <span className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl sm:flex ${tone}`}><Icon /></span>
                          <span className="flex-1">
                            <span className="block text-3xl font-extrabold tabular-nums text-slate-900">{count}</span>
                            <span className="text-sm text-slate-500">{label}</span>
                          </span>
                          <FaChevronRight className="text-slate-300 group-hover:text-orange-500" />
                        </button>
                      ))}
                    </div>

                    <section className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h4 className="text-lg font-bold text-slate-900">Your access</h4>
                      <p className="mt-1 text-sm text-slate-500">
                        {isSuperadmin ? "You can manage all operations across the academy." : "You can manage administrator operations."}
                      </p>
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        {[
                          ["Students", "Manage students", FaUserGraduate],
                          ["Student Accounts", "Student accounts", FaUserCog],
                        ].map(([menu, label, Icon]) => (
                          <button key={menu} type="button" onClick={() => handleMenuClick(menu)} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-4 text-sm font-semibold text-slate-800 hover:bg-orange-50 hover:text-orange-700">
                            <Icon className="text-lg text-orange-500" />
                            <span className="flex-1 text-left">{label}</span>
                            <FaChevronRight className="text-xs opacity-40" />
                          </button>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </section>

      {selectedDetail && (
        <DetailModal
          title={selectedDetail.title}
          rows={selectedDetail.rows}
          target={selectedDetail.target}
          currentUser={auth?.user}
          onEditPricing={(course) => setSelectedCourseForPricing(course)}
          onClose={() => setSelectedDetail(null)}
          onRefresh={async () => {
            await loadBaseData(false);
            if (activeMenu === "Students") await loadStudents();
            if (activeMenu === "Student Accounts") await loadStudentAccounts(studentAccountsPage.page);
          }}
        />
      )}

      {selectedCourseForPricing && (
        <EditCoursePricingModal
          course={selectedCourseForPricing}
          onClose={() => setSelectedCourseForPricing(null)}
          onSuccess={async () => {
            await loadBaseData(false);
          }}
        />
      )}

      {selectedCourseForDuration && (
        <EditCourseDurationModal
          course={selectedCourseForDuration}
          onClose={() => setSelectedCourseForDuration(null)}
          onSuccess={async () => {
            await loadBaseData(false);
          }}
        />
      )}

      {selectedBatchForMentors && (
        <ManageMentorsModal
          batch={selectedBatchForMentors}
          mentors={mentors}
          onClose={() => setSelectedBatchForMentors(null)}
          onSuccess={() => loadBaseData(false)}
        />
      )}

      {selectedBatchForRoster && (
        <BatchRosterModal
          batch={selectedBatchForRoster}
          batches={batches}
          onClose={() => setSelectedBatchForRoster(null)}
          onSuccess={() => loadBaseData(false)}
        />
      )}
    </div>
  );
};

export default AdminDashboard;