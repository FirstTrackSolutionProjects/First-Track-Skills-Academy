import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaBars,
  FaBookOpen,
  FaCalendarCheck,
  FaEye,
  FaHome,
  FaLink,
  FaSignOutAlt,
  FaSpinner,
  FaTimes,
  FaUsers,
  FaUserGraduate,
  FaReceipt,
} from "react-icons/fa";
import useStore from "../../store/useStore";
import { logoutUser } from "../../service/authService";
import { getCollegeDashboard } from "../../service/collegeService";
import { updateMyCollegeProfile } from "../../service/collegeService";
import uploadProfileImage from "../../services/profileImageUpload";
import CollegeAttendancePanel from "../../components/attendance/CollegeAttendancePanel";
import UserPaymentHistoryPanel from "../../components/payments/UserPaymentHistoryPanel";
import { formatCourseDuration } from "../../utils/courseDuration";

const menuSections = [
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
      { name: "Students", icon: <FaUsers /> },
      { name: "Attendance", icon: <FaCalendarCheck /> },
    ],
  },
  {
    title: "College",
    icon: <FaUserGraduate />,
    items: [
      { name: "Partner Link", icon: <FaLink /> },
      { name: "Payment History", icon: <FaReceipt /> },
      { name: "Profile", icon: <FaUserGraduate /> },
    ],
  },
];

const fullName = (student) =>
  [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(" ");

const CollegeDashboard = () => {
  const { auth } = useStore();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    const loadDashboard = async () => {
      try {
        const data = await getCollegeDashboard(auth.token);
        setDashboard(data);
      } catch (error) {
        toast.error(error.message);
      } finally {
        setLoading(false);
      }
    };

    if (auth?.token) loadDashboard();
  }, [auth]);

  const allStudents = useMemo(() => {
    if (!dashboard?.courses) return [];
    return dashboard.courses.flatMap((course) =>
      course.students.map((student) => ({ ...student, course_title: course.title }))
    );
  }, [dashboard]);

  if (!auth) return <Navigate to="/login" replace />;
  if (auth.user.role !== "COLLEGE") return <Navigate to="/" replace />;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f6fa] flex items-center justify-center text-blue-700 font-semibold">
        <FaSpinner className="animate-spin mr-3" />
        Loading dashboard...
      </div>
    );
  }

  const profile = dashboard?.profile;

  if (profile?.status !== "APPROVED") {
    return (
      <div className="min-h-screen bg-[#f3f6fa] flex items-center justify-center p-5">
        <div className="max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl p-8 sm:p-10 text-center">
          <p className="text-blue-700 font-bold tracking-[0.3em] text-sm">COLLEGE PANEL</p>
          <h1 className="text-4xl font-bold mt-3">Awaiting Approval</h1>
          <p className="text-slate-600 mt-4">Your college account has been created. An admin will review it shortly.</p>
          <p className="text-2xl font-bold text-blue-700 mt-6">{profile?.status || "PENDING"}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 px-6 py-3 font-semibold text-white transition shadow-sm"
            >
              <FaHome />
              Back to Homepage
            </Link>
            <button
              onClick={() => logoutUser()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-6 py-3 font-semibold text-slate-700 transition shadow-sm"
            >
              <FaSignOutAlt />
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const openCourse = (course) => {
    setSelectedCourse(course);
    setActiveMenu("Course Details");
  };

  const saveCollegeProfile = async (payload) => {
    const updatedProfile = await updateMyCollegeProfile(payload);
    setDashboard((current) => ({ ...current, profile: { ...current?.profile, ...updatedProfile } }));
    toast.success("College profile saved successfully");
  };

  const handleMenuClick = (name) => {
    setActiveMenu(name);
    setSelectedCourse(null);
    setSelectedStudent(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f3f6fa] text-slate-950">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 z-50 flex h-screen w-[255px] flex-col bg-[#0d1428] text-white transition-transform duration-300 lg:z-30 lg:translate-x-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="shrink-0 border-b border-white/10 p-5">
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex min-w-0 items-center gap-3" title="Go to homepage">
              <img src="/images/companylogo.jpg" alt="First Track" className="h-12 w-12 shrink-0 rounded-full border-2 border-orange-500 object-cover" />
              <div>
                <p className="text-sm font-extrabold leading-tight">First Track<br /><span className="text-orange-500">Skills Academy</span></p>
                <p className="text-[11px] text-slate-400">College Portal</p>
              </div>
            </Link>
            <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"><FaTimes /></button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-black/20 p-1 text-center text-xs font-semibold text-slate-300">
            {[["Home", "/"], ["Courses", "/courses"], ["Career", "/career"]].map(([label, to]) => (
              <Link key={to} to={to} className="rounded-lg py-2 hover:bg-white/10 hover:text-white">{label}</Link>
            ))}
          </div>
        </div>

        <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {menuSections.map((section) => (
            <SidebarSection key={section.title} section={section} activeMenu={activeMenu} onMenuClick={handleMenuClick} />
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-4">
          <button type="button" onClick={() => logoutUser()} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 text-sm font-bold text-rose-300 hover:bg-rose-500/20">
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </aside>

      <div className="lg:ml-[255px]">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden"><FaBars /></button>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-slate-900">{activeMenu}</h2>
              <p className="text-xs text-slate-500">College Panel</p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-3 rounded-full bg-[#0d1428] py-1.5 pl-1.5 pr-4 text-white">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500 text-sm font-bold uppercase">{profile.college_name?.[0] || "C"}</span>
            <span className="max-w-[140px] truncate text-sm font-semibold">{profile.college_name}</span>
          </div>
        </header>

        <main className="p-4 space-y-6 sm:p-6">
          {activeMenu === "Dashboard" && (
            <>
              <HeroPanel
                profile={profile}
                metrics={dashboard.metrics}
                onOpenPartner={() => setActiveMenu("Partner Link")}
              />
              <CourseSummary courses={dashboard.courses} onOpenCourse={openCourse} />
            </>
          )}

          {activeMenu === "Courses" && (
            <CourseSummary courses={dashboard.courses} onOpenCourse={openCourse} />
          )}

          {activeMenu === "Course Details" && selectedCourse && (
            <CourseDetails
              course={selectedCourse}
              onBack={() => setActiveMenu("Courses")}
              onOpenStudent={setSelectedStudent}
            />
          )}

          {activeMenu === "Students" && (
            <Panel icon={<FaUsers />} title="Students">
              <PagedStudentTable
                students={allStudents}
                showCourse
                onOpenStudent={setSelectedStudent}
              />
            </Panel>
          )}

          {activeMenu === "Attendance" && (
            <CollegeAttendancePanel courses={dashboard?.courses || []} />
          )}

          {activeMenu === "Partner Link" && <PartnerPanel profile={profile} />}
          {activeMenu === "Payment History" && (
            <UserPaymentHistoryPanel isCollege={true} currentUser={auth?.user} />
          )}
          {activeMenu === "Profile" && <ProfilePanel profile={profile} onSave={saveCollegeProfile} />}
        </main>
      </div>

      {selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </div>
  );
};

const HeroPanel = ({ profile, metrics, onOpenPartner }) => {
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profile.partner_link);
      toast.success("Partner link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  };
  const stats = [
    ["Students", metrics.total_students, FaUsers],
    ["Courses with students", metrics.total_courses, FaBookOpen],
    ["Active batch timings", metrics.active_batches, FaCalendarCheck],
  ];

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-[#0d1428] p-6 text-white sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-20 h-80 w-[30rem] rounded-full border-2 border-orange-500/30" />
        <div className="relative">
          <p className="text-sm font-semibold text-orange-400">Welcome</p>
          <h1 className="mt-1 break-words text-3xl font-black tracking-tight sm:text-4xl">{profile.college_name}</h1>
          <p className="mt-2 text-sm text-slate-400">Track your students, their courses and batches.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={copyLink} disabled={!profile.partner_link} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400 disabled:opacity-50">
              <FaLink /> Copy student join link
            </button>
            <button type="button" onClick={onOpenPartner} className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-bold hover:bg-white/10">Partner details</button>
          </div>
        </div>
      </section>

      <section className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
        {stats.map(([label, value, Icon]) => (
          <div key={label} className="flex items-center gap-4 bg-white p-5">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-lg text-orange-600"><Icon /></span>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              <p className="text-3xl font-black tabular-nums text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};

const SidebarSection = ({ section, activeMenu, onMenuClick }) => (
  <div>
    <p className="px-3 pb-1.5 text-xs font-semibold text-slate-500">{section.title}</p>
    <div className="grid gap-1">
      {section.items.map((item) => (
        <button key={item.name} type="button" onClick={() => onMenuClick(item.name)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${activeMenu === item.name ? "bg-orange-500 text-slate-950" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
          <span className="text-base">{item.icon}</span>
          {item.name}
        </button>
      ))}
    </div>
  </div>
);

const CourseSummary = ({ courses, onOpenCourse }) => (
  <Panel icon={<FaBookOpen />} title="Courses">
    {courses.length === 0 ? (
      <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
        <p className="font-semibold text-slate-900">No students enrolled yet</p>
        <p className="mt-1 text-sm text-slate-500">Share your student join link. Courses appear here once students enroll.</p>
      </div>
    ) : (
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {courses.map((course) => (
          <button
            key={course.id}
            onClick={() => onOpenCourse(course)}
            className="text-left border border-slate-200 rounded-lg p-5 bg-white shadow-sm hover:border-blue-200 hover:bg-blue-50/30 transition"
          >
            <p className="text-xs font-bold tracking-wide text-blue-700">{course.category}</p>
            <h3 className="text-xl font-bold mt-2">{course.title}</h3>
            <p className="text-sm text-slate-500 mt-1">{formatCourseDuration(course.duration_weeks)}</p>
            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-500">ENROLLED STUDENTS</p>
                <p className="text-4xl font-bold mt-2">{course.students_count}</p>
              </div>
              <span className="rounded-md bg-blue-50 border border-blue-100 text-blue-700 px-3 py-2 text-sm font-bold">
                View Details
              </span>
            </div>
          </button>
        ))}
      </div>
    )}
  </Panel>
);

const CourseDetails = ({ course, onBack, onOpenStudent }) => (
  <Panel icon={<FaBookOpen />} title={course.title}>
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
      <div>
        <p className="text-sm font-bold text-blue-700">{course.category}</p>
        <p className="text-slate-500 mt-1">
          {formatCourseDuration(course.duration_weeks)} · {course.students_count} enrolled students
        </p>
      </div>
      <button
        onClick={onBack}
        className="rounded-md border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
      >
        Back to Courses
      </button>
    </div>
    <PagedStudentTable
      students={course.students.map((student) => ({
        ...student,
        course_title: student.course_title || course.title,
      }))}
      showCourse={false}
      onOpenStudent={onOpenStudent}
    />
  </Panel>
);

const PartnerPanel = ({ profile }) => {
  const copy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Could not copy. Please select and copy it manually.");
    }
  };

  return (
    <div className="w-full space-y-5">
      <header className="rounded-2xl bg-[#0d1428] p-6 text-white sm:p-8">
        <h3 className="text-2xl font-black">Partner link</h3>
        <p className="mt-1 text-sm text-slate-400">Students who join through this link are connected to your college.</p>
      </header>
      <section className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        {[["Student join link", profile.partner_link], ["Partner code", profile.partner_code]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">{label}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 break-all rounded-lg bg-slate-50 px-4 py-3 font-mono text-sm text-slate-900">{value || "Not available"}</p>
              <button type="button" disabled={!value} onClick={() => copy(value, label)} className="rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">Copy</button>
            </div>
          </div>
        ))}
      </section>
      <section className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 md:grid-cols-3">
        {[["Share the link", "Send it to your students on WhatsApp, email or your notice board."], ["Students join", "Students who join through it are connected to your college."], ["Track progress", "See their courses and attendance from this portal."]].map(([title, text], index) => (
          <div key={title} className="flex gap-4 bg-white p-6">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 font-bold text-orange-600">{index + 1}</span>
            <div>
              <p className="font-semibold text-slate-900">{title}</p>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};

const profileFields = [
  ["college_name", "College name"],
  ["designation", "Contact person designation"],
  ["contact_number", "Contact number"],
  ["website", "Website"],
  ["city", "City"],
  ["state", "State"],
  ["address", "Address"],
];

const toForm = (profile) => Object.fromEntries(profileFields.map(([name]) => [name, profile[name] || ""]));

const ProfilePanel = ({ profile, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [form, setForm] = useState(() => toForm(profile));

  const startEdit = () => {
    setForm(toForm(profile));
    setLogoFile(null);
    setEditing(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (logoFile) payload.logo_url = await uploadProfileImage(logoFile, "collegeLogo");
      await onSave(payload);
      setEditing(false);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not save college profile");
    } finally {
      setSaving(false);
    }
  };

  const sections = [
    ["College details", [["college_name", "College name"], ["college_code", "College code", true], ["website", "Website", false, "sm:col-span-2"]]],
    ["Contact person", [["designation", "Designation"], ["contact_number", "Contact number"]]],
    ["Address", [["address", "Address", false, "sm:col-span-2"], ["city", "City"], ["state", "State"]]],
  ];

  return (
    <div className="w-full space-y-5">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="h-24 bg-[#0d1428]" />
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6">
          <div className="flex flex-wrap items-end gap-5">
            <div className="-mt-12 flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-orange-500 text-4xl font-bold uppercase text-white">
              {profile.logo_url ? <img src={profile.logo_url} alt="" className="h-full w-full bg-white object-contain" /> : profile.college_name?.[0] || "C"}
            </div>
            <div className="min-w-0 pt-3">
              <h3 className="break-words text-2xl font-black text-slate-900">{profile.college_name}</h3>
              <p className="text-sm text-slate-500">{[profile.city, profile.state].filter(Boolean).join(", ")}</p>
              <p className="mt-1 text-sm text-slate-600">{profile.contact_number}</p>
            </div>
          </div>
          {!editing && (
            <button type="button" onClick={startEdit} className="rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-orange-400">Edit profile</button>
          )}
        </div>
      </section>

      {!editing && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {[
            ["About the college", [["Address", profile.address], ["City", profile.city], ["State", profile.state], ["Website", profile.website]]],
            ["Account", [["College code", profile.college_code], ["Contact person", profile.designation], ["Status", profile.status], ["Partner code", profile.partner_code]]],
          ].map(([title, rows]) => (
            <section key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <h4 className="font-bold text-slate-900">{title}</h4>
              <dl className="mt-2 divide-y divide-slate-100 text-sm">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-3">
                    <dt className="shrink-0 text-slate-500">{label}</dt>
                    <dd className="min-w-0 break-all text-right font-semibold text-slate-900">{value || "Not added"}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}

      {editing && (
      <form onSubmit={submit} className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {sections.map(([title, fields]) => (
          <fieldset key={title} className="p-6">
            <legend className="float-left mb-4 w-full font-semibold text-slate-900">{title}</legend>
            <div className="clear-both grid gap-4 sm:grid-cols-2">
              {fields.map(([name, label, locked, span = ""]) => {
                const readOnly = !editing || locked;
                return (
                  <label key={name} className={`text-sm font-medium text-slate-700 ${span}`}>
                    {label}
                    <input
                      value={readOnly ? profile[name] || "" : form[name]}
                      readOnly={readOnly}
                      required={!readOnly && name !== "website"}
                      placeholder="Not added"
                      onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))}
                      className={`mt-1.5 h-10 w-full rounded-lg border px-3 font-normal text-slate-900 outline-none ${readOnly ? "border-slate-200 bg-slate-50" : "border-slate-300 bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-100"}`}
                    />
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        {editing && (
          <div className="p-6">
            <label className="text-sm font-medium text-slate-700">
              College logo
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setLogoFile(event.target.files?.[0] || null)} className="mt-1.5 block w-full text-sm" />
              <span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG or WebP, up to 5 MB.</span>
            </label>
          </div>
        )}

        {editing && (
          <div className="flex justify-end gap-3 bg-slate-50 px-6 py-4">
            <button type="button" disabled={saving} onClick={() => setEditing(false)} className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">{saving ? "Saving…" : "Save changes"}</button>
          </div>
        )}
      </form>
      )}
    </div>
  );
};

const Panel = ({ icon, title, children }) => (
  <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
    <div className="flex min-w-0 items-center gap-4 mb-6">
      <div className="h-11 w-11 shrink-0 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center text-lg">
        {icon}
      </div>
      <h2 className="break-words text-xl font-bold sm:text-2xl">{title}</h2>
    </div>
    {children}
  </section>
);

const PagedStudentTable = ({ students, showCourse, onOpenStudent }) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return students;

    return students.filter((student) =>
      [fullName(student), student.email, student.course_title, student.batch_timing]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [search, students]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleStudents = filteredStudents.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search students, email, batch..."
          className="w-full md:max-w-md border border-slate-200 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
        <p className="text-sm font-semibold text-slate-500">
          Showing {visibleStudents.length} of {filteredStudents.length}
        </p>
      </div>

      <StudentTable
        students={visibleStudents}
        showCourse={showCourse}
        onOpenStudent={onOpenStudent}
      />

      {filteredStudents.length > pageSize && (
        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="rounded-md border border-slate-200 px-4 py-2 font-semibold text-slate-700 disabled:opacity-50"
          >
            Prev
          </button>
          <span className="text-sm font-semibold text-slate-500">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="rounded-md border border-slate-200 px-4 py-2 font-semibold text-slate-700 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

const StudentTable = ({ students, showCourse, onOpenStudent }) => {
  if (!students.length) return <p className="text-slate-600 mt-5">No students found.</p>;

  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b text-slate-500 text-sm">
            <th className="py-3 pr-4">STUDENT</th>
            <th className="py-3 pr-4">EMAIL</th>
            {showCourse && <th className="py-3 pr-4">COURSE</th>}
            <th className="py-3 pr-4">BATCH</th>
            <th className="py-3 pr-4">STATUS</th>
            <th className="py-3 pr-4 text-right">ACTION</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr
              key={`${student.id}-${student.course_title || student.batch_timing}`}
              onClick={() => onOpenStudent?.(student)}
              className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 last:border-b-0 transition"
            >
              <td className="py-4 pr-4 font-semibold text-orange-600 hover:underline">{fullName(student) || "Unnamed Student"}</td>
              <td className="py-4 pr-4 text-slate-600">{student.email}</td>
              {showCourse && <td className="py-4 pr-4 text-slate-600">{student.course_title}</td>}
              <td className="py-4 pr-4 text-slate-600">{student.batch_timing}</td>
              <td className="py-4 pr-4">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold border ${
                    student.enrollment_status === "APPLIED"
                      ? "bg-purple-50 text-purple-700 border-purple-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {student.enrollment_status || "ENROLLED"}
                </span>
              </td>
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
  );
};

const getStudentDetailRows = (student) => {
  const phone = student.phone_number || student.phone || "N/A";
  const gender = student.gender || "N/A";
  const dob = student.dob ? student.dob.toString().slice(0, 10) : "N/A";
  const qualification = student.qualification || "N/A";
  const course = student.course_title || "Enrolled Course";
  const batch = student.batch_timing || "BATCH";
  const status = student.enrollment_status || "ENROLLED";
  const joined = student.joined_at ? new Date(student.joined_at).toLocaleString() : "N/A";

  return [
    { label: "Student Name", value: fullName(student) || "Student" },
    { label: "Email Address", value: student.email || "N/A" },
    { label: "Phone Number", value: phone },
    { label: "Gender", value: gender },
    { label: "Date of Birth", value: dob },
    { label: "Highest Qualification", value: qualification },
    { label: "Enrolled Course", value: course },
    { label: "Batch Timing", value: batch },
    { label: "Enrollment Status", value: status },
    { label: "Joined Date", value: joined },
  ];
};

const StudentDetailModal = ({ student, onClose }) => {
  if (!student) return null;
  const rows = getStudentDetailRows(student);
  const name = fullName(student) || "Student";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-xl font-bold text-white shadow-md">
              {(name[0] || "S").toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl font-bold text-slate-900">Student Profile</h3>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    student.enrollment_status === "APPLIED"
                      ? "bg-purple-50 border-purple-200 text-purple-700"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                  }`}
                >
                  {student.enrollment_status || "ENROLLED"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Enrolled student details under your college partnership.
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

        <div className="mt-6 max-h-[60vh] overflow-y-auto pr-2 grid sm:grid-cols-2 gap-4">
          {rows.map((row) => (
            <div
              key={row.label}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{row.label}</p>
              <p className="mt-1 break-words text-sm font-semibold text-slate-800">{row.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />
            Verified College Student
          </span>
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition shadow-sm"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};

export default CollegeDashboard;