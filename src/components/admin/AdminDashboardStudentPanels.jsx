import { useState } from "react";
import { FaBuilding, FaChevronDown, FaEye, FaSpinner, FaUserGraduate, FaUsers } from "react-icons/fa";
import { EmptyState, Panel, Pagination, SelectInput, StatusBadge, StudentEnrollmentTable, StudentMiniTable, TextInput } from "./AdminDashboardWidgets";

const fullName = (user) => [user?.first_name, user?.middle_name, user?.last_name].filter(Boolean).join(" ");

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
      <Hero icon={FaUsers} title="Students" text="Search, filter and sort student enrollments." count={studentsPage.count} countLabel="Records" />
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

export const StudentAccountsPanel = ({ studentsPage, loading, canManageOwnerFields = false, onPageChange, onOpenStudent }) => {
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  // admin, mentor aur college accounts ko list se hatao
  const students = (studentsPage.data || []).filter((user) => !user.role || user.role === "STUDENT");
  const visible = students.filter((student) =>
    [fullName(student), student.email, student.student_profile?.college, student.student_profile?.course_interest]
      .filter(Boolean).join(" ").toLowerCase().includes(term)
  );
  const activeCount = students.filter((student) => student.is_active !== false).length;

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-orange-950 p-6 text-white">
        <div aria-hidden="true" className="absolute -right-10 -top-24 h-56 w-56 rounded-full border-[22px] border-orange-500/30" />
        <h3 className="relative text-2xl font-black">Student Accounts</h3>
        <p className="relative text-sm text-slate-300">Includes learners who have not enrolled in a course yet.</p>
        <div className="relative mt-4 flex flex-wrap gap-3">
          {[["Students", students.length], ["Active", activeCount], ["Inactive", students.length - activeCount]].map(([label, value]) => (
            <div key={label} className="min-w-28 rounded-2xl bg-white/10 px-4 py-2">
              <p className="text-2xl font-black">{value}</p>
              <p className="text-xs text-slate-300">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-3">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, college or course" aria-label="Search students" className="h-10 w-full max-w-sm rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-500" />
        </div>

        {loading ? (
          <Loading text="Loading student accounts..." />
        ) : visible.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  {["Student", "College", "Course interest", ...(canManageOwnerFields ? ["Source", "Owner discount"] : []), "Status", "Action"].map((head) => (
                    <th key={head} className="px-4 py-3 font-semibold">{head}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((student) => (
                  <tr key={student.id} className="hover:bg-orange-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-black text-orange-400">
                          {(fullName(student) || "S")[0].toUpperCase()}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900">{fullName(student) || "Unnamed Student"}</p>
                          <p className="text-xs text-slate-500">{student.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{student.student_profile?.college || "Not added"}</td>
                    <td className="px-4 py-3 text-slate-600">{student.student_profile?.course_interest || "Not selected"}</td>
                    {canManageOwnerFields && <>
                      <td className="px-4 py-3 text-slate-600">{student.student_profile?.lead_source || "Not assigned by owner"}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">{Number(student.student_profile?.discount_percentage) || 0}%</td>
                    </>}
                    <td className="px-4 py-3"><StatusBadge status={student.is_active === false ? "INACTIVE" : "ACTIVE"} /></td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => onOpenStudent(student)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-orange-500 hover:bg-orange-500 hover:text-slate-900">
                        <FaEye /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4">
            <EmptyState text={search ? "No student accounts match your search." : "No registered student accounts found."} />
          </div>
        )}
      </section>

      {!loading && <Pagination page={studentsPage.page} totalPages={studentsPage.totalPages} onPageChange={onPageChange} />}
    </div>
  );
};
