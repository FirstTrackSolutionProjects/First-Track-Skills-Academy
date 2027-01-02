import {
  FaSpinner, FaEnvelope, FaPhoneAlt, FaBuilding, FaSignOutAlt, FaChalkboardTeacher,
  FaBookOpen, FaLayerGroup, FaUniversity, FaUserGraduate, FaUserCog, FaChevronRight,
} from "react-icons/fa";
import MarkAttendancePanel from "../../attendance/MarkAttendancePanel";
import AttendanceSessionsPanel from "../../attendance/AttendanceSessionsPanel";
import ScheduleLiveSessionPanel from "../../attendance/ScheduleLiveSessionPanel";
import PaymentTransactionsPanel from "../../payments/PaymentTransactionsPanel";
import ReferralWithdrawalsAdminPanel from "../../referrals/ReferralWithdrawalsAdminPanel";
import { CollegeList, CollegeDetails, SearchBox, Panel } from "../shared/AdminDashboardWidgets";
import { CollegeDrilldown, StudentAccountsPanel, StudentsPanel } from "../students/StudentManagementPanels";
import { HeroPanel, MetricSection } from "./AdminOverviewPanels";
import { AdminDataPanel } from "../admins/AdminManagementPanel";
import { MentorDataPanel, MentorAvailabilityPanel } from "../mentors/MentorManagementPanels";
import { StudentLeaveRequestsPanel } from "../attendance/StudentLeaveRequestsPanel";
import { CourseDataPanel, BatchDataPanel } from "../courses/CourseDashboardPanels";
import { AdminFormPanel, MentorFormPanel, CourseFormPanel, BatchFormPanel } from "../forms/AdminEntityForms";
import { OperationsPanel } from "../operations/OperationsPanel";
import { StudentAllocationPanel } from "../batches/StudentAllocationPanel";
import { getAdminRows, getMentorRows, getStudentRows, getCourseRows, getBatchRows, adminMenuRouteSlugs, fullName } from "../admins/adminDashboardConfig";
import { ensureAcademyMentorRoster } from "../../../service/mentorService";
import { softDeleteCourse, updateCourseStatus } from "../../../service/courseService";
import { logoutUser } from "../../../service/authService";
import { softDeleteUser, updateUserStatus } from "../../../service/userService";
import { toast } from "react-toastify";
import AdminCertificatesPanel from "../certificates/AdminCertificatesPanel";

export default function AdminDashboardContent({ data, ui, actions, forms }) {
  const { auth, isSuperadmin, metrics, courses, batches, users, mentors, colleges, superColleges, studentsPage, studentAccountsPage, studentFilters, studentsLoading, studentAccountsLoading, courseOptions, visibleColleges, attendancePreselection, batchDataNavigation, updatingId, search } = data;
  const { loading, activeMenu, openCollegeIds, openCourseIds, selectedCollege } = ui;
  const { openBatchDetailsFromDashboard, openCourseBatches, openDetail, loadBaseData, loadStudentAccounts, updateStudentFilter, handleStatus, handleMenuClick, setMentors, setSelectedCourseForPricing, setSelectedCourseForDuration, setSelectedBatchForMentors, setSelectedBatchForRoster, setOpenCollegeIds, setOpenCourseIds, setSelectedCollege, setAttendancePreselection, setSearch, setFieldErrors, setAdminImageFile, setMentorImageFile, changeAdminForm, submitAdmin, changeMentorForm, submitMentor, changeCourseForm, submitCourse, changeBatchForm, submitBatch, navigate } = actions;
  const { adminForm, mentorForm, courseForm, batchForm, fieldErrors, formLoading, adminImageFile, mentorImageFile } = forms;

  return (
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
                  onEditAdmin={(admin) =>
                    openDetail("Admin Details", getAdminRows(admin), {
                      type: "USER",
                      role: admin.role,
                      id: admin.id,
                      entity: admin,
                      is_active: admin.is_active !== false,
                      startEditing: true,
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
                      id: mentor.user?.id || mentor.id || mentor.user_id,
                      entity: mentor,
                      is_active: (mentor.is_active !== undefined ? mentor.is_active : mentor.user?.is_active) !== false,
                    })
                  }
                  onEditMentor={(mentor) =>
                    openDetail("Mentor Details", getMentorRows(mentor), {
                      type: "USER",
                      role: "MENTOR",
                      id: mentor.user?.id || mentor.id || mentor.user_id,
                      entity: mentor,
                      is_active: (mentor.is_active !== undefined ? mentor.is_active : mentor.user?.is_active) !== false,
                      startEditing: true,
                    })
                  }
                  onToggleMentorStatus={async (mentor) => {
                    const mentorId = mentor.user?.id || mentor.id || mentor.user_id;
                    if (!mentorId) return toast.error("Mentor account ID not found");
                    const isActive = mentor.is_active !== false;
                    try {
                      await updateUserStatus(mentorId, { is_active: !isActive });
                      toast.success(isActive ? "Mentor account disabled." : "Mentor account enabled.");
                      await loadBaseData(false);
                    } catch (error) {
                      toast.error(error.response?.data?.message || error.message || "Could not update mentor status");
                    }
                  }}
                  onRemoveMentor={async (mentor) => {
                    const mentorId = mentor.user?.id || mentor.id || mentor.user_id;
                    if (!mentorId) return toast.error("Mentor account ID not found");
                    const name = fullName(mentor) || mentor.email || "this mentor";
                    if (!window.confirm(`Remove ${name}'s account?`)) return;
                    try {
                      await softDeleteUser(mentorId);
                      toast.success("Mentor account removed.");
                      await loadBaseData(false);
                    } catch (error) {
                      toast.error(error.response?.data?.message || error.message || "Could not remove mentor");
                    }
                  }}
                />
              )}
              {activeMenu === "Mentor Availability" && <MentorAvailabilityPanel mentors={mentors} />}
              {activeMenu === "Operations" && <OperationsPanel isSuperadmin={isSuperadmin} />}
              {activeMenu === "Student Leave Requests" && <StudentLeaveRequestsPanel />}
              {activeMenu === "Course Data" && (
                <CourseDataPanel
                  courses={courses}
                  isSuperadmin={isSuperadmin}
                  onEditPricing={(course) => setSelectedCourseForPricing(course)}
                  onEditDuration={(course) => setSelectedCourseForDuration(course)}
                  onToggleCourse={async (course) => {
                    const isActive = course.is_active !== false;
                    try {
                      await updateCourseStatus(course.id, { is_active: !isActive });
                      toast.success(isActive ? "Course disabled." : "Course enabled.");
                      await loadBaseData(false);
                    } catch (error) {
                      toast.error(error.response?.data?.message || error.message || "Could not update course status");
                    }
                  }}
                  onRemoveCourse={async (course) => {
                    if (!window.confirm(`Remove ${course.title}? Existing enrollment and payment history will be retained.`)) return;
                    try {
                      await softDeleteCourse(course.id);
                      toast.success("Course removed.");
                      await loadBaseData(false);
                    } catch (error) {
                      toast.error(error.response?.data?.message || error.message || "Could not remove course");
                    }
                  }}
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
                  key={batches.length}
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
                    openDetail("Student Details", getStudentRows(student, isSuperadmin), {
                      type: "USER",
                      role: "STUDENT",
                      id: student.student_id || student.id,
                      entity: { ...student, role: "STUDENT" },
                      is_active: student.is_active !== false,
                    })
                  }
                />
              )}

              {activeMenu === "Student Enrollments" && (
                <StudentsPanel
                  colleges={superColleges}
                  courseOptions={courseOptions}
                  filters={studentFilters}
                  studentsPage={studentsPage}
                  loading={studentsLoading}
                  onFilterChange={updateStudentFilter}
                  onOpenStudent={(student) =>
                    openDetail("Student Details", getStudentRows(student, isSuperadmin), {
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
                  canManageOwnerFields={isSuperadmin}
                  onPageChange={loadStudentAccounts}
                  onEditStudent={(student) =>
                    openDetail("Student Details", getStudentRows(student, isSuperadmin), {
                      type: "USER",
                      role: "STUDENT",
                      id: student.id,
                      entity: student,
                      is_active: student.is_active !== false,
                      startEditing: true,
                    })
                  }
                  onOpenStudent={(student) =>
                    openDetail("Student Details", getStudentRows(student, isSuperadmin), {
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
                    openDetail("Student Details", getStudentRows(student, isSuperadmin), {
                      type: "USER",
                      role: "STUDENT",
                      id: student.student_id || student.id,
                      entity: { ...student, role: "STUDENT" },
                      is_active: student.is_active !== false,
                    })
                  }
                />
              )}

              {activeMenu === "Certificates" && isSuperadmin && <AdminCertificatesPanel />}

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
                <div className="mx-auto max-w-5xl space-y-6">
                  <header className="rounded-2xl bg-slate-900 p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-5">
                      <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-3xl font-bold text-white">
                        {(auth?.user?.first_name?.[0] || auth?.user?.name?.[0] || (isSuperadmin ? "F" : "A")).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-2xl font-bold text-white">
                          {fullName(auth?.user) || auth?.user?.name || (isSuperadmin ? "First Track Solution Technologies" : "Administrator")}
                        </h3>
                        <p className="mt-1 text-sm text-slate-400">
                          {isSuperadmin ? "Superadmin with access to all operations" : "Admin with access to administrator operations"}
                        </p>
                      </div>
                      <button type="button" onClick={logoutUser} className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-600">
                        <FaSignOutAlt /> Log out
                      </button>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-5 text-sm text-slate-200">
                      {[
                        [FaEnvelope, auth?.user?.email],
                        [FaPhoneAlt, auth?.user?.phone_number || (isSuperadmin ? "8240742313" : "")],
                        [FaBuilding, auth?.user?.department || "Operations & Administration"],
                      ].map(([Icon, value], index) => (
                        <span key={index} className="flex min-w-0 items-center gap-2.5">
                          <Icon className="shrink-0 text-orange-400" />
                          <span className="break-all">{value || "Not added"}</span>
                        </span>
                      ))}
                    </div>
                  </header>

                  <section>
                    <h4 className="mb-3 text-base font-bold text-slate-900">Manage academy</h4>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {[
                        ["Mentor Data", "Mentors", `${mentors.length} total`, FaChalkboardTeacher],
                        ["Course Data", "Courses", `${courses.length} total`, FaBookOpen],
                        ["Batch Data", "Batches", `${batches.length} total`, FaLayerGroup],
                        ["All Colleges", "Colleges", `${colleges.length} total`, FaUniversity],
                        ["Student Accounts", "Student accounts", "Logins and profiles", FaUserCog],
                        ["Student Enrollments", "Student enrollments", "Course registrations", FaUserGraduate],
                      ].map(([menu, label, detail, Icon]) => (
                        <button key={menu} type="button" onClick={() => handleMenuClick(menu)} className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-orange-400">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-lg text-slate-700 group-hover:bg-orange-500 group-hover:text-white">
                            <Icon />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold text-slate-900">{label}</span>
                            <span className="block text-sm text-slate-500">{detail}</span>
                          </span>
                          <FaChevronRight className="text-xs text-slate-300 group-hover:text-orange-500" />
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </div>
          )}
        </main>
  );
}
