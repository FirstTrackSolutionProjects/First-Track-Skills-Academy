import { useEffect, useMemo, useState } from "react";
import { FaBan, FaBuilding, FaCalendarAlt, FaCertificate, FaCheckCircle, FaChevronDown, FaDownload, FaEdit, FaEnvelope, FaEye, FaSpinner, FaTag, FaTimes, FaTrashAlt, FaUsers } from "react-icons/fa";
import { EmptyState, Panel, Pagination, SelectInput, StatusBadge, StudentEnrollmentTable, StudentMiniTable, TextInput } from "../shared/AdminDashboardWidgets";
import { toast } from "react-toastify";
import { softDeleteUser, updateStudentProfileByAdmin, updateUserStatus } from "../../../service/userService";
import StudentEmiPlanModal from "./StudentEmiPlanModal";
import CertificateArtwork from "../../certificates/CertificateArtwork";
import { emailCourseCertificate, getCourseCertificates, getManualCertificateOptions, publishManualCertificate } from "../../../service/certificateService";
import { createCertificatePdfBase64, downloadCertificatePdf } from "../../../utils/certificatePdf";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");

const StudentAccountAvatar = ({ student, name }) => {
  const image = student?.student_profile?.profile_image || student?.profile_image;
  return (
    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-100 text-sm font-black text-orange-800 ring-1 ring-orange-200">
      {name?.trim()?.[0]?.toUpperCase() || "S"}
      {image && <img src={image} alt={`${name} profile`} onError={(event) => event.currentTarget.remove()} className="absolute inset-0 h-full w-full object-cover" />}
    </span>
  );
};

const Hero = ({ icon: Icon, title, text, count, countLabel }) => (
  <div className="mb-6 flex flex-col gap-4 rounded-3xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
    <div className="flex items-center gap-4">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-2xl text-slate-900"><Icon /></span>
      <div>
        <h3 className="text-2xl font-black">{title}</h3>
        <p className="mt-1 max-w-xl text-sm text-slate-300">{text}</p>
      </div>
    </div>
    <div className="rounded-2xl bg-white/10 px-6 py-3 text-center">
      <p className="text-3xl font-black text-orange-400">{count ?? 0}</p>
      <p className="text-xs font-bold text-slate-300">{countLabel}</p>
    </div>
  </div>
);

const Loading = ({ text }) => (
  <div className="flex min-h-[240px] items-center justify-center gap-3 font-semibold text-slate-700">
    <FaSpinner className="animate-spin text-orange-500" /> {text}
  </div>
);

export const CollegeDrilldown = ({ colleges, openCollegeIds, openCourseIds, onToggleCollege, onToggleCourse, onOpenStudent }) => (
  <Panel>
    <Hero icon={FaBuilding} title="College Names" text="Open a college, then a course, to see its students. Click a student for full details." count={colleges.length} countLabel="Colleges" />
    <div className="space-y-4">
      {colleges.map((college) => (
        <div key={college.id} className="overflow-hidden rounded-2xl border-l-8 border-orange-500 bg-white shadow-md">
          <button type="button" aria-expanded={Boolean(openCollegeIds[college.id])} onClick={() => onToggleCollege(college.id)} className="flex w-full flex-col gap-3 p-5 text-left hover:bg-orange-50 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h4 className="text-xl font-black text-slate-900">{college.college_name}</h4>
                <StatusBadge status={college.status} />
              </div>
              <p className="mt-2 text-sm text-slate-500">
                {[college.city, college.state].filter(Boolean).join(", ") || "Location not added"} | {college.email || "No email"}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-700">{college.courses_count} courses</span>
              <span className="rounded-full bg-orange-100 px-3 py-1.5 text-orange-800">{college.students_count} students</span>
              <FaChevronDown className={openCollegeIds[college.id] ? "rotate-180" : ""} />
            </div>
          </button>

          {openCollegeIds[college.id] && (
            <div className="space-y-3 border-t border-slate-100 bg-slate-50 p-4 sm:p-5">
              {college.courses?.length ? (
                college.courses.map((course) => {
                  const courseKey = `${college.id}-${course.id}`;
                  return (
                    <div key={courseKey} className="overflow-hidden rounded-xl bg-white shadow-sm">
                      <button type="button" aria-expanded={Boolean(openCourseIds[courseKey])} onClick={() => onToggleCourse(courseKey)} className="flex w-full flex-col gap-3 p-4 text-left md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="text-xs font-bold text-orange-600">{course.category}</p>
                          <h5 className="mt-1 text-lg font-black text-slate-900">{course.title}</h5>
                        </div>
                        <div className="flex items-center gap-3 text-sm font-bold text-slate-600">
                          <span>{course.students_count} students</span>
                          <FaChevronDown className={openCourseIds[courseKey] ? "rotate-180" : ""} />
                        </div>
                      </button>
                      {openCourseIds[courseKey] && (
                        <div className="border-t border-slate-100 p-4">
                          <StudentMiniTable students={course.students || []} onOpenStudent={onOpenStudent} />
                        </div>
                      )}
                    </div>
                  );
                })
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

const sortOptions = [["joined_at", "Joined Date"], ["student_name", "Student Name"], ["email", "Email"], ["course_title", "Course"], ["batch_timing", "Batch"], ["enrollment_status", "Status"]];
const options = (list) => list.map(([value, label]) => <option key={value} value={value}>{label}</option>);

export const StudentsPanel = ({ colleges, courseOptions, filters, studentsPage, loading, onFilterChange, onOpenStudent }) => {
  const bind = (key) => ({ value: filters[key], onChange: (value) => onFilterChange(key, value) });

  return (
    <Panel>
      <Hero icon={FaUsers} title="Student Enrollments" text="Students who applied to or enrolled in a course. Registered logins are listed under Student Accounts." count={studentsPage.count} countLabel="Enrollments" />
      <div className="mb-6 grid gap-4 rounded-2xl bg-orange-50 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <TextInput label="Search" placeholder="Name or email" {...bind("search")} />
        <SelectInput label="College" {...bind("college_id")}>
          <option value="">All colleges</option>
          {colleges.map((college) => <option key={college.user_id} value={college.user_id}>{college.college_name}</option>)}
        </SelectInput>
        <SelectInput label="Course" {...bind("course_id")}>
          <option value="">All courses</option>
          {courseOptions.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </SelectInput>
        <SelectInput label="Batch" {...bind("batch_timing")}>
          <option value="">All batches</option>
          {options([["MORNING", "Morning"], ["AFTERNOON", "Afternoon"], ["EVENING", "Evening"], ["NIGHT", "Night"]])}
        </SelectInput>
        <SelectInput label="Status" {...bind("enrollment_status")}>
          <option value="">All statuses</option>
          {options([["ENROLLED", "Enrolled"], ["APPLIED", "Applied"], ["IN_PROGRESS", "In Progress"], ["COMPLETED", "Completed"], ["CANCELLED", "Cancelled"]])}
        </SelectInput>
        <SelectInput label="Sort By" {...bind("sort_by")}>{options(sortOptions)}</SelectInput>
        <SelectInput label="Sort Direction" {...bind("sort_direction")}>{options([["desc", "Descending"], ["asc", "Ascending"]])}</SelectInput>
        <SelectInput label="Page Size" value={filters.limit} onChange={(value) => onFilterChange("limit", Number(value))}>
          {options([[10, 10], [20, 20], [50, 50], [100, 100]])}
        </SelectInput>
      </div>

      {loading ? (
        <Loading text="Loading students..." />
      ) : (
        <>
          <StudentEnrollmentTable students={studentsPage.data} onOpenStudent={onOpenStudent} />
          <Pagination page={studentsPage.page} totalPages={studentsPage.totalPages} onPageChange={(page) => onFilterChange("page", page)} />
        </>
      )}
    </Panel>
  );
};

export const StudentAccountsPanel = ({ studentsPage, loading, canManageOwnerFields = false, onPageChange, onOpenStudent, onEditStudent }) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [collegeFilter, setCollegeFilter] = useState("ALL");
  const [discountFilter, setDiscountFilter] = useState("ALL");
  const [busyId, setBusyId] = useState(null);
  const [ownerEditor, setOwnerEditor] = useState(null);
  const [emiStudent, setEmiStudent] = useState(null);
  const [savingOwnerFields, setSavingOwnerFields] = useState(false);
  const [certificates, setCertificates] = useState([]);
  const [certificateCourses, setCertificateCourses] = useState([]);
  const [certificateDraft, setCertificateDraft] = useState(null);
  const [certificatePreview, setCertificatePreview] = useState(null);
  const [certificateBusyId, setCertificateBusyId] = useState(null);
  const [certificateLoading, setCertificateLoading] = useState(false);
  const students = (studentsPage.data || []).filter((user) => !user.role || String(user.role).toUpperCase() === "STUDENT");
  const collegeOptions = useMemo(() => [...new Set(students.map((student) => student.student_profile?.college).filter(Boolean))].sort(), [students]);
  const courseOptions = useMemo(() => [...new Set(students.map((student) => student.student_profile?.course_interest).filter(Boolean))].sort(), [students]);
  const sourceOptions = useMemo(() => [...new Set(students.map((student) => student.student_profile?.lead_source).filter(Boolean))].sort(), [students]);
  useEffect(() => {
    if (!canManageOwnerFields) return;
    let active = true;
    getCourseCertificates().then((rows) => { if (active) setCertificates(rows); }).catch((error) => toast.error(error.response?.data?.message || "Could not load issued certificates."));
    getManualCertificateOptions().then((options) => { if (active) setCertificateCourses(options.courses || []); }).catch((error) => toast.error(error.response?.data?.message || "Could not load courses for certificates."));
    return () => { active = false; };
  }, [canManageOwnerFields]);
  const term = search.trim().toLowerCase();
  const visible = students.filter((student) => {
    const profile = student.student_profile || {};
    const active = student.is_active !== false;
    const searchable = [fullName(student), student.email, profile.college, profile.course_interest, profile.lead_source,
      Number(profile.discount_percentage) || 0, active ? "active enabled" : "disabled inactive", profile.phone_number,
      profile.qualification, profile.district, profile.state].filter(Boolean).join(" ").toLowerCase();
    return (!term || term.split(/\s+/).filter(Boolean).every((part) => searchable.includes(part)))
      && (statusFilter === "ALL" || (statusFilter === "ACTIVE" ? active : !active))
      && (collegeFilter === "ALL" || profile.college === collegeFilter)
      && (courseFilter === "ALL" || profile.course_interest === courseFilter)
      && (sourceFilter === "ALL" || (profile.lead_source || "Not assigned by owner") === sourceFilter)
      && (discountFilter === "ALL" || (discountFilter === "HAS_DISCOUNT" ? Number(profile.discount_percentage) > 0 : Number(profile.discount_percentage) === 0));
  });

  const runAction = async (student, action, successMessage) => {
    try {
      setBusyId(student.id);
      await action();
      toast.success(successMessage);
      await onPageChange(studentsPage.page);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  const saveOwnerFields = async (event) => {
    event.preventDefault();
    if (!ownerEditor) return;
    try {
      setSavingOwnerFields(true);
      await updateStudentProfileByAdmin(ownerEditor.student.id, {
        lead_source: ownerEditor.lead_source || null,
        discount_percentage: Number(ownerEditor.discount_percentage || 0),
      });
      toast.success("Registration source and owner discount updated.");
      setOwnerEditor(null);
      await onPageChange(studentsPage.page);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not update source and discount");
    } finally {
      setSavingOwnerFields(false);
    }
  };

  const issuedCertificate = (studentId) => certificates.find((row) => Number(row.student?.id || row.student_id) === Number(studentId) && row.certificate);
  const dateOnly = (value) => value ? String(value).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const refreshCertificates = async () => {
    const rows = await getCourseCertificates();
    setCertificates(rows);
    return rows;
  };
  const issueCertificate = async (student, course, startDate, endDate) => {
    try {
      setCertificateBusyId(student.id);
      setCertificateLoading(true);
      const result = await publishManualCertificate({ student_id: student.id, course_id: course.id, start_date: startDate, end_date: endDate });
      const rows = await refreshCertificates();
      const generated = rows.find((row) => Number(row.student?.id || row.student_id) === Number(student.id) && Number(row.course?.id || row.course_id) === Number(course.id) && row.certificate)
        || { student: { id: student.id, name: fullName(student), email: student.email }, course: { id: course.id, course_name: course.title }, start_date: startDate, end_date: endDate, certificate: result.certificate || result };
      toast.success(`Certificate generated and published for ${fullName(student) || student.email}.`);
      setCertificateDraft(null);
      setCertificatePreview(generated);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Certificate could not be generated.");
    } finally {
      setCertificateBusyId(null);
      setCertificateLoading(false);
    }
  };
  const startCertificate = (student) => {
    const interest = String(student.student_profile?.course_interest || "").trim().toLowerCase();
    const match = interest && certificateCourses.find((course) => {
      const title = String(course.title || "").trim().toLowerCase();
      return title === interest || title.includes(interest) || interest.includes(title);
    });
    if (match) return issueCertificate(student, match, dateOnly(student.created_at), new Date().toISOString().slice(0, 10));
    const today = new Date().toISOString().slice(0, 10);
    setCertificateDraft({ student, courseId: "", startDate: dateOnly(student.created_at), endDate: today });
  };
  const sendCertificateEmail = async (row) => {
    try {
      setCertificateBusyId(row.student?.id || row.student_id);
      const pdfBase64 = await createCertificatePdfBase64(document.getElementById("course-certificate-artwork"));
      await emailCourseCertificate(row.certificate.id, pdfBase64);
      toast.success(`Certificate email sent to ${row.student?.email || row.email}.`);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Certificate email could not be sent.");
    } finally { setCertificateBusyId(null); }
  };
  const downloadPreviewCertificate = async () => {
    if (!certificatePreview) return;
    try { await downloadCertificatePdf(document.getElementById("course-certificate-artwork"), `${certificatePreview.certificate?.certificate_number || "course-certificate"}.pdf`); }
    catch (error) { toast.error(error.message || "Certificate PDF could not be downloaded."); }
  };

  const actionButton = "inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-orange-950 p-6 text-white">
        <div aria-hidden="true" className="absolute -right-10 -top-24 h-56 w-56 rounded-full border-[22px] border-orange-500/30" />
        <h3 className="relative text-2xl font-black">Student Accounts</h3>
        <p className="relative text-sm text-slate-300">Includes learners who have not enrolled in a course yet.</p>
        <div className="relative mt-4 flex flex-wrap gap-3">
          {[["Students", students.length], ["Active", students.filter((student) => student.is_active !== false).length], ["Inactive", students.filter((student) => student.is_active === false).length]].map(([label, count]) => <div key={label} className="min-w-28 rounded-2xl bg-white/10 px-4 py-2"><p className="text-2xl font-black">{count}</p><p className="text-xs text-slate-300">{label}</p></div>)}
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="grid gap-3 border-b border-slate-100 p-3 sm:grid-cols-2 xl:grid-cols-4">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, college, course, source, discount..." aria-label="Search all student account fields" className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-500 sm:col-span-2 xl:col-span-2" />
          <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Disabled</option></select>
          <select aria-label="Filter by college" value={collegeFilter} onChange={(event) => setCollegeFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="ALL">All colleges</option>{collegeOptions.map((college) => <option key={college} value={college}>{college}</option>)}</select>
          <select aria-label="Filter by course" value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="ALL">All course interests</option>{courseOptions.map((course) => <option key={course} value={course}>{course}</option>)}</select>
          {canManageOwnerFields && <select aria-label="Filter by registration source" value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="ALL">All registration sources</option><option value="Not assigned by owner">Not assigned by owner</option>{sourceOptions.map((source) => <option key={source} value={source}>{source}</option>)}</select>}
          {canManageOwnerFields && <select aria-label="Filter by owner discount" value={discountFilter} onChange={(event) => setDiscountFilter(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="ALL">Any owner discount</option><option value="HAS_DISCOUNT">Has discount</option><option value="NO_DISCOUNT">No discount</option></select>}
          <p className="text-xs text-slate-500 sm:col-span-2 xl:col-span-4">Showing {visible.length} of {students.length} accounts on this page. Search checks name, email, college, course, source, discount, status, phone, qualification and location.</p>
        </div>

        {loading ? <Loading text="Loading student accounts..." /> : !visible.length ? <div className="p-4"><EmptyState text={term || statusFilter !== "ALL" || collegeFilter !== "ALL" || courseFilter !== "ALL" || sourceFilter !== "ALL" || discountFilter !== "ALL" ? "No student accounts match these filters." : "No registered student accounts found."} /></div> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[1240px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600"><tr>{["Student", "College", "Course interest", ...(canManageOwnerFields ? ["Source", "Owner discount"] : []), "Status", ...(canManageOwnerFields ? ["Certificate"] : []), "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">{visible.map((student) => {
              const name = fullName(student) || "Unnamed Student";
              const profile = student.student_profile || {};
              const active = student.is_active !== false;
              const busy = busyId === student.id;
              const certificate = canManageOwnerFields ? issuedCertificate(student.id) : null;
              const certBusy = certificateBusyId === student.id;
              return <tr key={student.id} className="align-middle hover:bg-orange-50/60">
                <td className="px-4 py-3"><div className="flex min-w-0 items-center gap-3"><StudentAccountAvatar student={student} name={name} /><div className="min-w-0"><div className="font-bold text-slate-900">{name}</div><div className="text-xs text-slate-500">{student.email}</div></div></div></td>
                <td className="px-4 py-3 text-slate-600">{profile.college || "Not added"}</td>
                <td className="px-4 py-3 text-slate-600">{profile.course_interest || "Not selected"}</td>
                {canManageOwnerFields && <><td className="px-4 py-3 text-slate-600">{profile.lead_source || "Not assigned by owner"}</td><td className="px-4 py-3 font-semibold text-emerald-700">{Number(profile.discount_percentage) || 0}%</td></>}
                <td className="px-4 py-3"><StatusBadge status={active ? "ACTIVE" : "INACTIVE"} /></td>
                {canManageOwnerFields && <td className="px-4 py-3"><div className="flex min-w-[190px] flex-wrap items-center gap-2">{certificate ? <button type="button" onClick={() => setCertificatePreview(certificate)} className={`${actionButton} border-emerald-200 bg-emerald-50 text-emerald-800`}><FaCertificate />Published · Open</button> : <button type="button" disabled={certBusy || !certificateCourses.length} onClick={() => startCertificate(student)} title={!certificateCourses.length ? "Loading active courses…" : "Generate and publish a certificate for this student"} className={`${actionButton} border-emerald-200 bg-emerald-50 text-emerald-800`}>{certBusy ? <FaSpinner className="animate-spin" /> : <FaCertificate />}{certBusy ? "Generating" : "Generate"}</button>}</div></td>}
                <td className="px-4 py-3"><div className="flex max-w-[480px] flex-wrap gap-2">
                  <button type="button" onClick={() => onOpenStudent(student)} className={`${actionButton} border-slate-200 text-slate-700`}><FaEye />View</button>
                  <button type="button" onClick={() => onEditStudent(student)} className={`${actionButton} border-orange-300 bg-orange-50 text-orange-800`}><FaEdit />Edit</button>
                  {canManageOwnerFields && <button type="button" onClick={() => setOwnerEditor({ student, lead_source: profile.lead_source || "", discount_percentage: String(Number(profile.discount_percentage) || 0) })} className={`${actionButton} border-violet-200 bg-violet-50 text-violet-800`}><FaTag />Source / discount</button>}
                  {canManageOwnerFields && <button type="button" onClick={() => setEmiStudent(student)} className={`${actionButton} border-emerald-200 bg-emerald-50 text-emerald-800`}><FaCalendarAlt />EMI plan</button>}
                  <button type="button" disabled={busy} onClick={() => window.confirm(`${active ? "Disable" : "Enable"} ${name}'s account?`) && runAction(student, () => updateUserStatus(student.id, { is_active: !active }), active ? "Account disabled." : "Account enabled.")} className={`${actionButton} border-amber-200 text-amber-800`}>{active ? <FaBan /> : <FaCheckCircle />}{active ? "Disable" : "Enable"}</button>
                  <button type="button" disabled={busy} onClick={() => window.confirm(`Delete ${name}'s account?`) && runAction(student, () => softDeleteUser(student.id), "Account deleted.")} className={`${actionButton} border-rose-200 bg-rose-50 text-rose-700`}><FaTrashAlt />Delete</button>
                </div></td>
              </tr>;
            })}</tbody>
          </table></div>
        )}
      </section>
      {!loading && <Pagination page={studentsPage.page} totalPages={studentsPage.totalPages} onPageChange={onPageChange} />}

      {ownerEditor && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingOwnerFields) setOwnerEditor(null); }}>
        <form role="dialog" aria-modal="true" aria-labelledby="owner-fields-title" onSubmit={saveOwnerFields} className="w-full max-w-lg space-y-5 rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4"><div><h3 id="owner-fields-title" className="text-xl font-black text-slate-900">Source and owner discount</h3><p className="mt-1 text-sm text-slate-500">{fullName(ownerEditor.student) || ownerEditor.student.email}</p></div><button type="button" disabled={savingOwnerFields} onClick={() => setOwnerEditor(null)} aria-label="Close" className="rounded-full bg-slate-100 p-2 text-slate-600"><FaTimes /></button></div>
          <label className="block text-sm font-bold text-slate-700">Registration source<select value={ownerEditor.lead_source} onChange={(event) => setOwnerEditor((current) => ({ ...current, lead_source: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal"><option value="">Not assigned by owner</option>{sourceOptions.map((source) => <option key={source} value={source}>{source}</option>)}</select></label>
          <label className="block text-sm font-bold text-slate-700">Owner discount (%)<input type="number" min="0" max="100" step="0.5" required value={ownerEditor.discount_percentage} onChange={(event) => setOwnerEditor((current) => ({ ...current, discount_percentage: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-300 px-3 font-normal" /></label>
          <div className="flex justify-end gap-3"><button type="button" disabled={savingOwnerFields} onClick={() => setOwnerEditor(null)} className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-700">Cancel</button><button type="submit" disabled={savingOwnerFields} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 font-bold text-slate-900 disabled:opacity-60">{savingOwnerFields && <FaSpinner className="animate-spin" />}Save changes</button></div>
        </form>
      </div>}
      {certificateDraft && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !certificateLoading) setCertificateDraft(null); }}><section role="dialog" aria-modal="true" aria-labelledby="student-certificate-title" className="w-full max-w-xl space-y-5 rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">Student certificate</p><h3 id="student-certificate-title" className="mt-1 text-xl font-black text-slate-900">Choose course and dates</h3><p className="mt-1 text-sm text-slate-500">No active course matched {fullName(certificateDraft.student)}’s course interest. Select the correct course to generate the certificate.</p></div><button type="button" disabled={certificateLoading} onClick={() => setCertificateDraft(null)} aria-label="Close" className="rounded-full bg-slate-100 p-2 text-slate-600"><FaTimes /></button></div><label className="block text-sm font-bold text-slate-700">Course<select value={certificateDraft.courseId} onChange={(event) => setCertificateDraft((draft) => ({ ...draft, courseId: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-normal"><option value="">Select course</option>{certificateCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold text-slate-700">Course start<input type="date" value={certificateDraft.startDate} onChange={(event) => setCertificateDraft((draft) => ({ ...draft, startDate: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-300 px-3 font-normal" /></label><label className="text-sm font-bold text-slate-700">Course end<input type="date" value={certificateDraft.endDate} onChange={(event) => setCertificateDraft((draft) => ({ ...draft, endDate: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-slate-300 px-3 font-normal" /></label></div><div className="flex justify-end gap-3"><button type="button" disabled={certificateLoading} onClick={() => setCertificateDraft(null)} className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-700">Cancel</button><button type="button" disabled={certificateLoading || !certificateDraft.courseId || !certificateDraft.startDate || !certificateDraft.endDate || certificateDraft.startDate > certificateDraft.endDate} onClick={() => { const course = certificateCourses.find((item) => String(item.id) === certificateDraft.courseId); if (course) issueCertificate(certificateDraft.student, course, certificateDraft.startDate, certificateDraft.endDate); }} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 font-bold text-slate-950 disabled:opacity-50">{certificateLoading ? <FaSpinner className="animate-spin" /> : <FaCertificate />}Generate & publish</button></div></section></div>}
      {certificatePreview && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-8" onMouseDown={(event) => { if (event.target === event.currentTarget) setCertificatePreview(null); }}><section className="max-h-[95vh] w-full max-w-6xl overflow-auto rounded-2xl bg-slate-100 p-3 shadow-2xl sm:p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-slate-900">Course completion certificate</h3><p className="mt-1 text-sm text-slate-500">{certificatePreview.student?.name || certificatePreview.student_name || certificatePreview.email} · {certificatePreview.course?.course_name || certificatePreview.course_title}</p></div><button type="button" onClick={() => setCertificatePreview(null)} aria-label="Close certificate" className="rounded-full p-2 text-slate-600 hover:bg-white"><FaTimes /></button></div><div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3"><span className="mr-auto rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700"><FaCheckCircle className="mr-1.5 inline" />Published to student dashboard</span><button type="button" disabled={certificateBusyId === (certificatePreview.student?.id || certificatePreview.student_id)} onClick={() => sendCertificateEmail(certificatePreview)} className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-3 py-2 text-sm font-bold text-slate-950 disabled:opacity-60"><FaEnvelope />Email certificate</button><button type="button" onClick={downloadPreviewCertificate} className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800"><FaDownload />Download PDF</button></div><CertificateArtwork studentName={certificatePreview.student?.name || certificatePreview.student_name} courseTitle={certificatePreview.course?.course_name || certificatePreview.course_title} startDate={certificatePreview.certificate?.start_date || certificatePreview.start_date} endDate={certificatePreview.certificate?.end_date || certificatePreview.end_date} certificateNumber={certificatePreview.certificate?.certificate_number} issuedAt={certificatePreview.certificate?.published_at} /></section></div>}
      {emiStudent && <StudentEmiPlanModal student={emiStudent} onClose={() => setEmiStudent(null)} />}
    </div>
  );
};

