import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import useStore from "../../store/useStore";
import { logoutUser } from "../../service/authService";
import { getAdminDashboardStats } from "../../service/adminService";
import { getColleges, getSuperadminColleges, getSuperadminStudents, updateCollegeStatus } from "../../service/collegeService";
import { getCourses } from "../../service/courseService";
import { getBatches as fetchBatchesApi } from "../../service/batchService";
import { getMentors } from "../../service/mentorService";
import { getUsers } from "../../service/userService";
import { collegeProfileIdParamSchema, updateCollegeProfileStatusSchema } from "../../validator/collegeProfileSchema";
import { mapZodIssuesToFieldErrors } from "../../validator/validation";
import AdminDashboardContent from "../../components/admin/overview/AdminDashboardContent";
import { AdminDashboardHeader, AdminDashboardSidebar } from "../../components/admin/layout/AdminDashboardNavigation";
import { EditCourseDurationModal, EditCoursePricingModal } from "../../components/admin/courses/CourseManagementComponents";
import { ManageMentorsModal } from "../../components/admin/batches/BatchMentorAssignmentModal";
import { BatchRosterModal } from "../../components/admin/batches/BatchStudentRosterModal";
import { DetailModal } from "../../components/admin/accounts/AdminAccountModals";
import { initialStudentFilters, adminMenuRouteSlugs, getAdminMenuFromPath, getBatchRows } from "../../components/admin/admins/adminDashboardConfig";
import useAdminEntityForms from "../../components/admin/admins/useAdminEntityForms";

const AdminDashboard = () => {
  const { auth } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const role = auth?.user?.role;
  const isAdmin = role === "ADMIN" || role === "SUPERADMIN";
  const isSuperadmin = role === "SUPERADMIN";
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
  const [updatingId, setUpdatingId] = useState(null);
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
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [selectedBatchForMentors, setSelectedBatchForMentors] = useState(null);
  const [selectedBatchForRoster, setSelectedBatchForRoster] = useState(null);
  const [batchDataNavigation, setBatchDataNavigation] = useState({ courseId: "", searchTerm: "" });
  const [selectedCourseForPricing, setSelectedCourseForPricing] = useState(null);
  const [selectedCourseForDuration, setSelectedCourseForDuration] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeMenu = selectedCollege ? "College Details" : getAdminMenuFromPath(location.pathname, role);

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
    if (activeMenu === "Student Enrollments") {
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
    navigate(`/admin-dashboard/${adminMenuRouteSlugs["Batch Data"]}`);
    setSelectedDetail(null);
  };

  const updateStudentFilter = (name, value) => {
    setStudentFilters((prev) => ({ ...prev, [name]: value, page: name === "page" ? value : 1 }));
  };

  const adminEntityForms = useAdminEntityForms(loadBaseData);
  const { forms: dashboardForms, actions: formActions } = adminEntityForms;
  const { setFieldErrors } = formActions;

  const dashboardData = {
    auth, isSuperadmin, metrics, courses, batches, users, mentors, colleges, superColleges,
    studentsPage, studentAccountsPage, studentFilters, studentsLoading, studentAccountsLoading,
    courseOptions, visibleColleges, attendancePreselection, batchDataNavigation, updatingId, search,
  };
  const dashboardUi = { loading, activeMenu, openCollegeIds, openCourseIds, selectedCollege };
  const dashboardActions = {
    openBatchDetailsFromDashboard, openCourseBatches, openDetail, loadBaseData, loadStudentAccounts,
    updateStudentFilter, handleStatus, handleMenuClick, setMentors, setSelectedCourseForPricing,
    setSelectedCourseForDuration, setSelectedBatchForMentors, setSelectedBatchForRoster,
    setOpenCollegeIds, setOpenCourseIds, setSelectedCollege, setAttendancePreselection, setSearch,
    ...formActions, navigate,
  };


  if (!auth) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <AdminDashboardSidebar role={role} isSuperadmin={isSuperadmin} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} activeMenu={activeMenu} openSections={openSections} setOpenSections={setOpenSections} onMenuClick={handleMenuClick} onLogout={logoutUser} />

      <section className="min-h-screen lg:ml-[230px]">
        <AdminDashboardHeader activeMenu={activeMenu} isSuperadmin={isSuperadmin} role={role} onOpenMenu={() => setMobileMenuOpen(true)} onLogout={logoutUser} />

        <AdminDashboardContent data={dashboardData} ui={dashboardUi} actions={dashboardActions} forms={dashboardForms} />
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
            if (activeMenu === "Student Enrollments") await loadStudents();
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
