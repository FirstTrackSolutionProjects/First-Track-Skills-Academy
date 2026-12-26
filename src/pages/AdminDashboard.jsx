import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBars,
  FaBookOpen,
  FaBuilding,
  FaCheck,
  FaChevronDown,
  FaClipboardList,
  FaEye,
  FaHome,
  FaLayerGroup,
  FaPaperPlane,
  FaPlus,
  FaSearch,
  FaSignOutAlt,
  FaSpinner,
  FaTimes,
  FaUserGraduate,
  FaUserShield,
  FaUsers,
  FaUserCheck,
  FaExchangeAlt,
  FaUserTimes,
  FaEdit,
  FaHistory,
  FaUserTie,
  FaSyncAlt,
  FaGraduationCap,
  FaBan,
  FaTrashAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaCalendarCheck,
  FaExternalLinkAlt,
  FaCreditCard,
  FaTag,
  FaEyeSlash,
} from "react-icons/fa";
import MarkAttendancePanel from "../components/attendance/MarkAttendancePanel";
import AttendanceSessionsPanel from "../components/attendance/AttendanceSessionsPanel";
import ScheduleLiveSessionPanel from "../components/attendance/ScheduleLiveSessionPanel";
import PaymentTransactionsPanel from "../components/payments/PaymentTransactionsPanel";
import ReferralWithdrawalsAdminPanel from "../components/referrals/ReferralWithdrawalsAdminPanel";
import useStore, { storeActions } from "../store/useStore";
import { logoutUser } from "../service/authService";
import { createAdmin, getAdminDashboardStats, getOperationsOverview, getAdminAuditLogs, getDeletedRecords, retryFailedNotifications } from "../service/adminService";
import { getStudentLeaveRequests, reviewStudentLeaveRequest } from "../service/leaveService";
import {
  getColleges,
  getSuperadminColleges,
  getSuperadminStudents,
  updateCollegeStatus,
} from "../service/collegeService";
import { createBatch, createCourse, getBatches, getCourses, updateCourseStatus, softDeleteCourse, updateCourseDuration, updateCoursePricing } from "../service/courseService";
import {
  getBatches as fetchBatchesApi,
  getBatchStudents,
  getBatchSubstitutes,
  assignPrimaryMentor,
  assignSubstituteMentor,
  updateSubstituteStatus,
  allocateStudentsToBatch,
  unallocateStudent,
  transferStudentBatch,
  autoAllocateStudents,
  getUnallocatedStudents,
  updateBatchStatus,
  softDeleteBatch,
} from "../service/batchService";
import { createMentor, ensureAcademyMentorRoster, getMentors, updateMentorProfile, getMentorUnavailability, addMentorUnavailability, removeMentorUnavailability } from "../service/mentorService";
import { getUsers, updateUserProfile, updateStudentProfileByAdmin, updateUserStatus, softDeleteUser } from "../service/userService";
import { collegeProfileIdParamSchema, updateCollegeProfileStatusSchema } from "../validator/collegeProfileSchema";
import { createBatchSchema, createCourseSchema } from "../validator/courseSchema";
import { adminOnboardingSchema, superadminUserProfileSchema } from "../validator/adminProfileSchema";
import { mentorOnboardingSchema } from "../validator/mentorSchema";
import { mapZodIssuesToFieldErrors } from "../validator/validation";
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

const menuSections = (role) =>
  role === "SUPERADMIN"
    ? [
        { title: "Overview", icon: <FaHome />, items: [{ name: "Dashboard", icon: <FaHome /> }] },
        { title: "Operations", icon: <FaExclamationTriangle />, items: [{ name: "Operations", icon: <FaExclamationTriangle /> }] },
        {
          title: "Admin",
          icon: <FaUserShield />,
          items: [
            { name: "Admin Data", icon: <FaUserShield /> },
            { name: "Add Admin", icon: <FaPlus /> },
          ],
        },
        {
          title: "Mentors",
          icon: <FaUsers />,
          items: [
            { name: "Mentor Data", icon: <FaUsers /> },
            { name: "Mentor Availability", icon: <FaCalendarCheck /> },
            { name: "Add Mentor", icon: <FaPlus /> },
          ],
        },
        {
          title: "Courses",
          icon: <FaBookOpen />,
          items: [
            { name: "Course Data", icon: <FaBookOpen /> },
            { name: "Add Course", icon: <FaPlus /> },
            { name: "Batch Data", icon: <FaLayerGroup /> },
            { name: "Add Batch", icon: <FaLayerGroup /> },
          ],
        },
        {
          title: "Colleges",
          icon: <FaBuilding />,
          items: [
            { name: "College Names", icon: <FaBuilding /> },
            {
              name: "College Verification",
              icon: <FaClipboardList />,
              items: [
                { name: "Pending", icon: <FaClipboardList /> },
                { name: "Approved", icon: <FaCheck /> },
                { name: "Rejected", icon: <FaTimes /> },
                { name: "All Colleges", icon: <FaBuilding /> },
              ],
            },
          ],
        },
        {
          title: "Students",
          icon: <FaUserGraduate />,
          items: [
            { name: "Students", icon: <FaUsers /> },
            { name: "Student Accounts", icon: <FaUserGraduate /> },
            { name: "Student Leave Requests", icon: <FaCalendarCheck /> },
            { name: "Student Allocation", icon: <FaLayerGroup /> },
          ],
        },
        {
          title: "Attendance",
          icon: <FaCalendarCheck />,
          items: [
            { name: "Mark Attendance", icon: <FaCalendarCheck /> },
            { name: "Attendance Sessions", icon: <FaHistory /> },
            { name: "Schedule Live Class", icon: <FaCalendarCheck /> },
          ],
        },
        {
          title: "Payments",
          icon: <FaCreditCard />,
          items: [
            { name: "Transactions", icon: <FaCreditCard /> },
            { name: "Referral Withdrawals", icon: <FaExchangeAlt /> },
          ],
        },
        { title: "Account", icon: <FaUserShield />, items: [{ name: "Profile", icon: <FaUserShield /> }] },
      ]
    : [
        { title: "Overview", icon: <FaHome />, items: [{ name: "Dashboard", icon: <FaHome /> }] },
        {
          title: "Mentors",
          icon: <FaUsers />,
          items: [
            { name: "Mentor Data", icon: <FaUsers /> },
            { name: "Mentor Availability", icon: <FaCalendarCheck /> },
            { name: "Add Mentor", icon: <FaPlus /> },
          ],
        },
        { title: "Operations", icon: <FaExclamationTriangle />, items: [{ name: "Operations", icon: <FaExclamationTriangle /> }] },
        {
          title: "Courses",
          icon: <FaBookOpen />,
          items: [
            { name: "Course Data", icon: <FaBookOpen /> },
            { name: "Add Course", icon: <FaPlus /> },
            { name: "Batch Data", icon: <FaLayerGroup /> },
            { name: "Add Batch", icon: <FaLayerGroup /> },
          ],
        },
        {
          title: "College",
          icon: <FaBuilding />,
          items: [{ name: "All Colleges", icon: <FaBuilding /> }],
        },
        {
          title: "Students",
          icon: <FaUserGraduate />,
          items: [
            { name: "Students", icon: <FaUsers /> },
            { name: "Student Accounts", icon: <FaUserGraduate /> },
            { name: "Student Leave Requests", icon: <FaCalendarCheck /> },
            { name: "Student Allocation", icon: <FaLayerGroup /> },
          ],
        },
        {
          title: "Attendance",
          icon: <FaCalendarCheck />,
          items: [
            { name: "Mark Attendance", icon: <FaCalendarCheck /> },
            { name: "Attendance Sessions", icon: <FaHistory /> },
            { name: "Schedule Live Class", icon: <FaCalendarCheck /> },
          ],
        },
        {
          title: "Payments",
          icon: <FaCreditCard />,
          items: [
            { name: "Transactions", icon: <FaCreditCard /> },
            { name: "Referral Withdrawals", icon: <FaExchangeAlt /> },
          ],
        },
        { title: "Account", icon: <FaUserShield />, items: [{ name: "Profile", icon: <FaUserShield /> }] },
      ];

const AdminDashboard = () => {
  const { auth } = useStore();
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
  const [activeMenu, setActiveMenu] = useState("Dashboard");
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
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Drawer on Mobile / Fixed Sidebar on Desktop */}
      {/* Sidebar Drawer on Mobile / Fixed Sidebar on Desktop */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-[275px] lg:w-[255px] bg-white border-r border-slate-200 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out lg:z-30 lg:translate-x-0 lg:shadow-none lg:border-b-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Pinned Top: Logo & Navigation Shortcuts */}
        <div className="shrink-0 p-4 sm:p-5 pb-3 border-b border-slate-100">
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
                  <h1 className="text-sm sm:text-base font-extrabold text-gray-900 transition group-hover:text-orange-500 leading-tight">
                    First Track <span className="text-orange-500">Skills Academy</span>
                  </h1>
                  <p className="text-[11px] font-semibold text-slate-500">{isSuperadmin ? "Superadmin Panel" : "Admin Panel"}</p>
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
              className="flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 shadow-2xs transition hover:bg-orange-100 hover:text-orange-800"
            >
              <FaHome className="text-sm text-orange-500" />
              Back to Homepage
            </Link>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <Link
                to="/courses"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-1.5 font-bold text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 transition shadow-2xs"
              >
                Courses
              </Link>
              <Link
                to="/career"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-1.5 font-bold text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600 transition shadow-2xs"
              >
                Career
              </Link>
            </div>
          </div>
        </div>

        {/* Scrollable Middle: Navigation Menu */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4">
          <nav className="space-y-3">
            {menuSections(role).map((section) => (
              <SidebarSection
                key={section.title}
                section={section}
                activeMenu={activeMenu}
                isOpen={openSections[section.title]}
                onToggle={(title) => setOpenSections((prev) => ({ ...prev, [title]: !prev[title] }))}
                openSections={openSections}
                onMenuClick={handleMenuClick}
              />
            ))}
          </nav>
        </div>

        {/* Pinned Bottom: Logout Button (ALWAYS VISIBLE) */}
        <div className="shrink-0 border-t border-slate-200 p-3 sm:p-4 bg-white shadow-xs">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              logoutUser();
            }}
            className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 hover:text-red-700 transition shadow-2xs cursor-pointer"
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
                  <FaUserShield />
                </div>
                <div>
                  <span className="inline-block bg-orange-100 text-orange-700 border border-orange-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase">
                    {isSuperadmin ? "Superadmin Panel" : "Admin Panel"}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight mt-0.5">
                    {activeMenu}
                  </h2>
                </div>
              </div>
            </div>

            {/* Right: Mobile Section Pill & Actions (< lg) / Desktop Quick Links (lg+) */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Mobile Right Controls (< lg) */}
              <div className="lg:hidden flex items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200/80 truncate max-w-[90px] xs:max-w-[120px] sm:max-w-[160px] shadow-2xs">
                  {activeMenu}
                </span>
                <Link
                  to="/"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 hover:text-orange-800 transition shadow-2xs shrink-0"
                  title="Return to Website Homepage"
                >
                  <FaHome className="text-sm text-orange-600" />
                </Link>
                <button
                  type="button"
                  onClick={logoutUser}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 transition shadow-2xs shrink-0 cursor-pointer"
                  title="Logout"
                  aria-label="Logout"
                >
                  <FaSignOutAlt className="text-sm" />
                </button>
                <span className="hidden sm:inline-flex items-center rounded-full border border-orange-200 bg-orange-50/70 px-2.5 py-1 text-xs font-bold text-orange-700">
                  {role}
                </span>
              </div>

              {/* Desktop Quick Links (lg+) */}
              <div className="hidden lg:flex items-center gap-2.5">
                <Link
                  to="/"
                  className="flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-bold text-orange-700 shadow-2xs transition hover:bg-orange-100 hover:text-orange-800"
                  title="Return to Website Homepage"
                >
                  <FaHome className="text-orange-500" />
                  <span>Homepage</span>
                </Link>
                <Link
                  to="/courses"
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                  title="Browse Courses"
                >
                  <span>Courses</span>
                </Link>
                <Link
                  to="/career"
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-600"
                  title="Explore Career Portal"
                >
                  <span>Career</span>
                </Link>
                <span className="rounded-full border border-orange-200 bg-orange-50/70 px-3.5 py-1.5 text-xs font-bold text-orange-700 shadow-2xs">
                  {role}
                </span>
                <button
                  type="button"
                  onClick={logoutUser}
                  className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-600 shadow-2xs transition hover:bg-red-100 hover:text-red-700 shrink-0 cursor-pointer"
                  title="Logout of account"
                >
                  <FaSignOutAlt />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </header>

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
                <Panel>
                  <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-700 text-2xl font-bold text-white shadow-md">
                        {(auth?.user?.first_name?.[0] || auth?.user?.name?.[0] || "A").toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-xl font-bold text-slate-900">
                            {fullName(auth?.user) || auth?.user?.name || (isSuperadmin ? "First Track Solution Technologies" : "Administrator")}
                          </h3>
                          <span className="rounded-full bg-blue-100 text-blue-800 px-3 py-0.5 text-xs font-bold">
                            {auth?.user?.role}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-0.5">{auth?.user?.email}</p>
                      </div>
                    </div>
                    <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
                      {isSuperadmin ? "Superadmin Authority" : "Administrator Authority"}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-slate-800 mb-4">Account & Administrative Profile</h4>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <InfoBox label="Full Name" value={fullName(auth?.user) || auth?.user?.name || (isSuperadmin ? "First Track Solution Technologies" : "Admin")} />
                    <InfoBox label="Email Address" value={auth?.user?.email} />
                    <InfoBox label="Contact Phone Number" value={auth?.user?.phone_number || (isSuperadmin ? "8240742313" : "+91 91000 00001")} />
                    <InfoBox label="System Role" value={auth?.user?.role} />
                    <InfoBox label="Department" value={auth?.user?.department || "Operations & Administration"} />
                    <InfoBox label="Access Level" value={isSuperadmin ? "Full Superadmin Access (All Operations)" : "Administrator Access"} />
                  </div>
                </Panel>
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

const DetailModal = ({ title, rows, target, onClose, onRefresh, currentUser, onEditPricing }) => {
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const nameRow = rows?.find((r) => r.label.includes("Name") || r.label.includes("Title"));
  const roleRow = rows?.find((r) => r.label.includes("Role") || r.label.includes("Category"));
  const statusRow = rows?.find((r) => r.label.includes("Status"));

  const isSelf = target?.type === "USER" && target?.id === currentUser?.id;
  const isSuperadminTarget = target?.type === "USER" && (target?.role === "SUPERADMIN" || target?.entity?.role === "SUPERADMIN");
  const canEditUserProfile = ["ADMIN", "SUPERADMIN"].includes(currentUser?.role) && target?.type === "USER";
  const isActive = target?.is_active !== false;

  const handleExecuteAction = async () => {
    if (!confirmAction || !target) return;
    try {
      setActionLoading(true);

      if (target.type === "USER") {
        if (confirmAction.type === "DISABLE") {
          await updateUserStatus(target.id, { is_active: false });
          toast.success("Account disabled successfully. User cannot log in.");
        } else if (confirmAction.type === "ENABLE") {
          await updateUserStatus(target.id, { is_active: true });
          toast.success("Account re-enabled successfully.");
        } else if (confirmAction.type === "REMOVE") {
          await softDeleteUser(target.id);
          toast.success("Account removed (soft deleted) from active records.");
        }
      } else if (target.type === "COURSE") {
        if (confirmAction.type === "DISABLE") {
          await updateCourseStatus(target.id, { is_active: false });
          toast.success("Course disabled successfully.");
        } else if (confirmAction.type === "ENABLE") {
          await updateCourseStatus(target.id, { is_active: true });
          toast.success("Course activated successfully.");
        } else if (confirmAction.type === "REMOVE") {
          await softDeleteCourse(target.id);
          toast.success("Course removed (soft deleted) successfully.");
        }
      } else if (target.type === "BATCH") {
        if (confirmAction.type === "DISABLE") {
          await updateBatchStatus(target.id, { status: "CANCELLED" });
          toast.success("Batch cancelled successfully.");
        } else if (confirmAction.type === "ENABLE") {
          await updateBatchStatus(target.id, { status: "ACTIVE" });
          toast.success("Batch reactivated successfully.");
        } else if (confirmAction.type === "REMOVE") {
          await softDeleteBatch(target.id);
          toast.success("Batch removed (soft deleted) successfully.");
        }
      }

      await onRefresh?.();
      onClose();
    } catch (error) {
      toast.error(error.message || "Failed to update status");
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  if (editingProfile) {
    return (
      <EditUserProfileModal
        user={target.entity}
        onCancel={() => setEditingProfile(false)}
        onSuccess={async () => {
          await onRefresh?.();
          onClose();
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-5 shrink-0">
          <div className="flex items-center gap-4">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-white shadow-md ${
              target?.type === "COURSE" 
                ? "bg-gradient-to-br from-purple-600 to-indigo-700"
                : target?.type === "BATCH"
                ? "bg-gradient-to-br from-amber-500 to-orange-600"
                : "bg-gradient-to-br from-blue-600 to-indigo-700"
            }`}>
              {(nameRow?.value?.[0] || "U").toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl font-bold text-slate-900">{title}</h3>
                {roleRow && (
                  <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                    {roleRow.value}
                  </span>
                )}
                {statusRow && (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                    !isActive || statusRow.value?.toLowerCase().includes("disabled") || statusRow.value?.toLowerCase().includes("inactive") || statusRow.value?.toLowerCase().includes("cancelled")
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}>
                    {!isActive ? "Disabled" : statusRow.value}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {target?.type === "COURSE"
                  ? "Skills Academy curriculum and course configuration record."
                  : target?.type === "BATCH"
                  ? "Cohort allocation, schedule, and capacity details."
                  : "Complete profile and directory record from Skills Academy directory."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <FaTimes className="text-lg" />
          </button>
        </div>

        {/* Rows */}
        <div className="mt-6 overflow-y-auto pr-1 grid sm:grid-cols-2 gap-4 flex-1">
          {rows?.map((row) => (
            <div
              key={row.label}
              className={`rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 ${
                row.label.includes("Bio") || row.label.includes("Subjects") || row.label.includes("Description") || row.label.includes("Address")
                  ? "sm:col-span-2"
                  : ""
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{row.label}</p>
              {row.href ? (
                <a
                  href={row.href}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block break-all text-sm font-semibold text-orange-700 underline"
                >
                  {row.value}
                </a>
              ) : (
                <p className="mt-1 break-words text-sm font-semibold text-slate-800">{row.value}</p>
              )}
            </div>
          ))}
        </div>

        {/* Confirmation banner if action chosen */}
        {confirmAction && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 shrink-0 animate-fadeIn">
            <div className="flex items-start gap-3">
              <FaExclamationTriangle className="text-rose-500 mt-0.5 text-base shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-bold text-rose-900">{confirmAction.label}</p>
                <p className="text-xs text-rose-700 mt-1 leading-relaxed">{confirmAction.message}</p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleExecuteAction}
                    className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-bold transition shadow-xs disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    {actionLoading && <FaSpinner className="animate-spin text-xs" />}
                    Confirm &amp; Proceed
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setConfirmAction(null)}
                    className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 px-3.5 py-1.5 text-xs font-semibold transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {canEditUserProfile && (
              <button
                type="button"
                onClick={() => setEditingProfile(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 shadow-2xs hover:bg-blue-100 transition"
              >
                <FaEdit />
                <span>Edit Profile</span>
              </button>
            )}
            {target && !isSuperadminTarget && !isSelf && (
              <>
                {/* Disable / Enable Button */}
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    if (isActive) {
                      setConfirmAction({
                        type: "DISABLE",
                        label: `Disable ${target.type === "USER" ? (target.role || "Account") : target.type === "COURSE" ? "Course" : "Batch"}`,
                        message: target.type === "USER"
                          ? "Are you sure you want to disable this account? The user will be blocked from logging into the platform until re-enabled."
                          : target.type === "COURSE"
                          ? "Are you sure you want to disable this course? It will become unavailable for new batch creation."
                          : "Are you sure you want to cancel this batch? Ongoing activities will be paused.",
                      });
                    } else {
                      setConfirmAction({
                        type: "ENABLE",
                        label: `Enable ${target.type === "USER" ? (target.role || "Account") : target.type === "COURSE" ? "Course" : "Batch"}`,
                        message: target.type === "USER"
                          ? "Are you sure you want to re-enable this account? The user will be able to log in immediately."
                          : target.type === "COURSE"
                          ? "Are you sure you want to re-activate this course?"
                          : "Are you sure you want to reactivate this batch?",
                      });
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition border shadow-2xs ${
                    isActive
                      ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                  title={isActive ? "Disable / Lock" : "Re-enable Access"}
                >
                  {isActive ? <FaBan className="text-amber-600" /> : <FaCheckCircle className="text-emerald-600" />}
                  <span>{isActive ? `Disable ${target.type === "USER" ? "Account" : target.type === "COURSE" ? "Course" : "Batch"}` : `Enable ${target.type === "USER" ? "Account" : target.type === "COURSE" ? "Course" : "Batch"}`}</span>
                </button>

                {/* Remove (Soft Delete) Button */}
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setConfirmAction({
                      type: "REMOVE",
                      label: `Remove ${target.type === "USER" ? (target.role || "Account") : target.type === "COURSE" ? "Course" : "Batch"}`,
                      message: `Are you sure you want to remove this ${target.type.toLowerCase()}? It will be soft-deleted and removed from active directories. Historical records are safely preserved in the database.`,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 shadow-2xs hover:bg-rose-100 transition"
                  title="Remove from system"
                >
                  <FaTrashAlt className="text-rose-500" />
                  <span>Remove {target.type === "USER" ? (target.role ? target.role.charAt(0) + target.role.slice(1).toLowerCase() : "User") : target.type === "COURSE" ? "Course" : "Batch"}</span>
                </button>

                {target?.type === "COURSE" && currentUser?.role === "SUPERADMIN" && (
                  <button
                    type="button"
                    onClick={() => {
                      onEditPricing?.(target.entity);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-bold text-purple-700 shadow-2xs hover:bg-purple-100 transition cursor-pointer"
                    title="Change Course Pricing & Discount (Superadmin Only)"
                  >
                    <FaTag className="text-purple-600" />
                    <span>Edit Pricing &amp; Discount</span>
                  </button>
                )}
              </>
            )}

            {isSelf && (
              <span className="text-xs text-slate-400 italic">
                (This is your active logged-in account)
              </span>
            )}
            {isSuperadminTarget && !isSelf && (
              <span className="text-xs text-slate-400 italic">
                (Superadmin accounts cannot be disabled or removed)
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-sm ml-auto"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};

const getEditableUserProfile = (user) => {
  const profile =
    user.student_profile || user.mentor_profile || user.admin_profile || {};
  const getValue = (field) => user[field] ?? profile[field] ?? "";
  const fallbackNameParts = (user.student_name || user.name || "").split(" ");
  const dob = getValue("dob");

  return {
    first_name: getValue("first_name") || fallbackNameParts[0] || "",
    middle_name: getValue("middle_name"),
    last_name: getValue("last_name") || fallbackNameParts.slice(1).join(" "),
    email: getValue("email"),
    gender: getValue("gender"),
    phone_number: getValue("phone_number"),
    dob: dob ? String(dob).slice(0, 10) : "",
    district: getValue("district"),
    state: getValue("state"),
    pin: getValue("pin"),
    qualification: getValue("qualification"),
    college: getValue("college") || user.student_college || user.college_name || "",
    profile_image: getValue("profile_image"),
    resume: getValue("resume"),
    department: getValue("department"),
    bio: getValue("bio"),
    subjects: Array.isArray(getValue("subjects"))
      ? getValue("subjects").join(", ")
      : getValue("subjects"),
  };
};

const EditUserProfileModal = ({ user, onCancel, onSuccess }) => {
  const [form, setForm] = useState(() => getEditableUserProfile(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const isAdmin = ["ADMIN", "SUPERADMIN"].includes(user.role);
  const isMentor = user.role === "MENTOR";
  const isStudent = user.role === "STUDENT";

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const editableFields = { ...form };
    if (!isAdmin) delete editableFields.department;
    if (!isMentor) {
      delete editableFields.bio;
      delete editableFields.subjects;
    }

    const parsed = superadminUserProfileSchema.safeParse(editableFields);
    if (!parsed.success) {
      setErrors(mapZodIssuesToFieldErrors(parsed.error));
      toast.error("Please fix the highlighted profile fields");
      return;
    }

    const payload = { ...parsed.data };
    if (isMentor && payload.subjects !== undefined) {
      const subjects = payload.subjects
        .split(",")
        .map((subject) => subject.trim())
        .filter(Boolean);
      if (subjects.length > 0) payload.subjects = subjects;
      else delete payload.subjects;
    }
    const updatePayload = isMentor
      ? Object.fromEntries(
          ["first_name", "middle_name", "last_name", "email", "phone_number", "bio", "subjects"]
            .filter((field) => payload[field] !== undefined)
            .map((field) => [field, payload[field]])
        )
      : isStudent
      ? Object.fromEntries(
          ["first_name", "middle_name", "last_name", "email", "phone_number", "gender", "dob", "district", "state", "pin", "qualification", "college"]
            .filter((field) => payload[field] !== undefined)
            .map((field) => [field, ["middle_name", "last_name", "phone_number", "gender", "dob", "district", "state", "pin", "qualification", "college"].includes(field) && payload[field] === "" ? null : payload[field]])
        )
      : isAdmin
      ? Object.fromEntries(
          ["first_name", "middle_name", "last_name", "email", "phone_number", "department"]
            .filter((field) => payload[field] !== undefined)
            .map((field) => [field, ["middle_name", "last_name", "phone_number", "department"].includes(field) && payload[field] === "" ? null : payload[field]])
        )
      : payload;

    try {
      setSaving(true);
      if (isMentor) {
        await updateMentorProfile(user.id, updatePayload);
      } else if (isStudent) {
        await updateStudentProfileByAdmin(user.id, updatePayload);
      } else {
        await updateUserProfile(user.id, updatePayload);
      }
      toast.success("User profile updated successfully");
      await onSuccess?.();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to update user profile");
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { name: "first_name", label: "First Name", required: true },
    { name: "middle_name", label: "Middle Name" },
    { name: "last_name", label: "Last Name" },
    { name: "email", label: "Email Address", type: "email", required: true },
    { name: "phone_number", label: "Phone Number" },
    { name: "gender", label: "Gender" },
    { name: "dob", label: "Date of Birth", type: "date" },
    { name: "district", label: "District" },
    { name: "state", label: "State" },
    { name: "pin", label: "PIN / Postal Code" },
    { name: "qualification", label: "Highest Qualification" },
    { name: "college", label: "College / University" },
    { name: "profile_image", label: "Profile Image URL" },
    { name: "resume", label: "Resume URL" },
    ...(isAdmin ? [{ name: "department", label: "Department" }] : []),
    ...(isMentor
      ? [
          { name: "subjects", label: "Subjects / Expertise" },
          { name: "bio", label: "Bio / Experience", multiline: true },
        ]
      : []),
  ].filter((field) =>
    isStudent
      ? ["first_name", "middle_name", "last_name", "email", "phone_number", "gender", "dob", "district", "state", "pin", "qualification", "college"].includes(field.name)
      : isAdmin
      ? ["first_name", "middle_name", "last_name", "email", "phone_number", "department"].includes(field.name)
      : !isMentor || ["first_name", "middle_name", "last_name", "email", "phone_number", "subjects", "bio"].includes(field.name)
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Edit User Profile</h3>
            <p className="mt-1 text-sm text-slate-500">{fullName(user) || user.email}</p>
          </div>
          <button type="button" onClick={onCancel} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <label
                key={field.name}
                className={`block ${field.multiline ? "sm:col-span-2" : ""}`}
              >
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  {field.label}{field.required ? " *" : ""}
                </span>
                {field.multiline ? (
                  <textarea
                    name={field.name}
                    value={form[field.name]}
                    onChange={handleChange}
                    rows={3}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-hidden"
                  />
                ) : (
                  <input
                    type={field.type || "text"}
                    name={field.name}
                    value={form[field.name]}
                    onChange={handleChange}
                    required={field.required}
                    className={`w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-hidden ${
                      errors[field.name]
                        ? "border-red-400 focus:border-red-500"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                )}
                {errors[field.name] && (
                  <span className="mt-1 block text-xs font-medium text-red-600">{errors[field.name]}</span>
                )}
              </label>
            ))}
          </div>
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={onCancel} disabled={saving} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">
              {saving && <FaSpinner className="animate-spin" />}
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const HeroPanel = ({ isSuperadmin }) => (
  <Panel>
    <div>
      <div>
        <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
          <FaUserShield />
          LIVE {isSuperadmin ? "SUPERADMIN" : "ADMIN"} OPERATIONS
        </span>
        <h2 className="mt-8 max-w-xl text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
          {isSuperadmin ? "Academy Control Dashboard" : "College Partner Dashboard"}
        </h2>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
          {isSuperadmin
            ? "Monitor administrators, colleges, mentors, and student enrollment across the academy."
            : "Monitor academy-wide college onboarding, mentors, and student enrollment."}
        </p>
      </div>
    </div>
  </Panel>
);

const MetricGroup = ({ title, description, icon, metrics }) => (
  <Panel>
    <div className="mb-6 flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
        {icon}
      </div>
      <div>
        <h3 className="text-xl font-bold">{title}</h3>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <MetricCard key={metric.label} {...metric} />
      ))}
    </div>
  </Panel>
);

const CoursesAndBatchesSection = ({ activeBatches, courses, batches, onOpenBatch, onOpenCourse }) => (
  <Panel>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <FaLayerGroup />
        </div>
        <div>
          <h3 className="text-xl font-bold">Courses and Batches</h3>
          <p className="text-sm text-slate-500">Batches grouped by course, with student counts and mentor details.</p>
        </div>
      </div>
      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm">
        <span className="font-semibold text-blue-700">Active Batches</span>
        <span className="ml-3 text-xl font-bold text-blue-900">{activeBatches ?? "—"}</span>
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
                      className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition hover:border-orange-300 hover:shadow-md focus:outline-hidden focus:ring-2 focus:ring-orange-200"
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

const MetricSection = ({ metrics, courses, batches, onOpenBatch, onOpenCourse }) => (
  <div className="space-y-6">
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

const AdminDataPanel = ({ admins, onOpenAdmin }) => (
  <Panel>
    <div className="mb-6 flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
        <FaUserShield />
      </div>
      <div>
        <h3 className="text-2xl font-bold">Admin Data</h3>
        <p className="text-slate-500">Admins and superadmins currently in the system.</p>
      </div>
    </div>
    <UserTable users={admins} onOpenUser={onOpenAdmin} />
  </Panel>
);

const MentorDataPanel = ({ mentors, onOpenMentor, onSyncRoster }) => (
  <Panel>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
        <FaUsers />
      </div>
      <div>
        <h3 className="text-2xl font-bold">Mentor Data</h3>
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

const MentorAvailabilityPanel = ({ mentors = [] }) => {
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
    <div className="mb-6"><h3 className="text-2xl font-bold">Mentor availability &amp; leave</h3><p className="mt-1 text-slate-500">Record planned leave. The scheduler blocks classes that overlap leave or another scheduled class.</p></div>
    {!availableMentors.length ? <p className="rounded-xl bg-amber-50 p-4 text-amber-800">No mentor profiles are available yet.</p> : <>
      <label className="mb-5 block max-w-xl text-sm font-semibold text-slate-700">Mentor<select value={mentorId} onChange={(event) => setMentorId(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3">{availableMentors.map((mentor) => <option key={mentorUserId(mentor)} value={mentorUserId(mentor)}>{mentorDisplayName(mentor)}</option>)}</select></label>
      <form onSubmit={submit} className="mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">Leave starts<input required type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-semibold text-slate-700">Leave ends<input required type="date" min={form.start_date || undefined} value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2" /></label>
        <label className="text-sm font-semibold text-slate-700 md:col-span-2">Reason (optional)<input maxLength={500} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2" placeholder="Planned leave or unavailable dates" /></label>
        <button disabled={loading} className="rounded-lg bg-orange-500 px-5 py-3 font-bold text-white disabled:opacity-60 md:col-span-2">{loading ? "Saving…" : "Save unavailable dates"}</button>
      </form>
      <h4 className="mb-3 font-bold">Recorded leave dates</h4>
      {loading && !items.length ? <p className="text-slate-500">Loading…</p> : items.length ? <div className="space-y-2">{items.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"><div><strong>{item.start_date} – {item.end_date}</strong><p className="text-sm text-slate-500">{item.reason || "No reason provided"}</p></div><button type="button" onClick={() => remove(item)} className="rounded-lg border border-rose-200 px-3 py-2 font-semibold text-rose-700">Remove</button></div>)}</div> : <p className="text-slate-500">No leave dates recorded for {mentorDisplayName(selectedMentor)}.</p>}
    </>}
  </Panel>;
};

const StudentLeaveRequestsPanel = () => {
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
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-2xl font-bold">Student leave requests</h3><p className="mt-1 text-slate-500">Review date ranges, approve or reject requests, and keep the student informed by email. Approved leave excuses existing absences for those class dates.</p></div><div className="flex gap-2"><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold"><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="CANCELLED">Cancelled</option><option value="ALL">All requests</option></select><button onClick={load} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">Refresh</button></div></div>
    {loading ? <div className="p-8 text-center text-slate-500">Loading requests…</div> : !items.length ? <div className="rounded-xl bg-slate-50 p-10 text-center text-slate-500">No {status.toLowerCase()} leave requests.</div> : <div className="space-y-3">{items.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h4 className="text-lg font-extrabold text-slate-900">{studentName(item.student)}</h4><span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">{item.leave_type}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : item.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : item.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span></div><p className="mt-1 text-sm text-slate-500">{item.student?.email || 'No email'} · {item.enrollment?.course?.title || 'All courses'}</p><p className="mt-3 font-bold text-slate-800">{item.start_date} – {item.end_date}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.reason}</p>{item.review_note && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><b>Review note:</b> {item.review_note}{item.reviewer_name ? ` · ${item.reviewer_name}` : ''}</p>}<p className="mt-3 text-xs text-slate-400">Submitted {item.created_at ? new Date(item.created_at).toLocaleString() : ''}</p></div>{item.status === 'PENDING' && <div className="flex shrink-0 gap-2"><button disabled={busyId === item.id} onClick={() => review(item, 'APPROVED')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Approve</button><button disabled={busyId === item.id} onClick={() => review(item, 'REJECTED')} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-60">Reject</button></div>}</div></article>)}</div>}
  </Panel>;
};

const OperationsPanel = () => {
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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-2xl font-bold">Operations health</h3><p className="mt-1 text-slate-500">Payment and email delivery queues, upcoming sessions, and active staffing.</p></div><button onClick={load} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">Refresh</button></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Object.entries(overview?.metrics || {}).map(([key, value]) => <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="text-2xl font-black text-slate-900">{value}</div><div className="text-sm text-slate-500">{key.replaceAll("_", " ")}</div></div>)}</div>
      <div className="mt-5 space-y-2">{overview?.alerts?.length ? overview.alerts.map((alert) => <div key={alert.code} className={`rounded-xl border p-3 text-sm ${alert.severity === "high" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{alert.message}</div>) : <p className="rounded-xl bg-emerald-50 p-3 text-emerald-800">No operational alerts right now.</p>}</div>
      <button disabled={working || !(overview?.metrics?.failed_emails || overview?.metrics?.pending_emails)} onClick={retryEmails} className="mt-4 rounded-lg bg-orange-500 px-4 py-2 font-bold text-white disabled:opacity-50">Process / retry email queue</button>
    </Panel>
    <Panel><h3 className="mb-4 text-xl font-bold">Recently removed records</h3><p className="mb-4 text-sm text-slate-500">Restore requires confirmation. Restored accounts and courses are enabled; batches return to active status.</p>
      {[['users', 'user', 'Users'], ['courses', 'course', 'Courses'], ['batches', 'batch', 'Batches']].map(([key, type, title]) => <div key={key} className="mb-5"><h4 className="mb-2 font-bold">{title} ({deleted[key]?.length || 0})</h4>{deleted[key]?.length ? <div className="space-y-2">{deleted[key].map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3"><div><strong>{record.first_name ? `${record.first_name} ${record.last_name || ""}` : record.title || record.batch_name}</strong><p className="text-xs text-slate-500">{record.email || record.role || record.category || `ID ${record.id}`}</p></div><button disabled={working} onClick={() => restore(type, record)} className="rounded-lg border border-emerald-200 px-3 py-2 font-semibold text-emerald-700 disabled:opacity-50">Restore</button></div>)}</div> : <p className="text-sm text-slate-500">None</p>}</div>)}
    </Panel>
    <Panel><h3 className="mb-4 text-xl font-bold">Admin audit trail</h3>{logs.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3">When</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Result</th><th className="p-3">IP</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id} className="border-b border-slate-100"><td className="p-3">{new Date(log.created_at).toLocaleString()}</td><td className="p-3">{log.actor_role} #{log.actor_user_id}</td><td className="p-3">{log.action}</td><td className="p-3">{log.response_status}</td><td className="p-3">{log.ip_address || "—"}</td></tr>)}</tbody></table></div> : <p className="text-slate-500">No admin changes have been recorded yet.</p>}</Panel>
  </div>;
};

const CourseDataPanel = ({ courses, onOpenCourse, isSuperadmin, onEditPricing, onEditDuration }) => (
  <Panel>
    <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
          <FaBookOpen />
        </div>
        <div>
          <h3 className="text-2xl font-bold">Course Data</h3>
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

const BatchDataPanel = ({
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
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600 text-xl border border-orange-100">
            <FaLayerGroup />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Batch Management &amp; Teachers</h3>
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

const AdminFormPanel = ({ form, errors, loading, imageFile, onImageChange, onChange, onSubmit }) => (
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

const MentorFormPanel = ({ form, errors, loading, imageFile, onImageChange, onChange, onSubmit }) => (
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

const CourseFormPanel = ({ form, errors, loading, onChange, onSubmit }) => (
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

const BatchFormPanel = ({ form, errors, loading, courses, mentors, batches, onChange, onSubmit }) => (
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

const BatchTable = ({ batches, onManageMentors, onViewRoster, onOpenBatch }) =>
  batches.length ? (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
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

const ManageMentorsModal = ({ batch, mentors, onClose, onSuccess }) => {
  const [activeTab, setActiveTab] = useState("primary");
  const [primaryMentorId, setPrimaryMentorId] = useState(batch?.mentor_id || "");
  const [substituteForm, setSubstituteForm] = useState({
    substitute_mentor_id: "",
    start_date: "",
    end_date: "",
    reason: "",
  });
  const [substitutes, setSubstitutes] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!batch?.id) return;
    try {
      setLoadingHistory(true);
      const data = await getBatchSubstitutes(batch.id);
      setSubstitutes(data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingHistory(false);
    }
  }, [batch?.id]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleUpdatePrimary = async (e) => {
    e.preventDefault();
    if (!primaryMentorId) return toast.error("Please select a primary mentor");
    try {
      setSaving(true);
      await assignPrimaryMentor(batch.id, primaryMentorId);
      toast.success("Primary instructor updated successfully");
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignSubstitute = async (e) => {
    e.preventDefault();
    if (!substituteForm.substitute_mentor_id) return toast.error("Please select a substitute mentor");
    if (!substituteForm.start_date || !substituteForm.end_date) return toast.error("Start and end date are required");
    try {
      setSaving(true);
      await assignSubstituteMentor(batch.id, substituteForm);
      toast.success("Substitute mentor assigned successfully");
      setSubstituteForm({ substitute_mentor_id: "", start_date: "", end_date: "", reason: "" });
      await loadHistory();
      onSuccess?.();
      setActiveTab("history");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEndSubstitute = async (substituteId) => {
    try {
      setSaving(true);
      await updateSubstituteStatus(batch.id, substituteId, "COMPLETED");
      toast.success("Substitute coverage ended");
      await loadHistory();
      onSuccess?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl my-8">
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div>
            <span className="rounded-md bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-bold text-orange-700">
              {batch.batch_timing} BATCH
            </span>
            <h3 className="text-xl font-bold text-slate-900 mt-1">Manage Mentors: {batch.batch_name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">Course: {batch.course?.title || "N/A"}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <FaTimes />
          </button>
        </div>

        <div className="flex border-b border-slate-200 mt-4 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("primary")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === "primary"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FaUserTie />
            Primary Instructor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("substitute")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === "substitute"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FaUserCheck />
            Assign Substitute
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === "history"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FaHistory />
            Substitute History ({substitutes.length})
          </button>
        </div>

        {activeTab === "primary" && (
          <form onSubmit={handleUpdatePrimary} className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Currently Assigned Primary
              </span>
              <p className="font-bold text-slate-900 text-base">
                {batch.mentor ? fullName(batch.mentor) || batch.mentor.email : "No Primary Mentor Assigned"}
              </p>
              <p className="text-xs text-slate-500">{batch.mentor?.email}</p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Select New Primary Instructor
              </label>
              <select
                value={primaryMentorId}
                onChange={(e) => setPrimaryMentorId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                required
              >
                <option value="">-- Choose Instructor --</option>
                {mentors.filter(isActiveMentor).map((m) => (
                  <option key={m.id} value={m.id}>
                    {fullName(m) || m.email} ({m.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-50 flex items-center gap-2"
              >
                {saving && <FaSpinner className="animate-spin" />}
                Save Primary Instructor
              </button>
            </div>
          </form>
        )}

        {activeTab === "substitute" && (
          <form onSubmit={handleAssignSubstitute} className="space-y-4">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
              Assign a substitute mentor to cover classes during leave or emergencies. Substitute instructors
              gain access to this batch roster and class schedules for the specified duration.
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Substitute Instructor
              </label>
              <select
                value={substituteForm.substitute_mentor_id}
                onChange={(e) =>
                  setSubstituteForm({ ...substituteForm, substitute_mentor_id: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                required
              >
                <option value="">-- Choose Substitute Mentor --</option>
                {mentors
                  .filter((m) => isActiveMentor(m) && String(m.id) !== String(batch.mentor_id))
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {fullName(m) || m.email} ({m.email})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Coverage Start Date
                </label>
                <input
                  type="date"
                  value={substituteForm.start_date}
                  onChange={(e) => setSubstituteForm({ ...substituteForm, start_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Coverage End Date
                </label>
                <input
                  type="date"
                  value={substituteForm.end_date}
                  onChange={(e) => setSubstituteForm({ ...substituteForm, end_date: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Reason / Remarks (Optional)
              </label>
              <textarea
                rows={2}
                value={substituteForm.reason}
                onChange={(e) => setSubstituteForm({ ...substituteForm, reason: e.target.value })}
                placeholder="e.g. Leave of absence, medical leave, conference coverage"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-50 flex items-center gap-2"
              >
                {saving && <FaSpinner className="animate-spin" />}
                Assign Substitute Mentor
              </button>
            </div>
          </form>
        )}

        {activeTab === "history" && (
          <div>
            {loadingHistory ? (
              <div className="flex justify-center p-8">
                <FaSpinner className="animate-spin text-orange-500 text-2xl" />
              </div>
            ) : substitutes.length ? (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {substitutes.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {fullName(sub.substitute_mentor) || sub.substitute_mentor?.email || "Substitute"}
                        </span>
                        <StatusBadge status={sub.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Period: {sub.start_date?.slice(0, 10)} to {sub.end_date?.slice(0, 10)}
                      </p>
                      {sub.reason && <p className="text-xs text-slate-600 mt-0.5">Reason: {sub.reason}</p>}
                    </div>

                    {sub.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => handleEndSubstitute(sub.id)}
                        disabled={saving}
                        className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700 transition"
                      >
                        End Coverage
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-8 text-xs text-slate-500">
                No substitutes assigned to this batch yet.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const BatchRosterModal = ({ batch, batches, onClose, onSuccess }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [transferringId, setTransferringId] = useState(null);
  const [targetBatchId, setTargetBatchId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadStudents = useCallback(async () => {
    if (!batch?.id) return;
    try {
      setLoading(true);
      const data = await getBatchStudents(batch.id);
      setStudents(data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [batch?.id]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleUnallocate = async (enrollmentId, studentName) => {
    if (!window.confirm(`Are you sure you want to remove ${studentName || "this student"} from this batch?`))
      return;
    try {
      setActionLoading(true);
      await unallocateStudent(batch.id, enrollmentId);
      toast.success("Student removed from batch");
      await loadStudents();
      onSuccess?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransfer = async (enrollmentId) => {
    if (!targetBatchId) return toast.error("Please select a target batch");
    try {
      setActionLoading(true);
      await transferStudentBatch(batch.id, {
        enrollment_id: enrollmentId,
        target_batch_id: targetBatchId,
      });
      toast.success("Student transferred successfully");
      setTransferringId(null);
      setTargetBatchId("");
      await loadStudents();
      onSuccess?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const otherBatches = batches.filter(
    (b) => b.course_id === batch.course_id && b.id !== batch.id && b.status === "ACTIVE"
  );

  const filteredStudents = students.filter((st) => {
    const term = search.toLowerCase();
    const name = (st.student_name || "").toLowerCase();
    const email = (st.email || "").toLowerCase();
    const college = (st.college_name || "").toLowerCase();
    return name.includes(term) || email.includes(term) || college.includes(term);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl my-8">
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-bold text-orange-700">
                {batch.batch_timing} BATCH
              </span>
              <span className="text-xs text-slate-500 font-semibold">{batch.course?.title}</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">Student Roster: {batch.batch_name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Total Enrolled: {students.length} Students (Pooled across colleges &amp; individual applicants)
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <FaTimes />
          </button>
        </div>

        <div className="my-4 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              placeholder="Search students or colleges..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
            />
          </div>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
            Showing {filteredStudents.length} of {students.length}
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <FaSpinner className="animate-spin text-orange-500 text-2xl" />
          </div>
        ) : filteredStudents.length ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">College / Origin</th>
                  <th className="py-3 px-4">Timing</th>
                  <th className="py-3 px-4">Allocated Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st) => (
                  <tr key={st.enrollment_id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{st.student_name || "Student"}</div>
                      <div className="text-xs text-slate-500">{st.email}</div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {st.college_name || "Direct Student"}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 text-xs font-medium">
                      {st.batch_timing || batch.batch_timing}
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-500">
                      {st.allocated_at ? new Date(st.allocated_at).toLocaleDateString() : "N/A"}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {transferringId === st.enrollment_id ? (
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={targetBatchId}
                            onChange={(e) => setTargetBatchId(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                          >
                            <option value="">Select target batch</option>
                            {otherBatches.map((ob) => (
                              <option key={ob.id} value={ob.id}>
                                {ob.batch_name} ({ob.batch_timing})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleTransfer(st.enrollment_id)}
                            disabled={actionLoading}
                            className="rounded-md bg-orange-500 px-2.5 py-1 text-xs font-bold text-white hover:bg-orange-600"
                          >
                            Move
                          </button>
                          <button
                            type="button"
                            onClick={() => setTransferringId(null)}
                            className="rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          {otherBatches.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setTransferringId(st.enrollment_id);
                                setTargetBatchId("");
                              }}
                              className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition"
                              title="Transfer to another batch of this course"
                            >
                              Transfer
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUnallocate(st.enrollment_id, st.student_name)}
                            disabled={actionLoading}
                            className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 transition"
                            title="Remove student from this batch"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            No students currently enrolled in this batch.
          </div>
        )}

        <div className="flex justify-end pt-5 mt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-xs font-bold text-white transition"
          >
            Close Roster
          </button>
        </div>
      </div>
    </div>
  );
};

const StudentBatchTrackerModal = ({ student, batches, courses, onClose, onRefresh }) => {
  const [allocating, setAllocating] = useState(false);
  const [newCourseId, setNewCourseId] = useState("");
  const [newBatchId, setNewBatchId] = useState("");

  if (!student) return null;

  const studentName =
    student.student_name ||
    [student.first_name, student.last_name].filter(Boolean).join(" ") ||
    student.email?.split("@")[0] ||
    "Student";

  const coursesList = student.student_courses && student.student_courses.length > 0
    ? student.student_courses
    : [
        {
          enrollment_id: student.enrollment_id,
          course_id: student.course_id,
          course_title: student.course_title,
          course_category: student.course_category,
          batch_id: student.batch_id,
          batch_name: student.batch_name,
          batch_timing: student.batch_timing,
          mentor_name: null,
          enrollment_status: student.enrollment_status,
          joined_at: student.joined_at,
        },
      ];

  const enrolledCourseIds = new Set(coursesList.map((c) => c.course_id));
  const availableNewCourses = courses.filter((c) => !enrolledCourseIds.has(c.id));
  const availableBatchesForNewCourse = batches.filter(
    (b) => b.course_id === Number(newCourseId) && b.status === "ACTIVE"
  );

  const handleModalUnallocate = async (batchId, enrollmentId, courseTitle) => {
    try {
      setAllocating(true);
      await unallocateStudent(batchId, enrollmentId);
      toast.success(`Removed ${studentName} from ${courseTitle} batch`);
      onRefresh?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleModalAssign = async (enrollmentId, batchId, courseTitle) => {
    if (!batchId) return toast.error("Please select a batch");
    try {
      setAllocating(true);
      await allocateStudentsToBatch(batchId, [enrollmentId]);
      toast.success(`Assigned ${studentName} to ${courseTitle} batch`);
      onRefresh?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleModalEnrollAndAssign = async () => {
    if (!newBatchId) return toast.error("Please select a target batch");
    try {
      setAllocating(true);
      await allocateStudentsToBatch(Number(newBatchId), [student.enrollment_id]);
      toast.success(`Enrolled & allocated ${studentName} successfully!`);
      setNewCourseId("");
      setNewBatchId("");
      onRefresh?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-orange-200 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 px-6 py-4 text-white">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-xl font-bold backdrop-blur-md shadow-inner">
              <FaClipboardList className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold">{studentName}</h3>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Student Schedule Tracker
                </span>
              </div>
              <p className="text-xs text-orange-100 flex items-center gap-2 mt-0.5">
                <span>{student.email}</span>
                <span>•</span>
                <span>{student.college_name || "Direct Student"}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 hover:bg-white/20 p-2 text-white transition"
          >
            <FaTimes className="text-base" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {/* Summary Tracker Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center shadow-2xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Enrolled Courses</div>
              <div className="mt-1 text-xl font-extrabold text-slate-800">{coursesList.length}</div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-center shadow-2xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Allocated Batches</div>
              <div className="mt-1 text-xl font-extrabold text-emerald-700">
                {coursesList.filter((c) => Boolean(c.batch_id)).length}
              </div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-center shadow-2xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending Batches</div>
              <div className="mt-1 text-xl font-extrabold text-amber-700">
                {coursesList.filter((c) => !c.batch_id).length}
              </div>
            </div>
          </div>

          {/* Enrolled Courses Breakdown */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <span>Current Courses &amp; Batch Assignments</span>
                <span className="text-[11px] font-normal lowercase text-slate-400">
                  (1 batch per course allowed)
                </span>
              </h4>
            </div>

            <div className="space-y-3">
              {coursesList.map((c) => {
                const cBatches = batches.filter((b) => b.course_id === c.course_id && b.status === "ACTIVE");
                const hasBatch = Boolean(c.batch_id);

                return (
                  <div
                    key={c.enrollment_id || c.course_id}
                    className={`rounded-xl border p-4 transition shadow-2xs ${
                      hasBatch
                        ? "border-emerald-200 bg-emerald-50/30"
                        : "border-amber-200 bg-amber-50/30"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">{c.course_title}</span>
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5 border border-slate-200">
                            {c.course_category || "TECH"}
                          </span>
                        </div>

                        {hasBatch ? (
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-300 rounded-md px-2 py-0.5">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600"></span>
                              Batch: {c.batch_name}
                            </span>
                            <span className="font-semibold text-slate-600 bg-white border border-slate-200 rounded-md px-2 py-0.5">
                              Timing: {c.batch_timing || "Morning"}
                            </span>
                            {c.mentor_name && (
                              <span className="text-slate-600">
                                Mentor: <strong className="text-slate-800">{c.mentor_name}</strong>
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="mt-2 text-xs font-semibold text-amber-700 flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                            No batch assigned for this course yet
                          </div>
                        )}
                      </div>

                      {/* Action buttons inside card */}
                      <div className="flex items-center gap-2 shrink-0">
                        {hasBatch ? (
                          <button
                            type="button"
                            onClick={() => handleModalUnallocate(c.batch_id, c.enrollment_id, c.course_title)}
                            disabled={allocating}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 px-3 py-1.5 text-xs font-bold transition shadow-2xs"
                          >
                            <FaUserTimes className="text-xs" />
                            <span>Unallocate Batch</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <select
                              id={`modal-assign-${c.enrollment_id}`}
                              defaultValue=""
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden max-w-[180px]"
                            >
                              <option value="">Select Batch</option>
                              {cBatches.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.batch_name} ({b.batch_timing})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const sel = document.getElementById(`modal-assign-${c.enrollment_id}`);
                                if (sel?.value) handleModalAssign(c.enrollment_id, sel.value, c.course_title);
                                else toast.error("Please choose a batch to assign");
                              }}
                              disabled={allocating}
                              className="rounded-lg bg-orange-500 hover:bg-orange-600 px-3 py-1 text-xs font-bold text-white shadow-2xs transition"
                            >
                              Assign
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Enroll in Another Course Section */}
          {availableNewCourses.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 shadow-2xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Enroll &amp; Allocate to Another Course
              </h4>
              <p className="text-xs text-slate-500 mb-3">
                Students can be enrolled in multiple courses concurrently with 1 batch assigned to each course.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={newCourseId}
                  onChange={(e) => {
                    setNewCourseId(e.target.value);
                    setNewBatchId("");
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                >
                  <option value="">-- Choose Additional Course --</option>
                  {availableNewCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>

                {newCourseId && (
                  <select
                    value={newBatchId}
                    onChange={(e) => setNewBatchId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
                  >
                    <option value="">-- Choose Target Batch --</option>
                    {availableBatchesForNewCourse.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.batch_name} ({b.batch_timing})
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={handleModalEnrollAndAssign}
                  disabled={allocating || !newBatchId}
                  className="rounded-lg bg-orange-500 hover:bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition disabled:opacity-40"
                >
                  {allocating ? "Assigning..." : "Enroll & Assign Batch"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs"
          >
            Close Tracker
          </button>
        </div>
      </div>
    </div>
  );
};

const StudentAllocationPanel = ({ batches, courses, colleges, onRefresh, onOpenStudent }) => {
  const [unallocated, setUnallocated] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    course_id: "",
    batch_timing: "",
    college_id: "",
    search: "",
  });
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [targetBatchId, setTargetBatchId] = useState("");
  const [allocating, setAllocating] = useState(false);
  const [autoAllocating, setAutoAllocating] = useState(false);
  const [trackingStudent, setTrackingStudent] = useState(null);

  const loadUnallocated = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.course_id) params.course_id = filters.course_id;
      if (filters.batch_timing) params.batch_timing = filters.batch_timing;
      if (filters.college_id) params.college_id = filters.college_id;
      if (filters.search) params.search = filters.search;
      params.limit = 100;

      const data = await getUnallocatedStudents(params);
      setUnallocated(data || []);
      setSelectedIds(new Set());
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUnallocated();
  }, [loadUnallocated]);

  const selectedTargetBatch = batches.find((b) => String(b.id) === String(targetBatchId));

  const targetBatchAvailableSeats = selectedTargetBatch
    ? selectedTargetBatch.available_seats ??
      Math.max(
        0,
        50 - (selectedTargetBatch.student_count ?? selectedTargetBatch.enrollment_count ?? 0)
      )
    : null;

  const activeCourseId = filters.course_id
    ? Number(filters.course_id)
    : selectedTargetBatch
    ? selectedTargetBatch.course_id
    : null;

  const sortedStudents = useMemo(() => {
    if (!activeCourseId) {
      return [...unallocated].sort((a, b) => {
        if (!a.batch_id && b.batch_id) return -1;
        if (a.batch_id && !b.batch_id) return 1;
        return 0;
      });
    }

    return [...unallocated].sort((a, b) => {
      const aAlreadyIn = a.course_id === activeCourseId && Boolean(a.batch_id);
      const bAlreadyIn = b.course_id === activeCourseId && Boolean(b.batch_id);
      // Students NOT in this course or without a batch in this course are pushed ABOVE
      if (!aAlreadyIn && bAlreadyIn) return -1;
      if (aAlreadyIn && !bAlreadyIn) return 1;
      return 0;
    });
  }, [unallocated, activeCourseId]);

  const selectableStudents = useMemo(() => {
    if (!activeCourseId) {
      return sortedStudents.filter((s) => !s.batch_id);
    }
    return sortedStudents.filter((s) => !(s.course_id === activeCourseId && s.batch_id));
  }, [sortedStudents, activeCourseId]);

  const handleAutoSelectAvailable = () => {
    if (!selectedTargetBatch) return;
    const maxToSelect = Math.min(targetBatchAvailableSeats ?? 50, selectableStudents.length);
    const topIds = selectableStudents.slice(0, maxToSelect).map((s) => s.enrollment_id);
    setSelectedIds(new Set(topIds));
    toast.info(`Auto-selected ${topIds.length} students (capped to ${targetBatchAvailableSeats} available seats).`);
  };

  const toggleSelectAll = () => {
    const maxSeats = targetBatchAvailableSeats !== null ? targetBatchAvailableSeats : selectableStudents.length;
    const targetLimit = Math.min(maxSeats, selectableStudents.length);

    if (selectedIds.size >= targetLimit && selectedIds.size > 0) {
      setSelectedIds(new Set());
    } else {
      const idsToSelect = selectableStudents.slice(0, targetLimit).map((s) => s.enrollment_id);
      setSelectedIds(new Set(idsToSelect));
      if (selectableStudents.length > maxSeats) {
        toast.info(`Auto-selected ${idsToSelect.length} students (${maxSeats} available seats in batch).`);
      }
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (targetBatchAvailableSeats !== null && next.size >= targetBatchAvailableSeats) {
          toast.warning(`Cannot select more than ${targetBatchAvailableSeats} students. Batch capacity limit reached!`);
          return prev;
        }
        next.add(id);
      }
      return next;
    });
  };

  const handleTargetBatchChange = (e) => {
    setTargetBatchId(e.target.value);
    setSelectedIds(new Set());
  };

  const handleManualAllocate = async () => {
    if (!targetBatchId) return toast.error("Please select a target batch");
    if (selectedIds.size === 0) return toast.error("Select at least one student to allocate");

    try {
      setAllocating(true);
      const res = await allocateStudentsToBatch(targetBatchId, Array.from(selectedIds));
      toast.success(res?.message || `Successfully allocated ${selectedIds.size} student(s)!`);
      setSelectedIds(new Set());
      setTargetBatchId("");
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleAutoAllocate = async () => {
    try {
      setAutoAllocating(true);
      const payload = {};
      if (filters.course_id) payload.course_id = filters.course_id;
      if (filters.batch_timing) payload.batch_timing = filters.batch_timing;

      const res = await autoAllocateStudents(payload);
      toast.success(res?.message || `Auto-allocated ${res?.allocated_count || 0} students across batches!`);
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAutoAllocating(false);
    }
  };

  const handleQuickAllocate = async (enrollmentId, batchId) => {
    if (!batchId) return toast.error("Please select a batch");
    try {
      setAllocating(true);
      await allocateStudentsToBatch(batchId, [enrollmentId]);
      toast.success("Student allocated to batch");
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleUnallocate = async (batchId, enrollmentId, studentName) => {
    if (!batchId) return;
    try {
      setAllocating(true);
      await unallocateStudent(batchId, enrollmentId);
      toast.success(`Removed ${studentName || "student"} from batch`);
      await loadUnallocated();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const availableBatches = batches.filter((b) => {
    if (b.status !== "ACTIVE") return false;
    if (filters.course_id && b.course_id !== filters.course_id) return false;
    if (filters.batch_timing && b.batch_timing !== filters.batch_timing) return false;
    return true;
  });

  return (
    <Panel>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600 text-xl border border-orange-100">
            <FaLayerGroup />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Cross-College Student Allocation</h3>
            <p className="text-slate-500 text-sm">
              Assign enrolled students across partner colleges and direct individual applicants into active course batches.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAutoAllocate}
          disabled={autoAllocating || unallocated.length === 0}
          className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 px-5 py-2.5 text-xs font-bold text-white shadow-md transition disabled:opacity-50 flex items-center gap-2"
        >
          {autoAllocating ? <FaSpinner className="animate-spin" /> : <FaSyncAlt />}
          Auto-Allocate All Eligible
        </button>
      </div>

      <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-blue-900 flex items-start gap-3">
        <FaLayerGroup className="text-blue-600 text-lg mt-0.5 shrink-0" />
        <div>
          <h4 className="font-bold text-sm">Flexible Cross-College Student Pooling &amp; Multi-Course Enrollments</h4>
          <p className="text-xs text-blue-800 mt-0.5">
            Students can enroll in multiple courses concurrently, with one batch assigned per course. Each row below represents an active course enrollment. Students from partner colleges and independent direct applicants can be pooled together into any active batch of their enrolled course.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 p-4 rounded-xl border border-slate-200 bg-slate-50">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Filter by Course
          </label>
          <select
            value={filters.course_id}
            onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
          >
            <option value="">All Enrolled Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Preferred Timing
          </label>
          <select
            value={filters.batch_timing}
            onChange={(e) => setFilters({ ...filters, batch_timing: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
          >
            <option value="">All Timings</option>
            <option value="MORNING">Morning</option>
            <option value="AFTERNOON">Afternoon</option>
            <option value="EVENING">Evening</option>
            <option value="NIGHT">Night</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Partner College / Origin
          </label>
          <select
            value={filters.college_id}
            onChange={(e) => setFilters({ ...filters, college_id: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
          >
            <option value="">All Colleges &amp; Direct</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.college_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Search Student
          </label>
          <div className="relative">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              placeholder="Name, email, college..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs font-medium text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-orange-200 bg-orange-50/40 mb-4">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm text-slate-800">
            {selectedIds.size} student{selectedIds.size === 1 ? "" : "s"} selected
          </span>
          {selectableStudents.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 underline"
            >
              {selectedIds.size === selectableStudents.length ? "Deselect All" : `Select All Eligible (${selectableStudents.length})`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={targetBatchId}
            onChange={handleTargetBatchChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-2xs focus:border-orange-500 focus:outline-hidden max-w-xs"
          >
            <option value="">-- Choose Target Batch --</option>
            {availableBatches.map((b) => {
              const seats =
                b.available_seats ??
                Math.max(0, 50 - (b.student_count ?? b.enrollment_count ?? 0));
              return (
                <option key={b.id} value={b.id} disabled={seats === 0}>
                  {b.batch_name} ({b.course?.title} - {b.batch_timing}) • {seats > 0 ? `${seats} seats available` : "FULL (0 seats)"}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={handleManualAllocate}
            disabled={allocating || selectedIds.size === 0 || !targetBatchId}
            className="rounded-lg bg-orange-500 hover:bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-40 flex items-center gap-1.5"
          >
            {allocating && <FaSpinner className="animate-spin" />}
            Allocate Selected ({selectedIds.size})
          </button>
        </div>
      </div>

      {selectedTargetBatch && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/80 px-4 py-3 text-xs text-orange-950 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-bold uppercase tracking-wider text-orange-800 text-[11px]">Target Batch:</span>
            <span className="font-bold rounded-md bg-white px-2.5 py-0.5 border border-orange-200 text-orange-700 shadow-2xs">
              {selectedTargetBatch.batch_name}
            </span>
            <span className="text-orange-300">|</span>
            <span className="font-bold text-slate-700">Course:</span>
            <span className="font-semibold text-slate-800">{selectedTargetBatch.course?.title || selectedTargetBatch.course_title}</span>
            <span className="text-orange-300">|</span>
            <span className="font-bold text-slate-700">Timing:</span>
            <span className="font-semibold text-slate-800">{selectedTargetBatch.batch_timing}</span>
            <span className="text-orange-300">|</span>
            <span
              className={`inline-flex items-center gap-1.5 font-bold rounded-md px-2.5 py-0.5 border shadow-2xs ${
                targetBatchAvailableSeats > 0
                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                  : "bg-red-100 text-red-800 border-red-300"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${targetBatchAvailableSeats > 0 ? "bg-emerald-600 animate-pulse" : "bg-red-600"}`}></span>
              <span>
                {targetBatchAvailableSeats > 0
                  ? `${targetBatchAvailableSeats} Seats Available (${50 - targetBatchAvailableSeats}/50 enrolled)`
                  : "Batch Full (0 Seats Available)"}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-orange-800">
              {selectedIds.size} of {Math.min(targetBatchAvailableSeats ?? 50, selectableStudents.length)} selected
            </span>
            {targetBatchAvailableSeats > 0 && selectableStudents.length > 0 && (
              <button
                type="button"
                onClick={handleAutoSelectAvailable}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition"
                title={`Auto-select up to ${Math.min(targetBatchAvailableSeats, selectableStudents.length)} available students`}
              >
                <FaUserCheck className="text-xs" />
                <span>Auto-Select {Math.min(targetBatchAvailableSeats, selectableStudents.length)} Students</span>
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <FaSpinner className="animate-spin text-orange-500 text-2xl" />
        </div>
      ) : sortedStudents.length ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={
                      selectableStudents.length > 0 &&
                      selectedIds.size === Math.min(targetBatchAvailableSeats ?? selectableStudents.length, selectableStudents.length)
                    }
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-400"
                  />
                </th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">College / Origin</th>
                <th className="py-3.5 px-4">Enrolled Course &amp; Batch</th>
                <th className="py-3.5 px-4">Timing</th>
                <th className="py-3.5 px-4">Enrolled Date</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedStudents.map((st) => {
                const isChecked = selectedIds.has(st.enrollment_id);
                const isAlreadyInActiveCourse = Boolean(
                  activeCourseId && st.course_id === activeCourseId && st.batch_id
                );

                const isCapacityFullForThisRow = Boolean(
                  targetBatchAvailableSeats !== null &&
                  selectedIds.size >= targetBatchAvailableSeats &&
                  !isChecked
                );

                const displayName =
                  st.student_name ||
                  [st.first_name, st.last_name].filter(Boolean).join(" ") ||
                  st.email?.split("@")[0] ||
                  "Student";

                return (
                  <tr
                    key={st.enrollment_id}
                    className={`transition ${
                      isAlreadyInActiveCourse
                        ? "opacity-60 bg-slate-100/70 hover:bg-slate-100"
                        : isChecked
                        ? "bg-orange-50/40 hover:bg-orange-50/60"
                        : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isAlreadyInActiveCourse || isCapacityFullForThisRow}
                        onChange={() => toggleSelectOne(st.enrollment_id)}
                        title={
                          isAlreadyInActiveCourse
                            ? `Already allocated to ${st.batch_name}. A student can only have 1 batch per course.`
                            : isCapacityFullForThisRow
                            ? `Batch capacity limit reached (${targetBatchAvailableSeats} seats available).`
                            : undefined
                        }
                        className={`h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-400 ${
                          isAlreadyInActiveCourse || isCapacityFullForThisRow ? "opacity-30 cursor-not-allowed" : ""
                        }`}
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setTrackingStudent(st)}
                          className="font-bold text-slate-900 hover:text-orange-600 transition text-left"
                          title="Click to track courses and batches for this student"
                        >
                          {displayName}
                        </button>
                      </div>
                      <div className="text-xs text-slate-500">{st.email}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border shadow-2xs ${
                          st.enrollment_type === "COLLEGE_COHORT" ||
                          st.college_name?.toLowerCase().includes("college") ||
                          st.college_name?.toLowerCase().includes("institute") ||
                          st.college_name?.toLowerCase().includes("academy")
                            ? "bg-slate-100 border-slate-200 text-slate-800"
                            : "bg-purple-50 border-purple-200 text-purple-700"
                        }`}
                      >
                        <FaBuilding className="text-[11px] shrink-0 opacity-60 text-slate-500" />
                        <span className="truncate max-w-[200px]" title={st.college_name || "Direct Student"}>
                          {st.college_name || "Direct Student"}
                        </span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 text-xs">{st.course_title || "Course"}</div>
                      {st.batch_name ? (
                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5 shadow-2xs">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                          Batch: {st.batch_name}
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-0.5 shadow-2xs">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                            Unassigned Batch
                          </span>
                          {st.enrollment_status === "APPLIED" && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 rounded px-2 py-0.5 shadow-2xs" title="Joined via Partner Link">
                              <span className="h-1.5 w-1.5 rounded-full bg-purple-500"></span>
                              Applied (Partner)
                            </span>
                          )}
                        </div>
                      )}
                      {st.student_courses && st.student_courses.length > 1 && (
                        <div className="mt-1">
                          <button
                            type="button"
                            onClick={() => setTrackingStudent(st)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded px-2 py-0.5 transition shadow-2xs"
                            title="Click to track all courses and batch assignments for this student"
                          >
                            <FaGraduationCap className="text-[10px] text-indigo-600" />
                            <span>{st.student_courses.length} Courses Enrolled (Track)</span>
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
                      {st.batch_timing || "MORNING BATCH"}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {st.joined_at ? new Date(st.joined_at).toLocaleDateString() : "N/A"}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTrackingStudent(st)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2.5 py-1 text-xs font-bold transition shadow-2xs"
                          title="Open Student Schedule Tracker"
                        >
                          <FaClipboardList className="text-xs text-indigo-500" />
                          <span>Track</span>
                        </button>

                        {st.batch_id ? (
                          <button
                            type="button"
                            onClick={() => handleUnallocate(st.batch_id, st.enrollment_id, displayName)}
                            disabled={allocating}
                            title={`Remove ${displayName} from ${st.batch_name}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 px-2.5 py-1 text-xs font-bold transition shadow-2xs"
                          >
                            <FaUserTimes className="text-xs" />
                            <span>Unallocate</span>
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <select
                              id={`quick-alloc-${st.enrollment_id}`}
                              defaultValue=""
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-2xs focus:border-orange-500 focus:outline-hidden max-w-[150px]"
                            >
                              <option value="">Select Batch</option>
                              {courses.map((c) => {
                                const cBatches = batches.filter((b) => b.course_id === c.id && b.status === "ACTIVE");
                                if (cBatches.length === 0) return null;
                                return (
                                  <optgroup key={c.id} label={c.title}>
                                    {cBatches.map((mb) => (
                                      <option key={mb.id} value={mb.id}>
                                        {mb.batch_name} ({mb.batch_timing})
                                      </option>
                                    ))}
                                  </optgroup>
                                );
                              })}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const sel = document.getElementById(`quick-alloc-${st.enrollment_id}`);
                                if (sel?.value) handleQuickAllocate(st.enrollment_id, sel.value);
                                else toast.error("Please select a batch from the dropdown");
                              }}
                              disabled={allocating}
                              className="rounded-lg bg-orange-50 border border-orange-200 hover:bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-700 transition"
                            >
                              Assign
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-8 text-center text-sm text-emerald-800 font-semibold">
          No students match the current filters.
        </div>
      )}

      {trackingStudent && (
        <StudentBatchTrackerModal
          student={trackingStudent}
          batches={batches}
          courses={courses}
          onClose={() => setTrackingStudent(null)}
          onRefresh={loadUnallocated}
        />
      )}
    </Panel>
  );
};

const CourseTable = ({ courses, onOpenCourse, isSuperadmin, onEditPricing, onEditDuration }) =>
  courses.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-3 pr-4">COURSE</th>
            <th className="py-3 pr-4">CATEGORY</th>
            <th className="py-3 pr-4">DURATION</th>
            <th className="py-3 pr-4">FEE &amp; DISCOUNT</th>
            <th className="py-3 pr-4">STATUS</th>
            <th className="py-3 pr-4 text-right">ACTION</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => {
            const { basePrice: base, effectivePrice: effective, hasDiscount: hasDisc, discountPercentage: discountPct } = getCoursePricing(course);

            return (
              <tr
                key={course.id}
                onClick={() => onOpenCourse?.(course)}
                className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 last:border-b-0 transition"
              >
                <td className="py-4 pr-4">
                  <p className="font-semibold text-orange-600 hover:underline">{course.title}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <p className="text-xs text-slate-500">{course.slug || "No slug"}</p>
                    {course.google_classroom_link && (
                      <a
                        href={course.google_classroom_link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 transition"
                        title="Open Google Classroom"
                      >
                        <span>Classroom</span>
                        <FaExternalLinkAlt className="text-[8px]" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="py-4 pr-4 text-slate-600">{course.category}</td>
                <td className="py-4 pr-4 text-slate-600">{formatCourseDuration(course.duration_weeks)}</td>
                <td className="py-4 pr-4">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900">₹{formatCoursePrice(effective)} + 18% GST</span>
                      {hasDisc && (
                        <span className="text-[10px] text-slate-400 line-through">
                          ₹{formatCoursePrice(base)} + 18% GST
                        </span>
                      )}
                    </div>
                    {hasDisc ? (
                      <span className="inline-block mt-0.5 rounded px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                        {discountPct > 0 ? `${discountPct}% OFF` : `Save ₹${formatCoursePrice(base - effective)}`}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Regular catalog fee</span>
                    )}
                  </div>
                </td>
                <td className="py-4 pr-4">
                  <StatusBadge status={course.is_active !== false ? "ACTIVE" : "INACTIVE"} />
                </td>
                <td className="py-4 pr-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {isSuperadmin && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditDuration?.(course);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 shadow-2xs hover:bg-blue-100 transition cursor-pointer"
                          title="Edit Course Duration (Superadmin Only)"
                        >
                          <FaEdit className="text-[10px] text-blue-600" />
                          <span>Duration</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditPricing?.(course);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-bold text-purple-700 shadow-2xs hover:bg-purple-100 transition cursor-pointer"
                          title="Edit Course Pricing & Discount (Superadmin Only)"
                        >
                          <FaTag className="text-[10px] text-purple-600" />
                          <span>Pricing</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCourse?.(course);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 shadow-xs transition hover:bg-orange-100 hover:text-orange-800 cursor-pointer"
                      title="View Course Details"
                    >
                      <FaEye className="text-sm text-orange-500" />
                      <span>View</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState text="No courses found." />
  );

const EditCourseDurationModal = ({ course, onClose, onSuccess }) => {
  const [durationWeeks, setDurationWeeks] = useState(String(course.duration_weeks ?? ""));
  const [saving, setSaving] = useState(false);

  const handleSave = async (event) => {
    event.preventDefault();
    const duration = Number(durationWeeks);
    if (!Number.isInteger(duration) || duration <= 0) {
      toast.error("Duration must be a positive number of weeks");
      return;
    }

    try {
      setSaving(true);
      await updateCourseDuration(course.id, { duration_weeks: duration });
      toast.success(`Duration for "${course.title}" updated successfully`);
      onClose();
      onSuccess?.();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to update course duration");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-blue-700">
              Superadmin Only
            </span>
            <h3 className="mt-2 text-lg font-bold text-slate-900">Edit Course Duration</h3>
            <p className="mt-1 text-sm text-slate-500">{course.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <FaTimes />
          </button>
        </div>
        <form onSubmit={handleSave}>
          <label className="block text-sm font-semibold text-slate-700" htmlFor="course-duration-weeks">
            Duration (weeks)
          </label>
          <input
            id="course-duration-weeks"
            type="number"
            min="1"
            step="1"
            required
            value={durationWeeks}
            onChange={(event) => setDurationWeeks(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-200"
          />
          <p className="mt-2 text-xs text-slate-500">
            Public course pages and backend responses use this value.
          </p>
          <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} disabled={saving} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">
              {saving ? "Saving..." : "Save Duration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const EditCoursePricingModal = ({ course, onClose, onSuccess }) => {
  const defaultPricing = getCoursePricing(course);
  const [basePrice, setBasePrice] = useState(defaultPricing.basePrice);
  const [discountPercentage, setDiscountPercentage] = useState(defaultPricing.discountPercentage);
  const [discountPrice, setDiscountPrice] = useState(defaultPricing.effectivePrice);
  const [saving, setSaving] = useState(false);

  // When basePrice changes, recompute discountPrice based on current discountPercentage
  const handleBasePriceChange = (val) => {
    const p = Math.max(0, Number(val) || 0);
    setBasePrice(p);
    setDiscountPrice(Math.round(p * (1 - discountPercentage / 100) * 100) / 100);
  };

  // When discount % changes, recompute discountPrice
  const handleDiscountPercentageChange = (val) => {
    const pct = Math.min(100, Math.max(0, Number(val) || 0));
    setDiscountPercentage(pct);
    setDiscountPrice(Math.round(basePrice * (1 - pct / 100) * 100) / 100);
  };

  // When discount price changes, recompute discount %
  const handleDiscountPriceChange = (val) => {
    const dp = Math.max(0, Number(val) || 0);
    setDiscountPrice(dp);
    if (basePrice > 0) {
      const pct = Math.max(0, Math.min(100, Math.round(((basePrice - dp) / basePrice) * 100 * 10) / 10));
      setDiscountPercentage(pct);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (basePrice <= 0) {
      toast.error("Base price must be greater than 0");
      return;
    }
    try {
      setSaving(true);
      await updateCoursePricing(course.id, {
        price: basePrice,
        discount_percentage: discountPercentage,
        discount_price: discountPercentage > 0 ? discountPrice : null,
      });
      toast.success(`Pricing for "${course.title}" updated successfully!`);
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update pricing");
    } finally {
      setSaving(false);
    }
  };

  const savings = Math.max(0, basePrice - discountPrice);
  const previewGst = Math.round((discountPrice * 0.18 + Number.EPSILON) * 100) / 100;
  const previewTotal = Math.round((discountPrice + previewGst + Number.EPSILON) * 100) / 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-700 font-bold">
              <FaTag className="text-lg" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 border border-purple-200 rounded px-2 py-0.5">
                Superadmin Only
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">Manage Course Pricing &amp; Discount</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <FaTimes />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
          <p className="font-bold text-slate-800 text-sm">{course.title}</p>
          <p className="text-slate-500 mt-0.5">{course.category} &bull; {formatCourseDuration(course.duration_weeks)}</p>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Base Course Fee (₹, before GST) *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-slate-500 text-sm">₹</span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={basePrice}
                onChange={(e) => handleBasePriceChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-8 pr-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-hidden transition"
                required
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Enter the regular course fee before 18% GST. GST is calculated at checkout.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Discount (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={discountPercentage}
                  onChange={(e) => handleDiscountPercentageChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-hidden transition"
                />
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center font-bold text-slate-400 text-sm">%</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Discounted Course Fee (₹, before GST)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center font-bold text-slate-500 text-sm">₹</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discountPrice}
                  onChange={(e) => handleDiscountPriceChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-8 pr-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-hidden transition"
                />
              </div>
            </div>
          </div>

          {/* Quick Discount Presets */}
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              Quick Discount Presets:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[0, 10, 15, 20, 25, 30, 40, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleDiscountPercentageChange(pct)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold border transition cursor-pointer ${
                    discountPercentage === pct
                      ? "bg-purple-600 text-white border-purple-600 shadow-2xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {pct === 0 ? "No Discount" : `${pct}%`}
                </button>
              ))}
            </div>
          </div>

          {/* Live Student Checkout Preview Card */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
              Live Student Enrollment Preview
            </span>
            <div className="mt-2 flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-black text-slate-900">
                ₹{formatCoursePrice(discountPrice)} + 18% GST
              </span>
              {discountPercentage > 0 && (
                <>
                  <span className="text-sm text-slate-400 line-through">
                    ₹{formatCoursePrice(basePrice)} + GST
                  </span>
                  <span className="rounded bg-emerald-200 border border-emerald-300 px-1.5 py-0.5 text-[10px] font-black text-emerald-900">
                    {discountPercentage}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 font-semibold text-emerald-800">
              GST: ₹{formatCoursePrice(previewGst)} &middot; Total payable: ₹{formatCoursePrice(previewTotal)}
            </p>
            {discountPercentage > 0 ? (
              <p className="text-emerald-700 font-semibold mt-1">
                🎉 Students save ₹{formatCoursePrice(savings)} ({discountPercentage}% discount) upon individual admission checkout.
              </p>
            ) : (
              <p className="text-slate-500 mt-1">
                Standard full course fee without discounts applied.
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-700 px-5 py-2.5 text-xs font-bold text-white shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {saving ? <FaSpinner className="animate-spin" /> : <FaCheck />}
              <span>Save Pricing &amp; Discount</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const FormHeader = ({ icon, title, text }) => (
  <div className="mb-6 flex items-center gap-4">
    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
      {icon}
    </div>
    <div>
      <h3 className="text-2xl font-bold">{title}</h3>
      <p className="text-slate-500">{text}</p>
    </div>
  </div>
);

const FormField = ({ label, name, value, error, onChange, ...props }) => {
  const [visible, setVisible] = useState(false);
  const isPassword = props.type === "password";
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-500">{label}</span>
      <span className="relative block">
        <input
          name={name}
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          className={`h-11 w-full rounded-lg border bg-white px-4 pr-11 outline-none focus:border-blue-400 ${error ? "border-red-400" : "border-slate-200"}`}
          {...props}
          type={isPassword && visible ? "text" : props.type}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            title={visible ? "Hide password" : "Show password"}
          >
            {visible ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
          </button>
        )}
      </span>
      {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
    </label>
  );
};

const SelectField = ({ label, name, value, error, onChange, children, ...props }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-500">{label}</span>
    <select
      name={name}
      value={value}
      onChange={(event) => onChange(name, event.target.value)}
      className={`h-11 rounded-lg border bg-white px-4 outline-none focus:border-blue-400 ${error ? "border-red-400" : "border-slate-200"}`}
      {...props}
    >
      {children}
    </select>
    {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
  </label>
);

const TextAreaField = ({ label, name, value, error, onChange }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-500">{label}</span>
    <textarea
      name={name}
      value={value}
      onChange={(event) => onChange(name, event.target.value)}
      rows={4}
      className={`rounded-lg border bg-white px-4 py-3 outline-none focus:border-blue-400 ${error ? "border-red-400" : "border-slate-200"}`}
    />
    {error && <span className="text-sm font-semibold text-red-500">{error}</span>}
  </label>
);

const SubmitButton = ({ loading, text }) => (
  <button
    type="submit"
    disabled={loading}
    className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-blue-600 px-5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60 md:w-fit"
  >
    {loading ? <FaSpinner className="animate-spin" /> : <FaPaperPlane />}
    {loading ? "Submitting..." : text}
  </button>
);

const CollegeDrilldown = ({ colleges, openCollegeIds, openCourseIds, onToggleCollege, onToggleCourse, onOpenStudent }) => (
  <Panel>
    <div className="mb-6 flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
        <FaBuilding />
      </div>
      <div>
        <h3 className="text-2xl font-bold">College Names</h3>
        <p className="text-slate-500">Open a college to view active courses, then open a course to view enrolled students. Click on any student to see their full details.</p>
      </div>
    </div>

    <div className="space-y-3">
      {colleges.map((college) => (
        <div key={college.id} className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <button
            onClick={() => onToggleCollege(college.id)}
            className="flex w-full flex-col gap-3 p-5 text-left md:flex-row md:items-center md:justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h4 className="text-xl font-bold">{college.college_name}</h4>
                <StatusBadge status={college.status} />
              </div>
              <p className="mt-2 text-sm text-slate-500">
                {[college.city, college.state].filter(Boolean).join(", ") || "Location not added"} | {college.email || "No email"}
              </p>
            </div>
            <div className="flex items-center gap-5 text-sm font-bold text-slate-500">
              <span>{college.courses_count} courses</span>
              <span>{college.students_count} students</span>
              <FaChevronDown className={`transition ${openCollegeIds[college.id] ? "rotate-180" : ""}`} />
            </div>
          </button>

          {openCollegeIds[college.id] && (
            <div className="border-t border-slate-100 p-5">
              {college.courses?.length ? (
                <div className="space-y-3">
                  {college.courses.map((course) => {
                    const courseKey = `${college.id}-${course.id}`;
                    return (
                      <div key={courseKey} className="rounded-lg border border-slate-200 bg-slate-50">
                        <button
                          onClick={() => onToggleCourse(courseKey)}
                          className="flex w-full flex-col gap-3 p-4 text-left md:flex-row md:items-center md:justify-between"
                        >
                          <div>
                            <p className="text-xs font-bold text-blue-700">{course.category}</p>
                            <h5 className="mt-1 text-lg font-bold">{course.title}</h5>
                          </div>
                          <div className="flex items-center gap-4 text-sm font-bold text-slate-500">
                            <span>{course.students_count} students</span>
                            <FaChevronDown className={`transition ${openCourseIds[courseKey] ? "rotate-180" : ""}`} />
                          </div>
                        </button>
                        {openCourseIds[courseKey] && (
                          <div className="border-t border-slate-200 bg-white p-4">
                            <StudentMiniTable students={course.students || []} onOpenStudent={onOpenStudent} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState text="No active course enrollments found for this college." />
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  </Panel>
);

const StudentsPanel = ({ colleges, courseOptions, filters, studentsPage, loading, onFilterChange, onOpenStudent }) => (
  <Panel>
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h3 className="text-2xl font-bold">Students</h3>
        <p className="mt-1 text-slate-500">Paginated student enrollment table with filters, search, and sorting.</p>
      </div>
      <p className="text-sm font-bold text-slate-500">{studentsPage.count} records</p>
    </div>

    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <TextInput label="Search" value={filters.search} onChange={(value) => onFilterChange("search", value)} placeholder="Name or email" />
      <SelectInput label="Select College" value={filters.college_id} onChange={(value) => onFilterChange("college_id", value)}>
        <option value="">All colleges</option>
        {colleges.map((college) => (
          <option key={college.user_id} value={college.user_id}>{college.college_name}</option>
        ))}
      </SelectInput>
      <SelectInput label="Select Course" value={filters.course_id} onChange={(value) => onFilterChange("course_id", value)}>
        <option value="">All courses</option>
        {courseOptions.map((course) => (
          <option key={course.id} value={course.id}>{course.title}</option>
        ))}
      </SelectInput>
      <SelectInput label="Select Batch" value={filters.batch_timing} onChange={(value) => onFilterChange("batch_timing", value)}>
        <option value="">All batches</option>
        <option value="MORNING">Morning</option>
        <option value="AFTERNOON">Afternoon</option>
        <option value="EVENING">Evening</option>
        <option value="NIGHT">Night</option>
      </SelectInput>
      <SelectInput label="Status" value={filters.enrollment_status} onChange={(value) => onFilterChange("enrollment_status", value)}>
        <option value="">All statuses</option>
        <option value="ENROLLED">Enrolled</option>
        <option value="APPLIED">Applied</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="COMPLETED">Completed</option>
        <option value="CANCELLED">Cancelled</option>
      </SelectInput>
      <SelectInput label="Sort By" value={filters.sort_by} onChange={(value) => onFilterChange("sort_by", value)}>
        <option value="joined_at">Joined Date</option>
        <option value="student_name">Student Name</option>
        <option value="email">Email</option>
        <option value="course_title">Course</option>
        <option value="batch_timing">Batch</option>
        <option value="enrollment_status">Status</option>
      </SelectInput>
      <SelectInput label="Sort Direction" value={filters.sort_direction} onChange={(value) => onFilterChange("sort_direction", value)}>
        <option value="desc">Descending</option>
        <option value="asc">Ascending</option>
      </SelectInput>
      <SelectInput label="Page Size" value={filters.limit} onChange={(value) => onFilterChange("limit", Number(value))}>
        <option value={10}>10</option>
        <option value={20}>20</option>
        <option value={50}>50</option>
        <option value={100}>100</option>
      </SelectInput>
    </div>

    {loading ? (
      <div className="flex min-h-[240px] items-center justify-center gap-3 font-semibold text-blue-700">
        <FaSpinner className="animate-spin" />
        Loading students...
      </div>
    ) : (
      <>
        <StudentEnrollmentTable students={studentsPage.data} onOpenStudent={onOpenStudent} />
        <Pagination page={studentsPage.page} totalPages={studentsPage.totalPages} onPageChange={(page) => onFilterChange("page", page)} />
      </>
    )}
  </Panel>
);

const StudentAccountsPanel = ({ studentsPage, loading, onPageChange, onOpenStudent }) => {
  const [search, setSearch] = useState("");
  const students = studentsPage.data || [];
  const visibleStudents = students.filter((student) =>
    [fullName(student), student.email, student.student_profile?.college, student.student_profile?.course_interest]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <Panel>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-2xl font-bold">Registered Student Accounts</h3>
          <p className="mt-1 text-slate-500">Student accounts include learners who have not enrolled in a course yet.</p>
        </div>
        <div className="w-full sm:max-w-sm">
          <TextInput label="Search students" value={search} onChange={setSearch} placeholder="Name, email, college or course interest" />
        </div>
      </div>
      {loading ? (
        <div className="flex min-h-[220px] items-center justify-center gap-3 font-semibold text-blue-700">
          <FaSpinner className="animate-spin" /> Loading student accounts...
        </div>
      ) : visibleStudents.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-slate-500">
                <th className="py-3 pr-4">STUDENT</th>
                <th className="py-3 pr-4">EMAIL</th>
                <th className="py-3 pr-4">COURSE INTEREST</th>
                <th className="py-3 pr-4">ACCOUNT STATUS</th>
                <th className="py-3 pr-4 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((student) => (
                <tr key={student.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                  <td className="py-4 pr-4 font-semibold text-slate-900">{fullName(student) || "Unnamed Student"}</td>
                  <td className="py-4 pr-4 text-slate-600">{student.email}</td>
                  <td className="py-4 pr-4 text-slate-600">{student.student_profile?.course_interest || "Not selected"}</td>
                  <td className="py-4 pr-4"><StatusBadge status={student.is_active === false ? "INACTIVE" : "ACTIVE"} /></td>
                  <td className="py-4 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenStudent(student)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 hover:bg-orange-100"
                    >
                      <FaEye /> View / Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState text={search ? "No student accounts match your search." : "No registered student accounts found."} />
      )}
      {!loading && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>Showing {visibleStudents.length} of {studentsPage.count} accounts on page {studentsPage.page}.</span>
          <Pagination page={studentsPage.page} totalPages={studentsPage.totalPages} onPageChange={onPageChange} />
        </div>
      )}
    </Panel>
  );
};

const SidebarSection = ({ section, activeMenu, isOpen, onToggle, openSections, onMenuClick }) => (
  <div>
    <button
      onClick={() => onToggle(section.title)}
      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-500 hover:bg-slate-50"
    >
      <span className="flex items-center gap-2">{section.icon}{section.title}</span>
      <FaChevronDown className={`transition ${isOpen ? "rotate-180" : ""}`} />
    </button>
    {isOpen && (
      <div className="mt-1 space-y-1">
        {section.items.map((item) =>
          item.items ? (
            <div key={item.name}>
              <button
                onClick={() => onToggle(item.name)}
                className="flex h-11 w-full items-center justify-between rounded-lg px-4 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
              >
                <span className="flex items-center gap-3">
                  <span className="w-5 text-base">{item.icon}</span>
                  {item.name}
                </span>
                <FaChevronDown className={`transition ${openSections[item.name] ? "rotate-180" : ""}`} />
              </button>
              {openSections[item.name] && (
                <div className="ml-5 mt-1 space-y-1 border-l border-slate-200 pl-3">
                  {item.items.map((child) => (
                    <button
                      key={child.name}
                      onClick={() => onMenuClick(child.name)}
                      className={`flex h-10 w-full items-center gap-3 rounded-lg px-4 text-left text-sm font-semibold transition ${
                        activeMenu === child.name ? "bg-orange-50 text-orange-600 font-bold border-r-4 border-orange-500" : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="w-5 text-base">{child.icon}</span>
                      {child.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <button
              key={item.name}
              onClick={() => onMenuClick(item.name)}
              className={`flex h-11 w-full items-center gap-3 rounded-lg px-4 text-left text-sm font-semibold transition ${
                activeMenu === item.name ? "bg-orange-50 text-orange-600 font-bold border-r-4 border-orange-500" : "text-slate-800 hover:bg-slate-100"
              }`}
            >
              <span className="w-5 text-base">{item.icon}</span>
              {item.name}
            </button>
          )
        )}
      </div>
    )}
  </div>
);

const MiniMetric = ({ label, value, tone = "orange" }) => {
  const tones = {
    orange: "border-orange-200 bg-orange-50 text-orange-700",
    blue: "border-orange-200 bg-orange-50 text-orange-700",
    green: "border-emerald-100 bg-emerald-50 text-emerald-700",
    amber: "border-amber-100 bg-amber-50 text-amber-700",
    rose: "border-rose-100 bg-rose-50 text-rose-700",
  };
  return (
    <div className={`rounded-lg border p-6 ${tones[tone]}`}>
      <p className="text-sm font-bold">{label}</p>
      <p className="mt-3 text-4xl font-bold">{value ?? "—"}</p>
    </div>
  );
};

const MetricCard = ({ label, value, icon, tone = "orange" }) => {
  const tones = {
    orange: "bg-orange-50 text-orange-700 border-orange-200",
    blue: "bg-orange-50 text-orange-700 border-orange-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    rose: "bg-rose-50 text-rose-700 border-rose-100",
  };
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase text-slate-500">{label}</p>
          <p className="mt-4 text-4xl font-bold">{value ?? "—"}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-lg border text-lg ${tones[tone]}`}>{icon}</div>
      </div>
    </div>
  );
};

const CollegeList = ({ colleges, updatingId, onOpen, onStatus, emptyText }) =>
  colleges.length ? (
    <div className="grid gap-4">
      {colleges.map((college) => (
        <div key={college.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <button onClick={() => onOpen(college)} className="text-left flex-1 cursor-pointer">
              <div className="flex flex-wrap items-center gap-3">
                <h4 className="text-xl font-bold hover:text-orange-600 transition">{college.college_name}</h4>
                <StatusBadge status={college.status} />
              </div>
              <p className="mt-2 text-slate-500">{[college.city, college.state].filter(Boolean).join(", ") || "Location not added"}</p>
              <p className="mt-1 text-sm text-slate-500">{college.user?.email || "No email found"}</p>
            </button>
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpen(college)}
                className="flex h-10 items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 font-semibold text-orange-700 hover:bg-orange-100 hover:text-orange-800 transition shadow-xs"
                title="View College Profile"
              >
                <FaEye className="text-base text-orange-600" />
                <span>View Profile</span>
              </button>
              <ActionButtons college={college} updatingId={updatingId} onStatus={onStatus} />
            </div>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <EmptyState text={emptyText} />
  );

const ActionButtons = ({ college, updatingId, onStatus }) => (
  <div className="flex flex-wrap gap-3">
    {college.status !== "APPROVED" && (
      <button
        onClick={() => onStatus(college.id, "APPROVED")}
        disabled={updatingId === college.id}
        className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        <FaCheck />
        Approve
      </button>
    )}
    {college.status !== "REJECTED" && (
      <button
        onClick={() => onStatus(college.id, "REJECTED")}
        disabled={updatingId === college.id}
        className="flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 font-semibold text-white hover:bg-black disabled:opacity-60"
      >
        <FaTimes />
        Reject
      </button>
    )}
  </div>
);

const CollegeDetails = ({ college, updatingId, onBack, onStatus }) => (
  <Panel>
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <button onClick={onBack} className="mb-4 text-sm font-bold text-blue-700">Back to colleges</button>
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-3xl font-bold">{college.college_name}</h3>
          <StatusBadge status={college.status} />
        </div>
        <p className="mt-2 text-slate-500">College partner request details.</p>
      </div>
      <ActionButtons college={college} updatingId={updatingId} onStatus={onStatus} />
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <InfoBox label="Email" value={college.user?.email || "Not available"} />
      <InfoBox label="Phone" value={college.phone || "Not available"} />
      <InfoBox label="Status" value={college.status} />
      <InfoBox label="City" value={college.city || "Not available"} />
      <InfoBox label="State" value={college.state || "Not available"} />
      <InfoBox label="Address" value={college.address || "Not available"} />
    </div>
  </Panel>
);

const UserTable = ({ users, emptyText = "No admin users found.", onOpenUser }) =>
  users.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-slate-200 text-sm text-slate-500">
            <th className="py-3 pr-4">NAME</th>
            <th className="py-3 pr-4">EMAIL</th>
            <th className="py-3 pr-4">ROLE</th>
            <th className="py-3 pr-4">ACCOUNT STATUS</th>
            <th className="py-3 pr-4 text-right">ACTION</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr
              key={user.id}
              onClick={() => onOpenUser?.(user)}
              className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 last:border-b-0 transition"
            >
              <td className="py-4 pr-4 font-semibold text-orange-600 hover:underline">
                <span className="inline-flex items-center gap-3">
                  {user.role === "MENTOR" && (user.mentor_profile?.profile_image ? <img src={user.mentor_profile.profile_image} alt="" className="h-10 w-10 rounded-full border border-orange-200 object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 bg-slate-900 text-xs font-black text-orange-400">{(fullName(user) || "M").split(/\s+/).map((part) => part[0]).join("").slice(0, 2)}</span>)}
                  <span><span className="block">{fullName(user) || "Unnamed User"}</span>{user.mentor_profile?.designation && <span className="block text-xs font-medium text-slate-500">{user.mentor_profile.designation}</span>}</span>
                </span>
              </td>
              <td className="py-4 pr-4 text-slate-600">{user.role === "MENTOR" && user.email?.startsWith("mentor-roster-") ? "Email not added" : user.email}</td>
              <td className="py-4 pr-4"><StatusBadge status={user.role} /></td>
              <td className="py-4 pr-4"><StatusBadge status={user.is_active === false ? "INACTIVE" : "ACTIVE"} /></td>
              <td className="py-4 pr-4 text-right">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenUser?.(user);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 shadow-xs transition hover:bg-orange-100 hover:text-orange-800"
                  title="View Profile"
                >
                  <FaEye className="text-sm text-orange-500" />
                  <span>View</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState text={emptyText} />
  );

const StudentMiniTable = ({ students, onOpenStudent }) =>
  students.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-3 pr-4">STUDENT</th>
            <th className="py-3 pr-4">EMAIL</th>
            <th className="py-3 pr-4">BATCH</th>
            <th className="py-3 pr-4">STATUS</th>
            <th className="py-3 pr-4 text-right">ACTION</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr
              key={`${student.id}-${student.batch_timing}-${student.joined_at}`}
              onClick={() => onOpenStudent?.(student)}
              className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 last:border-b-0 transition"
            >
              <td className="py-3 pr-4 font-semibold text-orange-600 hover:underline">{fullName(student) || "Unnamed Student"}</td>
              <td className="py-3 pr-4 text-slate-600">{student.email}</td>
              <td className="py-3 pr-4 text-slate-600">{student.batch_timing}</td>
              <td className="py-3 pr-4"><StatusBadge status={student.enrollment_status} /></td>
              <td className="py-3 pr-4 text-right">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenStudent?.(student);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700 shadow-xs transition hover:bg-orange-100 hover:text-orange-800"
                  title="View Student Profile"
                >
                  <FaEye className="text-xs text-orange-500" />
                  <span>View</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState text="No students enrolled in this course." />
  );

const StudentEnrollmentTable = ({ students, onOpenStudent }) =>
  students.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-3 pr-4">STUDENT</th>
            <th className="py-3 pr-4">EMAIL</th>
            <th className="py-3 pr-4">COLLEGE</th>
            <th className="py-3 pr-4">COURSE</th>
            <th className="py-3 pr-4">BATCH</th>
            <th className="py-3 pr-4">STATUS</th>
            <th className="py-3 pr-4">JOINED</th>
            <th className="py-3 pr-4 text-right">ACTION</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr
              key={student.enrollment_id}
              onClick={() => onOpenStudent?.(student)}
              className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 last:border-b-0 transition"
            >
              <td className="py-4 pr-4 font-semibold text-orange-600 hover:underline">{student.student_name || "Unnamed Student"}</td>
              <td className="py-4 pr-4 text-slate-600">{student.email}</td>
              <td className="py-4 pr-4 text-slate-600">{student.college_name}</td>
              <td className="py-4 pr-4 text-slate-600">{student.course_title}</td>
              <td className="py-4 pr-4 text-slate-600">{student.batch_timing}</td>
              <td className="py-4 pr-4"><StatusBadge status={student.enrollment_status} /></td>
              <td className="py-4 pr-4 text-slate-600">{student.joined_at ? new Date(student.joined_at).toLocaleDateString() : "N/A"}</td>
              <td className="py-4 pr-4 text-right">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenStudent?.(student);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 shadow-xs transition hover:bg-orange-100 hover:text-orange-800"
                  title="View Student Profile"
                >
                  <FaEye className="text-sm text-orange-500" />
                  <span>View</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState text="No students match the selected filters." />
  );

const Pagination = ({ page, totalPages, onPageChange }) => (
  <div className="mt-6 flex items-center justify-end gap-3">
    <button
      onClick={() => onPageChange(Math.max(1, page - 1))}
      disabled={page <= 1}
      className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-700 disabled:opacity-50"
    >
      Prev
    </button>
    <span className="text-sm font-bold text-slate-500">Page {page} of {Math.max(1, totalPages)}</span>
    <button
      onClick={() => onPageChange(Math.min(totalPages, page + 1))}
      disabled={page >= totalPages}
      className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-700 disabled:opacity-50"
    >
      Next
    </button>
  </div>
);

const TextInput = ({ label, value, onChange, placeholder }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-500">{label}</span>
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="h-11 rounded-lg border border-slate-200 bg-white px-4 outline-none focus:border-blue-400"
    />
  </label>
);

const SelectInput = ({ label, value, onChange, children }) => (
  <label className="grid gap-2">
    <span className="text-sm font-bold text-slate-500">{label}</span>
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-11 rounded-lg border border-slate-200 bg-white px-4 outline-none focus:border-blue-400"
    >
      {children}
    </select>
  </label>
);

const SearchBox = ({ value, onChange, placeholder = "Search" }) => (
  <div className="relative w-full lg:w-80">
    <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-11 pr-4 outline-none focus:border-blue-400"
    />
  </div>
);

const StatusBadge = ({ status }) => (
  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusColors[status] || "bg-slate-50 text-slate-700 border-slate-200"}`}>
    {status}
  </span>
);

const InfoBox = ({ label, value }) => (
  <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
    <p className="text-sm font-bold uppercase text-slate-500">{label}</p>
    <p className="mt-2 break-words text-lg font-semibold text-slate-900">{value}</p>
  </div>
);

const EmptyState = ({ text }) => (
  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center font-semibold text-slate-500">{text}</div>
);

const Panel = ({ children }) => (
  <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7">{children}</section>
);

export default AdminDashboard;
